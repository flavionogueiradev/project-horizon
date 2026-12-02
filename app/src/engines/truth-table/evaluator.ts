import { LogicAstNode, LogicVar, parseLogicExpression } from './parser.ts';

export type TruthValue = boolean;
export type CellInput = 'V' | 'F' | '?';
export type FormulaClassification = 'tautologia' | 'contradicao' | 'contingencia';

export interface TruthTableRow {
  rowIndex: number;
  env: Record<LogicVar, boolean>;
  valuesByCol: Record<string, boolean>;
  finalValue: boolean;
}

export interface TruthTableModel {
  variables: LogicVar[];
  subformulas: LogicAstNode[];
  editableColumns: LogicAstNode[];
  columns: string[];
  rows: TruthTableRow[];
  classification: FormulaClassification;
}

export interface CellValidationResult {
  totalCells: number;
  correctCells: number;
  allCorrect: boolean;
  cellStatus: Record<string, 'correct' | 'wrong' | 'empty'>;
  hints: string[];
}

export interface CompareResult {
  variables: LogicVar[];
  expressionA: string;
  expressionB: string;
  rows: {
    rowIndex: number;
    env: Record<LogicVar, boolean>;
    valueA: boolean;
    valueB: boolean;
    equal: boolean;
  }[];
  equivalentes: boolean;
  contraexemplos: number[];
}

export function evalAst(node: LogicAstNode, env: Record<LogicVar, boolean>): boolean {
  switch (node.kind) {
    case 'var':
      return env[node.name];
    case 'not':
      return !evalAst(node.operand, env);
    case 'binary': {
      const l = evalAst(node.left, env);
      const r = evalAst(node.right, env);
      switch (node.op) {
        case 'and':
          return l && r;
        case 'or':
          return l || r;
        case 'imp':
          return !l || r;
        case 'iff':
          return l === r;
      }
    }
  }
}

export function generateVariableAssignments(variables: LogicVar[]): Record<LogicVar, boolean>[] {
  const count = 1 << variables.length;
  const rows: Record<LogicVar, boolean>[] = [];

  for (let i = 0; i < count; i++) {
    const env: Record<LogicVar, boolean> = { p: false, q: false, r: false };
    for (let bitIdx = 0; bitIdx < variables.length; bitIdx++) {
      const shift = variables.length - 1 - bitIdx;
      // Ordem padrão: V (true) primeiro, F (false) depois
      env[variables[bitIdx]] = ((i >> shift) & 1) === 0;
    }
    rows.push(env);
  }

  return rows;
}

export function buildTruthTable(expression: string): TruthTableModel {
  const { ast, variables, subformulas } = parseLogicExpression(expression);
  const assignments = generateVariableAssignments(variables);
  // Se a fórmula for atômica (ex.: "p"), mantém 1 coluna editável para o aluno valorar o resultado
  const editableColumns: LogicAstNode[] = subformulas.length > 0 ? subformulas : [ast];
  const columns = [...variables, ...editableColumns.map((s) => s.text)];

  const rows: TruthTableRow[] = assignments.map((env, rowIndex) => {
    const valuesByCol: Record<string, boolean> = {};
    for (const v of variables) {
      valuesByCol[v] = env[v];
    }
    for (const sub of editableColumns) {
      valuesByCol[sub.text] = evalAst(sub, env);
    }
    return {
      rowIndex,
      env,
      valuesByCol,
      finalValue: evalAst(ast, env),
    };
  });

  const trueCount = rows.filter((r) => r.finalValue).length;
  let classification: FormulaClassification = 'contingencia';
  if (trueCount === rows.length) classification = 'tautologia';
  else if (trueCount === 0) classification = 'contradicao';

  return {
    variables,
    subformulas,
    editableColumns,
    columns,
    rows,
    classification,
  };
}

function buildConnectorHint(
  rowIndex: number,
  env: Record<LogicVar, boolean>,
  variables: LogicVar[],
  sub: LogicAstNode,
): string {
  const envText = variables.map((v) => `${v}=${env[v] ? 'V' : 'F'}`).join(', ');
  const prefix = `Linha ${rowIndex + 1} (${envText})`;

  switch (sub.kind) {
    case 'var':
      return `${prefix}: a variável atômica ${sub.name} mantém seu próprio valor (${env[sub.name] ? 'V' : 'F'}).`;
    case 'not': {
      const opVal = evalAst(sub.operand, env);
      return `${prefix}: a negação ¬ inverte ${opVal ? 'V' : 'F'} para ${!opVal ? 'V' : 'F'}.`;
    }
    case 'binary': {
      const l = evalAst(sub.left, env);
      const r = evalAst(sub.right, env);
      switch (sub.op) {
        case 'and':
          return `${prefix}: na conjunção (∧), só dá V quando os dois lados são V.`;
        case 'or':
          return `${prefix}: na disjunção (∨), basta um lado ser V para dar V (só F∨F dá F).`;
        case 'imp':
          if (l && !r) {
            return `${prefix}: em ${sub.text}, promessa quebrada (V → F) resulta em F.`;
          }
          if (!l && !r) {
            return `${prefix}: atenção! Em ${sub.text}, antecedente falso (F → F) resulta em V.`;
          }
          return `${prefix}: no condicional (→), só é falso no caso V → F.`;
        case 'iff':
          return `${prefix}: no bicondicional (↔), dá V quando os dois lados têm o mesmo valor (${l ? 'V' : 'F'} e ${r ? 'V' : 'F'}).`;
      }
    }
  }
}

export function validateBuilderCells(
  model: TruthTableModel,
  userInputs: Record<string, CellInput>,
): CellValidationResult {
  const cellStatus: Record<string, 'correct' | 'wrong' | 'empty'> = {};
  const hints: string[] = [];
  let totalCells = 0;
  let correctCells = 0;
  const colsToCheck = model.editableColumns.length > 0 ? model.editableColumns : model.subformulas;

  for (const row of model.rows) {
    for (const sub of colsToCheck) {
      totalCells++;
      const key = `${row.rowIndex}:${sub.text}`;
      const input = userInputs[key] ?? '?';
      const expected = row.valuesByCol[sub.text] ? 'V' : 'F';

      if (input === '?') {
        cellStatus[key] = 'empty';
      } else if (input === expected) {
        cellStatus[key] = 'correct';
        correctCells++;
      } else {
        cellStatus[key] = 'wrong';
        if (hints.length < 3) {
          hints.push(buildConnectorHint(row.rowIndex, row.env, model.variables, sub));
        }
      }
    }
  }

  const hasEmpty = Object.values(cellStatus).some((s) => s === 'empty');
  if (hasEmpty && hints.length < 3) {
    hints.push('Preencha todas as células marcadas com "?" clicando para alternar entre V e F.');
  }

  return {
    totalCells,
    correctCells,
    allCorrect: totalCells > 0 && correctCells === totalCells,
    cellStatus,
    hints,
  };
}

export function compareExpressions(expressionA: string, expressionB: string): CompareResult {
  const parsedA = parseLogicExpression(expressionA);
  const parsedB = parseLogicExpression(expressionB);

  const canonical: LogicVar[] = ['p', 'q', 'r'];
  const unionSet = new Set<LogicVar>([...parsedA.variables, ...parsedB.variables]);
  const variables = canonical.filter((v) => unionSet.has(v));

  const assignments = generateVariableAssignments(variables);
  const contraexemplos: number[] = [];

  const rows = assignments.map((env, rowIndex) => {
    const valueA = evalAst(parsedA.ast, env);
    const valueB = evalAst(parsedB.ast, env);
    const equal = valueA === valueB;
    if (!equal) contraexemplos.push(rowIndex);
    return { rowIndex, env, valueA, valueB, equal };
  });

  return {
    variables,
    expressionA: parsedA.ast.text,
    expressionB: parsedB.ast.text,
    rows,
    equivalentes: contraexemplos.length === 0,
    contraexemplos,
  };
}
