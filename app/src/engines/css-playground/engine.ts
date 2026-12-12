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
      feedback:
        c.boxSizingExigido === 'border-box'
          ? 'O padding e a borda estão sendo somados por fora do width. Qual valor de box-sizing faz os dois entrarem na conta?'
          : 'Aqui o width tem que valer só para o conteúdo. Qual valor de box-sizing faz isso?',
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

/** O efeito de cada valor em português comum: serve de pista sem dizer qual valor escolher. */
const EFEITO = {
  flexDirection: {
    row: 'os itens precisam ficar lado a lado',
    column: 'os itens precisam ficar um embaixo do outro',
  },
  justifyContent: {
    'flex-start': 'todos juntos no começo',
    center: 'todos juntos no meio',
    'space-between': 'o primeiro e o último colados nas pontas, com a sobra de espaço entre eles',
    'space-around': 'com espaço dos dois lados de cada item',
  },
  alignItems: {
    stretch: 'esticados de ponta a ponta',
    'flex-start': 'encostados no começo',
    center: 'no meio',
    'flex-end': 'encostados no fim',
  },
  flexWrap: {
    nowrap: 'os itens precisam ficar todos na mesma linha, mesmo apertados',
    wrap: 'quando não couberem, os itens precisam pular para a linha de baixo',
  },
} satisfies { [K in Exclude<keyof FlexboxState, 'gapPx'>]: Record<FlexboxState[K], string> };

export function evaluateFlexboxMission(
  state: FlexboxState,
  alvo: CssFlexboxMission['alvo'],
): {
  ok: boolean;
  feedback: string;
} {
  const emLinha = alvo.flexDirection === 'row';

  if (state.flexDirection !== alvo.flexDirection) {
    return {
      ok: false,
      feedback: `Comece pelo flex-direction: ${EFEITO.flexDirection[alvo.flexDirection]}.`,
    };
  }
  if (state.justifyContent !== alvo.justifyContent) {
    return {
      ok: false,
      feedback: `A direção está certa. Agora o justify-content, que arruma no eixo principal (${emLinha ? 'horizontal' : 'vertical'}): ${EFEITO.justifyContent[alvo.justifyContent]}.`,
    };
  }
  if (state.alignItems !== alvo.alignItems) {
    return {
      ok: false,
      feedback: `Quase lá. Falta o align-items, que arruma no outro eixo (${emLinha ? 'vertical' : 'horizontal'}): ${EFEITO.alignItems[alvo.alignItems]}.`,
    };
  }
  if (alvo.flexWrap && state.flexWrap !== alvo.flexWrap) {
    return {
      ok: false,
      feedback: `Olhe o flex-wrap: ${EFEITO.flexWrap[alvo.flexWrap]}.`,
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
    feedback:
      'Isso, ficou igual ao modelo! Guarde a regra: flex-direction escolhe o eixo principal, justify-content arruma nesse eixo e align-items arruma no outro.',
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
