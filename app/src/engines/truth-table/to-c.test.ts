import { describe, expect, it } from 'vitest';
import { evalAst, generateVariableAssignments } from './evaluator.ts';
import { parseLogicExpression } from './parser.ts';
import { toCExpression } from './to-c.ts';

/** Avalia a expressão C gerada com p, q, r valendo 0/1 (JS tem a mesma semântica para ! && || ==). */
function evalC(expr: string, env: Record<'p' | 'q' | 'r', boolean>): boolean {
  const fn = new Function('p', 'q', 'r', `return Boolean(${expr});`) as (p: number, q: number, r: number) => boolean;
  return fn(Number(env.p), Number(env.q), Number(env.r));
}

describe('toCExpression', () => {
  it('traduz os conectivos', () => {
    expect(toCExpression(parseLogicExpression('¬(p ∧ q)').ast)).toBe('!(p && q)');
    expect(toCExpression(parseLogicExpression('p -> q').ast)).toBe('!p || q');
    expect(toCExpression(parseLogicExpression('~p -> q').ast)).toBe('p || q');
    expect(toCExpression(parseLogicExpression('p <-> q').ast)).toBe('p == q');
  });

  it('a expressão em C tem a mesma tabela-verdade da fórmula', () => {
    for (const formula of ['(p -> q) & (q -> r) -> (p -> r)', '!(p | q) <-> (!p & !q)', 'p & (q | !r) -> r']) {
      const { ast, variables } = parseLogicExpression(formula);
      const expr = toCExpression(ast);
      for (const env of generateVariableAssignments(variables)) {
        expect(evalC(expr, env), `${formula} em ${JSON.stringify(env)}`).toBe(evalAst(ast, env));
      }
    }
  });
});
