import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { evaluateVennMission, type VennMission } from '../../engines/widgets/engine.ts';
import type { VennDiagramConfig, VennRegion } from '../../schemas/challenge.schema.ts';

interface VennDiagramWidgetProps {
  config: VennDiagramConfig;
  completedMissionIds: string[];
  onCompleteMission: (missionId: string) => void;
}

const REGION_LABELS: Record<VennRegion, string> = {
  so_A: 'Só A',
  intersecao: 'A ∩ B',
  so_B: 'Só B',
  fora: 'Fora (U)',
};

export function VennDiagramWidget({
  config,
  completedMissionIds,
  onCompleteMission,
}: VennDiagramWidgetProps) {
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

      <VennMissionView
        key={mission.id}
        config={config}
        mission={mission}
        alreadyCompleted={completedMissionIds.includes(mission.id)}
        onSuccess={() => onCompleteMission(mission.id)}
      />
    </div>
  );
}

function VennMissionView({
  config,
  mission,
  alreadyCompleted,
  onSuccess,
}: {
  config: VennDiagramConfig;
  mission: VennMission;
  alreadyCompleted: boolean;
  onSuccess: () => void;
}) {
  const [allocations, setAllocations] = useState<Record<string, VennRegion>>({});
  const [selectedRegions, setSelectedRegions] = useState<VennRegion[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  function toggleRegion(reg: VennRegion) {
    setSelectedRegions((prev) =>
      prev.includes(reg) ? prev.filter((r) => r !== reg) : [...prev, reg],
    );
    setFeedback(null);
  }

  function handleValidate() {
    const res = evaluateVennMission(mission, allocations, selectedRegions);
    setFeedback({ ok: res.ok, text: res.feedback });
    if (res.ok) onSuccess();
  }

  const isHighlighted = (r: VennRegion) => selectedRegions.includes(r);

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
      <p className="text-sm text-[var(--text-secondary)] prose-66ch">{mission.enunciado}</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
        {/* SVG Diagrama de Venn */}
        <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
          <svg viewBox="0 0 320 200" className="w-full h-48" aria-label="Diagrama de Venn">
            <rect
              x="8"
              y="8"
              width="304"
              height="184"
              rx="10"
              fill={isHighlighted('fora') ? 'var(--sem-amber-bg)' : 'var(--bg-surface)'}
              stroke={isHighlighted('fora') ? 'var(--sem-amber)' : 'var(--border-subtle)'}
              strokeWidth="1.5"
              className={mission.modo === 'destacar-operacao' ? 'cursor-pointer' : ''}
              onClick={() => {
                if (mission.modo === 'destacar-operacao') toggleRegion('fora');
              }}
            />
            <text x="18" y="26" fill="var(--text-muted)" fontSize="11" fontFamily="var(--font-mono)">
              Universo (U)
            </text>

            {/* Conjunto A */}
            <circle
              cx="125"
              cy="104"
              r="62"
              fill={isHighlighted('so_A') ? 'var(--sem-blue-bg)' : 'rgba(59,130,246,0.08)'}
              stroke="var(--sem-blue)"
              strokeWidth="2"
              className={mission.modo === 'destacar-operacao' ? 'cursor-pointer' : ''}
              onClick={() => {
                if (mission.modo === 'destacar-operacao') toggleRegion('so_A');
              }}
            />
            <text
              x="86"
              y="56"
              fill="var(--sem-blue-text)"
              fontSize="12"
              fontWeight="700"
              fontFamily="var(--font-mono)"
            >
              {config.rotuloA}
            </text>

            {/* Conjunto B */}
            <circle
              cx="195"
              cy="104"
              r="62"
              fill={isHighlighted('so_B') ? 'var(--sem-green-bg)' : 'rgba(34,197,94,0.08)'}
              stroke="var(--sem-green)"
              strokeWidth="2"
              className={mission.modo === 'destacar-operacao' ? 'cursor-pointer' : ''}
              onClick={() => {
                if (mission.modo === 'destacar-operacao') toggleRegion('so_B');
              }}
            />
            <text
              x="212"
              y="56"
              fill="var(--sem-green-text)"
              fontSize="12"
              fontWeight="700"
              fontFamily="var(--font-mono)"
            >
              {config.rotuloB}
            </text>

            {/* Zona central interativa */}
            <ellipse
              cx="160"
              cy="104"
              rx="26"
              ry="48"
              fill={isHighlighted('intersecao') ? 'var(--sem-amber-bg)' : 'transparent'}
              stroke={isHighlighted('intersecao') ? 'var(--sem-amber)' : 'transparent'}
              strokeDasharray="3 3"
              className={mission.modo === 'destacar-operacao' ? 'cursor-pointer' : ''}
              onClick={(e) => {
                if (mission.modo === 'destacar-operacao') {
                  e.stopPropagation();
                  toggleRegion('intersecao');
                }
              }}
            />
            <text
              x="160"
              y="107"
              textAnchor="middle"
              fill="var(--text-secondary)"
              fontSize="10"
              fontFamily="var(--font-mono)"
              pointerEvents="none"
            >
              A∩B
            </text>
          </svg>
        </div>

        {/* Controles da Missão */}
        {mission.modo === 'alocar-elementos' ? (
          <div className="space-y-2.5">
            {(mission.elementos ?? []).map((el) => (
              <div
                key={el.texto}
                className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3"
              >
                <div className="font-mono text-xs font-bold text-[var(--text-primary)] mb-2">
                  Elemento: {el.texto}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['so_A', 'intersecao', 'so_B', 'fora'] as const).map((reg) => (
                    <button
                      key={reg}
                      type="button"
                      onClick={() => {
                        setAllocations((prev) => ({ ...prev, [el.texto]: reg }));
                        setFeedback(null);
                      }}
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                        allocations[el.texto] === reg
                          ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {REGION_LABELS[reg]}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-xs text-[var(--text-secondary)]">
              Clique nas regiões abaixo (ou diretamente no diagrama SVG) para marcar a operação:
            </div>
            <div className="flex flex-wrap gap-2">
              {(['so_A', 'intersecao', 'so_B', 'fora'] as const).map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => toggleRegion(reg)}
                  className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-medium ${
                    isHighlighted(reg)
                      ? 'border-[var(--sem-amber)] bg-[var(--sem-amber-bg)] text-[var(--sem-amber-text)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)]'
                  }`}
                >
                  {REGION_LABELS[reg]}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleValidate}
          className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--sem-blue)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          Validar Diagrama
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
