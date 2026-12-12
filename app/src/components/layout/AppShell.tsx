import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Download, Info, Menu, Search } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import {
  BEECROWD_INDEX,
  CHALLENGE_INDEX,
  TRAILS,
  getBeecrowdIndexById,
  getSprintByNumber,
} from '../../content/catalog-index.ts';
import { getLessonCatalogItem } from '../../content/lessons/index.ts';
import { buildDailyQueue } from '../../engines/fsrs/engine.ts';
import { computeDomainMetrics } from '../../engines/metrics/engine.ts';
import { exportAndDownloadBackup, needsBackupReminder } from '../../storage/backup.ts';
import { usePersistence } from '../../storage/PersistenceContext.tsx';
import { PauseZeigarnikModal } from '../session/PauseZeigarnikModal.tsx';
import { useSessionActions } from '../session/SessionContext.tsx';
import { SessionTimerPill } from '../session/SessionTimerPill.tsx';
import { buttonClasses } from '../ui/Button.tsx';
import { NAV_ITEMS, NAV_SHORTCUTS, isNavItemActive } from './navigation.ts';
import { TrailsDrawer } from './TrailsDrawer.tsx';

const CommandPalette = lazy(() =>
  import('./CommandPalette.tsx').then((m) => ({ default: m.CommandPalette })),
);

function resolveRouteLabel(location: { pathname: string; search: string }): string {
  const item = NAV_ITEMS.find((i) => isNavItemActive(i, location));
  if (item) return item.nome;
  const { pathname } = location;
  if (pathname.startsWith('/licao/')) {
    const id = pathname.replace('/licao/', '');
    const meta = getLessonCatalogItem(id);
    return meta ? `${meta.id} — ${meta.titulo}` : `Lição ${id}`;
  }
  if (pathname.startsWith('/sprint/') && pathname.endsWith('/boss')) {
    const num = Number(pathname.split('/')[2]) as 1 | 2 | 3 | 4;
    const sp = getSprintByNumber(num);
    return sp ? `Chefão Sprint ${sp.sprint} — ${sp.marcoSprint.titulo}` : 'Chefão de Sprint';
  }
  if (pathname.startsWith('/beecrowd/')) {
    const beeId = Number(pathname.replace('/beecrowd/', ''));
    const prob = getBeecrowdIndexById(beeId);
    return prob ? `Beecrowd ${prob.id} — ${prob.titulo}` : `Beecrowd ${beeId}`;
  }
  return 'Guia';
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [backupBannerDismissed, setBackupBannerDismissed] = useState(false);
  const [checkInDismissed, setCheckInDismissed] = useState(false);
  const location = useLocation();
  const { snapshot, port, refresh } = usePersistence();
  const {
    finishedBannerVisible,
    openPauseModal,
    addTenMinutes,
    dismissFinishedBanner,
    startMode,
  } = useSessionActions();

  const dailyQueue = useMemo(
    () =>
      buildDailyQueue(snapshot.fsrsCards, snapshot.settings, new Date(), {
        reviewLogs: snapshot.reviewLogs,
      }),
    [snapshot.fsrsCards, snapshot.settings, snapshot.reviewLogs],
  );

  const metrics = useMemo(
    () =>
      computeDomainMetrics({
        trails: TRAILS,
        beecrowdProblems: BEECROWD_INDEX,
        lessonProgress: snapshot.lessonProgress,
        beecrowdProgress: snapshot.beecrowdProgress,
        fsrsCards: snapshot.fsrsCards,
        trapsVault: snapshot.trapsVault,
        studySessions: snapshot.studySessions,
        settings: snapshot.settings,
        challengeProgress: snapshot.challengeProgress,
        reviewLogs: snapshot.reviewLogs,
        ownChallenges: CHALLENGE_INDEX,
      }),
    [snapshot],
  );

  // Atalho global Ctrl + K
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const breadcrumb = resolveRouteLabel(location);
  const isHome = location.pathname === '/';
  // Na lição e no Chefão os atalhos somem: menos coisa na tela, mais foco.
  const focusScreen =
    location.pathname.startsWith('/licao/') || location.pathname.startsWith('/sprint/');

  // Título da aba acompanha a tela atual (útil com várias abas no 2º monitor)
  useEffect(() => {
    document.title =
      isHome ? 'Project Horizon' : `${breadcrumb} · Project Horizon`;
  }, [breadcrumb, isHome]);

  // Cada nova tela começa do topo (mudanças só de ?query mantêm a rolagem)
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location.pathname]);

  const primeiraConclusaoEm =
    [
      ...snapshot.lessonProgress.map((lp) => lp.concluidaEm),
      ...snapshot.beecrowdProgress.map((bp) => bp.resolvidoEm),
    ]
      .filter((iso): iso is string => Boolean(iso))
      .sort()[0] ?? null;
  const showBackupAlert =
    !backupBannerDismissed &&
    needsBackupReminder(snapshot.settings.ultimoBackupEm, primeiraConclusaoEm);

  const showGentleCheckIn =
    !checkInDismissed && metrics.consistenciaSemanal.mostrarCheckInGentil;

  // Fila única de banners: P1 (bloco concluído) > P2 (check-in gentil) > P3 (backup JSON)
  const activeBanner: 'finished' | 'checkin' | 'backup' | null = finishedBannerVisible
    ? 'finished'
    : showGentleCheckIn
      ? 'checkin'
      : showBackupAlert
        ? 'backup'
        : null;

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Topbar fixa de 48px sem sidebar permanente */}
      <header className="sticky top-0 z-30 h-[var(--topbar-height)] border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur">
        <div className="mx-auto flex h-full max-w-[1120px] items-center justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menu"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 sm:px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
            >
              <Menu className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Menu</span>
            </button>

            <div className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm">
              <Link
                to="/"
                className={`font-semibold text-[var(--text-primary)] hover:text-[var(--sem-blue-text)] truncate ${
                  isHome ? '' : 'hidden min-[480px]:inline shrink-0'
                }`}
              >
                Project Horizon
              </Link>
              {!isHome ? (
                <>
                  <span className="hidden min-[480px]:inline text-[var(--text-muted)]">/</span>
                  <span className="truncate font-medium text-[var(--text-secondary)]">
                    {breadcrumb}
                  </span>
                </>
              ) : null}
            </div>
          </div>

          {!focusScreen ? (
            <nav
              aria-label="Atalhos"
              className="ml-auto mr-2 hidden shrink-0 items-center gap-0.5 min-[1120px]:flex"
            >
              {NAV_SHORTCUTS.map((item) => {
                const ativo = isNavItemActive(item, location);
                return (
                  <Link
                    key={item.rota}
                    to={item.rota}
                    title={item.dica}
                    aria-current={ativo ? 'page' : undefined}
                    className={`rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      ativo
                        ? 'bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-inset)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.atalho}
                  </Link>
                );
              })}
            </nav>
          ) : null}

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Buscar conteúdo (Ctrl+K)"
              className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 sm:px-2.5 text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Buscar</span>
              <kbd className="hidden sm:inline rounded bg-[var(--bg-surface)] px-1 text-2xs text-[var(--text-muted)]">
                Ctrl+K
              </kbd>
            </button>

            <Link
              to="/revisao"
              aria-label={`Abrir a Revisão (${dailyQueue.queue.length} para hoje)`}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 sm:px-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] tabular-nums transition-colors"
              title="Cards para revisar hoje"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  dailyQueue.queue.length > 0 ? 'bg-[var(--sem-green)]' : 'bg-[var(--sem-off)]'
                }`}
              />
              <span>{dailyQueue.queue.length}</span>
              <span className="hidden min-[480px]:inline">para revisar</span>
            </Link>

            <SessionTimerPill />
          </div>
        </div>
      </header>

      {/* Fila Única de Banners (máximo 1 banner visível por vez) */}
      {activeBanner === 'finished' ? (
        <div className="border-b border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-4 py-2">
          <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[var(--sem-green-text)]">
              Bloco finalizado! Salve seu gancho de retomada e faça uma pausa rápida.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openPauseModal}
                className={buttonClasses({ variant: 'success', size: 'xs' })}
              >
                Salvar gancho e iniciar pausa
              </button>
              <button
                type="button"
                onClick={addTenMinutes}
                className={buttonClasses({ variant: 'secondary', size: 'xs' })}
              >
                +10 min
              </button>
              <button
                type="button"
                onClick={dismissFinishedBanner}
                className="px-1.5 py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                Dispensar
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {activeBanner === 'checkin' ? (
        <div className="border-b border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-4 py-2">
          <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-[var(--text-primary)]">
              <Info className="h-4 w-4 shrink-0 text-[var(--sem-blue-text)]" />
              <span>
                Faz {metrics.consistenciaSemanal.diasDesdeUltimaAtividade} dias desde sua última
                sessão e nada se perdeu. Quer um aquecimento de 5 min?
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/revisao?modo=recuperacao"
                onClick={() => void startMode('arranque_5')}
                className={buttonClasses({ variant: 'primary', size: 'xs' })}
              >
                Aquecimento 5 min
              </Link>
              <button
                type="button"
                onClick={() => setCheckInDismissed(true)}
                className="px-1.5 py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                Agora não
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {activeBanner === 'backup' ? (
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2">
          <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[var(--text-secondary)]">
              Faz mais de 7 dias que você não guarda uma cópia do seu progresso.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  void exportAndDownloadBackup(port).then(() => refresh());
                }}
                className={buttonClasses({ variant: 'secondary', size: 'xs' })}
              >
                <Download className="h-3.5 w-3.5" />
                Baixar cópia
              </button>
              <button
                type="button"
                onClick={() => setBackupBannerDismissed(true)}
                className="px-1.5 py-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                Agora não
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-[1120px] px-4 py-5 sm:px-6">{children}</main>

      <TrailsDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      {paletteOpen ? (
        <Suspense fallback={null}>
          <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
        </Suspense>
      ) : null}
      <PauseZeigarnikModal />
    </div>
  );
}
