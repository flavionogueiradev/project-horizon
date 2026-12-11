import { useEffect, useRef, useState } from 'react';
import { Coffee, Pause, Play, Timer } from 'lucide-react';
import {
  SESSION_MODES,
  useSessionActions,
  useSessionTick,
  type SessionMode,
} from './SessionContext.tsx';

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function SessionTimerPill() {
  const { startMode, togglePauseResume, openPauseModal, endBreak } = useSessionActions();
  const { mode, secondsLeft, running, phase } = useSessionTick();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    }
    function onClickOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, [open]);

  const currentMeta = SESSION_MODES[mode];
  const isBreak = phase === 'break';

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Timer de sessão (Alt+T para iniciar/pausar)"
        className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-2 sm:px-2.5 text-xs font-medium tabular-nums transition-colors ${
          isBreak
            ? 'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]'
            : running
              ? 'border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
        }`}
      >
        {isBreak ? <Coffee className="h-3.5 w-3.5" /> : <Timer className="h-3.5 w-3.5" />}
        <span>
          <span className="hidden min-[480px]:inline">
            {isBreak ? 'Pausa' : currentMeta.shortLabel}{' '}
          </span>
          {formatClock(secondsLeft)}
        </span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Opções do timer de sessão"
          data-modal-open="true"
          className="absolute right-0 mt-2 w-64 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3 z-50"
          style={{ boxShadow: '0 12px 32px rgba(0,0,0,0.45)' }}
        >
          <div className="eyebrow text-[var(--text-muted)]">
            {isBreak ? 'Intervalo de Pausa Ativo' : 'Modo de Sessão (Alt+T)'}
          </div>

          <div className="mt-2 space-y-1.5">
            {(Object.keys(SESSION_MODES) as SessionMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  void startMode(m);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-xs text-left transition-colors ${
                  mode === m && !isBreak
                    ? 'border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{SESSION_MODES[m].label}</span>
              </button>
            ))}
          </div>

          <div className="mt-3 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-2.5">
            <button
              type="button"
              onClick={togglePauseResume}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-[var(--radius-sm)] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-inset)] transition-colors"
            >
              {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{running ? 'Pausar' : 'Retomar'}</span>
            </button>
            {isBreak ? (
              <button
                type="button"
                onClick={() => {
                  endBreak();
                  setOpen(false);
                }}
                className="rounded-[var(--radius-sm)] border border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--sem-blue-text)] hover:opacity-90 transition-colors"
              >
                Encerrar pausa
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openPauseModal();
                }}
                className="rounded-[var(--radius-sm)] border border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--sem-green-text)] hover:opacity-90 transition-colors"
              >
                Salvar Gancho
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
