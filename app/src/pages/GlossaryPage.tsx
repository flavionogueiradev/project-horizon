import { useMemo, useState } from 'react';
import { Eye, Search, Volume2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { TRAILS, getTrailById } from '../content/catalog-index.ts';
import glossaryJson from '../content/glossary.json';
import { normalizeSearchText } from '../lib/keyboard.ts';
import { useSpeakEnglish } from '../lib/speech.ts';
import type { GlossaryTerm, TrailId } from '../schemas/lesson.schema.ts';

const TERMS = [...(glossaryJson.terms as GlossaryTerm[])].sort((a, b) =>
  a.pt.localeCompare(b.pt, 'pt-BR'),
);

export function GlossaryPage() {
  const [searchParams] = useSearchParams();
  const [busca, setBusca] = useState(searchParams.get('q') ?? '');
  const [trilha, setTrilha] = useState<TrailId | 'todas'>('todas');
  const [esconder, setEsconder] = useState(false);
  const [abertos, setAbertos] = useState<ReadonlySet<string>>(new Set());
  const speak = useSpeakEnglish();

  const termos = useMemo(() => {
    const q = normalizeSearchText(busca.trim());
    return TERMS.filter(
      (t) =>
        (trilha === 'todas' || t.trilha === trilha) &&
        (!q || normalizeSearchText(`${t.pt} ${t.en} ${t.definicaoCurta}`).includes(q)),
    );
  }, [busca, trilha]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">Glossário</h1>
        <p className="prose-66ch text-sm text-[var(--text-secondary)]">
          O nome certo em português, o nome em inglês que aparece no código e na documentação, e o
          que significa em uma frase. Use antes de apresentar um projeto.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 focus-within:border-[var(--sem-blue)]">
          <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar: laço, vetor, crase..."
            aria-label="Buscar termo"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
        </label>
        <select
          value={trilha}
          onChange={(e) => setTrilha(e.target.value as TrailId | 'todas')}
          aria-label="Filtrar por matéria"
          className="rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-inset)] px-3 py-2 text-sm text-[var(--text-primary)]"
        >
          <option value="todas">Todas as matérias</option>
          {TRAILS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.tituloCurto}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-pressed={esconder}
          onClick={() => {
            setEsconder((v) => !v);
            setAbertos(new Set());
          }}
          className={`min-h-[38px] rounded-[var(--radius-sm)] border px-3 py-1.5 text-xs font-medium transition-colors ${
            esconder
              ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
              : 'border-[var(--border-strong)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {esconder ? 'Treinando: definições escondidas' : 'Esconder definições para treinar'}
        </button>
      </div>

      <p aria-live="polite" className="text-xs tabular-nums text-[var(--text-muted)]">
        {termos.length === 0
          ? 'Nenhum termo encontrado. Tente uma palavra mais curta.'
          : `${termos.length} ${termos.length === 1 ? 'termo' : 'termos'}`}
      </p>

      <ul className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {termos.map((t) => {
          const escondido = esconder && !abertos.has(t.id);
          return (
            <li
              key={t.id}
              className="flex flex-col gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
            >
              <div className="text-sm font-semibold text-[var(--text-primary)]">{t.pt}</div>
              <div className="flex items-center gap-1.5 text-xs text-[var(--sem-blue-text)]">
                <span lang="en">{t.en}</span>
                {speak ? (
                  <button
                    type="button"
                    onClick={() => speak(t.en)}
                    aria-label={`Ouvir a pronúncia de ${t.en}`}
                    title="Ouvir em inglês"
                    className="rounded p-1 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
              {escondido ? (
                <button
                  type="button"
                  onClick={() => setAbertos((prev) => new Set(prev).add(t.id))}
                  className="inline-flex min-h-[34px] items-center gap-1.5 self-start rounded-[var(--radius-sm)] border border-dashed border-[var(--border-strong)] px-3 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Diga em voz alta e confira
                </button>
              ) : (
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {t.definicaoCurta}
                </p>
              )}
              <div className="mt-auto pt-0.5 text-2xs text-[var(--text-muted)]">
                {getTrailById(t.trilha)?.tituloCurto}
                {t.microLicao ? (
                  <>
                    {' · '}
                    <Link
                      to={`/licao/${t.microLicao}`}
                      className="underline underline-offset-2 hover:text-[var(--text-primary)]"
                    >
                      lição {t.microLicao}
                    </Link>
                  </>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
