import { execFile, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

/**
 * Compila e executa C com o gcc instalado na máquina (MSYS2/MinGW no Windows).
 * Flags parecidas com as de juízes online (C99, -O2, -lm) + avisos -Wall -Wextra.
 */

export interface GccInfo {
  path: string;
  version: string;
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

const IS_WINDOWS = process.platform === 'win32';
const GCC_CANDIDATES = IS_WINDOWS
  ? [
      'gcc',
      'C:\\msys64\\ucrt64\\bin\\gcc.exe',
      'C:\\msys64\\mingw64\\bin\\gcc.exe',
      'C:\\msys64\\clang64\\bin\\gcc.exe',
      'C:\\MinGW\\bin\\gcc.exe',
      'C:\\TDM-GCC-64\\bin\\gcc.exe',
    ]
  : ['gcc', 'cc'];

const MAX_STDOUT = 64 * 1024;
const MAX_STDERR = 16 * 1024;
const COMPILE_TIMEOUT_MS = 30_000;

let gccCache: { info: GccInfo | null; at: number } | null = null;

function execFileText(file: string, args: string[], timeout: number): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(file, args, { timeout, windowsHide: true }, (err, stdout) => {
      if (err) reject(err);
      else resolve(String(stdout));
    });
  });
}

export async function detectGcc(): Promise<GccInfo | null> {
  const now = Date.now();
  // Achou: guarda para sempre. Não achou: tenta de novo depois de 30 s (o aluno pode ter instalado).
  if (gccCache && (gccCache.info || now - gccCache.at < 30_000)) return gccCache.info;
  for (const candidate of GCC_CANDIDATES) {
    try {
      const out = await execFileText(candidate, ['--version'], 10_000);
      const info = { path: candidate, version: out.split(/\r?\n/)[0]?.trim() || 'gcc' };
      gccCache = { info, at: now };
      return info;
    } catch {
      // tenta o próximo
    }
  }
  gccCache = { info: null, at: now };
  return null;
}

function normalizeNewlines(text: string): string {
  return text.replace(/\r\n/g, '\n');
}

function childEnv(gcc: GccInfo): NodeJS.ProcessEnv {
  // Garante que as DLLs do MinGW/MSYS2 sejam encontradas pelo gcc e pelo executável gerado.
  if (!path.isAbsolute(gcc.path)) return process.env;
  const binDir = path.dirname(gcc.path);
  const sep = IS_WINDOWS ? ';' : ':';
  const key = Object.keys(process.env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH';
  return { ...process.env, [key]: `${binDir}${sep}${process.env[key] ?? ''}` };
}

interface SpawnOutcome {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  signal: string | null;
  timedOut: boolean;
  outputLimitExceeded: boolean;
  ms: number;
}

function runProcess(
  file: string,
  args: string[],
  opts: { cwd: string; env: NodeJS.ProcessEnv; stdin?: string; timeoutMs: number },
): Promise<SpawnOutcome> {
  return new Promise((resolve) => {
    const started = performance.now();
    const child = spawn(file, args, { cwd: opts.cwd, env: opts.env, windowsHide: true });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let outputLimitExceeded = false;
    let settled = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, opts.timeoutMs);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      if (stdout.length + chunk.length > MAX_STDOUT) {
        stdout += chunk.slice(0, Math.max(0, MAX_STDOUT - stdout.length));
        outputLimitExceeded = true;
        child.kill('SIGKILL');
      } else {
        stdout += chunk;
      }
    });
    child.stderr.on('data', (chunk: string) => {
      if (stderr.length < MAX_STDERR) stderr += chunk.slice(0, MAX_STDERR - stderr.length);
    });

    const finish = (exitCode: number | null, signal: NodeJS.Signals | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        stdout: normalizeNewlines(stdout),
        stderr: normalizeNewlines(stderr),
        exitCode,
        signal,
        timedOut,
        outputLimitExceeded,
        ms: Math.round(performance.now() - started),
      });
    };

    child.on('error', (err) => {
      stderr += `\n[processo] ${err.message}`;
      finish(null, null);
    });
    child.on('close', (code, signal) => finish(code, signal));

    // EPIPE acontece se o programa termina sem ler toda a entrada: não é erro do aluno.
    child.stdin.on('error', () => undefined);
    child.stdin.end(opts.stdin ?? '');
  });
}

async function removeDirWithRetry(dir: string): Promise<void> {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await fs.rm(dir, { recursive: true, force: true });
      return;
    } catch {
      // No Windows o .exe pode ficar travado alguns ms depois de morto.
      await new Promise((r) => setTimeout(r, 150 * (attempt + 1)));
    }
  }
}

export async function compileAndRun(params: {
  code: string;
  stdins: string[];
  timeLimitMs: number;
}): Promise<CRunResult | { error: string }> {
  const gcc = await detectGcc();
  if (!gcc) {
    return {
      error:
        'gcc não encontrado. Instale o MSYS2 (pacote mingw-w64-ucrt-x86_64-gcc) e coloque C:\\msys64\\ucrt64\\bin no PATH.',
    };
  }

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), `horizon-c-${randomUUID().slice(0, 8)}-`));
  const env = childEnv(gcc);
  const exeName = IS_WINDOWS ? 'main.exe' : 'main';
  try {
    await fs.writeFile(path.join(dir, 'main.c'), params.code, 'utf8');
    const compile = await runProcess(
      gcc.path,
      ['-std=c99', '-O2', '-Wall', '-Wextra', '-fdiagnostics-color=never', 'main.c', '-o', exeName, '-lm'],
      { cwd: dir, env, timeoutMs: COMPILE_TIMEOUT_MS },
    );
    const compileStderr = compile.stderr.trim();
    if (compile.exitCode !== 0 || compile.timedOut) {
      return {
        compile: {
          ok: false,
          stderr: compile.timedOut ? 'A compilação passou de 30 s e foi interrompida.' : compileStderr,
          ms: compile.ms,
        },
        runs: [],
      };
    }

    const runs: RunCaseResult[] = [];
    const exePath = path.join(dir, exeName);
    for (const stdin of params.stdins) {
      runs.push(
        await runProcess(exePath, [], { cwd: dir, env, stdin, timeoutMs: params.timeLimitMs }),
      );
    }
    return { compile: { ok: true, stderr: compileStderr, ms: compile.ms }, runs };
  } finally {
    await removeDirWithRetry(dir);
  }
}
