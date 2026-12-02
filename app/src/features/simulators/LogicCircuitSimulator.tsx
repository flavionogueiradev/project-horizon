import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  buildGateTruthTable,
  evaluateGate,
  evaluateLogicCircuitMission,
  getGateSymbol,
  usesInputB,
} from '../../engines/logic-circuit/engine.ts';
import type {
  LogicCircuitConfig,
  LogicCircuitMission,
  LogicGateType,
} from '../../schemas/challenge.schema.ts';

interface LogicCircuitSimulatorProps {
  config: LogicCircuitConfig;
  completedMissionIds: string[];
  onCompleteMission: (missionId: string) => void;
}

export function LogicCircuitSimulator({
  config,
  completedMissionIds,
  onCompleteMission,
}: LogicCircuitSimulatorProps) {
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

      <LogicCircuitMissionView
        key={mission.id}
        mission={mission}
        allowedGates={config.portasPermitidas}
        alreadyCompleted={completedMissionIds.includes(mission.id)}
        onSuccess={() => onCompleteMission(mission.id)}
      />
    </div>
  );
}

function LogicCircuitMissionView({
  mission,
  allowedGates,
  alreadyCompleted,
  onSuccess,
}: {
  mission: LogicCircuitMission;
  allowedGates: LogicGateType[];
  alreadyCompleted: boolean;
  onSuccess: () => void;
}) {
  const [selectedGate, setSelectedGate] = useState<LogicGateType>(
    mission.portaFixa ?? allowedGates[0],
  );
  const [inputA, setInputA] = useState<boolean>(mission.entradaAFixa ?? false);
  const [inputB, setInputB] = useState<boolean>(mission.entradaBFixa ?? false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const effectiveGate = mission.portaFixa ?? selectedGate;
  const effectiveA = mission.entradaAFixa ?? inputA;
  const effectiveB = mission.entradaBFixa ?? inputB;
  const hasB = usesInputB(effectiveGate);
  const output = evaluateGate(effectiveGate, effectiveA, effectiveB);
  const rows = buildGateTruthTable(effectiveGate);

  function handleValidate() {
    const res = evaluateLogicCircuitMission(mission, effectiveGate, effectiveA, effectiveB);
    setFeedback({ ok: res.ok, text: res.feedback });
    if (res.ok) onSuccess();
  }

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
      <p className="text-sm text-[var(--text-secondary)] prose-66ch">{mission.enunciado}</p>

      {/* Seletor de Porta */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[var(--text-muted)] mr-1">Porta:</span>
        {allowedGates.map((gate) => {
          const active = effectiveGate === gate;
          const locked = Boolean(mission.portaFixa);
          return (
            <button
              key={gate}
              type="button"
              disabled={locked}
              onClick={() => {
                setSelectedGate(gate);
                setFeedback(null);
              }}
              className={`min-h-[34px] rounded-[var(--radius-sm)] border px-3 py-1 font-mono text-xs font-semibold transition-colors ${
                active
                  ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
              } disabled:opacity-60`}
            >
              {gate} ({getGateSymbol(gate)})
            </button>
          );
        })}
      </div>

      {/* Circuito SVG Interativo */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
        <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={mission.entradaAFixa !== undefined}
                onClick={() => {
                  setInputA((v) => !v);
                  setFeedback(null);
                }}
                className={`min-h-[36px] rounded-[var(--radius-sm)] border px-3 py-1.5 font-mono text-xs font-bold transition-colors ${
                  effectiveA
                    ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                }`}
              >
                Entrada A: {effectiveA ? '1 (V)' : '0 (F)'}
              </button>

              {hasB ? (
                <button
                  type="button"
                  disabled={mission.entradaBFixa !== undefined}
                  onClick={() => {
                    setInputB((v) => !v);
                    setFeedback(null);
                  }}
                  className={`min-h-[36px] rounded-[var(--radius-sm)] border px-3 py-1.5 font-mono text-xs font-bold transition-colors ${
                    effectiveB
                      ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                  }`}
                >
                  Entrada B: {effectiveB ? '1 (V)' : '0 (F)'}
                </button>
              ) : (
                <div className="rounded-[var(--radius-sm)] border border-dashed border-[var(--border-subtle)] px-3 py-1.5 text-[11px] text-[var(--text-muted)]">
                  Porta unária (sem B)
                </div>
              )}
            </div>

            <svg
              viewBox="0 0 220 110"
              className="h-28 w-48 shrink-0"
              aria-label={`Circuito lógico ${effectiveGate}`}
            >
              {/* Fio A */}
              <line
                x1="8"
                y1={hasB ? 32 : 55}
                x2="75"
                y2={hasB ? 38 : 55}
                stroke={effectiveA ? 'var(--sem-blue)' : 'var(--sem-off)'}
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Fio B */}
              {hasB ? (
                <line
                  x1="8"
                  y1="78"
                  x2="75"
                  y2="72"
                  stroke={effectiveB ? 'var(--sem-blue)' : 'var(--sem-off)'}
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              ) : null}

              {/* Corpo da porta */}
              <rect
                x="75"
                y="22"
                width="74"
                height="66"
                rx="12"
                fill="var(--bg-surface)"
                stroke="var(--border-strong)"
                strokeWidth="2"
              />
              <text
                x="112"
                y="59"
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize="13"
                fontWeight="700"
                fontFamily="var(--font-mono)"
              >
                {effectiveGate}
              </text>

              {/* Fio saída */}
              <line
                x1="149"
                y1="55"
                x2="188"
                y2="55"
                stroke={output ? 'var(--sem-green)' : 'var(--sem-off)'}
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* LED saída */}
              <circle
                cx="198"
                cy="55"
                r="13"
                fill={output ? 'var(--sem-green)' : 'var(--bg-surface)'}
                stroke={output ? 'var(--sem-green)' : 'var(--sem-off)'}
                strokeWidth="2.5"
              />
              <text
                x="198"
                y="59"
                textAnchor="middle"
                fill={output ? '#000' : 'var(--text-muted)'}
                fontSize="11"
                fontWeight="700"
                fontFamily="var(--font-mono)"
              >
                {output ? '1' : '0'}
              </text>
            </svg>
          </div>
        </div>

        {/* Tabela-verdade compacta destacando linha ativa */}
        <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 overflow-x-auto">
          <div className="mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Tabela de Estado — {effectiveGate}
          </div>
          <table className="w-full text-center font-mono text-xs tabular-nums border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="py-1.5 px-2">A</th>
                {hasB ? <th className="py-1.5 px-2">B</th> : null}
                <th className="py-1.5 px-2 text-[var(--sem-green-text)]">Saída</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {rows.map((r, i) => {
                const isRowActive = r.a === effectiveA && (!hasB || r.b === effectiveB);
                return (
                  <tr
                    key={i}
                    className={
                      isRowActive
                        ? 'bg-[var(--sem-blue-bg)] font-bold text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }
                  >
                    <td className="py-1.5 px-2">{r.a ? '1 (V)' : '0 (F)'}</td>
                    {hasB ? <td className="py-1.5 px-2">{r.b ? '1 (V)' : '0 (F)'}</td> : null}
                    <td
                      className={`py-1.5 px-2 ${
                        r.output ? 'text-[var(--sem-green-text)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {r.output ? '1 (V)' : '0 (F)'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleValidate}
          className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          Verificar Missão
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
