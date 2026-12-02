export type LogicVar = 'p' | 'q' | 'r';

export type LogicAstNode =
  | { kind: 'var'; name: LogicVar; text: string }
  | { kind: 'not'; operand: LogicAstNode; text: string }
  | {
      kind: 'binary';
      op: 'and' | 'or' | 'imp' | 'iff';
      left: LogicAstNode;
      right: LogicAstNode;
      text: string;
    };

type TokenType = 'VAR' | 'NOT' | 'AND' | 'OR' | 'IMP' | 'IFF' | 'LPAREN' | 'RPAREN' | 'EOF';

interface Token {
  type: TokenType;
  value: string;
  pos: number;
}

const ALLOWED_VARS = new Set<string>(['p', 'q', 'r']);

export class TruthTableSyntaxError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TruthTableSyntaxError';
  }
}

export function tokenizeLogic(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'LPAREN', value: '(', pos: i });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'RPAREN', value: ')', pos: i });
      i++;
      continue;
    }

    if (ch === '¬' || ch === '!' || ch === '~') {
      tokens.push({ type: 'NOT', value: '¬', pos: i });
      i++;
      continue;
    }

    if (ch === '∧' || ch === '&') {
      tokens.push({ type: 'AND', value: '∧', pos: i });
      i++;
      if (ch === '&' && input[i] === '&') i++;
      continue;
    }

    if (ch === '∨' || ch === '|') {
      tokens.push({ type: 'OR', value: '∨', pos: i });
      i++;
      if (ch === '|' && input[i] === '|') i++;
      continue;
    }

    if (ch === '→') {
      tokens.push({ type: 'IMP', value: '→', pos: i });
      i++;
      continue;
    }

    if (ch === '-' && input[i + 1] === '>') {
      tokens.push({ type: 'IMP', value: '→', pos: i });
      i += 2;
      continue;
    }

    if (ch === '↔') {
      tokens.push({ type: 'IFF', value: '↔', pos: i });
      i++;
      continue;
    }

    if (ch === '<' && input[i + 1] === '-' && input[i + 2] === '>') {
      tokens.push({ type: 'IFF', value: '↔', pos: i });
      i += 3;
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      const start = i;
      while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
        i++;
      }
      const ident = input.slice(start, i).toLowerCase();
      if (!ALLOWED_VARS.has(ident)) {
        throw new TruthTableSyntaxError(
          `Variável "${ident}" inválida. Use apenas até 3 variáveis: p, q ou r.`,
        );
      }
      tokens.push({ type: 'VAR', value: ident, pos: start });
      continue;
    }

    throw new TruthTableSyntaxError(`Símbolo inesperado "${ch}" na posição ${i + 1}.`);
  }

  tokens.push({ type: 'EOF', value: '', pos: input.length });
  return tokens;
}

function formatChild(node: LogicAstNode, parentOp: 'not' | 'and' | 'or' | 'imp' | 'iff'): string {
  if (node.kind === 'var' || node.kind === 'not') {
    return node.text;
  }
  if (parentOp === 'not') {
    return `(${node.text})`;
  }
  // Sempre parentetizar subexpressões binárias compostas para leitura clara nas colunas da tabela
  return `(${node.text})`;
}

/**
 * Parser de descida recursiva com precedência estrita:
 * Parênteses () -> ¬ (unário à direita) -> ∧ -> ∨ -> → (associativo à direita) -> ↔
 */
export function parseLogicExpression(input: string): {
  ast: LogicAstNode;
  variables: LogicVar[];
  subformulas: LogicAstNode[];
} {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new TruthTableSyntaxError('A expressão lógica está vazia.');
  }

  const tokens = tokenizeLogic(trimmed);
  let cursor = 0;

  const peek = (): Token => tokens[cursor];
  const consume = (): Token => {
    const t = tokens[cursor];
    cursor++;
    return t;
  };

  function parseIff(): LogicAstNode {
    let left = parseImp();
    while (peek().type === 'IFF') {
      consume();
      const right = parseImp();
      left = {
        kind: 'binary',
        op: 'iff',
        left,
        right,
        text: `${formatChild(left, 'iff')} ↔ ${formatChild(right, 'iff')}`,
      };
    }
    return left;
  }

  function parseImp(): LogicAstNode {
    const left = parseOr();
    if (peek().type === 'IMP') {
      consume();
      // Associatividade à direita: p -> q -> r == p -> (q -> r)
      const right = parseImp();
      return {
        kind: 'binary',
        op: 'imp',
        left,
        right,
        text: `${formatChild(left, 'imp')} → ${formatChild(right, 'imp')}`,
      };
    }
    return left;
  }

  function parseOr(): LogicAstNode {
    let left = parseAnd();
    while (peek().type === 'OR') {
      consume();
      const right = parseAnd();
      left = {
        kind: 'binary',
        op: 'or',
        left,
        right,
        text: `${formatChild(left, 'or')} ∨ ${formatChild(right, 'or')}`,
      };
    }
    return left;
  }

  function parseAnd(): LogicAstNode {
    let left = parseNot();
    while (peek().type === 'AND') {
      consume();
      const right = parseNot();
      left = {
        kind: 'binary',
        op: 'and',
        left,
        right,
        text: `${formatChild(left, 'and')} ∧ ${formatChild(right, 'and')}`,
      };
    }
    return left;
  }

  function parseNot(): LogicAstNode {
    if (peek().type === 'NOT') {
      consume();
      const operand = parseNot();
      const text =
        operand.kind === 'binary' ? `¬(${operand.text})` : `¬${operand.text}`;
      return { kind: 'not', operand, text };
    }
    return parsePrimary();
  }

  function parsePrimary(): LogicAstNode {
    const token = peek();
    if (token.type === 'VAR') {
      consume();
      return { kind: 'var', name: token.value as LogicVar, text: token.value };
    }
    if (token.type === 'LPAREN') {
      consume();
      const inner = parseIff();
      if (peek().type !== 'RPAREN') {
        throw new TruthTableSyntaxError('Parênteses desbalanceados: falta ")".');
      }
      consume();
      return inner;
    }
    throw new TruthTableSyntaxError(
      token.type === 'EOF'
        ? 'Expressão incompleta no final da fórmula.'
        : `Token inesperado "${token.value}" na posição ${token.pos + 1}.`,
    );
  }

  const ast = parseIff();
  if (peek().type !== 'EOF') {
    const leftover = peek();
    if (leftover.type === 'RPAREN') {
      throw new TruthTableSyntaxError('Parênteses desbalanceados: ")" sem abertura.');
    }
    throw new TruthTableSyntaxError(`Símbolo inesperado "${leftover.value}" após o fim da fórmula.`);
  }

  // Coletar variáveis usadas na ordem canônica p, q, r
  const usedSet = new Set<LogicVar>();
  const subformulas: LogicAstNode[] = [];
  const seenSubformulaTexts = new Set<string>();

  function collect(node: LogicAstNode): void {
    if (node.kind === 'var') {
      usedSet.add(node.name);
      return;
    }
    if (node.kind === 'not') {
      collect(node.operand);
    } else {
      collect(node.left);
      collect(node.right);
    }
    if (!seenSubformulaTexts.has(node.text)) {
      seenSubformulaTexts.add(node.text);
      subformulas.push(node);
    }
  }

  collect(ast);

  const canonicalOrder: LogicVar[] = ['p', 'q', 'r'];
  const variables = canonicalOrder.filter((v) => usedSet.has(v));

  if (variables.length === 0 || variables.length > 3) {
    throw new TruthTableSyntaxError('A fórmula precisa ter entre 1 e 3 variáveis (p, q, r).');
  }

  return { ast, variables, subformulas };
}
