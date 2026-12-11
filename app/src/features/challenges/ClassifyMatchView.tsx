import { useState } from 'react';
import {
  evaluateClassifyMatch,
  type ConfidenceLevel,
} from '../../engines/code-challenge/engine.ts';
import type { OwnChallenge } from '../../schemas/challenge.schema.ts';

interface ClassifyMatchViewProps {
  challenge: Extract<OwnChallenge, { tipo: 'classify-match' }>;
  onMistake: (erro: string, altaPrioridade: boolean, confidence?: ConfidenceLevel) => Promise<void>;
  onSuccess: (tentativas: number, concluidoComCerteza: boolean) => Promise<void>;
}

export function ClassifyMatchView({
  challenge,
  onMistake,
  onSuccess,
}: ClassifyMatchViewProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [attempts, setAttempts] = useState(0);
  const [checked, setChecked] = useState(false);

  const allAnswered = challenge.payload.itens.every((it) => Boolean(answers[it.id]));
  const evalRes = evaluateClassifyMatch(challenge.payload, answers);

  async function handleValidate() {
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    setChecked(true);
    if (evalRes.allCorrect) {
      await onSuccess(nextAttempts, false);
    } else {
      await onMistake(
        `Acertou ${evalRes.correctCount}/${evalRes.totalCount} em ${challenge.titulo}`,
        false,
      );
    }
  }

  return (
    <div className="space-y-3">
      {challenge.payload.itens.map((item) => {
        const chosen = answers[item.id];
        const isWrong = checked && chosen !== item.categoriaCorreta;
        const isRight = checked && chosen === item.categoriaCorreta;

        return (
          <div
            key={item.id}
            className={`rounded-[var(--radius-sm)] border p-3 ${
              isRight
                ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)]'
                : isWrong
                  ? 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)]'
            }`}
          >
            <div className="text-sm font-medium text-[var(--text-primary)]">{item.texto}</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {challenge.payload.categorias.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setAnswers((prev) => ({ ...prev, [item.id]: cat }));
                    setChecked(false);
                  }}
                  className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-medium ${
                    chosen === cat
                      ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            {checked ? (
              <p className="mt-2 text-xs text-[var(--text-secondary)]">{item.explicacao}</p>
            ) : null}
          </div>
        );
      })}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!allAnswered}
          onClick={() => void handleValidate()}
          className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
        >
          Conferir Classificação
        </button>
        {!allAnswered ? (
          <span className="text-xs text-[var(--text-muted)]">
            Classifique todos os itens acima para conferir.
          </span>
        ) : null}
      </div>

      {checked ? (
        <div
          className={`rounded-[var(--radius-md)] border p-3 text-xs ${
            evalRes.allCorrect
              ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
              : 'border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] text-[var(--sem-amber-text)]'
          }`}
        >
          {evalRes.allCorrect
            ? 'Todos os casos classificados com precisão!'
            : `${evalRes.correctCount}/${evalRes.totalCount} acertos. ${challenge.feedbackErroComum}`}
        </div>
      ) : null}
    </div>
  );
}
