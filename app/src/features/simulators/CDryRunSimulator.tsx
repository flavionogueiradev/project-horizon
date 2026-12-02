import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Lock, RotateCcw } from 'lucide-react';
import { CodeBlock } from '../../components/didactic/CodeBlock.tsx';
import {
  canAdvanceDryRun,
  computeStdoutAtStep,
  createInitialDryRunState,
  getCurrentDryRunStep,
  isCheckpointPending,
  resolveCurrentCheckpoint,
  stepNextDryRun,
  stepPrevDryRun,
  validateDryRunCheckpoint,
} from '../../engines/c-dry-run/engine.ts';
import { shouldIgnorePageShortcut } from '../../lib/keyboard.ts';
import type { CDryRunConfig, CDryRunMission } from '../../schemas/challenge.schema.ts';

interface CDryRunSimulatorProps {
  config: CDryRunConfig;
  completedMissionIds: string[];
  onCompleteMission: (missionId: string) => void;
}

export function CDryRunSimulator({
  config,
  completedMissionIds,
  onCompleteMission,
}: CDryRunSimulatorProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const mission = config.missoes[activeIdx] ?? config.missoes[0];

  return (
    <div className="space-y-4">
      {config.missoes.length > 1 ? (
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
      ) : null}

      <CDryRunMissionView
        key={mission.id}
        mission={mission}
        alreadyDone={completedMissionIds.includes(mission.id)}
        onCompleteMission={onCompleteMission}
      />
    </div>
  );
}

function CDryRunMissionView({
  mission,
  alreadyDone,
  onCompleteMission,
}: {
  mission: CDryRunMission;
  alreadyDone: boolean;
  onCompleteMission: (missionId: string) => void;
}) {
  const [state, setState] = useState(() => createInitialDryRunState());
  const [checkpointInput, setCheckpointInput] = useState('');
  const [checkpointFeedback, setCheckpointFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const currentStep = getCurrentDryRunStep(mission, state);
  const stdoutLines = computeStdoutAtStep(mission, state.stepIndex);
  const checkpointPending = isCheckpointPending(mission, state);
  const canNext = canAdvanceDryRun(mission, state);
  const isLastStep = state.stepIndex === mission.passos.length - 1;

  useEffect(() => {
    if (isLastStep && !alreadyDone) {
      onCompleteMission(mission.id);
    }
  }, [isLastStep, alreadyDone, mission.id, onCompleteMission]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (shouldIgnorePageShortcut(e, { blockSpaceEnterOnInteractive: true })) return;
      if (e.key === ' ' || e.key === 'Enter') {
        if (canNext) {
          e.preventDefault();
          setState((s) => stepNextDryRun(mission, s));
          setCheckpointFeedback(null);
          setCheckpointInput('');
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canNext, mission]);

  function handleCheckCheckpoint(e: React.FormEvent) {
    e.preventDefault();
    const res = validateDryRunCheckpoint(currentStep, checkpointInput);
    setCheckpointFeedback({ ok: res.ok, message: res.feedback });
    if (res.ok) {
      setState((s) => resolveCurrentCheckpoint(s));
    }
  }

  const maskedVarName = checkpointPending ? currentStep.checkpoint?.variavelAlvo : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
        <div>
          <div className="text-xs font-semibold text-[var(--text-primary)]">{mission.titulo}</div>
          <p className="text-xs text-[var(--text-secondary)]">{mission.enunciado}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
            Passo {state.stepIndex + 1} / {mission.passos.length}
          </span>
          {alreadyDone ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-2.5 py-0.5 text-xs font-medium text-[var(--sem-green-text)]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Concluída
            </span>
          ) : null}
        </div>
      </div>

      {/* Split Panel no Padrão 2º Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Esquerda: Código C + Explicação (sem spoiler durante checkpoint) + Controles */}
        <div className="space-y-3">
          <CodeBlock
            code={mission.codigo}
            language="c"
            highlightedLine={currentStep.linha}
          />

          <div
            className={`rounded-[var(--radius-md)] border p-3.5 ${
              checkpointPending
                ? 'border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)]'
                : 'border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)]'
            }`}
          >
            <div
              className={`text-[0.72rem] font-semibold uppercase tracking-[0.08em] flex items-center gap-1.5 ${
                checkpointPending ? 'text-[var(--sem-amber-text)]' : 'text-[var(--sem-blue-text)]'
              }`}
            >
              {checkpointPending ? <Lock className="h-3.5 w-3.5" /> : null}
              <span>
                Linha {currentStep.linha}{' '}
                {checkpointPending ? '— Resolva o checkpoint antes de revelar' : 'em execução'}
              </span>
            </div>
            <p className="mt-1 text-sm text-[var(--text-primary)]">
              {checkpointPending
                ? currentStep.explicacaoPreCheckpoint ??
                  'Faça sua previsão no checkpoint abaixo para revelar o valor na memória e a explicação deste passo.'
                : currentStep.explicacao}
            </p>
          </div>

          {currentStep.checkpoint ? (
            <div className="rounded-[var(--radius-md)] border border-[var(--sem-amber-border)] bg-[var(--sem-amber-bg)] p-3.5">
              <div className="text-xs font-semibold text-[var(--sem-amber-text)]">
                Checkpoint Interativo (Previsão obrigatória)
              </div>
              <p className="mt-1 text-xs text-[var(--text-primary)]">
                {currentStep.checkpoint.pergunta}
              </p>

              <form onSubmit={handleCheckCheckpoint} className="mt-2.5 flex items-center gap-2">
                <input
                  type="text"
                  value={checkpointInput}
                  disabled={!checkpointPending}
                  onChange={(e) => setCheckpointInput(e.target.value)}
                  placeholder="Digite o valor..."
                  className="w-36 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-2.5 py-1.5 font-mono text-sm text-[var(--text-primary)] disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={!checkpointPending}
                  className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-amber)] px-3 py-1.5 text-xs font-semibold text-black hover:opacity-90 disabled:opacity-40"
                >
                  {checkpointPending ? 'Validar' : 'Liberado'}
                </button>
              </form>

              {checkpointFeedback ? (
                <p
                  className={`mt-2 text-xs ${
                    checkpointFeedback.ok
                      ? 'text-[var(--sem-green-text)]'
                      : 'text-[var(--sem-coral-text)]'
                  }`}
                >
                  {checkpointFeedback.message}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={state.stepIndex === 0}
              onClick={() => {
                setState((s) => stepPrevDryRun(s));
                setCheckpointFeedback(null);
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Anterior
            </button>

            <button
              type="button"
              disabled={!canNext}
              onClick={() => {
                setState((s) => stepNextDryRun(mission, s));
                setCheckpointFeedback(null);
                setCheckpointInput('');
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
            >
              <span>Próximo Passo</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setState(createInitialDryRunState());
                setCheckpointFeedback(null);
                setCheckpointInput('');
              }}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reiniciar
            </button>
          </div>
        </div>

        {/* Direita: Caixinhas de Memória + stdin + stdout */}
        <div className="space-y-3">
          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Caixinhas de Memória (RAM)
            </div>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {Object.entries(currentStep.variaveis).map(([name, info]) => {
                const isMasked = maskedVarName === name;
                return (
                  <div
                    key={name}
                    className={`rounded-[var(--radius-sm)] border p-2.5 transition-colors duration-150 ${
                      isMasked
                        ? 'border-[var(--sem-amber)] bg-[var(--sem-amber-bg)]'
                        : info.alterada
                          ? 'border-[var(--sem-green)] bg-[var(--sem-green-bg)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-inset)]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-semibold text-[var(--text-primary)]">
                        {name}
                      </span>
                      <span className="font-mono text-[var(--text-muted)]">{info.tipo}</span>
                    </div>
                    <div
                      className={`mt-1 font-mono text-base font-bold tabular-nums ${
                        isMasked ? 'text-[var(--sem-amber-text)]' : 'text-[var(--sem-green-text)]'
                      }`}
                    >
                      {isMasked ? '?' : info.valor}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {mission.stdinExemplo ? (
            <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--sem-blue-text)]">
                Entrada (stdin)
              </div>
              <pre className="mt-1.5 font-mono text-xs text-[var(--text-secondary)] whitespace-pre-wrap">
                {mission.stdinExemplo}
              </pre>
            </div>
          ) : null}

          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5">
            <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--sem-green-text)]">
              Console de Saída (stdout)
            </div>
            <pre className="mt-1.5 min-h-[48px] font-mono text-sm text-[var(--text-primary)] whitespace-pre-wrap">
              {stdoutLines.length > 0
                ? stdoutLines.join('\n')
                : '(nenhuma saída impressa até este passo)'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
