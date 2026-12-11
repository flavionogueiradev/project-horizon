import { useMemo, useState } from 'react';
import { CheckCircle2, PenLine } from 'lucide-react';
import { buttonClasses } from '../../components/ui/Button.tsx';
import {
  LACUNA,
  avaliarEscolha,
  avaliarPalavraClicada,
  montarFraseCorrigida,
  tokenizarFrase,
} from '../../engines/frase-lab/engine.ts';
import type { FraseLabConfig, FraseLabMission } from '../../schemas/challenge.schema.ts';
import { SimulatorMissionShell } from './SimulatorMissionShell.tsx';

interface FraseLabWidgetProps {
  config: FraseLabConfig;
  completedMissionIds: string[];
  onCompleteMission: (missionId: string) => void;
}

export function FraseLabWidget({
  config,
  completedMissionIds,
  onCompleteMission,
}: FraseLabWidgetProps) {
  return (
    <SimulatorMissionShell
      missions={config.missoes}
      completedMissionIds={completedMissionIds}
      onCompleteMission={onCompleteMission}
    >
      {({ mission, alreadyCompleted, onSuccess }) => (
        <FraseLabMissionView
          key={mission.id}
          mission={mission}
          alreadyCompleted={alreadyCompleted}
          onSuccess={onSuccess}
        />
      )}
    </SimulatorMissionShell>
  );
}

type Feedback = { ok: boolean; text: string } | null;

function FraseLabMissionView({
  mission,
  alreadyCompleted,
  onSuccess,
}: {
  mission: FraseLabMission;
  alreadyCompleted: boolean;
  onSuccess: () => void;
}) {
  const acharErro = mission.modo === 'achar-erro';
  const tokens = useMemo(() => tokenizarFrase(mission.frase), [mission.frase]);
  const [palavraIdx, setPalavraIdx] = useState<number | null>(null);
  const [palavraOk, setPalavraOk] = useState(!acharErro);
  const [escolha, setEscolha] = useState('');
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [resolvida, setResolvida] = useState(false);

  function handleClickPalavra(idx: number) {
    if (resolvida) return;
    setPalavraIdx(idx);
    const res = avaliarPalavraClicada(mission, idx);
    setPalavraOk(res.ok);
    setFeedback({ ok: res.ok, text: res.feedback });
  }

  function handleConfirmar() {
    if (!escolha) return;
    const res = avaliarEscolha(mission, escolha);
    setFeedback({ ok: res.ok, text: res.feedback });
    if (res.ok) {
      setResolvida(true);
      onSuccess();
    }
  }

  const fraseFinal = resolvida ? montarFraseCorrigida(mission, mission.correta) : null;

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
      <p className="text-sm text-[var(--text-secondary)] prose-66ch">{mission.enunciado}</p>

      <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4">
        <div className="eyebrow mb-2 flex items-center gap-1.5 text-[var(--text-muted)]">
          <PenLine className="h-3.5 w-3.5" />
          {acharErro ? '1. Clique na palavra errada' : 'Complete a frase'}
        </div>

        {acharErro ? (
          <p className="flex flex-wrap gap-x-1 gap-y-1.5 text-base sm:text-lg leading-relaxed">
            {tokens.map((t, idx) => {
              const selected = palavraIdx === idx;
              const certa = selected && palavraOk;
              return (
                <button
                  key={`${t.texto}-${idx}`}
                  type="button"
                  onClick={() => handleClickPalavra(idx)}
                  disabled={resolvida}
                  className={`rounded px-1 py-0.5 transition-colors ${
                    certa
                      ? 'bg-[var(--sem-amber-bg)] text-[var(--sem-amber-text)] underline decoration-wavy decoration-[var(--sem-coral)] underline-offset-4'
                      : selected
                        ? 'bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]'
                        : 'text-[var(--text-primary)] hover:bg-[var(--sem-blue-bg)]'
                  }`}
                >
                  {t.texto}
                </button>
              );
            })}
          </p>
        ) : (
          <p className="text-base sm:text-lg leading-relaxed text-[var(--text-primary)]">
            {mission.frase.split(LACUNA).map((parte, idx, arr) => (
              <span key={idx}>
                {parte}
                {idx < arr.length - 1 ? (
                  <span className="mx-1 inline-block min-w-[3.5rem] rounded border-b-2 border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] px-2 text-center font-semibold text-[var(--sem-blue-text)]">
                    {escolha || '?'}
                  </span>
                ) : null}
              </span>
            ))}
          </p>
        )}

        {fraseFinal ? (
          <p className="mt-3 flex items-start gap-1.5 border-t border-[var(--border-subtle)] pt-3 text-sm text-[var(--sem-green-text)]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{fraseFinal}</span>
          </p>
        ) : null}
      </div>

      {palavraOk ? (
        <div className="space-y-2">
          <div className="eyebrow text-[var(--text-muted)]">
            {acharErro ? '2. Escolha a forma correta' : 'Escolha a forma correta'}
          </div>
          <div className="flex flex-wrap gap-2">
            {mission.opcoes.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={resolvida}
                onClick={() => {
                  setEscolha(opt);
                  setFeedback(null);
                }}
                className={`min-h-[38px] min-w-[3.5rem] rounded-[var(--radius-sm)] border px-3 py-1.5 text-sm font-medium transition-colors ${
                  escolha === opt
                    ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        {palavraOk && !resolvida ? (
          <button
            type="button"
            disabled={!escolha}
            onClick={handleConfirmar}
            className={buttonClasses({ variant: 'primary' })}
          >
            Conferir
          </button>
        ) : (
          <span />
        )}
        {alreadyCompleted ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sem-green-text)]">
            <CheckCircle2 className="h-4 w-4" />
            Missão concluída
          </span>
        ) : null}
      </div>

      {feedback ? (
        <div
          role="status"
          className={`rounded-[var(--radius-md)] border p-3 text-xs leading-relaxed ${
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
