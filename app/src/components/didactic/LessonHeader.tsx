import { Fragment, useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Languages } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { BilingualTerm, Trail } from '../../schemas/lesson.schema.ts';

interface LessonHeaderProps {
  lessonId: string;
  titulo: string;
  sprint: number | null;
  tempoEstimadoMin: number;
  objetivoPratico: string;
  trail?: Trail;
  termosChave: BilingualTerm[];
  /** Lições da grade que convém fazer antes (só nas trilhas extras). */
  depoisDe?: string[];
}

export function LessonHeader({
  lessonId,
  titulo,
  sprint,
  tempoEstimadoMin,
  objetivoPratico,
  trail,
  termosChave,
  depoisDe = [],
}: LessonHeaderProps) {
  const [vocabOpen, setVocabOpen] = useState(false);

  return (
    <header className="mb-2.5 border-b border-[var(--border-subtle)] pb-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-2xs font-medium">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-1.5 py-0.5 font-mono font-bold text-[var(--sem-blue-text)]">
            {lessonId}
          </span>
          <span className="text-[var(--text-secondary)]">
            {sprint !== null ? `Sprint ${sprint}` : 'Além da grade'}
            {trail ? ` • ${trail.tituloCurto}` : ''}
          </span>
          <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
            • <Clock className="h-3 w-3" />
            {tempoEstimadoMin} min
          </span>
          {depoisDe.length > 0 ? (
            <span className="text-[var(--text-muted)]">
              • Faça antes:{' '}
              {depoisDe.map((id, idx) => (
                <Fragment key={id}>
                  {idx > 0 ? ' e ' : ''}
                  <Link
                    to={`/licao/${id}`}
                    className="font-mono text-[var(--text-secondary)] underline underline-offset-2 hover:text-[var(--text-primary)]"
                  >
                    {id}
                  </Link>
                </Fragment>
              ))}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => setVocabOpen((v) => !v)}
          aria-expanded={vocabOpen}
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-2xs transition-colors ${
            vocabOpen
              ? 'border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Languages className="h-3 w-3" />
          <span>Vocabulário PT↔EN ({termosChave.length})</span>
          {vocabOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>
      </div>

      <h1 className="mt-1 text-lg sm:text-xl font-bold leading-snug text-[var(--text-primary)] break-words">
        {titulo}
      </h1>
      <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)] break-words">
        <strong className="font-medium text-[var(--text-primary)]">Objetivo:</strong>{' '}
        {objetivoPratico}
      </p>

      {vocabOpen ? (
        <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {termosChave.map((term) => (
            <div
              key={term.en}
              className="rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-xs"
            >
              <div className="font-semibold text-[var(--sem-blue-text)]">
                {term.pt} ↔ {term.en}
              </div>
              <p className="mt-0.5 text-[var(--text-secondary)] leading-snug">
                {term.definicaoCurta}
              </p>
            </div>
          ))}
        </div>
      ) : null}
    </header>
  );
}
