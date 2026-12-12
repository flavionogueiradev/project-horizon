import { z } from 'zod';
import { LocalApiError } from '../lib/local-api.ts';
import { fetchModels, streamChat, type ChatMessage } from './client.ts';
import { loadAiConfig } from './config.ts';
import { resolveCandidates, type AiRole } from './models.ts';
import { fixerSystem, reviewerSystem, ReviewSchema, type Review } from './prompts.ts';
import { applySpelling, extractJson, looksEnglish } from './text.ts';

/**
 * Orquestrador: escolhe o modelo pelo papel, cai para o próximo se um falhar ou demorar,
 * garante português, valida JSON com zod e confere a resposta com outros modelos
 * (um revisa; se achar erro, um terceiro confirma; só então a resposta é corrigida).
 */

/** Quase todo modelo atual "pensa" antes de responder, e isso conta no limite de tokens. */
const THINKING_ROOM = 6000;
/** Sem nenhum sinal neste tempo, o modelo está com fila: melhor tentar outro. */
const FIRST_BYTE_MS = 20_000;
const FIRST_BYTE_LAST_MS = 60_000;
const MAX_MODELS = 4;
/** Teto de cada passo da conferência: o aluno já tem a resposta na tela, não vale prender por mais. */
const REVIEW_STEP_MS = 25_000;

export class AiError extends Error {
  kind: 'nao-configurada' | 'chave' | 'limite' | 'rede' | 'sem-modelo' | 'formato' | 'outro';
  constructor(message: string, kind: AiError['kind']) {
    super(message);
    this.kind = kind;
  }
}

export function isAbort(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

function isRetryable(err: unknown): boolean {
  if (isAbort(err)) return false;
  if (err instanceof LocalApiError) {
    return [0, 400, 404, 408, 410, 422, 429, 500, 502, 503, 504].includes(err.status);
  }
  return true; // resposta vazia, JSON quebrado no meio do stream etc.
}

function toAiError(err: unknown): AiError {
  if (err instanceof AiError) return err;
  if (err instanceof LocalApiError) {
    if (err.status === 412) return new AiError(err.message, 'nao-configurada');
    if (err.status === 401 || err.status === 403) return new AiError(err.message, 'chave');
    if (err.status === 429) return new AiError(err.message, 'limite');
    if (err.status === 0) return new AiError(err.message, 'rede');
    return new AiError(err.message, 'outro');
  }
  return new AiError(err instanceof Error ? err.message : 'Falha inesperada na IA.', 'outro');
}

/** Modelos que a NVIDIA lista mas não libera na conta (404). Esquece ao recarregar a página. */
const unavailable = new Set<string>();

export function forgetUnavailableModels(): void {
  unavailable.clear();
}

export interface RunOptions {
  role: AiRole;
  messages: ChatMessage[];
  temperature?: number;
  /** Tamanho máximo da resposta visível; a folga para o modelo pensar é somada aqui dentro. */
  maxTokens?: number;
  signal?: AbortSignal;
  onText?: (visible: string) => void;
  onThinking?: (thinking: boolean) => void;
  onModel?: (model: string) => void;
  /** Modelos a evitar (ex.: o revisor não pode ser o mesmo que respondeu). */
  excluir?: string[];
  exigirPortugues?: boolean;
}

function askModel(model: string, messages: ChatMessage[], opts: RunOptions, firstByteMs: number, onCut?: (cut: boolean) => void) {
  return streamChat({
    model,
    messages,
    temperature: opts.temperature ?? (opts.role === 'raciocinio' ? 0.2 : 0.3),
    maxTokens: (opts.maxTokens ?? 1200) + THINKING_ROOM,
    signal: opts.signal,
    firstByteMs,
    onText: opts.onText,
    onThinking: opts.onThinking,
    onCut,
  });
}

export async function runAi(opts: RunOptions): Promise<{ text: string; model: string }> {
  let available: string[];
  try {
    available = await fetchModels();
  } catch (err) {
    throw toAiError(err);
  }
  const config = loadAiConfig();
  const blocked = new Set([...unavailable, ...(opts.excluir ?? [])]);
  const candidates = resolveCandidates(
    opts.role,
    available.filter((m) => !blocked.has(m)),
    config.modelos[opts.role],
    MAX_MODELS,
  );
  if (candidates.length === 0) {
    throw new AiError('Nenhum modelo de texto disponível na sua conta NVIDIA.', 'sem-modelo');
  }

  let lastErr: unknown = null;
  for (const [i, model] of candidates.entries()) {
    const firstByteMs = i === candidates.length - 1 ? FIRST_BYTE_LAST_MS : FIRST_BYTE_MS;
    let cut = false;
    const onCut = (value: boolean) => {
      cut = value;
    };
    try {
      opts.onModel?.(model);
      opts.onText?.('');
      let text = await askModel(model, opts.messages, opts, firstByteMs, onCut);
      if (!text) throw new Error('A IA respondeu vazio. Tente de novo.');
      if (opts.exigirPortugues !== false && looksEnglish(text)) {
        opts.onText?.('');
        text = await askModel(
          model,
          [
            ...opts.messages,
            { role: 'assistant', content: text },
            { role: 'user', content: 'Reescreva a resposta inteira em português do Brasil, mantendo as mesmas informações.' },
          ],
          opts,
          firstByteMs,
          onCut,
        );
        if (!text) throw new Error('A IA respondeu vazio. Tente de novo.');
      }
      if (cut && opts.exigirPortugues !== false) text += '\n\n(A resposta ficou longa e foi cortada aqui. Peça "continue" se precisar do resto.)';
      return { text, model };
    } catch (err) {
      if (isAbort(err) || opts.signal?.aborted) throw err;
      if (!isRetryable(err)) throw toAiError(err);
      if (err instanceof LocalApiError && (err.status === 404 || err.status === 410)) unavailable.add(model);
      lastErr = err;
    }
  }
  throw toAiError(lastErr);
}

type JsonOptions<T> = Omit<RunOptions, 'onText' | 'exigirPortugues'> & {
  schema: z.ZodType<T, z.ZodTypeDef, unknown>;
};

/** Pede JSON e valida com zod. Formato errado: pede uma correção; se insistir no erro, troca de modelo. */
export async function runAiJson<T>(opts: JsonOptions<T>, trocas = 1): Promise<{ data: T; model: string }> {
  const first = await runAi({ ...opts, exigirPortugues: false });
  try {
    return { data: opts.schema.parse(extractJson(first.text)), model: first.model };
  } catch {
    // cai para a correção abaixo
  }
  try {
    const retry = await askModel(
      first.model,
      [
        ...opts.messages,
        { role: 'assistant', content: first.text },
        {
          role: 'user',
          content: 'Sua resposta não estava no formato pedido. Responda SOMENTE com o JSON válido, sem nenhum texto antes ou depois.',
        },
      ],
      opts,
      FIRST_BYTE_LAST_MS,
    );
    return { data: opts.schema.parse(extractJson(retry)), model: first.model };
  } catch (err) {
    if (isAbort(err) || opts.signal?.aborted) throw err;
    if (trocas > 0) return runAiJson({ ...opts, excluir: [...(opts.excluir ?? []), first.model] }, trocas - 1);
    throw new AiError('A IA respondeu fora do formato esperado. Tente de novo.', 'formato');
  }
}

export interface ReviewParams {
  pergunta: string;
  resposta: string;
  material: string;
  modeloQueRespondeu: string;
  /** A resposta é uma pista: o revisor não cobra a solução e a correção continua sem entregá-la. */
  pista?: boolean;
  signal?: AbortSignal;
  onEtapa?: (etapa: 'confirmando' | 'corrigindo') => void;
}

/** Roda um passo com tempo máximo, sem perder o "Parar" do aluno. */
async function withTimeLimit<T>(signal: AbortSignal | undefined, step: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const ctrl = new AbortController();
  const stop = () => ctrl.abort();
  if (signal?.aborted) ctrl.abort();
  signal?.addEventListener('abort', stop, { once: true });
  const timer = setTimeout(stop, REVIEW_STEP_MS);
  try {
    return await step(ctrl.signal);
  } catch (err) {
    if (isAbort(err) && !signal?.aborted) throw new AiError('A conferência demorou demais.', 'rede');
    throw err;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}

/** Uma revisão. Se o modelo travar ou falhar, passa a vez para outro (até `trocas` vezes). */
async function reviewOnce(params: ReviewParams, excluir: string[], trocas = 0): Promise<{ data: Review; model: string }> {
  let tentando = '';
  try {
    const { data, model } = await withTimeLimit(params.signal, (signal) =>
      runAiJson({
        role: 'raciocinio',
        schema: ReviewSchema,
        excluir,
        maxTokens: 1500,
        signal,
        onModel: (m) => {
          tentando = m;
        },
        messages: [
          { role: 'system', content: reviewerSystem(params.pista) },
          {
            role: 'user',
            content: `MATERIAL DE REFERÊNCIA:\n${params.material || '(sem material específico)'}\n\nPERGUNTA DO ALUNO:\n${params.pergunta}\n\nRESPOSTA A REVISAR:\n${params.resposta}`,
          },
        ],
      }),
    );
    // "ok: false" sem dizer o erro não ajuda ninguém: conta como aprovado.
    return { data: { ...data, ok: data.ok || data.problemas.length === 0, problemas: data.ok ? [] : data.problemas }, model };
  } catch (err) {
    if (params.signal?.aborted || trocas <= 0 || !tentando) throw err;
    return reviewOnce(params, [...excluir, tentando], trocas - 1);
  }
}

export interface ReviewOutcome {
  /**
   * ok: nenhum erro. duvida: um revisor apontou erro e o outro não confirmou, o aluno decide com a lição.
   * corrigida: dois modelos diferentes acharam erro e a resposta foi reescrita.
   */
  status: 'ok' | 'duvida' | 'corrigida';
  problemas: string[];
  /** Texto final, já com a ortografia corrigida. */
  texto: string;
}

/** Conferência em até 3 passos: revisar → confirmar com outro modelo → corrigir. */
export async function reviewAnswer(params: ReviewParams): Promise<ReviewOutcome> {
  const first = await reviewOnce(params, [params.modeloQueRespondeu], 1);
  const texto = applySpelling(params.resposta, first.data.ortografia);
  if (first.data.ok) return { status: 'ok', problemas: [], texto };
  const duvida: ReviewOutcome = { status: 'duvida', problemas: first.data.problemas, texto };

  params.onEtapa?.('confirmando');
  let second: { data: Review; model: string };
  try {
    second = await reviewOnce(params, [params.modeloQueRespondeu, first.model]);
  } catch (err) {
    if (isAbort(err) || params.signal?.aborted) throw err;
    return duvida;
  }
  if (second.data.ok) return duvida;

  params.onEtapa?.('corrigindo');
  try {
    const { text: corrigido } = await withTimeLimit(params.signal, (signal) => runAi({
      role: 'raciocinio',
      excluir: [params.modeloQueRespondeu],
      maxTokens: 1500,
      signal,
      messages: [
        { role: 'system', content: fixerSystem(params.pista) },
        {
          role: 'user',
          content: `MATERIAL DE REFERÊNCIA:\n${params.material || '(sem material específico)'}\n\nPERGUNTA DO ALUNO:\n${params.pergunta}\n\nRESPOSTA COM ERRO:\n${params.resposta}\n\nERROS APONTADOS POR DOIS REVISORES:\n${[...first.data.problemas, ...second.data.problemas].map((p) => `- ${p}`).join('\n')}`,
        },
      ],
    }));
    return { status: 'corrigida', problemas: first.data.problemas, texto: corrigido };
  } catch (err) {
    if (isAbort(err) || params.signal?.aborted) throw err;
    return duvida;
  }
}
