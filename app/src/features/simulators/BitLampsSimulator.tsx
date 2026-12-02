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
  const [activeIdx, setActiveIdx] = useState(0);
  const mission = config.missoes[activeIdx] ?? config.missoes[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
        <div className="text-xs font-medium text-[var(--text-secondary)]">
          Missão {activeIdx + 1} de {config.missoes.length}:{' '}
          <span className="text-[var(--text-primary)]">{mission.titulo}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {config.missoes.map((m, i) => {
            const done = completedMissionIds.includes(m.id);
            const active = i === activeIdx;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveIdx(i)}
                className={`inline-flex items-center gap-1 rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                    : done
                      ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
                }`}
              >
                {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                <span>Missão {i + 1}</span>
              </button>
            );
          })}
        </div>
      </div>

      <BitLampsMissionView
        key={mission.id}
        mission={mission}
        initialBits={config.bitsIniciais as BitTuple8 | undefined}
        alreadyCompleted={completedMissionIds.includes(mission.id)}
        onSuccess={() => onCompleteMission(mission.id)}
      />
    </div>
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
    const res = checkBitLampsMission(bits, mission);
    setFeedback({ ok: res.ok, text: res.feedback });
    if (res.ok) onSuccess();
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
          className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Zerar 8 bits
        </button>
      </div>

      {/* 8 Lâmpadas Clicáveis (Bit 7 .. Bit 0) */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
        {bits.map((bit, idx) => {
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
              <span className="text-[10px] font-mono uppercase">{bitLabel}</span>
              <Lightbulb
                className={`my-1.5 h-5 w-5 ${
                  isOn ? 'text-[var(--sem-amber-text)]' : 'text-[var(--sem-off)]'
                }`}
              />
              <span className="font-mono text-base font-bold tabular-nums">{bit}</span>
              <span className="mt-0.5 font-mono text-[11px] tabular-nums">+{weight}</span>
            </button>
          );
        })}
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
        <button
          type="button"
          onClick={handleValidate}
          className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          Validar Byte
        </button>
        {alreadyCompleted ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sem-green-text)]">
            <CheckCircle2 className="h-4 w-4" />
            Missão concluída
          </span>
        ) : null}
      </div>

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
