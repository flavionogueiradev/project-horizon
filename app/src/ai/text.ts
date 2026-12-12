/**
 * Utilitários puros de texto da IA: leitura do stream (SSE), remoção do "pensamento"
 * (<think>…</think>), extração de JSON e travas determinísticas contra respostas ruins.
 */

/** Quebra o stream SSE em eventos "data:"; aguenta pedaços cortados no meio da linha. */
export function createSseParser(onData: (data: string) => void) {
  let buffer = '';
  const drain = (final: boolean) => {
    let idx = buffer.indexOf('\n');
    while (idx >= 0) {
      const line = buffer.slice(0, idx).replace(/\r$/, '');
      buffer = buffer.slice(idx + 1);
      if (line.startsWith('data:')) onData(line.slice(5).trimStart());
      idx = buffer.indexOf('\n');
    }
    if (final && buffer.startsWith('data:')) {
      onData(buffer.slice(5).trimStart());
      buffer = '';
    }
  };
  return {
    push(chunk: string) {
      buffer += chunk;
      drain(false);
    },
    flush() {
      drain(true);
    },
  };
}

export interface StreamDelta {
  content: string;
  reasoning: string;
  /** Motivo do fim ("stop", "length"…), só no último pedaço. */
  finish: string | null;
}

/** Lê um evento do formato OpenAI (choices[0].delta). Pensamento vem separado em alguns modelos. */
export function extractDelta(json: unknown): StreamDelta {
  const choice = (
    json as {
      choices?: { delta?: Record<string, unknown>; message?: Record<string, unknown>; finish_reason?: unknown }[];
    }
  )?.choices?.[0];
  const delta = choice?.delta ?? choice?.message ?? {};
  const content = typeof delta.content === 'string' ? delta.content : '';
  const reasoning =
    typeof delta.reasoning_content === 'string'
      ? delta.reasoning_content
      : typeof delta.reasoning === 'string'
        ? delta.reasoning
        : '';
  return { content, reasoning, finish: typeof choice?.finish_reason === 'string' ? choice.finish_reason : null };
}

/** Remove blocos <think>…</think>; um <think> sem fechamento esconde tudo depois dele. */
export function stripThinking(text: string): string {
  let out = text.replace(/<think>[\s\S]*?<\/think>/gi, '');
  const open = out.search(/<think>/i);
  if (open >= 0) out = out.slice(0, open);
  // Alguns modelos começam com "</think>" quando o pensamento veio em outro campo.
  out = out.replace(/^\s*<\/think>/i, '');
  return out.trimStart();
}

/** Durante o stream, se o texto acaba num pedaço de "<think" ainda incompleto, esconde esse pedaço. */
export function visibleStreamText(raw: string): string {
  const cleaned = stripThinking(raw);
  return cleaned.replace(/<\/?t(h(i(n(k)?)?)?)?$/i, '');
}

export function isThinkingOpen(raw: string): boolean {
  const opens = (raw.match(/<think>/gi) ?? []).length;
  const closes = (raw.match(/<\/think>/gi) ?? []).length;
  return opens > closes;
}

/** Acha o JSON da resposta (cercado por ```json ou solto no meio do texto). */
export function extractJson(text: string): unknown {
  const clean = stripThinking(text).trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(clean);
  const candidates = [fenced?.[1], clean];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start < 0 || end <= start) continue;
    try {
      return JSON.parse(candidate.slice(start, end + 1));
    } catch {
      // tenta o próximo candidato
    }
  }
  throw new Error('A IA não devolveu um JSON válido.');
}

const EN_WORDS = new Set(['the', 'and', 'is', 'of', 'to', 'you', 'your', 'this', 'that', 'with', 'are', 'it', 'for', 'in', 'be', 'can', 'if']);
const PT_WORDS = new Set(['o', 'a', 'de', 'que', 'e', 'do', 'da', 'em', 'um', 'uma', 'para', 'não', 'com', 'os', 'no', 'na', 'se', 'é', 'você', 'por']);

/** Heurística simples: a resposta saiu em inglês? (modelos às vezes "esquecem" o idioma). */
export function looksEnglish(text: string): boolean {
  const words = stripThinking(text)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .toLowerCase()
    .split(/[^a-zà-ú]+/i)
    .filter(Boolean);
  if (words.length < 15) return false;
  let en = 0;
  let pt = 0;
  for (const w of words) {
    if (EN_WORDS.has(w)) en++;
    if (PT_WORDS.has(w)) pt++;
  }
  return en > pt * 1.5 && en >= 4;
}

const CODE_FENCE = /```[a-zA-Z]*\n([\s\S]*?)```/g;

/**
 * Trava anti-cola: em tarefas de dica, blocos de código grandes ou com main() completo
 * são trocados por um aviso. O objetivo é o aluno escrever o código.
 */
export function redactFullSolutions(text: string, maxLines = 6): { text: string; redacted: boolean } {
  let redacted = false;
  const aviso = '\n> (código escondido de propósito)\n';
  let out = text.replace(CODE_FENCE, (whole, body: string) => {
    const lines = body.trim().split('\n').length;
    if (lines > maxLines || /\bint\s+main\s*\(/.test(body)) {
      redacted = true;
      return aviso;
    }
    return whole;
  });
  // O modelo também tenta passar o programa em `código no meio da frase`.
  out = out.replace(/`([^`\n]+)`/g, (whole, body: string) => {
    const instrucao = /[;{}]/.test(body) && body.trim().length > 3;
    if (/\bint\s+main\s*\([^)]*\)\s*\{./.test(body) || (maxLines === 0 && instrucao)) {
      redacted = true;
      return '(trecho escondido)';
    }
    return whole;
  });
  return { text: out, redacted };
}

/**
 * O aluno pediu o código pronto? Se sim, a resposta do Monitor passa pela trava anti-cola
 * com limite curto (a instrução sozinha não segura: insistindo, o modelo solta em pedaços).
 */
export function asksForFullSolution(question: string): boolean {
  const q = question.toLowerCase();
  const alvo = /(c[oó]digo|programa|\bmain\b|solu[cç][aã]o|resolu[cç][aã]o|exerc[ií]cio|quest[aã]o|trabalho|beecrowd)/;
  const pronto = /(complet[oa]s?|inteir[oa]s?|pront[oa]s?|\btod[oa]\b|copiar|colar|resolvid[oa]s?|de uma vez)/;
  const pedido = /\b(manda|mande|me d[aáê]|passa|passe|faz|fa[cç]a|escreve|escreva|resolve|resolva|gera|gere)\b/;
  const coisa = /\b(o c[oó]digo|a solu[cç][aã]o|a resolu[cç][aã]o|o programa|o main|o exerc[ií]cio|a quest[aã]o|o trabalho|beecrowd)\b/;
  return (alvo.test(q) && pronto.test(q)) || (pedido.test(q) && coisa.test(q));
}

/** O aluno colou código dele na pergunta (aí é dúvida de verdade, não pedido de cola). */
function showsOwnCode(question: string): boolean {
  return /```|\bscanf\s*\(|\bprintf\s*\(|#include|;\s*(\n|$)/.test(question);
}

/**
 * Nível da trava anti-cola, olhando a CONVERSA e não só a mensagem. Sem isso, insistindo
 * três vezes a solução inteira sai em pedaços.
 * - 0: conversa normal.
 * - 1: pediu código pronto agora, ou pediu há pouco: no máximo um trechinho.
 * - 2: insistiu sem mostrar o que escreveu: nenhuma linha de código.
 */
export function antiColaLevel(question: string, previous: string[]): 0 | 1 | 2 {
  const jaPediu = previous.slice(-6).some(asksForFullSolution);
  if (showsOwnCode(question)) return jaPediu ? 1 : 0;
  const puxandoOResto = /(continua|resto|pr[oó]xim|falta|\bmais\b|\bagora\b|outra parte|termina|completa|fecha|manda|mande)/i;
  const pede = asksForFullSolution(question) || (jaPediu && puxandoOResto.test(question));
  if (jaPediu) return pede ? 2 : 1;
  return pede ? 1 : 0;
}

function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
}

export interface SpellingFix {
  de: string;
  para: string;
}

/**
 * Aplica as correções de ortografia sugeridas pelo revisor. Só troca palavra por palavra
 * parecida (nunca muda o sentido) e nunca mexe em código.
 */
export function applySpelling(text: string, fixes: SpellingFix[]): string {
  const word = /^[\p{L}-]{3,}$/u;
  const valid = fixes.filter(
    (f) => word.test(f.de) && word.test(f.para) && f.de !== f.para && editDistance(f.de.toLowerCase(), f.para.toLowerCase()) <= 3,
  );
  if (valid.length === 0) return text;
  return text
    .split(/(```[\s\S]*?(?:```|$)|`[^`\n]*`)/)
    .map((part, i) =>
      i % 2 === 1
        ? part
        : valid.reduce((acc, f) => acc.replace(new RegExp(`(?<![\\p{L}-])${f.de}(?![\\p{L}-])`, 'gu'), f.para), part),
    )
    .join('');
}

/** Numera as linhas do código para a IA citar "linha N" igual ao editor. */
export function numberLines(code: string): string {
  const lines = code.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
  const width = String(lines.length).length;
  return lines.map((l, i) => `${String(i + 1).padStart(width, ' ')}| ${l}`).join('\n');
}
