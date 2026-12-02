import type {
  ModuloClockConfig,
  VennDiagramConfig,
  VennRegion,
  WebFlowMiniConfig,
} from '../../schemas/challenge.schema.ts';

export type VennMission = VennDiagramConfig['missoes'][number];
export type ModuloClockMission = ModuloClockConfig['missoes'][number];
export type WebFlowMission = WebFlowMiniConfig['missoes'][number];

export function evaluateVennMission(
  mission: VennMission,
  allocations: Record<string, VennRegion>,
  selectedRegions: VennRegion[],
): { ok: boolean; feedback: string } {
  if (mission.modo === 'alocar-elementos') {
    const elements = mission.elementos ?? [];
    if (elements.length === 0) {
      return { ok: false, feedback: 'Nenhum elemento definido para esta missão.' };
    }
    const missing = elements.filter((el) => !allocations[el.texto]);
    if (missing.length > 0) {
      return {
        ok: false,
        feedback: `Aloque todos os elementos antes de validar (faltam ${missing.length}).`,
      };
    }
    const wrong = elements.filter((el) => allocations[el.texto] !== el.regiaoCorreta);
    if (wrong.length > 0) {
      return {
        ok: false,
        feedback: `Revise o posicionamento de "${wrong[0].texto}": verifique se pertence só a A, aos dois (A ∩ B), só a B ou a nenhum (Fora).`,
      };
    }
    return {
      ok: true,
      feedback: 'Perfeito! Todos os elementos estão nas regiões exatas do Diagrama de Venn.',
    };
  }

  const expected = new Set(mission.operacaoAlvo ?? []);
  const chosen = new Set(selectedRegions);
  const match =
    expected.size === chosen.size && Array.from(expected).every((r) => chosen.has(r));

  if (!match) {
    return {
      ok: false,
      feedback: 'As regiões destacadas ainda não correspondem à operação pedida.',
    };
  }

  return {
    ok: true,
    feedback: 'Exato! As regiões pintadas representam perfeitamente a operação de conjuntos.',
  };
}

export function computeClockStep(
  valorInicial: number,
  deslocamento: number,
  base: number,
): { total: number; quociente: number; resto: number } {
  const total = valorInicial + deslocamento;
  const quociente = Math.trunc(total / base);
  const resto = ((total % base) + base) % base;
  return { total, quociente, resto };
}

export function evaluateModuloClockMission(
  mission: ModuloClockMission,
  userQuociente: string,
  userResto: string,
): { ok: boolean; feedback: string } {
  const q = Number(userQuociente.trim());
  const r = Number(userResto.trim());
  if (Number.isNaN(q) || Number.isNaN(r) || userQuociente.trim() === '' || userResto.trim() === '') {
    return { ok: false, feedback: 'Preencha o quociente inteiro (/) e o resto (%).' };
  }

  if (q !== mission.quocienteEsperado || r !== mission.restoEsperado) {
    return {
      ok: false,
      feedback: `Revise: dividindo por ${mission.base}, quantas voltas inteiras (/) cabem e quanto sobra (%)?`,
    };
  }

  return {
    ok: true,
    feedback: `Exato! Quociente = ${q} e resto (%) = ${r}.`,
  };
}

export function evaluateWebFlowMission(
  mission: WebFlowMission,
  selectedAction: string,
): { ok: boolean; feedback: string } {
  if (!selectedAction) {
    return { ok: false, feedback: 'Escolha uma ação/opção no simulador antes de validar.' };
  }
  if (selectedAction !== mission.acaoEsperada) {
    return {
      ok: false,
      feedback: 'Essa etapa/ação ainda não atende ao requisito desta missão. Tente outra.',
    };
  }
  return {
    ok: true,
    feedback: mission.explicacao,
  };
}
