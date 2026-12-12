import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  computeBoxModelMetrics,
  evaluateBoxModelMission,
  evaluateFlexboxMission,
  generateCleanCssSnippet,
  type BoxModelState,
  type FlexboxState,
} from '../../engines/css-playground/engine.ts';
import type {
  CssBoxModelMission,
  CssFlexboxMission,
  CssPlaygroundConfig,
} from '../../schemas/challenge.schema.ts';
import { SimulatorMissionShell } from './SimulatorMissionShell.tsx';
import { buttonClasses } from '../../components/ui/Button.tsx';

interface CssPlaygroundSimulatorProps {
  config: CssPlaygroundConfig;
  completedMissionIds: string[];
  onCompleteMission: (missionId: string) => void;
}

export function CssPlaygroundSimulator({
  config,
  completedMissionIds,
  onCompleteMission,
}: CssPlaygroundSimulatorProps) {
  return (
    <SimulatorMissionShell
      missions={config.missoes}
      completedMissionIds={completedMissionIds}
      onCompleteMission={onCompleteMission}
    >
      {({ mission, alreadyCompleted, onSuccess }) =>
        mission.modo === 'box-model' ? (
          <BoxModelMissionView
            key={mission.id}
            mission={mission}
            alreadyCompleted={alreadyCompleted}
            onSuccess={onSuccess}
          />
        ) : (
          <FlexboxMissionView
            key={mission.id}
            mission={mission}
            alreadyCompleted={alreadyCompleted}
            onSuccess={onSuccess}
          />
        )
      }
    </SimulatorMissionShell>
  );
}

function BoxModelMissionView({
  mission,
  alreadyCompleted,
  onSuccess,
}: {
  mission: CssBoxModelMission;
  alreadyCompleted: boolean;
  onSuccess: () => void;
}) {
  const [state, setState] = useState<BoxModelState>(mission.initial);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const metrics = computeBoxModelMetrics(
    state,
    mission.containerWidthPx,
    mission.cardsCount,
  );
  const cssSnippet = generateCleanCssSnippet('box-model', state);

  function handleValidate() {
    const res = evaluateBoxModelMission(state, mission);
    setFeedback({ ok: res.ok, text: res.feedback });
    if (res.ok) onSuccess();
  }

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
      <p className="text-sm text-[var(--text-secondary)] prose-66ch">{mission.enunciado}</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Controles */}
        <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 text-xs">
          <div>
            <span className="block text-[var(--text-secondary)] mb-1.5">box-sizing</span>
            <div className="flex gap-2">
              {(['content-box', 'border-box'] as const).map((bs) => (
                <button
                  key={bs}
                  type="button"
                  onClick={() => {
                    setState((s) => ({ ...s, boxSizing: bs }));
                    setFeedback(null);
                  }}
                  className={`min-h-[32px] rounded-[var(--radius-sm)] border px-3 py-1 font-mono ${
                    state.boxSizing === bs
                      ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  {bs}
                </button>
              ))}
            </div>
          </div>

          {(
            [
              { key: 'width', label: 'width', min: 80, max: 360 },
              { key: 'padding', label: 'padding', min: 0, max: 40 },
              { key: 'border', label: 'border', min: 0, max: 12 },
              { key: 'margin', label: 'margin', min: 0, max: 24 },
            ] as const
          ).map((ctrl) => (
            <label key={ctrl.key} className="block">
              <div className="flex justify-between mb-1">
                <span className="font-mono text-[var(--text-secondary)]">{ctrl.label}</span>
                <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                  {state[ctrl.key]}px
                </span>
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                value={state[ctrl.key]}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setState((s) => ({ ...s, [ctrl.key]: val }));
                  setFeedback(null);
                }}
                className="w-full accent-[var(--sem-blue)]"
              />
            </label>
          ))}
        </div>

        {/* Preview Visual + Métricas */}
        <div className="space-y-3">
          <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 overflow-x-auto">
            <div className="mb-2 flex items-center justify-between text-2xs font-mono">
              <span className="text-[var(--text-muted)]">
                Container: {mission.containerWidthPx}px
              </span>
              <span
                className={
                  metrics.overflowPx > 0
                    ? 'text-[var(--sem-coral-text)] font-bold'
                    : 'text-[var(--sem-green-text)] font-bold'
                }
              >
                {metrics.overflowPx > 0
                  ? `Estouro +${metrics.overflowPx}px`
                  : `Cabe (${metrics.totalRowWidth}px)`}
              </span>
            </div>

            <div
              className={`inline-block border-2 border-dashed p-1 ${
                metrics.overflowPx > 0
                  ? 'border-[var(--sem-coral)] bg-[var(--sem-coral-bg)]'
                  : 'border-[var(--sem-green)] bg-[var(--bg-surface)]'
              }`}
            >
              <div
                className="flex items-start"
                style={{ width: `${mission.containerWidthPx}px` }}
              >
                {Array.from({ length: mission.cardsCount }, (_, idx) => (
                  <div
                    key={idx}
                    style={{
                      boxSizing: state.boxSizing,
                      width: `${state.width}px`,
                      padding: `${state.padding}px`,
                      borderWidth: `${state.border}px`,
                      borderStyle: 'solid',
                      borderColor: 'var(--sem-blue)',
                      margin: `${state.margin}px`,
                      flexShrink: 0,
                    }}
                    className="bg-[var(--sem-blue-bg)] text-center font-mono text-2xs text-[var(--text-primary)]"
                  >
                    Card {idx + 1} ({metrics.renderedWidth}px)
                  </div>
                ))}
              </div>
            </div>
          </div>

          <pre className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 font-mono text-xs text-[var(--text-secondary)]">
            {cssSnippet}
          </pre>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleValidate}
          className={buttonClasses({ variant: 'primary' })}
        >
          Validar Box Model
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

/** Um quadro com os itens arrumados por Flexbox: usado para o modelo e para o resultado do aluno. */
function FlexPreview({
  titulo,
  itens,
  layout,
  modelo = false,
}: {
  titulo: string;
  itens: string[];
  layout: FlexboxState;
  modelo?: boolean;
}) {
  return (
    <figure className="flex flex-col gap-1.5">
      <figcaption className="eyebrow text-[var(--text-muted)]">{titulo}</figcaption>
      <div
        style={{
          display: 'flex',
          flexDirection: layout.flexDirection,
          justifyContent: layout.justifyContent,
          alignItems: layout.alignItems,
          flexWrap: layout.flexWrap,
          gap: `${layout.gapPx}px`,
        }}
        className={`min-h-[180px] flex-1 rounded-[var(--radius-md)] border bg-[var(--bg-inset)] p-3 ${
          modelo ? 'border-dashed border-[var(--border-strong)]' : 'border-[var(--sem-blue-border)]'
        }`}
      >
        {itens.map((item) => (
          <div
            key={item}
            className={`rounded-[var(--radius-sm)] border px-3 py-2 font-mono text-xs font-semibold ${
              modelo
                ? 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                : 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
            }`}
          >
            {item}
          </div>
        ))}
      </div>
    </figure>
  );
}

function FlexboxMissionView({
  mission,
  alreadyCompleted,
  onSuccess,
}: {
  mission: CssFlexboxMission;
  alreadyCompleted: boolean;
  onSuccess: () => void;
}) {
  const [state, setState] = useState<FlexboxState>(mission.initial);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const cssSnippet = generateCleanCssSnippet('flexbox', state);
  const layoutModelo: FlexboxState = {
    flexDirection: mission.alvo.flexDirection,
    justifyContent: mission.alvo.justifyContent,
    alignItems: mission.alvo.alignItems,
    flexWrap: mission.alvo.flexWrap ?? mission.initial.flexWrap,
    gapPx: mission.alvo.gapMinPx ?? mission.initial.gapPx,
  };

  function handleValidate() {
    const res = evaluateFlexboxMission(state, mission.alvo);
    setFeedback({ ok: res.ok, text: res.feedback });
    if (res.ok) onSuccess();
  }

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
      <p className="text-sm text-[var(--text-secondary)] prose-66ch">{mission.enunciado}</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <FlexPreview titulo="Modelo: deixe igual a este" itens={mission.itemsLabels} layout={layoutModelo} modelo />
        <FlexPreview titulo="O seu" itens={mission.itemsLabels} layout={state} />

        <div className="space-y-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 text-xs">
          <div>
            <label className="block text-[var(--text-secondary)] mb-1">flex-direction</label>
            <select
              aria-label="flex-direction"
              value={state.flexDirection}
              onChange={(e) => {
                setState((s) => ({
                  ...s,
                  flexDirection: e.target.value as FlexboxState['flexDirection'],
                }));
                setFeedback(null);
              }}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[var(--text-primary)]"
            >
              <option value="row">row</option>
              <option value="column">column</option>
            </select>
          </div>

          <div>
            <label className="block text-[var(--text-secondary)] mb-1">justify-content</label>
            <select
              aria-label="justify-content"
              value={state.justifyContent}
              onChange={(e) => {
                setState((s) => ({
                  ...s,
                  justifyContent: e.target.value as FlexboxState['justifyContent'],
                }));
                setFeedback(null);
              }}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[var(--text-primary)]"
            >
              <option value="flex-start">flex-start</option>
              <option value="center">center</option>
              <option value="space-between">space-between</option>
              <option value="space-around">space-around</option>
            </select>
          </div>

          <div>
            <label className="block text-[var(--text-secondary)] mb-1">align-items</label>
            <select
              aria-label="align-items"
              value={state.alignItems}
              onChange={(e) => {
                setState((s) => ({
                  ...s,
                  alignItems: e.target.value as FlexboxState['alignItems'],
                }));
                setFeedback(null);
              }}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[var(--text-primary)]"
            >
              <option value="stretch">stretch</option>
              <option value="flex-start">flex-start</option>
              <option value="center">center</option>
              <option value="flex-end">flex-end</option>
            </select>
          </div>

          <div>
            <label className="block text-[var(--text-secondary)] mb-1">flex-wrap</label>
            <select
              aria-label="flex-wrap"
              value={state.flexWrap}
              onChange={(e) => {
                setState((s) => ({
                  ...s,
                  flexWrap: e.target.value as FlexboxState['flexWrap'],
                }));
                setFeedback(null);
              }}
              className="w-full rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-[var(--text-primary)]"
            >
              <option value="nowrap">nowrap</option>
              <option value="wrap">wrap</option>
            </select>
          </div>

          <label className="block">
            <div className="flex justify-between mb-1">
              <span className="font-mono text-[var(--text-secondary)]">gap</span>
              <span className="font-mono font-semibold text-[var(--text-primary)]">
                {state.gapPx}px
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={28}
              value={state.gapPx}
              onChange={(e) => {
                const v = Number(e.target.value);
                setState((s) => ({ ...s, gapPx: v }));
                setFeedback(null);
              }}
              className="w-full accent-[var(--sem-blue)]"
            />
          </label>
        </div>

        <pre className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 font-mono text-xs text-[var(--text-secondary)]">
          {cssSnippet}
        </pre>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleValidate}
          className={buttonClasses({ variant: 'primary' })}
        >
          Validar Flexbox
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
