import type { LogicAstNode } from './parser.ts';

/**
 * Traduz uma fórmula da Lógica para uma expressão em C (variáveis valendo 0 ou 1).
 * É a ponte entre as duas disciplinas: ¬ → !, ∧ → &&, ∨ → ||, p → q vira !p || q, ↔ vira ==.
 */
export function toCExpression(node: LogicAstNode): string {
  const wrap = (n: LogicAstNode) => (n.kind === 'binary' ? `(${toCExpression(n)})` : toCExpression(n));
  switch (node.kind) {
    case 'var':
      return node.name;
    case 'not':
      return `!${wrap(node.operand)}`;
    case 'binary':
      switch (node.op) {
        case 'and':
          return `${wrap(node.left)} && ${wrap(node.right)}`;
        case 'or':
          return `${wrap(node.left)} || ${wrap(node.right)}`;
        case 'imp': {
          // ¬A ∨ B; se A já é uma negação, ¬¬A = A.
          const antecedente = node.left.kind === 'not' ? wrap(node.left.operand) : `!${wrap(node.left)}`;
          return `${antecedente} || ${wrap(node.right)}`;
        }
        case 'iff':
          return `${wrap(node.left)} == ${wrap(node.right)}`;
      }
  }
}
