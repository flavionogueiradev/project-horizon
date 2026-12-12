import { useState } from 'react';
import { CodeBlock } from '../../components/didactic/CodeBlock.tsx';
import { ConfidencePicker } from '../../components/didactic/ConfidencePicker.tsx';
import {
  evaluateBugHunt,
  shuffledOptionOrder,
  type ChallengeEvaluationResult,
  type ConfidenceLevel,
} from '../../engines/code-challenge/engine.ts';
import type { OwnChallenge } from '../../schemas/challenge.schema.ts';
import { buttonClasses } from '../../components/ui/Button.tsx';

interface BugHuntViewProps {
  challenge: Extract<OwnChallenge, { tipo: 'bug-hunt' }>;
  onMistake: (erro: string, altaPrioridade: boolean, confidence?: ConfidenceLevel) => Promise<void>;
  onSuccess: (
    tentativas: number,
    concluidoComCerteza: boolean,
    confidence?: ConfidenceLevel,
  ) => Promise<void>;
}

export function BugHuntView({
  challenge,
  onMistake,
  onSuccess,
}: BugHuntViewProps) {
  // Sorteada ao abrir e fixa durante as tentativas, para as opções não pularem na tela.
  const [optionOrder] = useState(() =>
    shuffledOptionOrder(challenge.payload.opcoesCorrecao.length, Math.floor(Math.random() * 2 ** 32)),
  );
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [selectedFix, setSelectedFix] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<ConfidenceLevel | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [showLineHint, setShowLineHint] = useState(false);
  const [result, setResult] = useState<ChallengeEvaluationResult | null>(null);

  async function handleValidate() {
    if (selectedLine === null || selectedFix === null) return;
    if (challenge.pedirNivelCerteza && !confidence) return;

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    const evalRes = evaluateBugHunt(
      challenge.payload,
      selectedLine,
      selectedFix,
      challenge.feedbackErroComum,
      {
        confidence: confidence ?? 'acho',
        attemptNumber: nextAttempts,
      },
    );
    setResult(evalRes);
    if (evalRes.correto) {
      await onSuccess(nextAttempts, confidence === 'certeza', confidence ?? undefined);
    } else {
      await onMistake(
        `Marcou linha ${selectedLine}`,
        evalRes.altaPrioridade,
        confidence ?? 'acho',
      );
    }
  }

  const hasLine = selectedLine !== null;
  const hasFix = selectedFix !== null;
  const hasConfidence = !challenge.pedirNivelCerteza || confidence !== null;
  const canValidate = hasLine && hasFix && hasConfidence;

  const isTexto = challenge.payload.linguagem === 'pt';
  const disabledHint = !hasLine
    ? isTexto
      ? 'Clique na frase com erro no texto acima.'
      : 'Clique na linha com bug no código acima.'
    : !hasFix
      ? `Escolha uma opção de correção abaixo do ${isTexto ? 'texto' : 'código'}.`
      : !hasConfidence
        ? 'Diga quanta certeza você tem para verificar.'
        : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <span>
          1. Clique (ou use Tab + Enter) na{' '}
          {isTexto ? 'frase com erro no texto abaixo:' : 'linha com bug no código abaixo:'}
        </span>
        {selectedLine !== null ? (
          <span className="rounded-full border border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] px-2.5 py-0.5 font-mono text-2xs font-semibold text-[var(--sem-coral-text)]">
            Linha selecionada: {selectedLine}
          </span>
        ) : null}
      </div>

      <CodeBlock
        code={challenge.payload.codigo}
        language={challenge.payload.linguagem}
        clickableLines
        selectedLine={selectedLine}
        onSelectLine={(line) => {
          setSelectedLine(line);
          setResult(null);
        }}
      />

      <div className="text-xs text-[var(--text-secondary)]">2. Escolha a correção adequada:</div>
      <div className="space-y-1.5">
        {optionOrder.map((idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setSelectedFix(idx);
              setResult(null);
            }}
            className={`w-full min-h-[36px] rounded-[var(--radius-sm)] border px-3 py-2 text-left ${isTexto ? 'text-sm' : 'font-mono text-xs'} ${
              selectedFix === idx
                ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)]'
            }`}
          >
            {challenge.payload.opcoesCorrecao[idx]}
          </button>
        ))}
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
          disabled={!canValidate}
          onClick={() => void handleValidate()}
          className={buttonClasses({ variant: 'primary' })}
        >
          Verificar Correção
        </button>

        {attempts >= 1 && !result?.correto ? (
          <button
            type="button"
            onClick={() => setShowLineHint(true)}
            className="min-h-[36px] rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            Ver dica da linha
          </button>
        ) : null}

        {disabledHint ? (
          <span className="text-xs text-[var(--text-muted)]">{disabledHint}</span>
        ) : null}
      </div>

      {showLineHint && !result?.correto ? (
        <div className="rounded-[var(--radius-sm)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] p-2.5 text-xs text-[var(--sem-amber-text)]">
          Pista: observe cuidadosamente a linha {challenge.payload.linhaBug}.
        </div>
      ) : null}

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
