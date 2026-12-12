import type { IncomingMessage, ServerResponse } from 'node:http';

/**
 * Travas da API local (/api/*). O servidor só roda na máquina do aluno, mas qualquer site
 * aberto no navegador pode tentar disparar requisições para http://localhost. Por isso:
 * - só aceita conexões de loopback (127.0.0.1 / ::1);
 * - só aceita Host = localhost (barra ataques de DNS rebinding);
 * - exige o cabeçalho customizado "x-horizon: 1" (força preflight CORS, que nunca é aprovado);
 * - recusa Origin diferente do próprio app e Sec-Fetch-Site cross-site.
 */

const LOOPBACK_ADDRESSES = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const ALLOWED_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);

export type GuardResult = { ok: true } | { ok: false; status: number; message: string };

export function hostnameFromHostHeader(host: string | undefined): string | null {
  if (!host) return null;
  const value = host.trim().toLowerCase();
  if (value.startsWith('[')) {
    const end = value.indexOf(']');
    return end > 0 ? value.slice(0, end + 1) : null;
  }
  return value.split(':')[0] || null;
}

export interface GuardInput {
  method: string | undefined;
  remoteAddress: string | undefined;
  headers: IncomingMessage['headers'];
}

export function checkLocalRequest({ method, remoteAddress, headers }: GuardInput): GuardResult {
  if (method === 'OPTIONS') {
    return { ok: false, status: 403, message: 'Preflight recusado: a API local só atende o próprio app.' };
  }
  if (!remoteAddress || !LOOPBACK_ADDRESSES.has(remoteAddress)) {
    return { ok: false, status: 403, message: 'A API local só aceita conexões desta máquina.' };
  }
  const hostname = hostnameFromHostHeader(headers.host);
  if (!hostname || !ALLOWED_HOSTNAMES.has(hostname)) {
    return { ok: false, status: 403, message: 'Host não permitido.' };
  }
  if (headers['x-horizon'] !== '1') {
    return { ok: false, status: 403, message: 'Requisição sem o cabeçalho do app.' };
  }
  const origin = headers.origin;
  if (origin && origin !== `http://${headers.host}`) {
    return { ok: false, status: 403, message: 'Origem não permitida.' };
  }
  const site = headers['sec-fetch-site'];
  if (typeof site === 'string' && site !== 'same-origin') {
    return { ok: false, status: 403, message: 'Requisição de outro site recusada.' };
  }
  return { ok: true };
}

export function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.setHeader('x-content-type-options', 'nosniff');
  res.end(payload);
}

export class BodyTooLargeError extends Error {}

export async function readJsonBody(req: IncomingMessage, maxBytes: number): Promise<unknown> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as string);
    total += buf.length;
    if (total > maxBytes) {
      throw new BodyTooLargeError(`Corpo maior que ${Math.round(maxBytes / 1024)} KB.`);
    }
    chunks.push(buf);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  return text.length > 0 ? JSON.parse(text) : {};
}
