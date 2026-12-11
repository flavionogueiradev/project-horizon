import { useState } from 'react';
import type { OwnChallenge } from '../../schemas/challenge.schema.ts';
import { buttonClasses } from '../../components/ui/Button.tsx';

interface SelfExplainViewProps {
  challenge: Extract<OwnChallenge, { tipo: 'self-explain' }>;
  suppressAutoPersist?: boolean;
  onMistake: (erro: string, altaPrioridade: boolean) => Promise<void>;
  onSuccess: (tentativas: number, concluidoComCerteza: boolean) => Promise<void>;
}

export function SelfExplainView({
  challenge,
  suppressAutoPersist = false,
  onMistake,
  onSuccess,
}: SelfExplainViewProps) {
  const [text, setText] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [evaluationDone, setEvaluationDone] = useState<'covered' | 'missed' | null>(null);

  const hasMinText = text.trim().length >= 10;

  async function handleCovered() {
    if (evaluationDone !== null || submitting) return;
    setSubmitting(true);
    try {
      await onSuccess(1, true);
      setEvaluationDone('covered');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMissed() {
    if (evaluationDone !== null || submitting) return;
    setSubmitting(true);
    try {
      await onMistake('Faltou ponto-chave na autoexplicação', false);
      await onSuccess(1, false);
      setEvaluationDone('missed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--text-primary)]">{challenge.payload.pergunta}</p>
      <textarea
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Escreva em 1 ou 2 frases simples como se explicasse para um colega..."
        className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] p-3 text-sm text-[var(--text-primary)]"
      />

      {!revealed ? (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!hasMinText}
            onClick={() => setRevealed(true)}
            className={buttonClasses({ variant: 'primary' })}
          >
            Comparar com Pontos-Chave
          </button>
          {!hasMinText ? (
            <span className="text-xs text-[var(--text-muted)]">
              Escreva pelo menos 10 caracteres com suas palavras para liberar a comparação.
            </span>
          ) : null}
        </div>
      ) : null}

      {revealed ? (
        <div className="space-y-3">
          <div className="rounded-[var(--radius-md)] border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] p-3.5 text-xs space-y-1.5">
            <div className="font-semibold text-[var(--sem-green-text)]">
              Pontos-chave esperados:
            </div>
            <ul className="list-disc pl-5 text-[var(--text-primary)] space-y-1">
              {challenge.payload.pontosChave.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
            <div className="pt-1 text-[var(--text-secondary)]">
              <strong>Exemplo-modelo:</strong> {challenge.payload.exemploResposta}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={evaluationDone !== null || submitting}
              onClick={() => void handleCovered()}
              className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-green)] px-3.5 py-1.5 text-xs font-semibold text-black hover:opacity-90 disabled:opacity-50 transition-colors"
            >
              Cobri os pontos-chave
            </button>
            <button
              type="button"
              disabled={evaluationDone !== null || submitting}
              onClick={() => void handleMissed()}
              className="min-h-[36px] rounded-[var(--radius-sm)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--sem-amber-text)] hover:opacity-90 disabled:opacity-50 transition-colors"
            >
              Faltou ponto-chave (enviar para revisão FSRS)
            </button>
          </div>

          {evaluationDone === 'covered' ? (
            <p className="text-xs text-[var(--sem-green-text)]">
              Ótimo! Autoexplicação registrada como dominada.
            </p>
          ) : evaluationDone === 'missed' ? (
            <p className="text-xs text-[var(--sem-amber-text)]">
              {suppressAutoPersist
                ? 'Ponto registrado para revisão ao finalizar o Chefão.'
                : 'Card salvo na sua fila FSRS para você revisar esses pontos depois!'}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
