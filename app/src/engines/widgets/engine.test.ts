import { describe, expect, it } from 'vitest';
import {
  computeClockStep,
  evaluateModuloClockMission,
  evaluateVennMission,
  evaluateWebFlowMission,
} from './engine.ts';

describe('Widgets SVG/Interativos (helpers puros)', () => {
  it('valida alocação e operação em Diagrama de Venn', () => {
    const mAlloc = {
      id: 'v1',
      titulo: 'Alocar',
      enunciado: 'Posicione',
      modo: 'alocar-elementos' as const,
      elementos: [
        { texto: '1', regiaoCorreta: 'so_A' as const },
        { texto: '3', regiaoCorreta: 'intersecao' as const },
      ],
    };
    expect(evaluateVennMission(mAlloc, { '1': 'so_A', '3': 'so_B' }, []).ok).toBe(false);
    expect(evaluateVennMission(mAlloc, { '1': 'so_A', '3': 'intersecao' }, []).ok).toBe(true);

    const mOp = {
      id: 'v2',
      titulo: 'União',
      enunciado: 'Selecione A U B',
      modo: 'destacar-operacao' as const,
      operacaoAlvo: ['so_A', 'intersecao', 'so_B'] as ('so_A' | 'intersecao' | 'so_B')[],
    };
    expect(evaluateVennMission(mOp, {}, ['intersecao']).ok).toBe(false);
    expect(evaluateVennMission(mOp, {}, ['so_A', 'intersecao', 'so_B']).ok).toBe(true);
  });

  it('calcula ciclos de relógio e valida quociente/resto', () => {
    expect(computeClockStep(10, 5, 12)).toEqual({ total: 15, quociente: 1, resto: 3 });
    const m = {
      id: 'mc1',
      titulo: '10h + 5h',
      enunciado: 'Calcule',
      valorInicial: 10,
      deslocamento: 5,
      base: 12,
      quocienteEsperado: 1,
      restoEsperado: 3,
    };
    expect(evaluateModuloClockMission(m, '1', '5').ok).toBe(false);
    expect(evaluateModuloClockMission(m, '1', '3').ok).toBe(true);
  });

  it('valida interação do WebFlowMiniWidget', () => {
    const m = {
      id: 'wf1',
      titulo: 'HTTP GET',
      enunciado: 'Escolha método de leitura',
      acaoEsperada: 'GET /index.html -> 200 OK',
      explicacao: 'GET busca recursos sem alterar estado.',
    };
    expect(evaluateWebFlowMission(m, 'POST /login -> 404').ok).toBe(false);
    expect(evaluateWebFlowMission(m, 'GET /index.html -> 200 OK').ok).toBe(true);
  });
});
