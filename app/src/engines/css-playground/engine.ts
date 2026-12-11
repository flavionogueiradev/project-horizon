import type {
  CssBoxModelMission,
  CssFlexboxMission,
} from '../../schemas/challenge.schema.ts';

export type BoxModelState = CssBoxModelMission['initial'];
export type FlexboxState = CssFlexboxMission['initial'];

export interface BoxModelMetrics {
  contentWidth: number;
  renderedWidth: number;
  outerFootprint: number;
  totalRowWidth: number;
  overflowPx: number;
}

export function computeBoxModelMetrics(
  state: BoxModelState,
  containerWidthPx: number,
  cardsCount: 1 | 2,
): BoxModelMetrics {
  const isBorderBox = state.boxSizing === 'border-box';
  const paddingAndBorder = 2 * state.padding + 2 * state.border;

  const renderedWidth = isBorderBox
    ? Math.max(state.width, paddingAndBorder)
    : state.width + paddingAndBorder;
  const contentWidth = isBorderBox
    ? Math.max(0, state.width - paddingAndBorder)
    : state.width;
  const outerFootprint = renderedWidth + 2 * state.margin;
  const totalRowWidth = outerFootprint * cardsCount;
  const overflowPx = Math.max(0, totalRowWidth - containerWidthPx);

  return {
    contentWidth,
    renderedWidth,
    outerFootprint,
    totalRowWidth,
    overflowPx,
  };
}

export function evaluateBoxModelMission(
  state: BoxModelState,
  mission: CssBoxModelMission,
): {
  ok: boolean;
  metrics: BoxModelMetrics;
  feedback: string;
} {
  const metrics = computeBoxModelMetrics(
    state,
    mission.containerWidthPx,
    mission.cardsCount,
  );
  const c = mission.criterioSucesso;

  if (c.boxSizingExigido && state.boxSizing !== c.boxSizingExigido) {
    return {
      ok: false,
      metrics,
      feedback: `Altere box-sizing para ${c.boxSizingExigido} para incluir padding e border dentro de width.`,
    };
  }
  if (c.paddingMinPx !== undefined && state.padding < c.paddingMinPx) {
    return {
      ok: false,
      metrics,
      feedback: `Use pelo menos ${c.paddingMinPx}px de padding interno para manter o respiro do card.`,
    };
  }
  if (c.semEstouroContainer && metrics.overflowPx > 0) {
    return {
      ok: false,
      metrics,
      feedback: `Os cards ainda estão estourando o container em ${metrics.overflowPx}px (${metrics.totalRowWidth}px > ${mission.containerWidthPx}px).`,
    };
  }
  if (
    c.larguraRenderizadaExataPx !== undefined &&
    metrics.renderedWidth !== c.larguraRenderizadaExataPx
  ) {
    return {
      ok: false,
      metrics,
      feedback: `Cada caixa renderiza com ${metrics.renderedWidth}px, mas a missão pede ${c.larguraRenderizadaExataPx}px exatos.`,
    };
  }

  return {
    ok: true,
    metrics,
    feedback: `Perfeito! Largura renderizada = ${metrics.renderedWidth}px, ocupação total = ${metrics.totalRowWidth}px sem estouro.`,
  };
}

export function evaluateFlexboxMission(
  state: FlexboxState,
  alvo: CssFlexboxMission['alvo'],
): {
  ok: boolean;
  feedback: string;
} {
  if (state.flexDirection !== alvo.flexDirection) {
    return {
      ok: false,
      feedback: `Ajuste flex-direction para "${alvo.flexDirection}" para alinhar o eixo principal.`,
    };
  }
  if (state.justifyContent !== alvo.justifyContent) {
    return {
      ok: false,
      feedback: `Ajuste justify-content para "${alvo.justifyContent}".`,
    };
  }
  if (state.alignItems !== alvo.alignItems) {
    return {
      ok: false,
      feedback: `Ajuste align-items para "${alvo.alignItems}".`,
    };
  }
  if (alvo.flexWrap && state.flexWrap !== alvo.flexWrap) {
    return {
      ok: false,
      feedback: `Ajuste flex-wrap para "${alvo.flexWrap}".`,
    };
  }
  if (alvo.gapMinPx !== undefined && state.gapPx < alvo.gapMinPx) {
    return {
      ok: false,
      feedback: `Aumente o gap para pelo menos ${alvo.gapMinPx}px.`,
    };
  }

  return {
    ok: true,
    feedback: 'Layout Flexbox alinhado exatamente com o alvo visual!',
  };
}

export function generateCleanCssSnippet(
  modo: 'box-model' | 'flexbox',
  state: BoxModelState | FlexboxState,
): string {
  if (modo === 'box-model') {
    const s = state as BoxModelState;
    return [
      '.card {',
      `  box-sizing: ${s.boxSizing};`,
      `  width: ${s.width}px;`,
      `  padding: ${s.padding}px;`,
      `  border: ${s.border}px solid #323846;`,
      `  margin: ${s.margin}px;`,
      '}',
    ].join('\n');
  }

  const f = state as FlexboxState;
  return [
    '.container {',
    '  display: flex;',
    `  flex-direction: ${f.flexDirection};`,
    `  justify-content: ${f.justifyContent};`,
    `  align-items: ${f.alignItems};`,
    `  flex-wrap: ${f.flexWrap};`,
    `  gap: ${f.gapPx}px;`,
    '}',
  ].join('\n');
}
