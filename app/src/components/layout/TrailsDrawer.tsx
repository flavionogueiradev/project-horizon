import { useEffect } from 'react';
import {
  BarChart3,
  BookOpen,
  Code2,
  Home,
  Layers,
  RotateCw,
  Settings,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { TRAILS } from '../../content/catalog.ts';
import { getLessonCatalogItem } from '../../content/lessons/index.ts';
import { usePersistence } from '../../storage/PersistenceContext.tsx';

interface TrailsDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function TrailsDrawer({ open, onClose }: TrailsDrawerProps) {
  const { snapshot } = usePersistence();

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

  const inProgressLesson = snapshot.lessonProgress.find(
    (lp) => lp.status === 'em_andamento',
  );
  const inProgressMeta = inProgressLesson
    ? getLessonCatalogItem(inProgressLesson.lessonId)
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-label="Navegação de trilhas"
      data-modal-open="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="h-full w-80 max-w-[85vw] overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">Project Horizon</div>
            <div className="text-xs text-[var(--text-muted)]">1º Período SI — UNIPAM</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="mt-4 space-y-1">
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <Home className="h-4 w-4 text-[var(--sem-blue-text)]" />
            <span>Home / Próximo Passo</span>
          </Link>
          <Link
            to="/trilhas"
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <Layers className="h-4 w-4 text-[var(--sem-blue-text)]" />
            <span>Jornada em 4 Sprints (29)</span>
          </Link>
          <Link
            to="/beecrowd"
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <Code2 className="h-4 w-4 text-[var(--sem-amber-text)]" />
            <span>Companheiro Beecrowd</span>
          </Link>
          <Link
            to="/revisao"
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <RotateCw className="h-4 w-4 text-[var(--sem-green-text)]" />
            <span>Sessão de Revisão FSRS</span>
          </Link>
          <Link
            to="/dominio"
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <BarChart3 className="h-4 w-4 text-[var(--sem-green-text)]" />
            <span>Painel de Domínio Real</span>
          </Link>
          <Link
            to="/config"
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <Settings className="h-4 w-4 text-[var(--text-secondary)]" />
            <span>Configurações & Backup</span>
          </Link>
        </nav>

        {inProgressLesson && inProgressMeta ? (
          <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
            <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Lição em Andamento
            </div>
            <Link
              to={`/licao/${inProgressMeta.id}`}
              onClick={onClose}
              className="mt-2 flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-2.5 py-2 text-xs text-[var(--text-primary)] hover:opacity-90"
            >
              <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sem-blue-text)]" />
              <div>
                <span className="font-mono font-bold text-[var(--sem-blue-text)]">
                  {inProgressMeta.id}
                </span>{' '}
                — {inProgressMeta.titulo}
                <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                  Passo {inProgressLesson.passoAtual}/6
                </div>
              </div>
            </Link>
          </div>
        ) : null}

        <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
          <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
            5 Trilhas do 1º Período
          </div>
          <div className="mt-2 space-y-1">
            {TRAILS.map((t) => (
              <Link
                key={t.id}
                to={`/trilhas?trilha=${t.id}`}
                onClick={onClose}
                className="flex items-center justify-between rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
              >
                <span>
                  {t.ordem}. {t.tituloCurto}
                </span>
                <span className="font-mono text-[var(--text-muted)]">{t.totalLicoes} lições</span>
              </Link>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
