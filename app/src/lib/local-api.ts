/**
 * Cliente da API local (servida pelo Vite em npm run dev / start-guide.ps1).
 * No site estático (sem servidor) as chamadas falham com graça e o app segue offline.
 */

export interface LocalHealth {
  ok: boolean;
  ia: { configurada: boolean; origem: 'ambiente' | 'arquivo' | 'registro' | null; formatoValido: boolean | null };
  c: { disponivel: boolean; versao: string | null };
}

export interface RunCaseResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  signal: string | null;
  timedOut: boolean;
  outputLimitExceeded: boolean;
  ms: number;
}

export interface CRunResult {
  compile: { ok: boolean; stderr: string; ms: number };
  runs: RunCaseResult[];
}

export class LocalApiError extends Error {
  status: number;
  detalhe?: string;
  constructor(message: string, status: number, detalhe?: string) {
    super(message);
    this.status = status;
    this.detalhe = detalhe;
  }
}

const HEADERS = { 'x-horizon': '1' } as const;

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('x-horizon', HEADERS['x-horizon']);
  if (init.body && !headers.has('content-type')) headers.set('content-type', 'application/json');
  let resp: Response;
  try {
    resp = await fetch(path, { ...init, headers });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new LocalApiError(
      'Servidor local fora do ar. Abra o app pelo scripts\\start-guide.ps1 (ou npm run dev).',
      0,
    );
  }
  if (!resp.ok) {
    let erro = `Erro ${resp.status} na API local.`;
    let detalhe: string | undefined;
    try {
      const data = (await resp.json()) as { erro?: string; detalhe?: string };
      if (data.erro) erro = data.erro;
      detalhe = data.detalhe;
    } catch {
      // resposta sem JSON (ex.: site estático devolvendo index.html)
      if (resp.status === 404) erro = 'API local indisponível neste modo (site estático).';
    }
    throw new LocalApiError(erro, resp.status, detalhe);
  }
  return resp;
}

let healthCache: { at: number; value: LocalHealth | null } | null = null;

/** Saúde da API local; null quando não há servidor (site estático). Cache de 15 s. */
export async function getLocalHealth(force = false): Promise<LocalHealth | null> {
  if (!force && healthCache && Date.now() - healthCache.at < 15_000) return healthCache.value;
  let value: LocalHealth | null = null;
  try {
    const resp = await apiFetch('/api/saude');
    const ct = resp.headers.get('content-type') ?? '';
    value = ct.includes('application/json') ? ((await resp.json()) as LocalHealth) : null;
  } catch {
    value = null;
  }
  healthCache = { at: Date.now(), value };
  return value;
}

export async function runCProgram(
  codigo: string,
  entradas: string[],
  limiteMs = 2000,
): Promise<CRunResult> {
  const resp = await apiFetch('/api/c/executar', {
    method: 'POST',
    body: JSON.stringify({ codigo, entradas: entradas.length > 0 ? entradas : [''], limiteMs }),
  });
  return (await resp.json()) as CRunResult;
}
