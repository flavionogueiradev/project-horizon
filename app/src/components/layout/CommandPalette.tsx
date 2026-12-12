import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Code2, Compass, FlaskConical, Languages, Search, Shield, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BEECROWD_INDEX, SPRINTS } from '../../content/catalog-index.ts';
import glossaryJson from '../../content/glossary.json';
import { LAB_C_EXERCISES } from '../../content/lab/c-exercises.ts';
import { LESSON_CATALOG } from '../../content/lessons/index.ts';
import { normalizeSearchText } from '../../lib/keyboard.ts';
import { NAV_GROUPS } from './navigation.ts';
import type { GlossaryTerm } from '../../schemas/lesson.schema.ts';

const GLOSSARY_TERMS = glossaryJson.terms as GlossaryTerm[];

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface SearchResultItem {
  id: string;
  kind: 'pagina' | 'licao' | 'beecrowd' | 'glossario' | 'boss' | 'lab';
  title: string;
  subtitle: string;
  searchText: string;
  route: string;
  disponivel: boolean;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const navigate = useNavigate();

  const allItems = useMemo<SearchResultItem[]>(() => {
    const pages: SearchResultItem[] = NAV_GROUPS.flatMap((g) => g.itens).map((p) => ({
      id: `page-${p.rota}`,
      kind: 'pagina',
      title: p.nome,
      subtitle: p.dica,
      searchText: normalizeSearchText(`${p.nome} ${p.dica} ${p.busca}`),
      route: p.rota,
      disponivel: true,
    }));

    const lessons: SearchResultItem[] = LESSON_CATALOG.map((l) => {
      const title = `${l.id} — ${l.titulo}`;
      const subtitle = `${l.sprint !== null ? `Sprint ${l.sprint}` : 'Arsenal'} • ${l.objetivoPratico}`;
      return {
        id: `lesson-${l.id}`,
        kind: 'licao',
        title,
        subtitle,
        searchText: normalizeSearchText(`${title} ${subtitle} ${l.tags.join(' ')}`),
        route: `/licao/${l.id}`,
        disponivel: l.disponivel,
      };
    });

    const bosses: SearchResultItem[] = SPRINTS.map((sp) => {
      const title = `Chefão Sprint ${sp.sprint} — ${sp.marcoSprint.titulo}`;
      const subtitle = `Simulado de Marco • ${sp.marcoSprint.entregavelPratico}`;
      return {
        id: `boss-${sp.sprint}`,
        kind: 'boss',
        title,
        subtitle,
        searchText: normalizeSearchText(`${title} ${subtitle} boss sprint ${sp.sprint}`),
        route: `/sprint/${sp.sprint}/boss`,
        disponivel: true,
      };
    });

    const problems: SearchResultItem[] = BEECROWD_INDEX.map((p) => {
      const title = `Beecrowd ${p.id} — ${p.titulo}`;
      const subtitle = `${p.prioridade === 'essencial' ? 'Essencial' : 'Reforço'} • Bloco ${p.bloco} • ${p.conceitoPrincipal}`;
      return {
        id: `bee-${p.id}`,
        kind: 'beecrowd',
        title,
        subtitle,
        searchText: normalizeSearchText(`${title} ${subtitle}`),
        route: `/beecrowd/${p.id}`,
        disponivel: true,
      };
    });

    const glossary: SearchResultItem[] = GLOSSARY_TERMS.map((g) => {
      const title = `${g.pt} ↔ ${g.en}`;
      const subtitle = g.definicaoCurta;
      return {
        id: `term-${g.id}`,
        kind: 'glossario',
        title,
        subtitle,
        searchText: normalizeSearchText(`${title} ${subtitle}`),
        route: g.microLicao ? `/licao/${g.microLicao}` : '/trilhas',
        disponivel: true,
      };
    });

    const labItems: SearchResultItem[] = LAB_C_EXERCISES.map((e) => {
      const title = `Lab ${e.id} — ${e.titulo}`;
      const subtitle = `Exercício de C • ${e.conceito} • lição ${e.licaoRef}`;
      return {
        id: `lab-${e.id}`,
        kind: 'lab',
        title,
        subtitle,
        searchText: normalizeSearchText(`${title} ${subtitle} exercicio c`),
        route: `/lab?aba=c&ex=${e.id}`,
        disponivel: true,
      };
    });

    return [...pages, ...lessons, ...labItems, ...problems, ...bosses, ...glossary];
  }, []);

  const results = useMemo(() => {
    const q = normalizeSearchText(query.trim());
    if (!q) {
      return allItems.filter((i) => i.disponivel).slice(0, 10);
    }
    return allItems.filter((item) => item.searchText.includes(q)).slice(0, 12);
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    itemRefs.current[activeIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [open, activeIndex]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (results.length > 0) {
          setActiveIndex((i) => Math.min(results.length - 1, i + 1));
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (results.length > 0) {
          setActiveIndex((i) => Math.max(0, i - 1));
        }
      } else if (e.key === 'Enter' && results.length > 0 && results[activeIndex]) {
        if (document.activeElement?.tagName === 'BUTTON') return;
        e.preventDefault();
        navigate(results[activeIndex].route);
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, results, activeIndex, navigate, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 px-4 pt-16"
      role="dialog"
      aria-modal="true"
      aria-label="Busca rápida"
      data-modal-open="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-strong)] bg-[var(--bg-elevated)]"
        style={{ boxShadow: '0 12px 32px rgba(0,0,0,0.45)' }}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar lição, termo, exercício ou página (ex.: vetor, 1018, treino)"
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar busca"
            className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)]">
          {results.length === 0 ? (
            <li className="px-4 py-6 text-center text-sm text-[var(--text-muted)]">
              Nenhum resultado para "{query}".
            </li>
          ) : (
            results.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <li key={item.id}>
                  <button
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      navigate(item.route);
                      onClose();
                    }}
                    className={`w-full flex items-start gap-3 px-4 py-2.5 text-left transition-colors ${
                      selected ? 'bg-[var(--sem-blue-bg)]' : 'hover:bg-[var(--bg-surface)]'
                    }`}
                  >
                    <span className="mt-0.5 text-[var(--sem-blue-text)]">
                      {item.kind === 'pagina' && <Compass className="h-4 w-4" />}
                      {item.kind === 'licao' && <BookOpen className="h-4 w-4" />}
                      {item.kind === 'beecrowd' && <Code2 className="h-4 w-4" />}
                      {item.kind === 'glossario' && <Languages className="h-4 w-4" />}
                      {item.kind === 'boss' && <Shield className="h-4 w-4 text-[var(--sem-amber-text)]" />}
                      {item.kind === 'lab' && <FlaskConical className="h-4 w-4 text-[var(--sem-green-text)]" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {item.title}
                      </div>
                      <div className="truncate text-xs text-[var(--text-secondary)]">
                        {item.subtitle}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2 text-2xs text-[var(--text-muted)]">
          <span>↑↓ navegar • Enter abrir • Esc fechar</span>
          <span>Ctrl + K</span>
        </div>
      </div>
    </div>
  );
}
