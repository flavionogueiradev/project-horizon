import { useCallback, useEffect, useState } from 'react';
import { Lightbulb, Target } from 'lucide-react';
import { Button } from '../ui/index.ts';

/**
 * Pré-teste ("chute consciente"): tentar responder ANTES de estudar ajuda a lembrar do que foi
 * perguntado, mesmo quando o chute está errado. Quase não muda o resto da lição, por isso a
 * pergunta é sempre sobre a ideia principal.
 * O estado fica no localStorage por lição e entra no backup (storage/local-data.ts).
 */

export type PretestState =
  | { status: 'pendente' }
  | { status: 'chutou'; chute: string }
  | { status: 'pulou' };

const storageKey = (lessonId: string) => `horizon:pretest:${lessonId}`;

function readState(lessonId: string): PretestState {
  try {
    const raw = window.localStorage.getItem(storageKey(lessonId));
    if (!raw) return { status: 'pendente' };
    const parsed = JSON.parse(raw) as PretestState;
    if (parsed.status === 'chutou' && typeof parsed.chute === 'string') return parsed;
    if (parsed.status === 'pulou') return parsed;
  } catch {
    // ignora estado corrompido
  }
  return { status: 'pendente' };
}

export function usePretest(lessonId: string) {
  const [state, setState] = useState<PretestState>(() => readState(lessonId));

  useEffect(() => {
    setState(readState(lessonId));
  }, [lessonId]);

  const save = useCallback(
    (next: PretestState) => {
      setState(next);
      try {
        if (next.status === 'pendente') {
          window.localStorage.removeItem(storageKey(lessonId));
        } else {
          window.localStorage.setItem(storageKey(lessonId), JSON.stringify(next));
        }
      } catch {
        // localStorage indisponível: segue só em memória
      }
    },
    [lessonId],
  );

  return { state, save };
}

interface PretestCardProps {
  pergunta: string;
  state: PretestState;
  onSave: (next: PretestState) => void;
}

export function PretestCard({ pergunta, state, onSave }: PretestCardProps) {
  const [rascunho, setRascunho] = useState('');

  if (state.status === 'pulou') return null;

  if (state.status === 'chutou') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
          <Target className="h-3.5 w-3.5 text-[var(--sem-amber-text)]" />
          Chute registrado: <em className="text-[var(--text-primary)]">"{state.chute}"</em>
        </span>
        <span className="text-[var(--text-muted)]">A resposta aparece no fim deste passo.</span>
      </div>
    );
  }

  return (
    <section className="rounded-[var(--radius-md)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] p-4 space-y-2.5">
      <div className="eyebrow inline-flex items-center gap-1.5 text-[var(--sem-amber-text)]">
        <Target className="h-3.5 w-3.5" />
        Antes de estudar: chute a resposta
      </div>
      <p className="text-sm font-medium text-[var(--text-primary)] prose-66ch">{pergunta}</p>
      <p className="text-2xs text-[var(--text-secondary)] prose-66ch">
        Vale chutar e vale errar: tentar antes de aprender faz o cérebro "abrir uma gaveta" para
        a resposta, e você lembra mais depois. Leva 20 segundos.
      </p>
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          const chute = rascunho.trim();
          if (chute.length > 0) onSave({ status: 'chutou', chute: chute.slice(0, 280) });
        }}
      >
        <input
          value={rascunho}
          onChange={(e) => setRascunho(e.target.value)}
          placeholder="Seu chute em poucas palavras..."
          maxLength={280}
          className="min-h-[36px] flex-1 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 text-sm text-[var(--text-primary)]"
        />
        <div className="flex gap-2">
          <Button type="submit" variant="primary" size="sm" disabled={rascunho.trim().length === 0}>
            Registrar chute
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => onSave({ status: 'pulou' })}>
            Pular
          </Button>
        </div>
      </form>
    </section>
  );
}

interface PretestRevealProps {
  resposta: string;
  state: PretestState;
  onReset: () => void;
}

/** Fecha o ciclo do pré-teste: compara o chute com a resposta (feedback imediato). */
export function PretestReveal({ resposta, state, onReset }: PretestRevealProps) {
  if (state.status !== 'chutou') return null;
  return (
    <section className="rounded-[var(--radius-md)] border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] p-4 space-y-2">
      <div className="eyebrow inline-flex items-center gap-1.5 text-[var(--sem-green-text)]">
        <Lightbulb className="h-3.5 w-3.5" />
        Confira seu chute
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
        <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
          <div className="text-2xs font-semibold text-[var(--text-muted)]">Você chutou</div>
          <p className="mt-0.5 text-[var(--text-primary)]">{state.chute}</p>
        </div>
        <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
          <div className="text-2xs font-semibold text-[var(--text-muted)]">Resposta</div>
          <p className="mt-0.5 text-[var(--text-primary)]">{resposta}</p>
        </div>
      </div>
      <p className="text-2xs text-[var(--text-secondary)] prose-66ch">
        Errou? Ótimo sinal: a diferença entre o chute e a resposta é exatamente o que o seu cérebro
        acabou de aprender. Acertou? Então explique o porquê em voz alta.
      </p>
      <button
        type="button"
        onClick={onReset}
        className="text-2xs text-[var(--text-muted)] underline hover:text-[var(--text-primary)]"
      >
        Refazer o chute
      </button>
    </section>
  );
}
