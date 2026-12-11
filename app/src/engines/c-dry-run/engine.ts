import type { CDryRunMission, DryRunStep } from '../../schemas/challenge.schema.ts';

export interface DryRunState {
  stepIndex: number;
  checkpointResolvedSteps: Record<number, boolean>;
}

export function createInitialDryRunState(): DryRunState {
  return {
    stepIndex: 0,
    checkpointResolvedSteps: {},
  };
}

export function getCurrentDryRunStep(mission: CDryRunMission, state: DryRunState): DryRunStep {
  const clamped = Math.max(0, Math.min(state.stepIndex, mission.passos.length - 1));
  return mission.passos[clamped];
}

export function computeStdoutAtStep(mission: CDryRunMission, stepIndex: number): string[] {
  const limit = Math.max(0, Math.min(stepIndex, mission.passos.length - 1));
  const lines: string[] = [];
  for (let i = 0; i <= limit; i++) {
    const out = mission.passos[i].stdoutAdicional;
    if (out !== undefined && out.length > 0) {
      lines.push(out);
    }
  }
  return lines;
}

export function isCheckpointPending(mission: CDryRunMission, state: DryRunState): boolean {
  const step = getCurrentDryRunStep(mission, state);
  if (!step.checkpoint) return false;
  return !state.checkpointResolvedSteps[state.stepIndex];
}

export function canAdvanceDryRun(mission: CDryRunMission, state: DryRunState): boolean {
  if (state.stepIndex >= mission.passos.length - 1) return false;
  return !isCheckpointPending(mission, state);
}

export function validateDryRunCheckpoint(
  step: DryRunStep,
  userInput: string,
): { ok: boolean; feedback: string } {
  if (!step.checkpoint) {
    return { ok: true, feedback: 'Nenhum checkpoint neste passo.' };
  }

  const normalizedUser = userInput.trim();
  const normalizedExpected = step.checkpoint.valorEsperado.trim();

  if (normalizedUser.length === 0) {
    return { ok: false, feedback: 'Digite sua previsão antes de confirmar.' };
  }

  const numericPattern = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;
  let isMatch = normalizedUser === normalizedExpected;
  if (!isMatch && numericPattern.test(normalizedUser) && numericPattern.test(normalizedExpected)) {
    const userNum = Number(normalizedUser.replace(',', '.'));
    const expectedNum = Number(normalizedExpected.replace(',', '.'));
    if (Number.isFinite(userNum) && Number.isFinite(expectedNum)) {
      isMatch = Math.abs(userNum - expectedNum) <= 1e-9;
    }
  }

  if (isMatch) {
    return {
      ok: true,
      feedback: `Exato! ${step.checkpoint.variavelAlvo} vale ${normalizedExpected} neste ponto.`,
    };
  }

  return {
    ok: false,
    feedback: step.checkpoint.dicaErro,
  };
}

export function stepNextDryRun(mission: CDryRunMission, state: DryRunState): DryRunState {
  if (!canAdvanceDryRun(mission, state)) return state;
  return {
    ...state,
    stepIndex: state.stepIndex + 1,
  };
}

export function stepPrevDryRun(state: DryRunState): DryRunState {
  if (state.stepIndex <= 0) return state;
  return {
    ...state,
    stepIndex: state.stepIndex - 1,
  };
}

export function resolveCurrentCheckpoint(state: DryRunState): DryRunState {
  return {
    ...state,
    checkpointResolvedSteps: {
      ...state.checkpointResolvedSteps,
      [state.stepIndex]: true,
    },
  };
}
