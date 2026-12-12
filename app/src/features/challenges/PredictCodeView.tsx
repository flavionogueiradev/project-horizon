import { useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { CodeBlock } from '../../components/didactic/CodeBlock.tsx';
import { ConfidencePicker } from '../../components/didactic/ConfidencePicker.tsx';
import {
  evaluatePredictCode,
  shuffledOptionOrder,
  type ChallengeEvaluationResult,
  type ConfidenceLevel,
} from '../../engines/code-challenge/engine.ts';
import type { OwnChallenge } from '../../schemas/challenge.schema.ts';
import { buttonClasses } from '../../components/ui/Button.tsx';

interface PredictCodeViewProps {
  challenge: Extract<OwnChallenge, { tipo: 'predict-code' }>;
  suppressAutoPersist?: boolean;
  onMistake: (erro: string, altaPrioridade: boolean, confidence?: ConfidenceLevel) => Promise<void>;
  onSuccess: (
    tentativas: number,
    concluidoComCerteza: boolean,
    confidence?: ConfidenceLevel,
  ) => Promise<void>;
}

export function PredictCodeView({
  challenge,
  suppressAutoPersist = false,
  onMistake,
  onSuccess,
}: PredictCodeViewProps) {
  // Sorteada ao abrir e fixa durante as tentativas, para as opções não pularem na tela.
  const [optionOrder] = useState(() =>
    shuffledOptionOrder(challenge.payload.alternativas?.length ?? 0, Math.floor(Math.random() * 2 ** 32)),
  );
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [confidence, setConfidence] = useState<ConfidenceLevel | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [result, setResult] = useState<ChallengeEvaluationResult | null>(null);

  async function handleVerify() {
    if (!selectedAnswer.trim()) return;
    if (challenge.pedirNivelCerteza && !confidence) return;

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    const evalResult = evaluatePredictCode(
      challenge.payload,
      selectedAnswer,
      confidence ?? 'acho',
      challenge.feedbackErroComum,
    );
    setResult(evalResult);

    if (evalResult.correto) {
      await onSuccess(nextAttempts, confidence === 'certeza', confidence ?? undefined);
    } else {
      await onMistake(
        `Respondeu "${selectedAnswer}" (${confidence ?? 'acho'})`,
        evalResult.altaPrioridade,
        confidence ?? 'acho',
      );
    }
  }

  const hasAnswer = selectedAnswer.trim().length > 0;
  const hasConfidence = !challenge.pedirNivelCerteza || confidence !== null;
  const canVerify = hasAnswer && hasConfidence;

  const disabledHint = !hasAnswer
    ? challenge.payload.modoResposta === 'alternativas'
      ? 'Selecione uma alternativa acima para verificar.'
      : 'Digite sua resposta acima para verificar.'
    : !hasConfidence
      ? 'Diga quanta certeza você tem para verificar.'
      : null;

  return (
    <div>
      <CodeBlock
        code={challenge.payload.codigo}
        language={challenge.payload.linguagem}
        highlightedLine={result ? challenge.payload.linhaDestaque : undefined}
      />

      {challenge.payload.modoResposta === 'alternativas' &&
      challenge.payload.alternativas ? (
        <div className="mt-4">
          <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
            Sua resposta:
          </div>
          <div className="flex flex-wrap gap-2">
            {optionOrder.map((idx) => {
              const alt = challenge.payload.alternativas![idx];
              const active = selectedAnswer === alt;
              return (
                <button
                  key={alt}
                  type="button"
                  onClick={() => {
                    setSelectedAnswer(alt);
                    setResult(null);
                  }}
                  className={`min-h-[36px] rounded-[var(--radius-sm)] border px-3.5 py-1.5 ${challenge.payload.linguagem === 'pt' ? 'text-sm' : 'font-mono text-xs'} font-medium transition-colors ${
                    active
                      ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {alt}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <input
            type="text"
            value={selectedAnswer}
            onChange={(e) => {
              setSelectedAnswer(e.target.value);
              setResult(null);
            }}
            placeholder="Digite a saída esperada..."
            className="w-full max-w-xs rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 font-mono text-sm text-[var(--text-primary)]"
          />
        </div>
      )}

      {challenge.pedirNivelCerteza ? (
        <ConfidencePicker
          value={confidence}
          onChange={(lvl) => {
            setConfidence(lvl);
            setResult(null);
          }}
        />
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!canVerify}
          onClick={() => void handleVerify()}
          className={buttonClasses({ variant: 'primary' })}
        >
          Verificar Resposta →
        </button>
        {disabledHint ? (
          <span className="text-xs text-[var(--text-muted)]">{disabledHint}</span>
        ) : null}
      </div>

      {result ? (
        <div
          className={`mt-4 rounded-[var(--radius-md)] border p-3.5 text-sm ${
            result.correto
              ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
              : 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--text-primary)]'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {result.correto ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-[var(--sem-green-text)]" />
                <span>Correto!</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-4 w-4 text-[var(--sem-coral-text)]" />
                <span className="text-[var(--sem-coral-text)]">
                  Pegadinha!{' '}
                  {result.altaPrioridade
                    ? 'Você tinha certeza, então este erro volta primeiro na revisão.'
                    : ''}
                </span>
              </>
            )}
          </div>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)] prose-66ch">
            {result.feedback}
          </p>
          {!result.correto && !suppressAutoPersist ? (
            <p className="mt-1.5 text-2xs text-[var(--sem-amber-text)]">
              Salvo na sua Revisão e no Cofre de Armadilhas.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
