import { describe, expect, it } from 'vitest';
import type { BeecrowdProblem } from '../schemas/beecrowd.schema.ts';
import { buildMultiTrailSurgicalPrompt, buildSurgicalPrompt } from './surgical-prompt.ts';

const problem1018: BeecrowdProblem = {
  id: 1018,
  titulo: 'Cédulas',
  prioridade: 'essencial',
  bloco: 'B',
  microLicaoRef: 'A2.3',
  urlOficial: 'https://judge.beecrowd.com/pt/problems/view/1018',
  conceitoPrincipal: 'Decomposição gulosa com / inteira e %',
  armadilhaClassica: 'Sobrescrever N antes de imprimir',
  resumoEnunciado: 'Leia N e decomponha em notas.',
  dicas3Camadas: {
    camada1IO: 'Leia int N.',
    camada2Armadilha: 'Guarde N antes de dividir.',
    camada3RoteiroLogico: ['Leia N', 'Imprima N', 'Divida em cascata'],
  },
  checklistBordas: ['Imprimiu N na 1a linha?'],
};

describe('Gerador de Prompt Cirúrgico', () => {
  it('monta prompt compacto mantendo pedido sem código pronto e contagem de linhas', () => {
    const res = buildSurgicalPrompt({
      problem: problem1018,
      camadaMaximaAberta: 2,
      trechoCodigo: 'int resto = n;\nprintf("%d\\n", resto / 100);',
      sintoma: 'Wrong Answer (10%)',
      saidaObtida: 'faltou a primeira linha com N',
    });

    expect(res.lineCount).toBe(2);
    expect(res.prompt).toContain('Beecrowd 1018 (Cédulas) em C.');
    expect(res.prompt).toContain('camada 2/3');
    expect(res.prompt).toContain('sem entregar o código pronto');
    expect(res.estimatedTokens).toBeLessThan(220);
  });

  it('monta prompt multi-trilha econômico (<= 180 tokens) para Lógica, Web e Git', () => {
    const res = buildMultiTrailSurgicalPrompt({
      trilha: 'logica',
      referencia: 'L1.5 De Morgan',
      objetivo: 'Negar p -> q sem inverter para ~p -> ~q',
      trecho: '¬(p → q) ≡ ¬p → ¬q',
      duvida: 'Por que a linha p=F, q=V diverge?',
    });

    expect(res.prompt).toContain('Lógica Aplicada');
    expect(res.prompt).toContain('APENAS 1 pista curta');
    expect(res.estimatedTokens).toBeLessThanOrEqual(180);
  });
});
