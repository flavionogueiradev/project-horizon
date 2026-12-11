import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpenCheck,
  CheckCircle2,
  Code2,
  Globe,
  MousePointerClick,
  Tag,
} from 'lucide-react';
import { evaluateWebFlowMission, type WebFlowMission } from '../../engines/widgets/engine.ts';
import type { WebFlowMiniConfig } from '../../schemas/challenge.schema.ts';
import { SimulatorMissionShell } from './SimulatorMissionShell.tsx';
import { buttonClasses } from '../../components/ui/Button.tsx';

interface WebFlowMiniWidgetProps {
  config: WebFlowMiniConfig;
  completedMissionIds: string[];
  onCompleteMission: (missionId: string) => void;
}

const DISTRACTORS_BY_VARIANT: Record<WebFlowMiniConfig['variante'], string[]> = {
  'http-cycle': [
    'GET /pagina.html -> 200 OK',
    'POST /dados -> 201 Created',
    'GET /nao-existe -> 404 Not Found',
    'URL = Protocolo + Domínio + Caminho',
    'Servidor processa requisição e devolve HTML/CSS/JS',
  ],
  'dom-events': [
    "document.querySelector('#btn')",
    "btn.addEventListener('click', fn)",
    'localStorage.setItem(chave, json)',
    'Usar === para igualdade estrita sem coerção',
  ],
  'js-logica': [
    'function dobro(n) { n * 2; }',
    'notas.map(n => n >= 6)',
    'for (let i = 0; i <= v.length; i++)',
  ],
  'semantic-form': [
    '<header> + <nav> + <main> + <footer>',
    '<label for="email"> ligado ao <input id="email">',
    '<article> para conteúdo independente com sentido próprio',
    'Atributo alt descritivo em <img>',
  ],
  'vocab-monitoria': [
    'Edge Case (Caso de Borda): entrada extrema/limite que revela falhas ocultas',
    'Integer Division -> aplicar Type Casting explícito com (double) antes do operando',
    'Syntax Error acontece antes da execução; Logic Error gera resultado errado',
    'Off-by-one Error: erro de 1 unidade no limite do laço (< vs <=)',
  ],
};

export function WebFlowMiniWidget({
  config,
  completedMissionIds,
  onCompleteMission,
}: WebFlowMiniWidgetProps) {
  return (
    <SimulatorMissionShell
      missions={config.missoes}
      completedMissionIds={completedMissionIds}
      onCompleteMission={onCompleteMission}
    >
      {({ mission, alreadyCompleted, onSuccess }) => (
        <WebFlowMissionView
          key={mission.id}
          variante={config.variante}
          mission={mission}
          allMissions={config.missoes}
          alreadyCompleted={alreadyCompleted}
          onSuccess={onSuccess}
        />
      )}
    </SimulatorMissionShell>
  );
}

function WebFlowMissionView({
  variante,
  mission,
  allMissions,
  alreadyCompleted,
  onSuccess,
}: {
  variante: WebFlowMiniConfig['variante'];
  mission: WebFlowMission;
  allMissions: WebFlowMission[];
  alreadyCompleted: boolean;
  onSuccess: () => void;
}) {
  const [selected, setSelected] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const options = useMemo(() => {
    const pool = new Set<string>([mission.acaoEsperada]);
    for (const m of allMissions) pool.add(m.acaoEsperada);
    for (const d of DISTRACTORS_BY_VARIANT[variante]) {
      if (pool.size >= 4) break;
      pool.add(d);
    }
    return Array.from(pool).sort((a, b) => a.localeCompare(b));
  }, [mission.acaoEsperada, allMissions, variante]);

  function handleValidate() {
    const res = evaluateWebFlowMission(mission, selected);
    setFeedback({ ok: res.ok, text: res.feedback });
    if (res.ok) onSuccess();
  }

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
      <p className="text-sm text-[var(--text-secondary)] prose-66ch">{mission.enunciado}</p>

      {/* Diagrama SVG leve do fluxo */}
      <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 flex flex-wrap items-center justify-center gap-3 text-xs font-mono">
        <div className="flex items-center gap-1.5 rounded border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-3 py-2 text-[var(--sem-blue-text)]">
          {variante === 'http-cycle' ? (
            <Globe className="h-4 w-4" />
          ) : variante === 'dom-events' ? (
            <MousePointerClick className="h-4 w-4" />
          ) : variante === 'js-logica' ? (
            <Code2 className="h-4 w-4" />
          ) : variante === 'vocab-monitoria' ? (
            <BookOpenCheck className="h-4 w-4" />
          ) : (
            <Tag className="h-4 w-4" />
          )}
          <span>
            {variante === 'http-cycle'
              ? 'Navegador (Cliente)'
              : variante === 'dom-events'
                ? 'Evento do Usuário'
                : variante === 'js-logica'
                  ? 'Código JavaScript'
                  : variante === 'vocab-monitoria'
                    ? 'Diagnóstico de Monitoria'
                    : 'Estrutura HTML5'}
          </span>
        </div>

        <ArrowLeftRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />

        <div className="min-w-0 max-w-full break-words rounded border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-3 py-2 text-[var(--sem-green-text)]">
          {selected || 'Selecione a etapa/regra correta abaixo'}
        </div>
      </div>

      <div className="space-y-2">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => {
              setSelected(opt);
              setFeedback(null);
            }}
            className={`w-full min-h-[38px] rounded-[var(--radius-sm)] border px-3 py-2 text-left font-mono text-xs transition-colors ${
              selected === opt
                ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          disabled={!selected}
          onClick={handleValidate}
          className={buttonClasses({ variant: 'primary' })}
        >
          Confirmar Fluxo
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
