/** Erros de JavaScript do navegador traduzidos para português simples. */

const RULES: { re: RegExp; explain: (m: RegExpExecArray) => string }[] = [
  {
    re: /Cannot read propert(?:y|ies) of (null|undefined)(?: \(reading '([^']+)'\))?/,
    explain: (m) =>
      m[1] === 'null'
        ? `Você usou ${m[2] ? `.${m[2]} ` : ''}num elemento que não existe (null): o querySelector não achou nada. Confira o seletor (#id, .classe) e se o elemento está no HTML.`
        : `Você usou ${m[2] ? `.${m[2]} ` : ''}em algo que ainda é undefined: variável sem valor, posição que não existe no array ou propriedade digitada errado.`,
  },
  {
    re: /Cannot set propert(?:y|ies) of (null|undefined)/,
    explain: () => 'Tentou mudar algo de um elemento que não existe (null/undefined). Confira o seletor do querySelector.',
  },
  {
    re: /(\S+) is not defined/,
    explain: (m) =>
      `"${m[1]}" não existe com esse nome. Confira maiúsculas/minúsculas e se foi declarado com let, const ou function.`,
  },
  {
    re: /(\S+) is not a function/,
    explain: (m) =>
      `"${m[1]}" foi chamado como função, mas não é uma. Nome digitado errado (ex.: addEventListner) ou método que não existe nesse tipo.`,
  },
  {
    re: /Assignment to constant variable/,
    explain: () => 'Tentou mudar uma const. Se o valor precisa mudar, declare com let.',
  },
  {
    re: /Cannot access '([^']+)' before initialization/,
    explain: (m) => `"${m[1]}" foi usado antes da linha onde é declarado com let/const. Mova a declaração para cima.`,
  },
  {
    re: /Identifier '([^']+)' has already been declared/,
    explain: (m) => `"${m[1]}" foi declarado duas vezes. Use outro nome ou tire o segundo let/const.`,
  },
  {
    re: /missing \) after argument list/,
    explain: () => 'Faltou fechar um parêntese numa chamada de função — ou faltou vírgula entre argumentos.',
  },
  {
    re: /Unexpected end of input/,
    explain: () => 'O código terminou antes da hora: faltou fechar uma chave }, parêntese ) ou aspas.',
  },
  {
    re: /Unexpected token|Unexpected identifier|Unexpected string|Unexpected number|Invalid or unexpected token/,
    explain: () =>
      'Erro de sintaxe: algo fora do lugar nesta linha (vírgula, aspas, parêntese ou chave sobrando/faltando).',
  },
  {
    re: /Maximum call stack size exceeded/,
    explain: () => 'Recursão sem fim: uma função chama a si mesma sem caso de parada.',
  },
  {
    re: /Failed to execute 'querySelector'.*is not a valid selector/,
    explain: () => 'Seletor CSS inválido no querySelector. Ex.: id que começa com número precisa de outro formato.',
  },
];

export function explainJsError(message: string): string | null {
  for (const rule of RULES) {
    const m = rule.re.exec(message);
    if (m) return rule.explain(m);
  }
  return null;
}
