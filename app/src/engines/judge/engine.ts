/**
 * Juiz local: compara a saída do programa com a esperada, no mesmo espírito dos juízes
 * online (Beecrowd/URI): exato = Aceito; só espaços/quebras diferentes = Erro de Apresentação.
 */

export type Verdict =
  | 'aceito'
  | 'erro-apresentacao'
  | 'resposta-errada'
  | 'tempo-limite'
  | 'erro-execucao'
  | 'saida-excessiva';

export interface RunOutcome {
  stdout: string;
  exitCode: number | null;
  signal: string | null;
  timedOut: boolean;
  outputLimitExceeded: boolean;
}

export interface JudgeResult {
  verdict: Verdict;
  titulo: string;
  explicacao: string;
  /** Linha (1-based) da primeira diferença, quando há. */
  linhaDiferenca?: number;
  esperadoLinha?: string;
  obtidoLinha?: string;
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  aceito: 'Aceito',
  'erro-apresentacao': 'Erro de apresentação',
  'resposta-errada': 'Resposta errada',
  'tempo-limite': 'Tempo limite excedido',
  'erro-execucao': 'Erro de execução',
  'saida-excessiva': 'Saída excessiva',
};

export function normalizeNewlines(text: string): string {
  return text.replace(/\r\n?/g, '\n');
}

/** Remove espaços no fim de cada linha e linhas vazias no fim. */
export function canonicalWhitespace(text: string): string {
  return normalizeNewlines(text)
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/\n+$/g, '');
}

/** Visualiza espaços e quebras: "·" para espaço, "⏎" para fim de linha. */
export function visibleWhitespace(text: string): string {
  return text.replace(/ /g, '·').replace(/\t/g, '→').replace(/\n/g, '⏎\n');
}

// Códigos NTSTATUS que o Windows devolve quando o programa "capota".
const WINDOWS_CRASHES: Record<number, string> = {
  3221225477: 'Acesso inválido à memória (o famoso "segmentation fault"). Causas comuns: índice fora do vetor, scanf sem & ou string sem espaço para o \\0.',
  3221225725: 'Estouro de pilha (stack overflow). Causas comuns: vetor local enorme (declare como global) ou recursão sem caso base.',
  3221225620: 'Divisão inteira por zero. Confira o divisor antes de dividir ou usar %.',
  3221226505: 'Escrita além do fim de um vetor corrompeu a memória (stack buffer overrun).',
  3221226356: 'Memória corrompida (heap corruption): escrita fora de um bloco alocado.',
  3221225501: 'Instrução ilegal executada (o programa saiu do controle).',
};

const POSIX_SIGNALS: Record<string, string> = {
  SIGSEGV: 'Acesso inválido à memória (segmentation fault): índice fora do vetor, scanf sem & ou ponteiro inválido.',
  SIGFPE: 'Erro aritmético: divisão inteira por zero.',
  SIGABRT: 'O programa abortou (abort/assert).',
};

export function describeExit(exitCode: number | null, signal: string | null): string | null {
  if (signal && signal !== 'SIGKILL' && POSIX_SIGNALS[signal]) return POSIX_SIGNALS[signal];
  if (exitCode === null || exitCode === 0) return null;
  if (WINDOWS_CRASHES[exitCode]) return WINDOWS_CRASHES[exitCode];
  if (exitCode === 3) return 'O programa abortou (abort ou assert falhou).';
  if (exitCode > 255) {
    return `O programa terminou de forma anormal (código 0x${exitCode.toString(16).toUpperCase()}).`;
  }
  return `O main terminou com return ${exitCode}. Juízes online consideram erro quando o main não devolve 0.`;
}

export function judgeOutput(run: RunOutcome, expected: string): JudgeResult {
  if (run.timedOut) {
    return {
      verdict: 'tempo-limite',
      titulo: VERDICT_LABEL['tempo-limite'],
      explicacao:
        'O programa não terminou a tempo. Suspeite de laço infinito (condição que nunca fica falsa), de leitura esperando entrada que não existe ou de algoritmo lento demais (laço dentro de laço com n grande).',
    };
  }
  if (run.outputLimitExceeded) {
    return {
      verdict: 'saida-excessiva',
      titulo: VERDICT_LABEL['saida-excessiva'],
      explicacao: 'O programa imprimiu demais (mais de 64 KB). Quase sempre é um printf dentro de um laço infinito.',
    };
  }
  const crash = describeExit(run.exitCode, run.signal);
  if (crash) {
    return { verdict: 'erro-execucao', titulo: VERDICT_LABEL['erro-execucao'], explicacao: crash };
  }

  const got = normalizeNewlines(run.stdout);
  const exp = normalizeNewlines(expected);
  if (got === exp) {
    return { verdict: 'aceito', titulo: VERDICT_LABEL.aceito, explicacao: 'Saída idêntica à esperada.' };
  }

  if (canonicalWhitespace(got) === canonicalWhitespace(exp)) {
    let explicacao = 'O conteúdo está certo, mas os espaços ou as quebras de linha estão diferentes.';
    if (exp.endsWith('\n') && !got.endsWith('\n')) {
      explicacao = 'Faltou a quebra de linha (\\n) no final da saída — o Beecrowd dá "Presentation Error" por isso.';
    } else if (!exp.endsWith('\n') && got.endsWith('\n')) {
      explicacao = 'Há uma quebra de linha a mais no final da saída.';
    } else if (/[ \t]\n|[ \t]$/.test(got)) {
      explicacao = 'Sobrou espaço no fim de alguma linha (ex.: printf("%d ", x) no último número).';
    } else if (/\n\n/.test(got) && !/\n\n/.test(exp)) {
      explicacao = 'Há linha em branco a mais (\\n duplicado).';
    }
    return { verdict: 'erro-apresentacao', titulo: VERDICT_LABEL['erro-apresentacao'], explicacao };
  }

  const gotLines = got.split('\n');
  const expLines = exp.split('\n');
  const max = Math.max(gotLines.length, expLines.length);
  let idx = 0;
  while (idx < max && gotLines[idx] === expLines[idx]) idx++;
  const esperadoLinha = expLines[idx] ?? '(fim da saída)';
  const obtidoLinha = gotLines[idx] ?? '(fim da saída)';

  let dica = 'Compare a linha indicada e refaça o teste de mesa com essa entrada.';
  const numGot = Number(obtidoLinha.trim());
  const numExp = Number(esperadoLinha.trim());
  if (esperadoLinha.trim() !== '' && Number.isFinite(numGot) && Number.isFinite(numExp)) {
    const casasExp = esperadoLinha.trim().split('.')[1]?.length ?? 0;
    const casasGot = obtidoLinha.trim().split('.')[1]?.length ?? 0;
    const INT_MAX = 2147483647;
    if (Number.isInteger(numExp) && Number.isInteger(numGot) && (Math.abs(numExp) > INT_MAX || (numExp > 0 && numGot < 0)) && Math.abs(numGot) <= INT_MAX + 1) {
      dica = 'Cara de estouro de int (overflow): o resultado certo passa de 2.147.483.647 e "deu a volta". Use long long na conta (e %lld no printf/scanf).';
    } else if (casasExp !== casasGot) {
      dica = `Número de casas decimais diferente: esperado ${casasExp}, obtido ${casasGot}. Confira o %.${casasExp}f no printf.`;
    } else if (Math.abs(numGot - numExp) > 0 && Math.abs(numGot - numExp) <= 0.011 && casasExp > 0) {
      dica = 'Diferença mínima na última casa: problema de arredondamento ou de float no lugar de double.';
    }
  } else if (obtidoLinha.toLowerCase() === esperadoLinha.toLowerCase()) {
    dica = 'Só muda maiúscula/minúscula. O juiz compara letra por letra.';
  } else if (obtidoLinha.replace(/\s+/g, '') === esperadoLinha.replace(/\s+/g, '')) {
    dica = 'Os espaços no meio da linha estão diferentes (ex.: "X = 5" vs. "X=5").';
  }

  return {
    verdict: 'resposta-errada',
    titulo: VERDICT_LABEL['resposta-errada'],
    explicacao: dica,
    linhaDiferenca: idx + 1,
    esperadoLinha,
    obtidoLinha,
  };
}
