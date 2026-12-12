import { useEffect } from 'react';
import { BookOpen, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { getLessonCatalogItem } from '../../content/lessons/index.ts';
import { usePersistence } from '../../storage/PersistenceContext.tsx';
import { NAV_GROUPS, isNavItemActive } from './navigation.ts';

interface TrailsDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function TrailsDrawer({ open, onClose }: TrailsDrawerProps) {
  const { snapshot } = usePersistence();
  const location = useLocation();

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  if (!open) return null;

  const inProgressLesson = [...snapshot.lessonProgress]
    .filter((lp) => lp.status === 'em_andamento')
    .sort((a, b) => {
      const ta = Date.parse(a.atualizadaEm ?? a.iniciadaEm) || 0;
      const tb = Date.parse(b.atualizadaEm ?? b.iniciadaEm) || 0;
      return tb - ta;
    })[0];
  const inProgressMeta = inProgressLesson
    ? getLessonCatalogItem(inProgressLesson.lessonId)
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      data-modal-open="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="h-full w-80 max-w-[85vw] overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">Project Horizon</div>
            <div className="text-xs text-[var(--text-muted)]">1º período de SI, UNIPAM</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {inProgressLesson && inProgressMeta ? (
          <Link
            to={`/licao/${inProgressMeta.id}`}
            onClick={onClose}
            className="mt-4 flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-2.5 py-2 text-xs text-[var(--text-primary)] hover:opacity-90 transition-colors"
          >
            <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sem-blue-text)]" />
            <div>
              <span className="text-[var(--sem-blue-text)]">Continuar de onde parou</span>
              <div className="mt-0.5">
                <span className="font-mono font-bold">{inProgressMeta.id}</span>{' '}
                {inProgressMeta.titulo}
              </div>
              <div className="mt-0.5 text-2xs text-[var(--text-secondary)]">
                Passo {inProgressLesson.passoAtual} de 6
              </div>
            </div>
          </Link>
        ) : null}

        <nav className="mt-4 space-y-4">
          {NAV_GROUPS.map((grupo) => (
            <div key={grupo.titulo}>
              <div className="px-2.5 pb-1 text-xs font-semibold text-[var(--text-muted)]">
                {grupo.titulo}
              </div>
              <ul className="space-y-0.5">
                {grupo.itens.map((item) => {
                  const Icone = item.icone;
                  const ativo = isNavItemActive(item, location);
                  return (
                    <li key={item.rota}>
                      <Link
                        to={item.rota}
                        onClick={onClose}
                        aria-current={ativo ? 'page' : undefined}
                        className={`flex items-center gap-3 rounded-[var(--radius-sm)] px-2.5 py-2 transition-colors ${
                          ativo ? 'bg-[var(--sem-blue-bg)]' : 'hover:bg-[var(--bg-elevated)]'
                        }`}
                      >
                        <Icone
                          className={`h-4 w-4 shrink-0 ${
                            ativo ? 'text-[var(--sem-blue-text)]' : 'text-[var(--text-secondary)]'
                          }`}
                        />
                        <span className="min-w-0">
                          <span className="block text-sm text-[var(--text-primary)]">
                            {item.nome}
                          </span>
                          <span className="block truncate text-2xs text-[var(--text-muted)]">
                            {item.dica}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </div>
  );
}
