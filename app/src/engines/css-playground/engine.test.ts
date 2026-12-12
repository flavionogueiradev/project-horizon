import { describe, expect, it } from 'vitest';
import type { CssBoxModelMission } from '../../schemas/challenge.schema.ts';
import {
  computeBoxModelMetrics,
  evaluateBoxModelMission,
  evaluateFlexboxMission,
  generateCleanCssSnippet,
  type FlexboxState,
} from './engine.ts';

describe('Motor css-playground', () => {
  it('detecta estouro em content-box e zera estouro ao mudar para border-box', () => {
    const mission: CssBoxModelMission = {
      id: 'm-box',
      modo: 'box-model',
      titulo: 'Cabem 2 cards?',
      enunciado: 'Evite estouro',
      containerWidthPx: 400,
      cardsCount: 2,
      initial: {
        width: 200,
        padding: 20,
        border: 2,
        margin: 0,
        boxSizing: 'content-box',
      },
      criterioSucesso: {
        semEstouroContainer: true,
        boxSizingExigido: 'border-box',
      },
    };

    const mContent = computeBoxModelMetrics(mission.initial, 400, 2);
    expect(mContent.renderedWidth).toBe(244);
    expect(mContent.totalRowWidth).toBe(488);
    expect(mContent.overflowPx).toBe(88);
    expect(evaluateBoxModelMission(mission.initial, mission).ok).toBe(false);

    const fixed = { ...mission.initial, boxSizing: 'border-box' as const };
    const mBorder = computeBoxModelMetrics(fixed, 400, 2);
    expect(mBorder.renderedWidth).toBe(200);
    expect(mBorder.contentWidth).toBe(156);
    expect(mBorder.overflowPx).toBe(0);
    expect(evaluateBoxModelMission(fixed, mission).ok).toBe(true);
  });

  it('o aviso de erro descreve o efeito, sem dizer o valor que falta', () => {
    const alvo = {
      flexDirection: 'column' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      flexWrap: 'wrap' as const,
    };
    let estado: FlexboxState = {
      flexDirection: 'row',
      justifyContent: 'flex-start',
      alignItems: 'stretch',
      flexWrap: 'nowrap',
      gapPx: 8,
    };
    for (const propriedade of ['flexDirection', 'justifyContent', 'alignItems', 'flexWrap'] as const) {
      const { ok, feedback } = evaluateFlexboxMission(estado, alvo);
      expect(ok).toBe(false);
      expect(feedback).not.toMatch(new RegExp(`(^|[\\s"'(])${alvo[propriedade]}\\b`));
      estado = { ...estado, [propriedade]: alvo[propriedade] };
    }
    expect(evaluateFlexboxMission(estado, alvo).ok).toBe(true);
  });

  it('valida Flexbox e gera snippet CSS limpo', () => {
    const initial = {
      flexDirection: 'row' as const,
      justifyContent: 'flex-start' as const,
      alignItems: 'stretch' as const,
      flexWrap: 'nowrap' as const,
      gapPx: 8,
    };
    const alvo = {
      flexDirection: 'column' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      gapMinPx: 12,
    };

    expect(evaluateFlexboxMission(initial, alvo).ok).toBe(false);

    const solved = {
      ...initial,
      flexDirection: 'column' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      gapPx: 16,
    };
    expect(evaluateFlexboxMission(solved, alvo).ok).toBe(true);

    const css = generateCleanCssSnippet('flexbox', solved);
    expect(css).toContain('display: flex;');
    expect(css).toContain('flex-direction: column;');
    expect(css).toContain('gap: 16px;');

    const withWrap = evaluateFlexboxMission(solved, { ...alvo, flexWrap: 'wrap' });
    expect(withWrap.ok).toBe(false);
    expect(evaluateFlexboxMission({ ...solved, flexWrap: 'wrap' }, { ...alvo, flexWrap: 'wrap' }).ok).toBe(true);
  });

  it('limita renderedWidth em border-box quando padding + border excede width', () => {
    const m = computeBoxModelMetrics(
      {
        width: 80,
        padding: 30,
        border: 15,
        margin: 0,
        boxSizing: 'border-box',
      },
      400,
      1,
    );
    // 2*30 + 2*15 = 90 > 80
    expect(m.renderedWidth).toBe(90);
    expect(m.contentWidth).toBe(0);
  });
});
