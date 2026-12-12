import { useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { GRADE_TRAILS } from '../../content/catalog-index.ts';
import { computePace } from '../../engines/daily-plan/engine.ts';
import { loadInicioAulas, saveInicioAulas } from '../../lib/study-prefs.ts';
import { usePersistence } from '../../storage/PersistenceContext.tsx';

const LICOES_DA_GRADE = GRADE_TRAILS.flatMap((t) => t.licoesIds);

function formatarData(iso: string): string {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return new Date(ano, mes - 1, dia).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
}

/** Uma linha só: quanto falta para as aulas e o ritmo para chegar com a grade vista. */
export function PaceLine() {
  const { snapshot } = usePersistence();
  const [inicio, setInicio] = useState(loadInicioAulas);
  const [editando, setEditando] = useState(false);

  const concluidas = new Set(
    snapshot.lessonProgress.filter((lp) => lp.status === 'concluida').map((lp) => lp.lessonId),
  );
  const restantes = LICOES_DA_GRADE.filter((id) => !concluidas.has(id)).length;
  const ritmo = computePace({ inicioAulas: inicio.data, licoesRestantes: restantes });
  if (!ritmo) return null;

  const dias = `${ritmo.diasRestantes} ${ritmo.diasRestantes === 1 ? 'dia' : 'dias'}`;
  const plano =
    restantes === 0
      ? 'Você já viu a grade toda. Agora é Arsenal, treino misto e revisão.'
      : ritmo.apertado
        ? `Restam ${restantes} lições e não dá para ver tudo com calma. Faça os primeiros Sprints bem feitos: são a base do resto.`
        : `Restam ${restantes} ${restantes === 1 ? 'lição' : 'lições'}: com ${ritmo.porSemana} por semana você chega com a grade toda vista.`;

  return (
    <div className="flex items-start gap-2 text-xs text-[var(--text-secondary)]">
      <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
      <div className="min-w-0">
        <span className="tabular-nums">
          {ritmo.diasRestantes === 1 ? 'Falta' : 'Faltam'}{' '}
          <strong className="font-medium text-[var(--text-primary)]">{dias}</strong> para{' '}
          {formatarData(inicio.data)}
          {inicio.estimada ? ' (data estimada do início das aulas)' : ', início das aulas'}. {plano}
        </span>{' '}
        {editando ? (
          <input
            type="date"
            autoFocus
            defaultValue={inicio.data}
            aria-label="Data de início das aulas"
            onChange={(e) => {
              // Só grava data completa e futura: digitando o ano, o campo passa por valores como 0002.
              if (computePace({ inicioAulas: e.target.value, licoesRestantes: restantes })) {
                saveInicioAulas(e.target.value);
                setInicio({ data: e.target.value, estimada: false });
              }
            }}
            onBlur={() => setEditando(false)}
            className="ml-1 rounded border border-[var(--border-strong)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-xs text-[var(--text-primary)]"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditando(true)}
            className="underline underline-offset-2 hover:text-[var(--text-primary)]"
          >
            {inicio.estimada ? 'Informar a data certa' : 'Mudar data'}
          </button>
        )}
      </div>
    </div>
  );
}
