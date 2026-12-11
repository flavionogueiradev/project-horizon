import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  computeClockStep,
  evaluateModuloClockMission,
  type ModuloClockMission,
} from '../../engines/widgets/engine.ts';
import type { ModuloClockConfig } from '../../schemas/challenge.schema.ts';
import { SimulatorMissionShell } from './SimulatorMissionShell.tsx';

interface ModuloClockWidgetProps {
  config: ModuloClockConfig;
  completedMissionIds: string[];
  onCompleteMission: (missionId: string) => void;
}

export function ModuloClockWidget({
  config,
  completedMissionIds,
  onCompleteMission,
}: ModuloClockWidgetProps) {
  return (
    <SimulatorMissionShell
      missions={config.missoes}
      completedMissionIds={completedMissionIds}
      onCompleteMission={onCompleteMission}
    >
      {({ mission, alreadyCompleted, onSuccess }) => (
        <ModuloClockMissionView
          key={mission.id}
          mission={mission}
          alreadyCompleted={alreadyCompleted}
          onSuccess={onSuccess}
        />
      )}
    </SimulatorMissionShell>
  );
}

function ModuloClockMissionView({
  mission,
  alreadyCompleted,
  onSuccess,
}: {
  mission: ModuloClockMission;
  alreadyCompleted: boolean;
  onSuccess: () => void;
}) {
  const [quociente, setQuociente] = useState('');
  const [resto, setResto] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const calc = computeClockStep(mission.valorInicial, mission.deslocamento, mission.base);
  const showVisualClock = mission.base <= 24;
  const totalMarks = showVisualClock ? mission.base : 12;
  const startValue = ((mission.valorInicial % mission.base) + mission.base) % mission.base;
  const isSolvedVisual = Boolean(feedback?.ok) || alreadyCompleted;

  const endAngle = (calc.resto / mission.base) * Math.PI * 2 - Math.PI / 2;
  const endPointerX = 90 + Math.cos(endAngle) * 44;
  const endPointerY = 90 + Math.sin(endAngle) * 44;
  const endRimX = 90 + Math.cos(endAngle) * 56;
  const endRimY = 90 + Math.sin(endAngle) * 56;

  function handleValidate(e: React.FormEvent) {
    e.preventDefault();
    const res = evaluateModuloClockMission(mission, quociente, resto);
    setFeedback({ ok: res.ok, text: res.feedback });
    if (res.ok) onSuccess();
  }

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
      <p className="text-sm text-[var(--text-secondary)] prose-66ch">{mission.enunciado}</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
        {/* Relógio SVG modular */}
        <div className="flex flex-col items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
          <svg viewBox="0 0 180 180" className="h-44 w-44" aria-label="Relógio de módulo">
            <circle
              cx="90"
              cy="90"
              r="72"
              fill="var(--bg-surface)"
              stroke="var(--border-strong)"
              strokeWidth="2"
            />
            {isSolvedVisual ? (
              <line
                x1="90"
                y1="90"
                x2={endPointerX}
                y2={endPointerY}
                stroke="var(--sem-green)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            ) : null}
            {Array.from({ length: totalMarks }, (_, i) => {
              const markValue = showVisualClock
                ? i
                : Math.round((i * mission.base) / totalMarks);
              const angle = (markValue / mission.base) * Math.PI * 2 - Math.PI / 2;
              const x = 90 + Math.cos(angle) * 56;
              const y = 90 + Math.sin(angle) * 56;
              const isStart = markValue === startValue;
              const isEnd = isSolvedVisual && markValue === calc.resto;
              return (
                <g key={i}>
                  <circle
                    cx={x}
                    cy={y}
                    r={isEnd || isStart ? 11 : 8}
                    fill={
                      isEnd
                        ? 'var(--sem-green)'
                        : isStart
                          ? 'var(--sem-blue)'
                          : 'var(--bg-inset)'
                    }
                    stroke="var(--border-subtle)"
                  />
                  <text
                    x={x}
                    y={y + 3.5}
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="700"
                    fontFamily="var(--font-mono)"
                    fill={isEnd ? '#000' : isStart ? '#fff' : 'var(--text-secondary)'}
                  >
                    {markValue}
                  </text>
                </g>
              );
            })}
            {isSolvedVisual &&
            !Array.from({ length: totalMarks }, (_, i) =>
              showVisualClock ? i : Math.round((i * mission.base) / totalMarks),
            ).includes(calc.resto) ? (
              <circle
                cx={endRimX}
                cy={endRimY}
                r="5"
                fill="var(--sem-green)"
                stroke="var(--bg-surface)"
                strokeWidth="1.5"
              />
            ) : null}
            <text
              x="90"
              y="88"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fontFamily="var(--font-mono)"
              fill="var(--sem-blue-text)"
            >
              mod {mission.base}
            </text>
            <text
              x="90"
              y="104"
              textAnchor="middle"
              fontSize="10"
              fontFamily="var(--font-mono)"
              fill="var(--text-muted)"
            >
              {mission.valorInicial} + {mission.deslocamento} = {calc.total}
            </text>
          </svg>
        </div>

        {/* Inputs Quociente (/) e Resto (%) */}
        <form onSubmit={handleValidate} className="space-y-3">
          <div className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 font-mono text-xs text-[var(--text-primary)]">
            Operação: {calc.total} ÷ {mission.base}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Divisão inteira ({calc.total} / {mission.base})
              </label>
              <input
                type="text"
                value={quociente}
                onChange={(e) => {
                  setQuociente(e.target.value);
                  setFeedback(null);
                }}
                placeholder="Ex.: 1"
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 font-mono text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Resto ({calc.total} % {mission.base})
              </label>
              <input
                type="text"
                value={resto}
                onChange={(e) => {
                  setResto(e.target.value);
                  setFeedback(null);
                }}
                placeholder="Ex.: 3"
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 font-mono text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="submit"
              className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              Validar / e %
            </button>
            {alreadyCompleted ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sem-green-text)]">
                <CheckCircle2 className="h-4 w-4" />
                Missão concluída
              </span>
            ) : null}
          </div>
        </form>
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
