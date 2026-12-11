import { describe, expect, it } from 'vitest';
import type { CDryRunMission } from '../../schemas/challenge.schema.ts';
import {
  canAdvanceDryRun,
  computeStdoutAtStep,
  createInitialDryRunState,
  resolveCurrentCheckpoint,
  stepNextDryRun,
  stepPrevDryRun,
  validateDryRunCheckpoint,
} from './engine.ts';

const mockMission: CDryRunMission = {
  id: 'm-test',
  titulo: 'Teste Dry Run',
  enunciado: 'Acompanhe a execução',
  codigo: 'int a = 7, b = 2;\nint q = a / b;\nprintf("%d\\n", q);',
  passos: [
    {
      linha: 1,
      explicacao: 'Declara a=7 e b=2',
      variaveis: {
        a: { tipo: 'int', valor: '7', alterada: true },
        b: { tipo: 'int', valor: '2', alterada: true },
      },
    },
    {
      linha: 2,
      explicacao: 'Divisão inteira',
      variaveis: {
        a: { tipo: 'int', valor: '7' },
        b: { tipo: 'int', valor: '2' },
        q: { tipo: 'int', valor: '3', alterada: true },
      },
      checkpoint: {
        variavelAlvo: 'q',
        pergunta: 'Qual valor vai para q?',
        valorEsperado: '3',
        dicaErro: 'Em C, int / int trunca a parte decimal.',
      },
    },
    {
      linha: 3,
      explicacao: 'Imprime q',
      variaveis: {
        a: { tipo: 'int', valor: '7' },
        b: { tipo: 'int', valor: '2' },
        q: { tipo: 'int', valor: '3' },
      },
      stdoutAdicional: '3',
    },
  ],
};

describe('Motor c-dry-run', () => {
  it('bloqueia avanço enquanto checkpoint estiver pendente e libera após acerto', () => {
    let state = createInitialDryRunState();
    expect(canAdvanceDryRun(mockMission, state)).toBe(true);

    state = stepNextDryRun(mockMission, state);
    expect(state.stepIndex).toBe(1);
    expect(canAdvanceDryRun(mockMission, state)).toBe(false);

    const wrong = validateDryRunCheckpoint(mockMission.passos[1], '3.5');
    expect(wrong.ok).toBe(false);

    const ok = validateDryRunCheckpoint(mockMission.passos[1], '  3  ');
    expect(ok.ok).toBe(true);

    state = resolveCurrentCheckpoint(state);
    expect(canAdvanceDryRun(mockMission, state)).toBe(true);

    state = stepNextDryRun(mockMission, state);
    expect(state.stepIndex).toBe(2);
    expect(computeStdoutAtStep(mockMission, state.stepIndex)).toEqual(['3']);
  });

  it('mantém stdout consistente ao voltar e reiniciar passos', () => {
    let state = createInitialDryRunState();
    state = stepNextDryRun(mockMission, state);
    state = resolveCurrentCheckpoint(state);
    state = stepNextDryRun(mockMission, state);
    expect(computeStdoutAtStep(mockMission, state.stepIndex)).toEqual(['3']);

    state = stepPrevDryRun(state);
    expect(computeStdoutAtStep(mockMission, state.stepIndex)).toEqual([]);

    const reset = createInitialDryRunState();
    expect(computeStdoutAtStep(mockMission, reset.stepIndex)).toEqual([]);
  });

  it('aceita equivalência numérica com vírgula ou casas decimais e rejeita divergentes', () => {
    const floatStep = {
      linha: 4,
      explicacao: 'Calcula área',
      variaveis: { area: { tipo: 'double' as const, valor: '12.56636' } },
      checkpoint: {
        variavelAlvo: 'area',
        pergunta: 'Qual valor?',
        valorEsperado: '12.56636',
        dicaErro: 'Use pi * r * r',
      },
    };
    expect(validateDryRunCheckpoint(floatStep, '12,56636').ok).toBe(true);
    expect(validateDryRunCheckpoint(floatStep, '12.57').ok).toBe(false);

    const trailingZeroStep = {
      ...floatStep,
      checkpoint: {
        variavelAlvo: 'media',
        pergunta: 'Qual média?',
        valorEsperado: '46.5',
        dicaErro: 'Calcule a média.',
      },
    };
    expect(validateDryRunCheckpoint(trailingZeroStep, '46.50').ok).toBe(true);
    expect(validateDryRunCheckpoint(trailingZeroStep, '46,5').ok).toBe(true);
    expect(validateDryRunCheckpoint(trailingZeroStep, '46.6').ok).toBe(false);
  });
});
