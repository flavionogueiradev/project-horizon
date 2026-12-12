/**
 * Leitor puro do Markdown que a IA escreve: parágrafos, títulos, listas (com subitens),
 * tabelas (tabela-verdade!), citações e blocos de código. Sem HTML cru, e tolerante a texto
 * chegando aos pedaços (bloco de código ou tabela ainda pela metade).
 */

export interface MdItem {
  text: string;
  sub: string[];
}

export type MdBlock =
  | { kind: 'code'; lang: string; code: string }
  | { kind: 'heading'; text: string }
  | { kind: 'paragraph'; lines: string[] }
  | { kind: 'quote'; lines: string[] }
  | { kind: 'list'; ordered: boolean; start: number; items: MdItem[] }
  | { kind: 'table'; head: string[]; rows: string[][] };

const FENCE = /^\s*```\s*([a-zA-Z0-9+#-]*)/;
const LIST_ITEM = /^(\s*)(?:([-*•])|(\d{1,3})[.)])\s+(.*)$/;
const HEADING = /^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/;
const RULE = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;
const TABLE_ROW = /^\s*\|.*\|?\s*$/;
const TABLE_SEPARATOR = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/;

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

function dedent(lines: string[]): string {
  const widths = lines.filter((l) => l.trim()).map((l) => /^\s*/.exec(l)![0].length);
  const cut = widths.length > 0 ? Math.min(...widths) : 0;
  return lines.map((l) => l.slice(cut)).join('\n').replace(/\s+$/, '');
}

export function parseMarkdown(source: string): MdBlock[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: MdBlock[] = [];
  let paragraph: string[] = [];
  let listIndent = 0;

  const flush = () => {
    if (paragraph.length > 0) blocks.push({ kind: 'paragraph', lines: paragraph });
    paragraph = [];
  };
  const currentList = () => {
    const last = blocks[blocks.length - 1];
    return last?.kind === 'list' ? last : null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    const fence = FENCE.exec(line);
    if (fence) {
      flush();
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) body.push(lines[i++]);
      blocks.push({ kind: 'code', lang: fence[1].toLowerCase(), code: dedent(body) });
      continue;
    }

    if (!line.trim()) {
      flush();
      continue;
    }
    if (RULE.test(line)) {
      flush();
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      flush();
      blocks.push({ kind: 'heading', text: heading[1] });
      continue;
    }

    // Tabela só conta se houver a linha separadora (ou se ela ainda está chegando no stream).
    const next = lines[i + 1];
    if (TABLE_ROW.test(line) && (next === undefined || next === '' || TABLE_SEPARATOR.test(next)) && splitRow(line).length > 1) {
      flush();
      const rows: string[][] = [];
      let j = i + 1;
      if (j < lines.length && TABLE_SEPARATOR.test(lines[j])) j++;
      while (j < lines.length && TABLE_ROW.test(lines[j])) rows.push(splitRow(lines[j++]));
      blocks.push({ kind: 'table', head: splitRow(line), rows });
      i = j - 1;
      continue;
    }

    const item = LIST_ITEM.exec(line);
    if (item) {
      const indent = item[1].length;
      const ordered = item[3] !== undefined;
      const list = paragraph.length === 0 ? currentList() : null;
      if (list && indent >= listIndent + 2 && list.items.length > 0) {
        list.items[list.items.length - 1].sub.push(item[4]);
        continue;
      }
      flush();
      if (list && list.ordered === ordered) {
        list.items.push({ text: item[4], sub: [] });
      } else {
        blocks.push({ kind: 'list', ordered, start: ordered ? Number(item[3]) : 1, items: [{ text: item[4], sub: [] }] });
        listIndent = indent;
      }
      continue;
    }

    // Linha recuada logo depois de um item: é a continuação dele.
    const list = paragraph.length === 0 ? currentList() : null;
    if (list && /^\s{2,}\S/.test(line)) {
      const last = list.items[list.items.length - 1];
      if (last.sub.length > 0) last.sub[last.sub.length - 1] += ` ${line.trim()}`;
      else last.text += ` ${line.trim()}`;
      continue;
    }

    const quote = /^\s*>\s?(.*)$/.exec(line);
    if (quote) {
      flush();
      const last = blocks[blocks.length - 1];
      if (last?.kind === 'quote') last.lines.push(quote[1]);
      else blocks.push({ kind: 'quote', lines: [quote[1]] });
      continue;
    }

    paragraph.push(line.trim());
  }
  flush();
  return blocks;
}

const LATEX_WORDS: Record<string, string> = {
  land: '∧', wedge: '∧', lor: '∨', vee: '∨', neg: '¬', lnot: '¬', sim: '~',
  to: '→', rightarrow: '→', implies: '→', Rightarrow: '⇒', leftrightarrow: '↔', iff: '↔', Leftrightarrow: '⇔',
  equiv: '≡', forall: '∀', exists: '∃', in: '∈', notin: '∉', subseteq: '⊆', subset: '⊂', supseteq: '⊇',
  cup: '∪', cap: '∩', setminus: '−', emptyset: '∅', varnothing: '∅',
  times: '×', cdot: '·', div: '÷', pm: '±', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈',
  infty: '∞', dots: '…', ldots: '…', cdots: '…', pi: 'π', sum: 'Σ', log: 'log', bmod: 'mod', mod: 'mod',
  lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉', quad: ' ', qquad: ' ', left: '', right: '',
};
/** Estes grudam no que vem depois (¬p, ∀x); os outros mantêm o espaço (p ∧ q). */
const PREFIX_WORDS = new Set(['neg', 'lnot', 'forall', 'exists', 'lfloor', 'lceil', 'left', 'right']);
const SUPERSCRIPT: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', n: 'ⁿ' };

/** Parênteses só quando a fração tem soma solta: (a + b)/2, mas n(n+1)/2. */
function fractionPart(raw: string): string {
  const text = raw.trim();
  let depth = 0;
  for (const c of text) {
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (depth === 0 && /[+\-−]/.test(c)) return `(${text})`;
  }
  return text;
}

function replaceWord(whole: string, word: string, space: string): string {
  const symbol = LATEX_WORDS[word];
  if (symbol === undefined) return whole;
  return PREFIX_WORDS.has(word) ? symbol : symbol + space;
}

function latexToText(math: string): string {
  let out = math;
  for (let i = 0; i < 3; i++) {
    out = out
      .replace(/\\(?:text|textbf|textit|mathrm|mathbf|mathit|texttt|operatorname)\s*\{([^{}]*)\}/g, '$1')
      .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (_, a: string, b: string) => `${fractionPart(a)}/${fractionPart(b)}`)
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, (_, a: string) => (/^\w+$/.test(a.trim()) ? `√${a.trim()}` : `√(${a.trim()})`));
  }
  return out
    .replace(/\^\{?([0-9n]+)\}?/g, (whole, exp: string) => [...exp].map((c) => SUPERSCRIPT[c] ?? c).join('') || whole)
    .replace(/\\([a-zA-Z]+)(\s?)/g, replaceWord)
    .replace(/\\([{}%_&#$])/g, '$1')
    .replace(/\\[,;:! ]/g, ' ');
}

/** Troca LaTeX por símbolos de verdade (fora de código). "R$ 10,00" não é fórmula e fica como está. */
export function cleanLatex(text: string): string {
  if (!/\\[a-zA-Z([]|\$/.test(text)) return text;
  return text
    .split(/(```[\s\S]*?(?:```|$)|`[^`\n]*`)/)
    .map((part, i) => {
      if (i % 2 === 1) return part;
      return part
        .replace(/\\\[([\s\S]+?)\\\]/g, (_, m: string) => latexToText(m.trim()))
        .replace(/\\\(([\s\S]+?)\\\)/g, (_, m: string) => latexToText(m.trim()))
        .replace(/\$\$([\s\S]+?)\$\$/g, (_, m: string) => latexToText(m.trim()))
        .replace(/(?<![A-Za-z0-9])\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)/g, (_, m: string) => latexToText(m))
        .replace(/\\(land|lor|neg|lnot|to|rightarrow|leftrightarrow|equiv|times|leq?|geq?|neq?|in|notin|subseteq|cup|cap|forall|exists)\b( ?)/g, replaceWord);
    })
    .join('');
}
