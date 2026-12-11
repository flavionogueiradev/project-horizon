import { useState } from 'react';
import { CheckCircle2, Lightbulb, RotateCcw } from 'lucide-react';
import {
  BIT_WEIGHTS,
  bitsToDecimal,
  buildPowersSumExpression,
  checkBitLampsMission,
  createEmptyBits,
  formatBinaryByte,
  formatHexByte,
  toggleBitAt,
  type BitTuple8,
} from '../../engines/bit-lamps/engine.ts';
import type { BitLampsConfig, BitLampsMission } from '../../schemas/challenge.schema.ts';
import { SimulatorMissionShell } from './SimulatorMissionShell.tsx';
import { buttonClasses } from '../../components/ui/Button.tsx';

interface BitLampsSimulatorProps {
  config: BitLampsConfig;
  completedMissionIds: string[];
  onCompleteMission: (missionId: string) => void;
}

export function BitLampsSimulator({
  config,
  completedMissionIds,
  onCompleteMission,
}: BitLampsSimulatorProps) {
  return (
    <SimulatorMissionShell
      missions={config.missoes}
      completedMissionIds={completedMissionIds}
      onCompleteMission={onCompleteMission}
    >
      {({ mission, alreadyCompleted, onSuccess }) => (
        <BitLampsMissionView
          key={mission.id}
          mission={mission}
          initialBits={config.bitsIniciais as BitTuple8 | undefined}
          alreadyCompleted={alreadyCompleted}
          onSuccess={onSuccess}
        />
      )}
    </SimulatorMissionShell>
  );
}

function BitLampsMissionView({
  mission,
  initialBits,
  alreadyCompleted,
  onSuccess,
}: {
  mission: BitLampsMission;
  initialBits?: BitTuple8;
  alreadyCompleted: boolean;
  onSuccess: () => void;
}) {
  const [bits, setBits] = useState<BitTuple8>(() => initialBits ?? createEmptyBits());
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const decimal = bitsToDecimal(bits);
  const hex = formatHexByte(decimal);
  const bin = formatBinaryByte(bits);
  const sumExpr = buildPowersSumExpression(bits);

  const targetDisplay =
    mission.exibirAlvoEm === 'hex'
      ? `0x${formatHexByte(mission.alvoDecimal)}`
      : mission.exibirAlvoEm === 'bin'
        ? `${mission.alvoDecimal.toString(2).padStart(8, '0')}₂`
        : `${mission.alvoDecimal}₁₀`;

  function handleValidate() {
    const nextWrong = wrongAttempts + 1;
    const shouldReveal = showHint || nextWrong >= 2;
    const res = checkBitLampsMission(bits, mission, { revealHint: shouldReveal });
    setFeedback({ ok: res.ok, text: res.feedback });
    if (res.ok) {
      onSuccess();
    } else {
      setWrongAttempts(nextWrong);
      if (nextWrong >= 2) {
        setShowHint(true);
      }
    }
  }

  function renderBitButton(bit: 0 | 1, idx: number) {
    const weight = BIT_WEIGHTS[idx];
    const bitLabel = `Bit ${7 - idx}`;
    const isOn = bit === 1;

    return (
      <button
        key={idx}
        type="button"
        aria-pressed={isOn}
        onClick={() => {
          setBits((prev) => toggleBitAt(prev, idx));
          setFeedback(null);
        }}
        className={`flex flex-col items-center justify-center rounded-[var(--radius-md)] border p-2.5 transition-colors ${
          isOn
            ? 'border-[var(--sem-amber)] bg-[var(--sem-amber-bg)] text-[var(--sem-amber-text)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
        }`}
      >
        <span className="text-2xs font-mono uppercase">{bitLabel}</span>
        <Lightbulb
          className={`my-1.5 h-5 w-5 ${
            isOn ? 'text-[var(--sem-amber-text)]' : 'text-[var(--sem-off)]'
          }`}
        />
        <span className="font-mono text-base font-bold tabular-nums">{bit}</span>
        <span className="mt-0.5 font-mono text-2xs tabular-nums">+{weight}</span>
      </button>
    );
  }

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-[var(--text-secondary)] prose-66ch">{mission.enunciado}</p>
          <div className="mt-2 inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-3 py-1 text-xs">
            <span className="text-[var(--text-secondary)]">Alvo:</span>
            <strong className="font-mono text-sm text-[var(--sem-blue-text)]">{targetDisplay}</strong>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setBits(createEmptyBits());
            setFeedback(null);
          }}
          className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Zerar 8 bits
        </button>
      </div>

      {/* 8 Lâmpadas Clicáveis agrupadas em 2 nibbles (Bits 7-4 | Bits 3-0) */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-stretch gap-3">
        <div className="space-y-1.5">
          <div className="text-2xs font-mono uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Nibble Alto (Bits 7–4)
          </div>
          <div className="grid grid-cols-4 gap-2">
            {bits.slice(0, 4).map((bit, idx) => renderBitButton(bit, idx))}
          </div>
        </div>

        <div
          aria-hidden="true"
          className="hidden sm:flex items-center justify-center px-1"
        >
          <div className="h-full w-px bg-[var(--border-strong)]" />
        </div>

        <div className="space-y-1.5">
          <div className="text-2xs font-mono uppercase tracking-[0.06em] text-[var(--text-muted)]">
            Nibble Baixo (Bits 3–0)
          </div>
          <div className="grid grid-cols-4 gap-2">
            {bits.slice(4, 8).map((bit, idx) => renderBitButton(bit, idx + 4))}
          </div>
        </div>
      </div>

      {/* Painel Bin / Dec / Hex ao vivo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
          <div className="text-[var(--text-muted)]">Binário (8 bits / 1 Byte)</div>
          <div className="mt-1 font-mono text-base font-bold text-[var(--sem-blue-text)] tabular-nums">
            {bin.slice(0, 4)} {bin.slice(4)}
          </div>
        </div>
        <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
          <div className="text-[var(--text-muted)]">Decimal (Base 10)</div>
          <div className="mt-1 font-mono text-base font-bold text-[var(--sem-green-text)] tabular-nums">
            {decimal}
          </div>
        </div>
        <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
          <div className="text-[var(--text-muted)]">Hexadecimal (Base 16)</div>
          <div className="mt-1 font-mono text-base font-bold text-[var(--sem-amber-text)] tabular-nums">
            0x{hex}
          </div>
        </div>
      </div>

      <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 font-mono text-xs text-[var(--text-secondary)]">
        Soma das potências ligadas: <strong className="text-[var(--text-primary)]">{sumExpr}</strong>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleValidate}
            className={buttonClasses({ variant: 'primary' })}
          >
            Validar Byte
          </button>
          {wrongAttempts >= 1 && !showHint && !feedback?.ok ? (
            <button
              type="button"
              onClick={() => setShowHint(true)}
              className="min-h-[36px] rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              Ver dica
            </button>
          ) : null}
        </div>
        {alreadyCompleted ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sem-green-text)]">
            <CheckCircle2 className="h-4 w-4" />
            Missão concluída
          </span>
        ) : null}
      </div>

      {showHint && !feedback?.ok ? (
        <div className="rounded-[var(--radius-sm)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] p-2.5 text-xs text-[var(--sem-amber-text)]">
          Dica: {mission.dicaPotencias}
        </div>
      ) : null}

      {feedback ? (
        <div
          className={`rounded-[var(--radius-md)] border p-3 text-xs ${
            feedback.ok
              ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
              : 'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}
    </div>
  );
}
