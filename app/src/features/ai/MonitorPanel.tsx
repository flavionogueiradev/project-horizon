import { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Send, Trash2, X } from 'lucide-react';
import { AiAnswer, AiSetupNotice } from '../../ai/AiAnswer.tsx';
import type { ChatMessage } from '../../ai/client.ts';
import { MarkdownLite } from '../../ai/MarkdownLite.tsx';
import { lessonMaterial, MONITOR_QUICK_ACTIONS, systemMonitor } from '../../ai/prompts.ts';
import { antiColaLevel } from '../../ai/text.ts';
import { useAiTask, type AiTaskState } from '../../ai/useAiTask.ts';
import { useLocalHealth } from '../../lib/useLocalHealth.ts';
import type { MicroLesson } from '../../schemas/lesson.schema.ts';

interface Turn {
  pergunta: string;
  /** Resposta congelada quando o aluno faz a pergunta seguinte. */
  final: AiTaskState | null;
}

function MonitorPanel({ lesson, onClose }: { lesson: MicroLesson; onClose: () => void }) {
  const { health, loading } = useLocalHealth();
  const material = useMemo(() => lessonMaterial(lesson), [lesson]);
  const { state, run, stop, reset } = useAiTask();
  const stateRef = useRef(state);
  stateRef.current = state;
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const ready = Boolean(health?.ia.configurada);

  useEffect(() => {
    inputRef.current?.focus();
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [turns.length, state.text.length]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || !ready || stateRef.current.status === 'running') return;
    const current = stateRef.current;
    const history: ChatMessage[] = [];
    turns.forEach((t, i) => {
      const answer = i === turns.length - 1 ? current : t.final;
      history.push({ role: 'user', content: t.pergunta });
      if (answer?.text) history.push({ role: 'assistant', content: answer.text });
    });
    setTurns((prev) => {
      const copy = prev.map((t, i) => (i === prev.length - 1 ? { ...t, final: current } : t));
      return [...copy, { pergunta: q, final: null }];
    });
    setInput('');
    const cola = antiColaLevel(q, turns.map((t) => t.pergunta));
    // O revisor precisa da mensagem anterior: "linha 2 dá F" sozinho não diz de que fórmula se fala.
    const anterior = history
      .slice(-2)
      .map((m) => `${m.role === 'user' ? 'Aluno' : 'Monitor'}: ${m.content.slice(0, 900)}`)
      .join('\n');
    await run({
      role: 'rapido',
      maxTokens: 900,
      redact: cola === 2 ? 0 : cola === 1 ? 3 : undefined,
      messages: [systemMonitor(material, cola === 2), ...history.slice(-8), { role: 'user', content: q }],
      review: {
        pergunta: anterior ? `CONVERSA ANTERIOR (só contexto):\n${anterior}\n\nMENSAGEM ATUAL DO ALUNO:\n${q}` : q,
        material,
      },
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label={`Monitor IA da lição ${lesson.id}`}
      data-modal-open="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="flex h-full w-full max-w-md flex-col border-l border-[var(--border-strong)] bg-[var(--bg-surface)]">
        <header className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
              <Bot className="h-4 w-4 text-[var(--sem-blue-text)]" /> Monitor IA
            </div>
            <div className="truncate text-2xs text-[var(--text-muted)]">
              {lesson.id} — {lesson.titulo}
            </div>
          </div>
          <div className="flex items-center gap-1">
            {turns.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  reset();
                  setTurns([]);
                }}
                aria-label="Limpar conversa"
                title="Limpar conversa"
                className="rounded p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar Monitor IA"
              className="rounded p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {!loading && !ready ? <AiSetupNotice /> : null}
          {turns.length === 0 && ready ? (
            <div className="space-y-2 text-sm text-[var(--text-secondary)]">
              <p>
                Pergunte qualquer dúvida sobre <strong className="text-[var(--text-primary)]">{lesson.titulo}</strong>. As
                respostas usam o conteúdo desta lição como base.
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Dica de ouro: tente explicar primeiro com suas palavras e peça para o Monitor achar o furo. Isso fixa
                muito mais do que só ler a resposta.
              </p>
            </div>
          ) : null}
          {turns.map((turn, i) => {
            const answer = i === turns.length - 1 ? state : turn.final;
            return (
              <div key={i} className="space-y-2">
                <div className="ml-8 rounded-[var(--radius-md)] bg-[var(--sem-blue-bg)] px-3 py-2 text-sm text-[var(--text-primary)]">
                  <MarkdownLite text={turn.pergunta} />
                </div>
                {answer ? <AiAnswer state={answer} onStop={i === turns.length - 1 ? stop : undefined} /> : null}
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        <footer className="space-y-2 border-t border-[var(--border-subtle)] px-4 py-3">
          <div className="flex flex-wrap gap-1.5">
            {MONITOR_QUICK_ACTIONS.map((a) => (
              <button
                key={a.label}
                type="button"
                disabled={!ready || state.status === 'running'}
                onClick={() => void ask(a.prompt)}
                className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1 text-2xs text-[var(--text-secondary)] hover:border-[var(--sem-blue)] hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                {a.label}
              </button>
            ))}
          </div>
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void ask(input);
            }}
          >
            <label htmlFor="monitor-pergunta" className="sr-only">
              Sua pergunta
            </label>
            <textarea
              id="monitor-pergunta"
              ref={inputRef}
              rows={2}
              value={input}
              disabled={!ready}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void ask(input);
                }
              }}
              placeholder={ready ? 'Sua dúvida (Enter envia, Shift+Enter quebra a linha)' : 'Ligue a IA para conversar'}
              className="min-h-[44px] flex-1 resize-none rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--sem-blue)] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!ready || !input.trim() || state.status === 'running'}
              aria-label="Enviar pergunta"
              className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--sem-blue-solid)] text-white hover:bg-[var(--sem-blue-solid-hover)] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </footer>
      </aside>
    </div>
  );
}

/** Botão flutuante da lição que abre o Monitor IA com o contexto dela. */
export function MonitorLauncher({ lesson }: { lesson: MicroLesson }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir o Monitor IA"
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-[var(--sem-blue-border)] bg-[var(--bg-elevated)] p-3 text-sm font-semibold text-[var(--text-primary)] shadow-lg hover:border-[var(--sem-blue)] sm:px-4 sm:py-2.5"
      >
        <Bot className="h-4 w-4 text-[var(--sem-blue-text)]" />
        {/* Em tela estreita fica só o ícone, para não cobrir as respostas. */}
        <span className="hidden sm:inline">Monitor IA</span>
      </button>
      {open ? <MonitorPanel key={lesson.id} lesson={lesson} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
