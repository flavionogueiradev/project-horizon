import { describe, expect, it } from 'vitest';
import {
  buildTruthTable,
  compareExpressions,
  parseLogicExpression,
  TruthTableSyntaxError,
  validateBuilderCells,
  type CellInput,
} from './index.ts';

describe('Motor truth-table', () => {
  it('respeita precedência estrita: ¬p ∧ q equivale a (¬p) ∧ q', () => {
    const cmp = compareExpressions('¬p ∧ q', '(¬p) ∧ q');
    expect(cmp.equivalentes).toBe(true);
    const notEquiv = compareExpressions('¬p ∧ q', '¬(p ∧ q)');
    expect(notEquiv.equivalentes).toBe(false);
  });

  it('respeita associatividade à direita no condicional p → q → r', () => {
    const cmpRight = compareExpressions('p -> q -> r', 'p -> (q -> r)');
    const cmpLeft = compareExpressions('p -> q -> r', '(p -> q) -> r');
    expect(cmpRight.equivalentes).toBe(true);
    expect(cmpLeft.equivalentes).toBe(false);
  });

  it('avalia F → F como V e V → F como F', () => {
    const table = buildTruthTable('p → q');
    // Linha 0: V, V -> V
    // Linha 1: V, F -> F
    // Linha 2: F, V -> V
    // Linha 3: F, F -> V
    expect(table.rows.map((r) => r.finalValue)).toEqual([true, false, true, true]);
    expect(table.classification).toBe('contingencia');
  });

  it('classifica corretamente tautologia, contradição e contingência', () => {
    expect(buildTruthTable('p ∨ ¬p').classification).toBe('tautologia');
    expect(buildTruthTable('p ∧ ¬p').classification).toBe('contradicao');
    expect(buildTruthTable('(p ∧ q) → p').classification).toBe('tautologia');
    expect(buildTruthTable('p ∧ q').classification).toBe('contingencia');
  });

  it('compara equivalência ¬(p → q) ≡ p ∧ ¬q e detecta contraexemplo em ¬p → ¬q', () => {
    const validNeg = compareExpressions('¬(p → q)', 'p ∧ ¬q');
    expect(validNeg.equivalentes).toBe(true);
    expect(validNeg.contraexemplos).toHaveLength(0);

    const trapNeg = compareExpressions('¬(p → q)', '¬p → ¬q');
    expect(trapNeg.equivalentes).toBe(false);
    expect(trapNeg.contraexemplos.length).toBeGreaterThan(0);
  });

  it('rejeita parênteses desbalanceados e variáveis inválidas', () => {
    expect(() => parseLogicExpression('(p ∧ q')).toThrow(TruthTableSyntaxError);
    expect(() => parseLogicExpression('p ∧ q)')).toThrow(TruthTableSyntaxError);
    expect(() => parseLogicExpression('p ∧ s')).toThrow(TruthTableSyntaxError);
  });

  it('gera micro-dicas contextuais quando uma célula do builder falha', () => {
    const model = buildTruthTable('p → q');
    const inputs: Record<string, CellInput> = {
      '0:p → q': 'V',
      '1:p → q': 'V', // erro: V -> F deveria ser F
      '2:p → q': 'V',
      '3:p → q': 'F', // erro: F -> F deveria ser V
    };
    const res = validateBuilderCells(model, inputs);
    expect(res.allCorrect).toBe(false);
    expect(res.correctCells).toBe(2);
    expect(res.hints.some((h) => h.includes('promessa quebrada'))).toBe(true);
    expect(res.hints.some((h) => h.includes('F → F'))).toBe(true);
  });

  it('suporta expressão atômica no builder sem travar com totalCells === 0', () => {
    const model = buildTruthTable('p');
    expect(model.editableColumns).toHaveLength(1);
    const ok = validateBuilderCells(model, { '0:p': 'V', '1:p': 'F' });
    expect(ok.totalCells).toBe(2);
    expect(ok.allCorrect).toBe(true);
  });
});
