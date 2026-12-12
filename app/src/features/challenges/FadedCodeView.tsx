import { useState } from 'react';
import { ConfidencePicker } from '../../components/didactic/ConfidencePicker.tsx';
import {
  evaluateFadedCode,
  type ChallengeEvaluationResult,
  type ConfidenceLevel,
} from '../../engines/code-challenge/engine.ts';
import type { OwnChallenge } from '../../schemas/challenge.schema.ts';
import { buttonClasses } from '../../components/ui/Button.tsx';

interface FadedCodeViewProps {
  challenge: Extract<OwnChallenge, { tipo: 'faded-code' }>;
  onMistake: (erro: string, altaPrioridade: boolean, confidence?: ConfidenceLevel) => Promise<void>;
  onSuccess: (
    tentativas: number,
    concluidoComCerteza: boolean,
    confidence?: ConfidenceLevel,
  ) => Promise<void>;
}

export function FadedCodeView({
  challenge,
  onMistake,
  onSuccess,
}: FadedCodeViewProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [confidence, setConfidence] = useState<ConfidenceLevel | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [result, setResult] = useState<
    (ChallengeEvaluationResult & { lacunasCorretas: Record<string, boolean> }) | null
  >(null);

  const allFilled = challenge.payload.lacunas.every(
    (b) => (answers[b.id] ?? '').trim().length > 0,
  );
  const hasConfidence = !challenge.pedirNivelCerteza || confidence !== null;
  const canVerify = allFilled && hasConfidence;

  const disabledHint = !allFilled
    ? 'Preencha todas as lacunas acima para verificar.'
    : !hasConfidence
      ? 'Diga quanta certeza você tem para verificar.'
      : null;

  async function handleVerify() {
    if (!canVerify) return;
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    const evalRes = evaluateFadedCode(
      challenge.payload,
      answers,
      challenge.feedbackErroComum,
      confidence ?? 'acho',
    );
    setResult(evalRes);
    if (evalRes.correto) {
      await onSuccess(nextAttempts, confidence === 'certeza', confidence ?? undefined);
    } else {
      await onMistake(
        `Preencheu lacunas incorretas (${confidence ?? 'acho'})`,
        evalRes.altaPrioridade,
        confidence ?? 'acho',
      );
    }
  }

  // Renderiza o código com placeholders visuais para {{b1}}, {{b2}}
  const parts = challenge.payload.codigoComLacunas.split(/(\{\{[^{}]+\}\})/g);
  const blankById = new Map(challenge.payload.lacunas.map((b) => [b.id, b]));

  return (
    <div className="space-y-4">
      <div className={`rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 ${challenge.payload.linguagem === 'pt' ? 'font-sans text-sm sm:text-base' : 'font-mono text-xs sm:text-sm'} leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap overflow-x-auto`}>
        {parts.map((part, idx) => {
          const m = /^\{\{([^{}]+)\}\}$/.exec(part);
          if (!m) return <span key={idx}>{part}</span>;
          const bId = m[1];
          const blank = blankById.get(bId);
          if (!blank) return <span key={idx}>{part}</span>;
          const ok = result?.lacunasCorretas[bId];
          const maxExpectedLen = Math.max(
            blank.placeholder.length,
            ...blank.respostasAceitas.map((ans) => ans.length),
          );
          const widthCh = Math.max(10, Math.min(28, maxExpectedLen + 4));

          return (
            <input
              key={idx}
              type="text"
              value={answers[bId] ?? ''}
              onChange={(e) => {
                setAnswers((prev) => ({ ...prev, [bId]: e.target.value }));
                setResult(null);
              }}
              placeholder={blank.placeholder}
              aria-label={`Lacuna ${bId}`}
              style={{ width: `${widthCh}ch` }}
              className={`mx-1 inline-block min-w-[7rem] sm:min-w-[9rem] max-w-full rounded border px-2 py-0.5 font-mono text-xs focus:outline-none ${
                ok === true
                  ? 'border-[var(--sem-green)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
                  : ok === false
                    ? 'border-[var(--sem-coral)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]'
                    : 'border-[var(--sem-blue-border)] bg-[var(--bg-surface)] text-[var(--sem-blue-text)]'
              }`}
            />
          );
        })}
      </div>

      {challenge.pedirNivelCerteza ? (
        <ConfidencePicker
          value={confidence}
          onChange={(lvl) => {
            setConfidence(lvl);
            setResult(null);
          }}
        />
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!canVerify}
          onClick={() => void handleVerify()}
          className={buttonClasses({ variant: 'primary' })}
        >
          Verificar Lacunas →
        </button>
        {disabledHint ? (
          <span className="text-xs text-[var(--text-muted)]">{disabledHint}</span>
        ) : null}
      </div>

      {result ? (
        <div
          className={`rounded-[var(--radius-md)] border p-3 text-xs ${
            result.correto
              ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
              : 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]'
          }`}
        >
          {result.feedback}
        </div>
      ) : null}
    </div>
  );
}
