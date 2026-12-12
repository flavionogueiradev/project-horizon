import { execFile } from 'node:child_process';
import type { ServerResponse } from 'node:http';
import { z } from 'zod';
import { sendJson } from './security.ts';

/**
 * Proxy da API da NVIDIA (build.nvidia.com, compatível com OpenAI).
 * A chave fica SÓ aqui no servidor local: o navegador nunca a recebe.
 * Ordem de busca da chave: variável de ambiente NVIDIA_API_KEY → app/.env.local →
 * variável de usuário do Windows (HKCU\Environment), lida na hora para não exigir reiniciar.
 */

const NVIDIA_BASE = 'https://integrate.api.nvidia.com/v1';
const KEY_NAME = 'NVIDIA_API_KEY';
const UPSTREAM_TIMEOUT_MS = 180_000;

export type KeyOrigin = 'ambiente' | 'arquivo' | 'registro';

let registryCache: { value: string | null; at: number } | null = null;

function readWindowsUserEnv(): Promise<string | null> {
  if (process.platform !== 'win32') return Promise.resolve(null);
  const now = Date.now();
  if (registryCache && now - registryCache.at < 20_000) return Promise.resolve(registryCache.value);
  return new Promise((resolve) => {
    execFile(
      'reg',
      ['query', 'HKCU\\Environment', '/v', KEY_NAME],
      { timeout: 5000, windowsHide: true },
      (err, stdout) => {
        const match = err ? null : /NVIDIA_API_KEY\s+REG_(?:EXPAND_)?SZ\s+(\S+)/.exec(String(stdout));
        const value = match ? match[1].trim() : null;
        registryCache = { value, at: Date.now() };
        resolve(value);
      },
    );
  });
}

export async function resolveApiKey(
  keyFromEnvFile: string | undefined,
): Promise<{ key: string; origem: KeyOrigin } | null> {
  const fromProcess = process.env[KEY_NAME]?.trim();
  if (fromProcess) return { key: fromProcess, origem: 'ambiente' };
  const fromFile = keyFromEnvFile?.trim();
  if (fromFile) return { key: fromFile, origem: 'arquivo' };
  const fromRegistry = await readWindowsUserEnv();
  if (fromRegistry) return { key: fromRegistry, origem: 'registro' };
  return null;
}

export function looksLikeNvidiaKey(key: string): boolean {
  return /^nvapi-[A-Za-z0-9_-]{20,}$/.test(key);
}

const ChatBodySchema = z.object({
  model: z
    .string()
    .max(120)
    .regex(/^[A-Za-z0-9._-]+\/[A-Za-z0-9._:-]+$/, 'Identificador de modelo inválido.'),
  messages: z
    .array(
      z.object({
        role: z.enum(['system', 'user', 'assistant']),
        content: z.string().max(60_000),
      }),
    )
    .min(1)
    .max(40),
  temperature: z.number().min(0).max(1.5).optional(),
  top_p: z.number().min(0).max(1).optional(),
  max_tokens: z.number().int().min(1).max(16_384).optional(),
  stream: z.boolean().optional(),
});

function friendlyUpstreamError(status: number, model?: string): string {
  if (status === 401 || status === 403) {
    return 'A NVIDIA recusou a chave (não autorizada). Gere/confira a chave em build.nvidia.com e dê dois cliques em scripts\\ligar-ia.cmd de novo.';
  }
  if (status === 404) return `Modelo não disponível na sua conta NVIDIA: ${model ?? '(desconhecido)'}.`;
  if (status === 422 || status === 400) return 'A NVIDIA recusou o formato do pedido para este modelo.';
  if (status === 429) return 'Limite de requisições da NVIDIA atingido. Espere alguns segundos e tente de novo.';
  if (status >= 500) return 'O serviço da NVIDIA está instável agora. O orquestrador tenta outro modelo.';
  return `Erro ${status} da NVIDIA.`;
}

async function readUpstreamDetail(resp: Response): Promise<string> {
  try {
    const text = (await resp.text()).slice(0, 1500);
    try {
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const detail = parsed.detail ?? parsed.message ?? (parsed.error as { message?: string })?.message ?? parsed.error;
      return typeof detail === 'string' ? detail.slice(0, 500) : text.slice(0, 500);
    } catch {
      return text.slice(0, 500);
    }
  } catch {
    return '';
  }
}

let modelsCache: { ids: string[]; at: number } | null = null;

export async function handleListModels(
  res: ServerResponse,
  keyFromEnvFile: string | undefined,
): Promise<void> {
  const resolved = await resolveApiKey(keyFromEnvFile);
  if (!resolved) {
    sendJson(res, 412, { erro: 'IA não configurada: dê dois cliques em scripts\\ligar-ia.cmd e cole a chave.' });
    return;
  }
  if (modelsCache && Date.now() - modelsCache.at < 10 * 60_000) {
    sendJson(res, 200, { modelos: modelsCache.ids, cache: true });
    return;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const upstream = await fetch(`${NVIDIA_BASE}/models`, {
      headers: { authorization: `Bearer ${resolved.key}`, accept: 'application/json' },
      signal: controller.signal,
    });
    if (!upstream.ok) {
      sendJson(res, upstream.status, {
        erro: friendlyUpstreamError(upstream.status),
        detalhe: await readUpstreamDetail(upstream),
      });
      return;
    }
    const data = (await upstream.json()) as { data?: { id?: unknown }[] };
    const ids = (data.data ?? [])
      .map((m) => (typeof m.id === 'string' ? m.id : null))
      .filter((id): id is string => id !== null)
      .sort();
    modelsCache = { ids, at: Date.now() };
    sendJson(res, 200, { modelos: ids, cache: false });
  } catch (err) {
    sendJson(res, 502, {
      erro: 'Não consegui falar com a NVIDIA (sem internet ou tempo esgotado).',
      detalhe: err instanceof Error ? err.message : String(err),
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function handleChat(
  res: ServerResponse,
  rawBody: unknown,
  keyFromEnvFile: string | undefined,
): Promise<void> {
  const parsed = ChatBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    sendJson(res, 400, { erro: 'Pedido inválido para a IA.', detalhe: parsed.error.issues[0]?.message });
    return;
  }
  const body = parsed.data;
  const totalChars = body.messages.reduce((acc, m) => acc + m.content.length, 0);
  if (totalChars > 160_000) {
    sendJson(res, 413, { erro: 'Conversa grande demais; comece uma nova.' });
    return;
  }
  const resolved = await resolveApiKey(keyFromEnvFile);
  if (!resolved) {
    sendJson(res, 412, { erro: 'IA não configurada: dê dois cliques em scripts\\ligar-ia.cmd e cole a chave.' });
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  // Se o aluno fechar o painel/cancelar, cancela também lá na NVIDIA.
  res.on('close', () => {
    if (!res.writableEnded) controller.abort();
  });

  try {
    const upstream = await fetch(`${NVIDIA_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${resolved.key}`,
        'content-type': 'application/json',
        accept: body.stream ? 'text/event-stream' : 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!upstream.ok || !upstream.body) {
      sendJson(res, upstream.status || 502, {
        erro: friendlyUpstreamError(upstream.status, body.model),
        detalhe: await readUpstreamDetail(upstream),
      });
      return;
    }

    if (!body.stream) {
      const json = await upstream.json();
      sendJson(res, 200, json);
      return;
    }

    res.statusCode = 200;
    res.setHeader('content-type', 'text/event-stream; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    res.setHeader('x-content-type-options', 'nosniff');
    const reader = upstream.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(value);
    }
    res.end();
  } catch (err) {
    if (res.headersSent) {
      res.end();
      return;
    }
    const aborted = controller.signal.aborted;
    sendJson(res, aborted ? 504 : 502, {
      erro: aborted
        ? 'A IA demorou demais para responder (mais de 3 min) e o pedido foi cancelado.'
        : 'Não consegui falar com a NVIDIA (sem internet?).',
      detalhe: err instanceof Error ? err.message : String(err),
    });
  } finally {
    clearTimeout(timer);
  }
}
