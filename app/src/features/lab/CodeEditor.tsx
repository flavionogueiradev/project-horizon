import { Highlight } from 'prism-react-renderer';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ACCESSIBLE_DARK_THEME } from '../../components/didactic/CodeBlock.tsx';

/**
 * Editor leve: <textarea> transparente por cima do código colorido pelo Prism.
 * Mantém o Ctrl+Z nativo (edições via execCommand), Tab/Shift+Tab, auto-indentação
 * e Ctrl+Enter para rodar. Esc e depois Tab sai do editor (acessibilidade).
 */

export type EditorLanguage = 'c' | 'html' | 'css' | 'js';

const PRISM_LANG: Record<EditorLanguage, string> = {
  c: 'c',
  html: 'markup',
  css: 'css',
  js: 'javascript',
};

const LINE_HEIGHT = 22;
const PAD_Y = 12;
const PAD_X = 12;
const INDENT = '    ';
const VOID_TAGS = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;

export interface EditorMark {
  linha: number;
  tipo: 'erro' | 'aviso';
}

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: EditorLanguage;
  ariaLabel: string;
  onRun?: () => void;
  minLines?: number;
  maxLines?: number;
  marks?: EditorMark[];
  /** Muda o nonce para rolar até a linha e piscá-la (ex.: clique num erro do gcc). */
  focusLine?: { linha: number; nonce: number } | null;
}

function insertText(ta: HTMLTextAreaElement, text: string, fallback: (next: string, caret: number) => void) {
  // execCommand preserva o histórico nativo de desfazer (Ctrl+Z).
  const ok = typeof document.execCommand === 'function' && document.execCommand('insertText', false, text);
  if (!ok) {
    const { selectionStart: s, selectionEnd: e, value } = ta;
    fallback(value.slice(0, s) + text + value.slice(e), s + text.length);
  }
}

export function CodeEditor({
  value,
  onChange,
  language,
  ariaLabel,
  onRun,
  minLines = 12,
  maxLines = 30,
  marks = [],
  focusLine = null,
}: CodeEditorProps) {
  const taRef = useRef<HTMLTextAreaElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const escapedRef = useRef(false);
  const pendingCaret = useRef<number | null>(null);
  const [flashLine, setFlashLine] = useState<number | null>(null);

  const lines = value.split('\n');
  const visibleLines = Math.min(Math.max(lines.length, minLines), maxLines);
  const height = visibleLines * LINE_HEIGHT + PAD_Y * 2;

  const markMap = useMemo(() => {
    const map = new Map<number, EditorMark['tipo']>();
    for (const mark of marks) {
      if (map.get(mark.linha) !== 'erro') map.set(mark.linha, mark.tipo);
    }
    return map;
  }, [marks]);

  function syncScroll() {
    const ta = taRef.current;
    if (!ta) return;
    if (layerRef.current) {
      layerRef.current.style.transform = `translate(${-ta.scrollLeft}px, ${-ta.scrollTop}px)`;
    }
    if (gutterRef.current) gutterRef.current.style.transform = `translateY(${-ta.scrollTop}px)`;
  }

  useLayoutEffect(() => {
    syncScroll();
    if (pendingCaret.current !== null && taRef.current) {
      taRef.current.setSelectionRange(pendingCaret.current, pendingCaret.current);
      pendingCaret.current = null;
    }
  }, [value]);

  useEffect(() => {
    if (!focusLine) return;
    const ta = taRef.current;
    if (!ta) return;
    const linha = Math.max(1, Math.min(focusLine.linha, value.split('\n').length));
    ta.scrollTop = Math.max(0, (linha - 1) * LINE_HEIGHT - ta.clientHeight / 3);
    syncScroll();
    const rect = ta.getBoundingClientRect();
    const lineTop = rect.top + PAD_Y + (linha - 1) * LINE_HEIGHT - ta.scrollTop;
    window.scrollBy({ top: lineTop - window.innerHeight / 3, behavior: 'smooth' });
    const caret = value.split('\n').slice(0, linha - 1).reduce((acc, l) => acc + l.length + 1, 0);
    ta.focus({ preventScroll: true });
    ta.setSelectionRange(caret, caret);
    setFlashLine(linha);
    const timer = window.setTimeout(() => setFlashLine(null), 1800);
    return () => window.clearTimeout(timer);
    // Só reage a um novo pedido de foco (nonce), não a cada tecla digitada.
  }, [focusLine?.nonce]);

  const fallback = (next: string, caret: number) => {
    pendingCaret.current = caret;
    onChange(next);
  };

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const ta = e.currentTarget;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onRun?.();
      return;
    }
    if (e.key === 'Escape') {
      escapedRef.current = true;
      return;
    }
    if (e.key === 'Tab') {
      if (escapedRef.current) {
        escapedRef.current = false;
        return; // deixa o navegador mover o foco
      }
      e.preventDefault();
      const { selectionStart: s, selectionEnd: end, value: text } = ta;
      const multiLine = text.slice(s, end).includes('\n');
      if (!e.shiftKey && !multiLine) {
        const col = s - (text.lastIndexOf('\n', s - 1) + 1);
        insertText(ta, ' '.repeat(INDENT.length - (col % INDENT.length)), fallback);
        return;
      }
      const blockStart = text.lastIndexOf('\n', s - 1) + 1;
      const effectiveEnd = end > s && text[end - 1] === '\n' ? end - 1 : end;
      let blockEnd = text.indexOf('\n', effectiveEnd);
      if (blockEnd === -1) blockEnd = text.length;
      const original = text.slice(blockStart, blockEnd);
      const changed = original
        .split('\n')
        .map((line) => (e.shiftKey ? line.replace(/^( {1,4}|\t)/, '') : INDENT + line))
        .join('\n');
      if (changed === original) return;
      ta.setSelectionRange(blockStart, blockEnd);
      insertText(ta, changed, fallback);
      if (multiLine) ta.setSelectionRange(blockStart, blockStart + changed.length);
      return;
    }
    escapedRef.current = false;

    if (e.key === 'Enter' && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      const { selectionStart: s, selectionEnd: end, value: text } = ta;
      const lineStart = text.lastIndexOf('\n', s - 1) + 1;
      const currentLine = text.slice(lineStart, s);
      const indent = /^[ \t]*/.exec(currentLine)?.[0] ?? '';
      const before = currentLine.trimEnd();
      const after = text.slice(end);
      let opens = /[{[(]$/.test(before);
      if (!opens && language === 'html') {
        const tag = /<([a-zA-Z][\w-]*)(?:\s[^<>]*)?>$/.exec(before);
        opens = Boolean(tag && !VOID_TAGS.test(tag[1]) && !before.endsWith('/>') && !before.includes(`</${tag[1]}`));
      }
      const closerFollows = /^[}\])]|^<\//.test(after);
      if (opens && closerFollows) {
        insertText(ta, `\n${indent}${INDENT}\n${indent}`, fallback);
        const caret = s + 1 + indent.length + INDENT.length;
        if (pendingCaret.current === null) ta.setSelectionRange(caret, caret);
        else pendingCaret.current = caret;
      } else {
        insertText(ta, `\n${indent}${opens ? INDENT : ''}`, fallback);
      }
      return;
    }

    if (e.key === '}' && language !== 'html') {
      const { selectionStart: s, selectionEnd: end, value: text } = ta;
      const lineStart = text.lastIndexOf('\n', s - 1) + 1;
      const beforeCaret = text.slice(lineStart, s);
      if (s === end && beforeCaret.length >= INDENT.length && /^ +$/.test(beforeCaret)) {
        e.preventDefault();
        ta.setSelectionRange(s - INDENT.length, s);
        insertText(ta, '}', fallback);
      }
    }
  }

  const gutterWidth = lines.length >= 100 ? 'w-12' : 'w-10';

  return (
    <div className="space-y-1">
      <div
        className="relative flex overflow-hidden rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] font-mono text-[13.5px] focus-within:border-[var(--sem-blue)]"
        style={{ height }}
      >
        <div
          className={`${gutterWidth} relative shrink-0 select-none overflow-hidden border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] text-right text-xs`}
          aria-hidden="true"
        >
          <div ref={gutterRef} style={{ paddingTop: PAD_Y }}>
            {lines.map((_, i) => {
              const n = i + 1;
              const mark = markMap.get(n);
              return (
                <div
                  key={n}
                  style={{ height: LINE_HEIGHT, lineHeight: `${LINE_HEIGHT}px` }}
                  className={`pr-2 tabular-nums ${
                    mark === 'erro'
                      ? 'font-bold text-[var(--sem-coral-text)]'
                      : mark === 'aviso'
                        ? 'font-bold text-[var(--sem-amber-text)]'
                        : 'text-[var(--text-muted)]'
                  }`}
                >
                  {mark ? '● ' : ''}
                  {n}
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative flex-1 overflow-hidden">
          <div
            ref={layerRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 min-w-full"
            style={{ padding: `${PAD_Y}px 0` }}
          >
            <Highlight theme={ACCESSIBLE_DARK_THEME} code={value} language={PRISM_LANG[language]}>
              {({ tokens, getTokenProps }) => (
                <>
                  {lines.map((_, i) => {
                    const n = i + 1;
                    const mark = markMap.get(n);
                    const bg =
                      flashLine === n
                        ? 'bg-[var(--sem-blue-bg)]'
                        : mark === 'erro'
                          ? 'bg-[var(--sem-coral-bg)]'
                          : mark === 'aviso'
                            ? 'bg-[var(--sem-amber-bg)]'
                            : '';
                    return (
                      <div
                        key={n}
                        className={`whitespace-pre ${bg}`}
                        style={{ height: LINE_HEIGHT, lineHeight: `${LINE_HEIGHT}px`, paddingLeft: PAD_X, paddingRight: PAD_X, tabSize: 4 }}
                      >
                        {(tokens[i] ?? []).map((token, key) =>
                          token.empty ? null : <span key={key} {...getTokenProps({ token })} />,
                        )}
                      </div>
                    );
                  })}
                </>
              )}
            </Highlight>
          </div>

          <textarea
            ref={taRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onScroll={syncScroll}
            aria-label={ariaLabel}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="off"
            className="code-editor-input font-mono absolute inset-0 h-full w-full resize-none overflow-auto whitespace-pre bg-transparent text-[13.5px] text-transparent outline-none"
            style={{ lineHeight: `${LINE_HEIGHT}px`, padding: `${PAD_Y}px ${PAD_X}px`, tabSize: 4 }}
          />
        </div>
      </div>
      <p className="text-2xs text-[var(--text-muted)]">
        Tab indenta · Shift+Tab desindenta · Ctrl+Z desfaz · {onRun ? 'Ctrl+Enter roda · ' : ''}Esc e depois Tab sai do editor
      </p>
    </div>
  );
}
