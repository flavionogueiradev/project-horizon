import type {
  LogicCircuitMission,
  LogicGateType,
} from '../../schemas/challenge.schema.ts';

export interface GateTruthRow {
  a: boolean;
  b: boolean;
  output: boolean;
}

export function usesInputB(gate: LogicGateType): boolean {
  return gate !== 'NOT';
}

export function evaluateGate(gate: LogicGateType, a: boolean, b: boolean): boolean {
  switch (gate) {
    case 'AND':
      return a && b;
    case 'OR':
      return a || b;
    case 'NOT':
      return !a;
    case 'XOR':
      return a !== b;
    case 'IMP':
      return !a || b;
    case 'BICOND':
      return a === b;
  }
}

export function getGateSymbol(gate: LogicGateType): string {
  switch (gate) {
    case 'AND':
      return 'A ∧ B';
    case 'OR':
      return 'A ∨ B';
    case 'NOT':
      return '¬A';
    case 'XOR':
      return 'A ⊕ B';
    case 'IMP':
      return 'A → B';
    case 'BICOND':
      return 'A ↔ B';
  }
}

export function buildGateTruthTable(gate: LogicGateType): GateTruthRow[] {
  if (!usesInputB(gate)) {
    return [
      { a: true, b: false, output: evaluateGate(gate, true, false) },
      { a: false, b: false, output: evaluateGate(gate, false, false) },
    ];
  }
  return [
    { a: true, b: true, output: evaluateGate(gate, true, true) },
    { a: true, b: false, output: evaluateGate(gate, true, false) },
    { a: false, b: true, output: evaluateGate(gate, false, true) },
    { a: false, b: false, output: evaluateGate(gate, false, false) },
  ];
}

export function evaluateLogicCircuitMission(
  mission: LogicCircuitMission,
  selectedGate: LogicGateType,
  inputA: boolean,
  inputB: boolean,
): {
  ok: boolean;
  output: boolean;
  feedback: string;
} {
  const effectiveGate = mission.portaFixa ?? selectedGate;
  const effectiveA = mission.entradaAFixa ?? inputA;
  const effectiveB = mission.entradaBFixa ?? inputB;
  const output = evaluateGate(effectiveGate, effectiveA, effectiveB);

  if (mission.portaAlvo && effectiveGate !== mission.portaAlvo) {
    return {
      ok: false,
      output,
      feedback: `Esta missão pede especificamente a porta ${mission.portaAlvo}.`,
    };
  }
  if (mission.entradaAAlvo !== undefined && effectiveA !== mission.entradaAAlvo) {
    return {
      ok: false,
      output,
      feedback: `Ajuste a Entrada A para ${mission.entradaAAlvo ? '1 (ON)' : '0 (OFF)'}.`,
    };
  }
  if (
    usesInputB(effectiveGate) &&
    mission.entradaBAlvo !== undefined &&
    effectiveB !== mission.entradaBAlvo
  ) {
    return {
      ok: false,
      output,
      feedback: `Ajuste a Entrada B para ${mission.entradaBAlvo ? '1 (ON)' : '0 (OFF)'}.`,
    };
  }
  if (output !== mission.saidaAlvo) {
    return {
      ok: false,
      output,
      feedback: `A saída atual deu ${output ? '1 (ON)' : '0 (OFF)'}, mas a missão espera ${mission.saidaAlvo ? '1 (ON)' : '0 (OFF)'}.`,
    };
  }

  return {
    ok: true,
    output,
    feedback: mission.explicacaoSucesso,
  };
}
