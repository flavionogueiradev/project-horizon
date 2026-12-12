import { describe, expect, it } from 'vitest';
import { canonicalWhitespace, describeExit, judgeOutput, type RunOutcome } from './engine.ts';

const ok = (stdout: string): RunOutcome => ({
  stdout,
  exitCode: 0,
  signal: null,
  timedOut: false,
  outputLimitExceeded: false,
});

describe('judgeOutput', () => {
  it('aceita saída idêntica (CRLF do Windows conta como \\n)', () => {
    expect(judgeOutput(ok('X = 19\r\n'), 'X = 19\n').verdict).toBe('aceito');
  });

  it('acusa erro de apresentação quando falta o \\n final', () => {
    const r = judgeOutput(ok('X = 19'), 'X = 19\n');
    expect(r.verdict).toBe('erro-apresentacao');
    expect(r.explicacao).toContain('\\n');
  });

  it('acusa erro de apresentação com espaço sobrando no fim', () => {
    expect(judgeOutput(ok('1 2 3 \n'), '1 2 3\n').verdict).toBe('erro-apresentacao');
  });

  it('aponta a primeira linha diferente na resposta errada', () => {
    const r = judgeOutput(ok('A\nB\nC\n'), 'A\nX\nC\n');
    expect(r.verdict).toBe('resposta-errada');
    expect(r.linhaDiferenca).toBe(2);
    expect(r.esperadoLinha).toBe('X');
    expect(r.obtidoLinha).toBe('B');
  });

  it('reconhece estouro de int', () => {
    const r = judgeOutput(ok('-2147450880\n'), '2147516416\n');
    expect(r.verdict).toBe('resposta-errada');
    expect(r.explicacao).toContain('long long');
    expect(judgeOutput(ok('705082704\n'), '5000050000\n').explicacao).toContain('overflow');
  });

  it('detecta casas decimais diferentes', () => {
    const r = judgeOutput(ok('A=12.566\n'.replace('A=', '')), '12.5664\n');
    expect(r.verdict).toBe('resposta-errada');
    expect(r.explicacao).toContain('casas decimais');
  });

  it('prioriza tempo limite e erro de execução', () => {
    expect(judgeOutput({ ...ok(''), timedOut: true }, 'x').verdict).toBe('tempo-limite');
    expect(judgeOutput({ ...ok(''), exitCode: 3221225477 }, 'x').verdict).toBe('erro-execucao');
  });
});

describe('describeExit', () => {
  it('traduz códigos do Windows e return diferente de 0', () => {
    expect(describeExit(3221225477, null)).toContain('segmentation fault');
    expect(describeExit(3221225725, null)).toContain('pilha');
    expect(describeExit(1, null)).toContain('return 1');
    expect(describeExit(0, null)).toBeNull();
  });
});

describe('canonicalWhitespace', () => {
  it('ignora espaços finais e linhas vazias no fim', () => {
    expect(canonicalWhitespace('a  \nb\t\n\n\n')).toBe('a\nb');
  });
});
