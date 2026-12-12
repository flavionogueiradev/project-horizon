import { useState, type ReactNode } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { buttonClasses } from '../../components/ui/Button.tsx';

export interface SimulatorMissionSummary {
  id: string;
  titulo: string;
}

export interface SimulatorMissionRenderProps<T extends SimulatorMissionSummary> {
  mission: T;
  activeIdx: number;
  alreadyCompleted: boolean;
  onSuccess: () => void;
  onNextMission?: () => void;
}

interface SimulatorMissionShellProps<T extends SimulatorMissionSummary> {
  missions: readonly T[];
  completedMissionIds: readonly string[];
  onCompleteMission: (missionId: string) => void;
  children: (props: SimulatorMissionRenderProps<T>) => ReactNode;
}

export function SimulatorMissionShell<T extends SimulatorMissionSummary>({
  missions,
  completedMissionIds,
  onCompleteMission,
  children,
}: SimulatorMissionShellProps<T>) {
  const [activeIdx, setActiveIdx] = useState(() => {
    const firstPending = missions.findIndex((m) => !completedMissionIds.includes(m.id));
    return firstPending >= 0 ? firstPending : 0;
  });

  if (missions.length === 0) return null;

  const safeIdx = Math.min(activeIdx, Math.max(0, missions.length - 1));
  const mission = missions[safeIdx] ?? missions[0];

  const completedSet = new Set(completedMissionIds);
  const completedCount = missions.filter((m) => completedSet.has(m.id)).length;
  const allCompleted = missions.length > 0 && completedCount === missions.length;
  const currentCompleted = completedSet.has(mission.id);

  let nextPendingIdx = missions.findIndex(
    (m, idx) => idx > safeIdx && !completedSet.has(m.id),
  );
  if (nextPendingIdx < 0) {
    nextPendingIdx = missions.findIndex((m, idx) => idx !== safeIdx && !completedSet.has(m.id));
  }

  const onNextMission =
    nextPendingIdx >= 0 ? () => setActiveIdx(nextPendingIdx) : undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <span>
            Missão {safeIdx + 1} de {missions.length}:{' '}
            <span className="text-[var(--text-primary)]">{mission.titulo.replace(/^Missão \d+\s*[—–:-]\s*/i, '')}</span>
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-2xs font-semibold tabular-nums ${
              allCompleted
                ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
            }`}
          >
            {allCompleted ? <CheckCircle2 className="h-3 w-3" /> : null}
            Concluídas: {completedCount}/{missions.length}
          </span>
        </div>

        {missions.length > 1 ? (
          <div className="flex flex-wrap gap-1.5">
            {missions.map((m, i) => {
              const done = completedSet.has(m.id);
              const active = i === safeIdx;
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
                        : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                  <span>Missão {i + 1}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {children({
        mission,
        activeIdx: safeIdx,
        alreadyCompleted: currentCompleted,
        onSuccess: () => onCompleteMission(mission.id),
        onNextMission,
      })}

      {allCompleted ? (
        <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-4 py-3 text-xs font-semibold text-[var(--sem-green-text)]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            {missions.length === 1
              ? 'Missão concluída!'
              : `Todas as ${missions.length} missões concluídas!`}{' '}
            Você já pode avançar para o próximo passo.
          </span>
        </div>
      ) : currentCompleted && onNextMission ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-4 py-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sem-green-text)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Missão {safeIdx + 1} concluída!
          </span>
          <button
            type="button"
            onClick={onNextMission}
            className={buttonClasses({ variant: 'primary' })}
          >
            <span>Próxima missão</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
