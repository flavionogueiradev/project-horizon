import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { z } from 'zod';
import { handleChat, handleListModels, looksLikeNvidiaKey, resolveApiKey } from './ai-proxy.ts';
import { compileAndRun, detectGcc } from './c-runner.ts';
import { BodyTooLargeError, checkLocalRequest, readJsonBody, sendJson } from './security.ts';

/**
 * API local do Project Horizon, servida pelo próprio Vite (npm run dev / preview):
 *   GET  /api/saude         → o que está disponível (IA configurada? gcc instalado?)
 *   GET  /api/ia/modelos    → lista de modelos da conta NVIDIA
 *   POST /api/ia/chat       → proxy de chat (com streaming)
 *   POST /api/c/executar    → compila com gcc e roda contra 1..12 entradas
 * No build estático (GitHub Pages) nada disso existe e o app segue 100% offline.
 */

const RunBodySchema = z.object({
  codigo: z.string().min(1).max(100_000),
  // Os testes de carga do Laboratório chegam a ~3 MB (200 mil números + 150 mil consultas).
  entradas: z.array(z.string().max(4_000_000)).min(1).max(12),
  limiteMs: z.number().int().min(200).max(10_000).optional(),
});

interface LocalApiOptions {
  nvidiaKeyFromEnvFile?: string;
}

// Uma compilação por vez: evita várias instâncias do gcc se o botão for clicado em sequência.
let runQueue: Promise<unknown> = Promise.resolve();
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const next = runQueue.then(task, task);
  runQueue = next.catch(() => undefined);
  return next;
}

async function route(
  req: IncomingMessage,
  res: ServerResponse,
  pathname: string,
  opts: LocalApiOptions,
): Promise<void> {
  if (req.method === 'GET' && pathname === '/api/saude') {
    const [key, gcc] = await Promise.all([resolveApiKey(opts.nvidiaKeyFromEnvFile), detectGcc()]);
    sendJson(res, 200, {
      ok: true,
      ia: {
        configurada: key !== null,
        origem: key?.origem ?? null,
        formatoValido: key ? looksLikeNvidiaKey(key.key) : null,
      },
      c: { disponivel: gcc !== null, versao: gcc?.version ?? null },
    });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/ia/modelos') {
    await handleListModels(res, opts.nvidiaKeyFromEnvFile);
    return;
  }

  if (req.method === 'POST' && pathname === '/api/ia/chat') {
    const body = await readJsonBody(req, 400 * 1024);
    await handleChat(res, body, opts.nvidiaKeyFromEnvFile);
    return;
  }

  if (req.method === 'POST' && pathname === '/api/c/executar') {
    const parsed = RunBodySchema.safeParse(await readJsonBody(req, 12 * 1024 * 1024));
    if (!parsed.success) {
      sendJson(res, 400, { erro: 'Pedido inválido.', detalhe: parsed.error.issues[0]?.message });
      return;
    }
    const result = await enqueue(() =>
      compileAndRun({
        code: parsed.data.codigo,
        stdins: parsed.data.entradas,
        timeLimitMs: parsed.data.limiteMs ?? 2000,
      }),
    );
    if ('error' in result) {
      sendJson(res, 503, { erro: result.error });
      return;
    }
    sendJson(res, 200, result);
    return;
  }

  sendJson(res, 404, { erro: 'Rota da API local não encontrada.' });
}

export function horizonLocalApi(opts: LocalApiOptions = {}): Plugin {
  const handler = (req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void) => {
    const url = req.url ?? '';
    if (!url.startsWith('/api/')) {
      next();
      return;
    }
    const guard = checkLocalRequest({
      method: req.method,
      remoteAddress: req.socket.remoteAddress,
      headers: req.headers,
    });
    if (!guard.ok) {
      sendJson(res, guard.status, { erro: guard.message });
      return;
    }
    const pathname = url.split('?')[0];
    route(req, res, pathname, opts).catch((err: unknown) => {
      if (res.headersSent) {
        res.end();
        return;
      }
      if (err instanceof BodyTooLargeError) {
        sendJson(res, 413, { erro: err.message });
      } else if (err instanceof SyntaxError) {
        sendJson(res, 400, { erro: 'JSON inválido no corpo do pedido.' });
      } else {
        sendJson(res, 500, {
          erro: 'Falha interna na API local.',
          detalhe: err instanceof Error ? err.message : String(err),
        });
      }
    });
  };

  return {
    name: 'horizon-local-api',
    configureServer(server) {
      server.middlewares.use(handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler);
    },
  };
}
