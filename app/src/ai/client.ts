import { apiFetch, LocalApiError } from '../lib/local-api.ts';
import { createSseParser, extractDelta, isThinkingOpen, stripThinking, visibleStreamText } from './text.ts';

/**
 * Cliente da IA. Fala só com o servidor local (/api/ia/*), que guarda a chave NVIDIA
 * e repassa o pedido — a chave nunca chega ao navegador.
 */

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

let modelsCache: { at: number; ids: string[] } | null = null;

export async function fetchModels(force = false): Promise<string[]> {
  if (!force && modelsCache && Date.now() - modelsCache.at < 10 * 60_000) return modelsCache.ids;
  const resp = await apiFetch('/api/ia/modelos');
  const data = (await resp.json()) as { modelos?: unknown };
  const ids = Array.isArray(data.modelos) ? data.modelos.filter((m): m is string => typeof m === 'string') : [];
  modelsCache = { at: Date.now(), ids };
  return ids;
}

export interface StreamOptions {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
  /** Desiste se nada chegar neste tempo (fila cheia na NVIDIA): o orquestrador tenta outro modelo. */
  firstByteMs?: number;
  /** Texto visível até agora (sem o "pensamento" do modelo). */
  onText?: (visible: string) => void;
  onThinking?: (thinking: boolean) => void;
  /** true quando a resposta parou por bater no limite de tamanho. */
  onCut?: (cut: boolean) => void;
}

export async function streamChat(opts: StreamOptions): Promise<string> {
  const inner = new AbortController();
  const forward = () => inner.abort();
  if (opts.signal?.aborted) inner.abort();
  opts.signal?.addEventListener('abort', forward, { once: true });
  let tooSlow = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  if (opts.firstByteMs) {
    timer = setTimeout(() => {
      tooSlow = true;
      inner.abort();
    }, opts.firstByteMs);
  }
  try {
    return await readChat(opts, inner.signal, () => clearTimeout(timer));
  } catch (err) {
    if (tooSlow && !opts.signal?.aborted) {
      throw new LocalApiError('Os modelos da NVIDIA estão com fila agora. Tente de novo em instantes.', 504);
    }
    throw err;
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener('abort', forward);
  }
}

async function readChat(opts: StreamOptions, signal: AbortSignal, onFirstByte: () => void): Promise<string> {
  const resp = await apiFetch('/api/ia/chat', {
    method: 'POST',
    signal,
    body: JSON.stringify({
      model: opts.model,
      messages: opts.messages,
      temperature: opts.temperature ?? 0.3,
      max_tokens: opts.maxTokens ?? 1200,
      stream: true,
    }),
  });

  const contentType = resp.headers.get('content-type') ?? '';
  if (!contentType.includes('text/event-stream') || !resp.body) {
    const json = (await resp.json()) as unknown;
    onFirstByte();
    const text = stripThinking(extractDelta(json).content).trim();
    opts.onText?.(text);
    return text;
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let raw = '';
  let thinking = false;
  let finished = false;
  const setThinking = (value: boolean) => {
    if (value !== thinking) {
      thinking = value;
      opts.onThinking?.(value);
    }
  };

  const parser = createSseParser((data) => {
    if (data === '[DONE]') {
      finished = true;
      return;
    }
    let json: unknown;
    try {
      json = JSON.parse(data);
    } catch {
      return; // linha de keep-alive ou lixo: ignora
    }
    const upstreamError = (json as { error?: { message?: string } | string }).error;
    if (upstreamError) {
      const message = typeof upstreamError === 'string' ? upstreamError : (upstreamError.message ?? 'erro');
      throw new LocalApiError(`A NVIDIA interrompeu a resposta: ${message}`, 502);
    }
    const { content, reasoning, finish } = extractDelta(json);
    if (content || reasoning) onFirstByte();
    if (finish) opts.onCut?.(finish === 'length');
    if (reasoning) setThinking(true);
    if (content) {
      raw += content;
      setThinking(isThinkingOpen(raw));
      opts.onText?.(visibleStreamText(raw));
    }
  });

  while (!finished) {
    const { value, done } = await reader.read();
    if (done) break;
    parser.push(decoder.decode(value, { stream: true }));
  }
  parser.push(decoder.decode());
  parser.flush();
  setThinking(false);
  return stripThinking(raw).trim();
}
