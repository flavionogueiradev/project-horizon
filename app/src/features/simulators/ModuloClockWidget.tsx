import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  computeClockStep,
  evaluateModuloClockMission,
  type ModuloClockMission,
} from '../../engines/widgets/engine.ts';
import type { ModuloClockConfig } from '../../schemas/challenge.schema.ts';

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

      <ModuloClockMissionView
        key={mission.id}
        mission={mission}
        alreadyCompleted={completedMissionIds.includes(mission.id)}
        onSuccess={() => onCompleteMission(mission.id)}
      />
    </div>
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
  const activePos = showVisualClock ? calc.resto : calc.resto % 12;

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
            {Array.from({ length: totalMarks }, (_, i) => {
              const angle = (i / totalMarks) * Math.PI * 2 - Math.PI / 2;
              const x = 90 + Math.cos(angle) * 56;
              const y = 90 + Math.sin(angle) * 56;
              const isStart = i === mission.valorInicial % totalMarks;
              const isEnd = Boolean(feedback?.ok) && i === activePos;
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
                    {i}
                  </text>
                </g>
              );
            })}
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
