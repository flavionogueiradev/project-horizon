import { useId, useState } from 'react';
import { evaluateVennMission, type VennMission } from '../../engines/widgets/engine.ts';
import type { VennDiagramConfig, VennRegion } from '../../schemas/challenge.schema.ts';
import { SimulatorMissionShell } from './SimulatorMissionShell.tsx';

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
  return (
    <SimulatorMissionShell
      missions={config.missoes}
      completedMissionIds={completedMissionIds}
      onCompleteMission={onCompleteMission}
    >
      {({ mission, alreadyCompleted, onSuccess }) => (
        <VennMissionView
          key={mission.id}
          config={config}
          mission={mission}
          alreadyCompleted={alreadyCompleted}
          onSuccess={onSuccess}
        />
      )}
    </SimulatorMissionShell>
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
  const uid = useId().replace(/:/g, '');
  const clipAId = `venn-clip-a-${uid}`;
  const maskOnlyAId = `venn-mask-only-a-${uid}`;
  const maskOnlyBId = `venn-mask-only-b-${uid}`;
  const maskOutsideId = `venn-mask-outside-${uid}`;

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

  const elementsByRegion: Record<VennRegion, string[]> = {
    so_A: [],
    intersecao: [],
    so_B: [],
    fora: [],
  };
  if (mission.modo === 'alocar-elementos') {
    for (const el of mission.elementos ?? []) {
      const reg = allocations[el.texto];
      if (reg) elementsByRegion[reg].push(el.texto);
    }
  }

  const regionAnchor: Record<VennRegion, { x: number; y: number; color: string }> = {
    so_A: { x: 100, y: 98, color: 'var(--sem-blue-text)' },
    intersecao: { x: 170, y: 126, color: 'var(--sem-amber-text)' },
    so_B: { x: 240, y: 98, color: 'var(--sem-green-text)' },
    fora: { x: 34, y: 184, color: 'var(--text-primary)' },
  };

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
      <p className="text-sm text-[var(--text-secondary)] prose-66ch">{mission.enunciado}</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
        {/* SVG Diagrama de Venn */}
        <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3">
          <svg viewBox="0 0 340 220" className="w-full h-52" aria-label="Diagrama de Venn">
            <defs>
              <clipPath id={clipAId}>
                <circle cx="132" cy="112" r="62" />
              </clipPath>
              <mask id={maskOnlyAId}>
                <rect x="0" y="0" width="340" height="220" fill="white" />
                <circle cx="208" cy="112" r="62" fill="black" />
              </mask>
              <mask id={maskOnlyBId}>
                <rect x="0" y="0" width="340" height="220" fill="white" />
                <circle cx="132" cy="112" r="62" fill="black" />
              </mask>
              <mask id={maskOutsideId}>
                <rect x="0" y="0" width="340" height="220" fill="white" />
                <circle cx="132" cy="112" r="62" fill="black" />
                <circle cx="208" cy="112" r="62" fill="black" />
              </mask>
            </defs>

            {/* Fundo base do Universo */}
            <rect
              x="8"
              y="8"
              width="324"
              height="204"
              rx="10"
              fill="var(--bg-surface)"
              stroke={isHighlighted('fora') ? 'var(--sem-amber)' : 'var(--border-subtle)'}
              strokeWidth="1.5"
            />

            {/* Região Fora (U \ (A ∪ B)) com máscara real */}
            <rect
              x="8"
              y="8"
              width="324"
              height="204"
              rx="10"
              mask={`url(#${maskOutsideId})`}
              fill={isHighlighted('fora') ? 'rgba(245, 158, 11, 0.28)' : 'transparent'}
              className={mission.modo === 'destacar-operacao' ? 'cursor-pointer' : ''}
              onClick={() => {
                if (mission.modo === 'destacar-operacao') toggleRegion('fora');
              }}
            />

            <text
              x="18"
              y="23"
              fill="var(--text-muted)"
              fontSize="11"
              fontFamily="var(--font-mono)"
              pointerEvents="none"
            >
              Universo (U)
            </text>

            {/* Rótulo A (acima do círculo A para dar respiro) */}
            <text
              x="18"
              y="40"
              textAnchor="start"
              fill="var(--sem-blue-text)"
              fontSize="10"
              fontWeight="700"
              fontFamily="var(--font-mono)"
              pointerEvents="none"
            >
              {config.rotuloA}
            </text>

            {/* Só A (exclui A ∩ B via mask) */}
            <circle
              cx="132"
              cy="112"
              r="62"
              mask={`url(#${maskOnlyAId})`}
              fill={isHighlighted('so_A') ? 'rgba(59, 130, 246, 0.48)' : 'rgba(59,130,246,0.10)'}
              className={mission.modo === 'destacar-operacao' ? 'cursor-pointer' : ''}
              onClick={() => {
                if (mission.modo === 'destacar-operacao') toggleRegion('so_A');
              }}
            />

            {/* Só B (exclui A ∩ B via mask) */}
            <circle
              cx="208"
              cy="112"
              r="62"
              mask={`url(#${maskOnlyBId})`}
              fill={isHighlighted('so_B') ? 'rgba(34, 197, 94, 0.48)' : 'rgba(34,197,94,0.10)'}
              className={mission.modo === 'destacar-operacao' ? 'cursor-pointer' : ''}
              onClick={() => {
                if (mission.modo === 'destacar-operacao') toggleRegion('so_B');
              }}
            />

            {/* Interseção A ∩ B (lente exata usando clipPath de A sobre B) */}
            <circle
              cx="208"
              cy="112"
              r="62"
              clipPath={`url(#${clipAId})`}
              fill={
                isHighlighted('intersecao')
                  ? 'rgba(245, 158, 11, 0.56)'
                  : 'rgba(148, 163, 184, 0.08)'
              }
              className={mission.modo === 'destacar-operacao' ? 'cursor-pointer' : ''}
              onClick={(e) => {
                if (mission.modo === 'destacar-operacao') {
                  e.stopPropagation();
                  toggleRegion('intersecao');
                }
              }}
            />

            {/* Contornos dos conjuntos por cima */}
            <circle
              cx="132"
              cy="112"
              r="62"
              fill="none"
              stroke="var(--sem-blue)"
              strokeWidth={isHighlighted('so_A') ? 3 : 2}
              pointerEvents="none"
            />
            <circle
              cx="208"
              cy="112"
              r="62"
              fill="none"
              stroke="var(--sem-green)"
              strokeWidth={isHighlighted('so_B') ? 3 : 2}
              pointerEvents="none"
            />

            <text
              x="170"
              y="108"
              textAnchor="middle"
              fill={isHighlighted('intersecao') ? 'var(--sem-amber-text)' : 'var(--text-secondary)'}
              fontSize="10"
              fontWeight="700"
              fontFamily="var(--font-mono)"
              pointerEvents="none"
            >
              A∩B
            </text>

            {/* Rótulo B (abaixo do círculo B para dar respiro) */}
            <text
              x="322"
              y="201"
              textAnchor="end"
              fill="var(--sem-green-text)"
              fontSize="10"
              fontWeight="700"
              fontFamily="var(--font-mono)"
              pointerEvents="none"
            >
              {config.rotuloB}
            </text>

            {/* Badges dos elementos alocados no modo alocar-elementos */}
            {mission.modo === 'alocar-elementos'
              ? (['so_A', 'intersecao', 'so_B', 'fora'] as const).map((reg) => {
                  const items = elementsByRegion[reg];
                  const base = regionAnchor[reg];
                  return items.map((label, idx) => {
                    const textVal = label.length > 6 ? `${label.slice(0, 5)}…` : label;
                    const badgeW = Math.max(22, textVal.length * 7 + 10);
                    const offsetX =
                      reg === 'fora' ? idx * (badgeW + 4) : ((idx % 2) - 0.5 * (items.length > 1 ? 1 : 0)) * (badgeW + 4);
                    const offsetY = reg === 'fora' ? 0 : Math.floor(idx / 2) * 20;
                    const cx = base.x + offsetX;
                    const cy = base.y + offsetY;
                    return (
                      <g key={`${reg}-${label}`} pointerEvents="none">
                        <rect
                          x={cx - badgeW / 2}
                          y={cy - 9}
                          width={badgeW}
                          height="18"
                          rx="5"
                          fill="var(--bg-elevated)"
                          stroke={base.color}
                          strokeWidth="1.2"
                        />
                        <text
                          x={cx}
                          y={cy + 3.5}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="var(--font-mono)"
                          fill="var(--text-primary)"
                        >
                          {textVal}
                        </text>
                      </g>
                    );
                  });
                })
              : null}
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
            <div className="text-xs text-[var(--text-muted)]">
              {selectedRegions.length > 0
                ? `Selecionadas: ${selectedRegions.map((r) => REGION_LABELS[r]).join(', ')}`
                : 'Nenhuma região selecionada — clique em uma região e depois em "Validar Diagrama"'}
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
          <span className="text-xs font-medium text-[var(--sem-green-text)]">
            ✓ Missão concluída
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
