import { describe, expect, it } from 'vitest';
import {
  buildGateTruthTable,
  evaluateGate,
  evaluateLogicCircuitMission,
  usesInputB,
} from './engine.ts';

describe('Motor logic-circuit', () => {
  it('calcula todas as 6 portas lógicas corretamente', () => {
    expect(evaluateGate('AND', true, true)).toBe(true);
    expect(evaluateGate('AND', true, false)).toBe(false);

    expect(evaluateGate('OR', false, false)).toBe(false);
    expect(evaluateGate('OR', false, true)).toBe(true);

    expect(evaluateGate('NOT', true, true)).toBe(false);
    expect(evaluateGate('NOT', false, false)).toBe(true);
    expect(usesInputB('NOT')).toBe(false);

    expect(evaluateGate('XOR', true, true)).toBe(false);
    expect(evaluateGate('XOR', true, false)).toBe(true);

    expect(evaluateGate('IMP', true, false)).toBe(false);
    expect(evaluateGate('IMP', false, false)).toBe(true);

    expect(evaluateGate('BICOND', false, false)).toBe(true);
    expect(evaluateGate('BICOND', true, false)).toBe(false);
  });

  it('gera 2 linhas para NOT e 4 linhas para demais portas', () => {
    expect(buildGateTruthTable('NOT')).toHaveLength(2);
    expect(buildGateTruthTable('XOR')).toHaveLength(4);
    expect(buildGateTruthTable('IMP')).toHaveLength(4);
  });

  it('valida missão com portaFixa e portaAlvo', () => {
    const mFixa = {
      id: 'm1',
      titulo: 'XOR apagado',
      enunciado: 'Com A=1, apague a saída no XOR',
      portaFixa: 'XOR' as const,
      entradaAFixa: true,
      saidaAlvo: false,
      explicacaoSucesso: 'XOR apaga quando entradas são iguais!',
    };
    expect(evaluateLogicCircuitMission(mFixa, 'AND', false, false).ok).toBe(false);
    expect(evaluateLogicCircuitMission(mFixa, 'XOR', true, true).ok).toBe(true);

    const mAlvo = {
      id: 'm2',
      titulo: 'Escolha IMP',
      enunciado: 'Prove V -> F = F',
      portaAlvo: 'IMP' as const,
      entradaAAlvo: true,
      entradaBAlvo: false,
      saidaAlvo: false,
      explicacaoSucesso: 'Promessa quebrada!',
    };
    expect(evaluateLogicCircuitMission(mAlvo, 'XOR', true, false).ok).toBe(false);
    expect(evaluateLogicCircuitMission(mAlvo, 'IMP', true, false).ok).toBe(true);
  });
});
