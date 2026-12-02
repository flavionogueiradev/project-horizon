import { describe, expect, it } from 'vitest';
import type { SprintBoss } from '../../schemas/sprint-boss.schema.ts';
import { evaluateSprintBossSubmission } from './engine.ts';

const mockBoss: SprintBoss = {
  id: 'boss-sprint-1',
  sprint: 1,
  titulo: 'Chefão 1',
  subtitulo: 'Teste misto',
  tempoSugeridoMin: 15,
  notaCorteSeloPct: 75,
  questoes: [
    ...(['base-matematica', 'logica-aplicada', 'algoritmos-1', 'projetos-comunicacao', 'base-matematica', 'logica-aplicada'] as const).map(
      (trilha, idx) => ({
        id: `q-${idx}`,
        microLicao: idx === 0 ? 'M0.1' : idx === 1 ? 'L1.1' : 'A2.1',
        trilha,
        tipo: 'predict-code' as const,
        tempoEstimadoMin: 2,
        titulo: `Q${idx}`,
        enunciado: 'Qual saída?',
        pedirNivelCerteza: true,
        feedbackErroComum: 'Revise o conceito',
        cardRevisaoGerado: { frente: `F${idx}`, verso: `V${idx}` },
        payload: {
          linguagem: 'c' as const,
          codigo: 'printf("1");',
          modoResposta: 'alternativas' as const,
          alternativas: ['1', '0'],
          respostaEsperada: '1',
          explicacaoAcerto: 'Ok',
        },
      }),
    ),
  ],
};

describe('Motor sprint-boss', () => {
  it('conquista selo com >= 75% e agrega diagnóstico por trilha', () => {
    const outcomes = {
      'q-0': { questionId: 'q-0', correct: true },
      'q-1': { questionId: 'q-1', correct: true },
      'q-2': { questionId: 'q-2', correct: true },
      'q-3': { questionId: 'q-3', correct: true },
      'q-4': { questionId: 'q-4', correct: true },
      'q-5': { questionId: 'q-5', correct: false, confidence: 'certeza' as const },
    };

    const res = evaluateSprintBossSubmission(mockBoss, outcomes);
    expect(res.acertos).toBe(5);
    expect(res.notaPct).toBe(83);
    expect(res.seloConquistado).toBe(true);
    expect(res.diagnosticoPorTrilha['logica-aplicada']).toEqual({ acertos: 1, total: 2 });
    expect(res.mistakesToPersist).toHaveLength(1);
    expect(res.mistakesToPersist[0].card.altaPrioridade).toBe(true);
  });

  it('não conquista selo abaixo de 75% e gera inputs FSRS únicos por erro', () => {
    const outcomes = {
      'q-0': { questionId: 'q-0', correct: true },
      'q-1': { questionId: 'q-1', correct: false },
      'q-2': { questionId: 'q-2', correct: false },
      'q-3': { questionId: 'q-3', correct: true },
      'q-4': { questionId: 'q-4', correct: true },
      'q-5': { questionId: 'q-5', correct: false },
    };

    const res = evaluateSprintBossSubmission(mockBoss, outcomes);
    expect(res.notaPct).toBe(50);
    expect(res.seloConquistado).toBe(false);
    expect(res.mistakesToPersist).toHaveLength(3);
    const ids = new Set(res.mistakesToPersist.map((m) => m.card.id));
    expect(ids.size).toBe(3);
  });
});
