import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { shouldIgnorePageShortcut } from '../../lib/keyboard.ts';
import { usePersistence } from '../../storage/PersistenceContext.tsx';
import type { StudySessionRecord } from '../../storage/persistence-port.ts';

export type SessionMode = StudySessionRecord['modo'];
export type SessionPhase = 'focus' | 'break';

export const SESSION_MODES: Record<
  SessionMode,
  { label: string; shortLabel: string; minutes: number; breakMinutes: number }
> = {
  arranque_5: { label: 'Arranque Rápido (5 min)', shortLabel: 'Arranque', minutes: 5, breakMinutes: 5 },
  foco_25: { label: 'Pomodoro Foco (25 min)', shortLabel: 'Foco', minutes: 25, breakMinutes: 5 },
  lab_40: { label: 'Lab Completo (40 min)', shortLabel: 'Lab', minutes: 40, breakMinutes: 10 },
};

export interface SessionActionsValue {
  mode: SessionMode;
  running: boolean;
  phase: SessionPhase;
  finishedBannerVisible: boolean;
  pauseModalOpen: boolean;
  startMode: (mode: SessionMode) => Promise<void>;
  togglePauseResume: () => void;
  addTenMinutes: () => void;
  openPauseModal: () => void;
  closePauseModal: () => void;
  dismissFinishedBanner: () => void;
  completePauseWithHook: (hookText: string) => Promise<void>;
  endBreak: () => void;
  resetSessionState: () => void;
}

export interface SessionTickValue {
  secondsLeft: number;
  phase: SessionPhase;
  running: boolean;
  mode: SessionMode;
}

const SessionActionsContext = createContext<SessionActionsValue | null>(null);
const SessionTickContext = createContext<SessionTickValue | null>(null);

function todayLocalKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const { port, refresh } = usePersistence();
  const [mode, setMode] = useState<SessionMode>('foco_25');
  const [phase, setPhase] = useState<SessionPhase>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [running, setRunning] = useState<boolean>(false);
  const [finishedBannerVisible, setFinishedBannerVisible] = useState<boolean>(false);
  const [pauseModalOpen, setPauseModalOpen] = useState<boolean>(false);

  const activeSessionIdRef = useRef<number | null>(null);
  const lastCompletedSessionIdRef = useRef<number | null>(null);
  const elapsedSecondsRef = useRef<number>(0);
  const reachedBlockEndRef = useRef<boolean>(false);
  const startingModeRef = useRef<boolean>(false);
  const modeRef = useRef<SessionMode>(mode);
  const phaseRef = useRef<SessionPhase>(phase);
  const runningRef = useRef<boolean>(running);

  modeRef.current = mode;
  phaseRef.current = phase;
  runningRef.current = running;

  const persistProgress = useCallback(
    async (concluida: boolean, ganchoZeigarnik?: string) => {
      const sessionId = activeSessionIdRef.current;
      if (sessionId === null) return;
      const patch: Partial<StudySessionRecord> = {
        duracaoSeg: elapsedSecondsRef.current,
        concluida,
      };
      if (ganchoZeigarnik !== undefined) {
        patch.ganchoZeigarnik = ganchoZeigarnik;
      }
      await port.updateStudySession(sessionId, patch);
      await refresh();
    },
    [port, refresh],
  );

  const startMode = useCallback(
    async (nextMode: SessionMode) => {
      if (startingModeRef.current) return;
      startingModeRef.current = true;
      try {
        if (activeSessionIdRef.current !== null) {
          await persistProgress(
            reachedBlockEndRef.current || elapsedSecondsRef.current >= 60,
          );
        }

        const totalSec = SESSION_MODES[nextMode].minutes * 60;
        setMode(nextMode);
        setPhase('focus');
        setSecondsLeft(totalSec);
        setRunning(true);
        setFinishedBannerVisible(false);
        setPauseModalOpen(false);
        lastCompletedSessionIdRef.current = null;
        elapsedSecondsRef.current = 0;
        reachedBlockEndRef.current = false;

        const id = await port.addStudySession({
          dataDia: todayLocalKey(),
          modo: nextMode,
          iniciadaEm: new Date().toISOString(),
          duracaoSeg: 0,
          concluida: false,
          ganchoZeigarnik: '',
        });
        activeSessionIdRef.current = id;
        await refresh();
      } finally {
        startingModeRef.current = false;
      }
    },
    [persistProgress, port, refresh],
  );

  const togglePauseResume = useCallback(() => {
    const currentlyRunning = runningRef.current;
    if (currentlyRunning) {
      setRunning(false);
      if (phaseRef.current === 'focus' && activeSessionIdRef.current !== null) {
        void persistProgress(reachedBlockEndRef.current);
      }
      return;
    }

    if (phaseRef.current === 'focus' && activeSessionIdRef.current === null) {
      void startMode(modeRef.current);
      return;
    }

    setRunning(true);
  }, [persistProgress, startMode]);

  const addTenMinutes = useCallback(() => {
    if (activeSessionIdRef.current === null && lastCompletedSessionIdRef.current !== null) {
      activeSessionIdRef.current = lastCompletedSessionIdRef.current;
      lastCompletedSessionIdRef.current = null;
    }
    setPhase('focus');
    setSecondsLeft((s) => s + 10 * 60);
    setFinishedBannerVisible(false);
    setRunning(true);
  }, []);

  const openPauseModal = useCallback(() => {
    setRunning(false);
    setFinishedBannerVisible(false);
    setPauseModalOpen(true);
  }, []);

  const closePauseModal = useCallback(() => {
    setPauseModalOpen(false);
  }, []);

  const dismissFinishedBanner = useCallback(() => {
    setFinishedBannerVisible(false);
  }, []);

  const completePauseWithHook = useCallback(
    async (hookText: string) => {
      const clean = hookText.trim();
      const realElapsed = elapsedSecondsRef.current;
      const isCompleted = reachedBlockEndRef.current || realElapsed >= 60;
      const targetId = activeSessionIdRef.current ?? lastCompletedSessionIdRef.current;

      if (targetId === null) {
        await port.addStudySession({
          dataDia: todayLocalKey(),
          modo: modeRef.current,
          iniciadaEm: new Date().toISOString(),
          duracaoSeg: realElapsed,
          concluida: isCompleted,
          ganchoZeigarnik: clean,
        });
      } else {
        await port.updateStudySession(targetId, {
          duracaoSeg: realElapsed,
          concluida: isCompleted,
          ganchoZeigarnik: clean,
        });
      }

      activeSessionIdRef.current = null;
      lastCompletedSessionIdRef.current = null;
      elapsedSecondsRef.current = 0;
      reachedBlockEndRef.current = false;
      setPauseModalOpen(false);
      setFinishedBannerVisible(false);

      // Inicia fase real de pausa (5 min após 5/25 min, 10 min após 40 min)
      const breakSec = SESSION_MODES[modeRef.current].breakMinutes * 60;
      setPhase('break');
      setSecondsLeft(breakSec);
      setRunning(true);
      await refresh();
    },
    [port, refresh],
  );

  const endBreak = useCallback(() => {
    setRunning(false);
    setPhase('focus');
    setSecondsLeft(SESSION_MODES[modeRef.current].minutes * 60);
  }, []);

  const resetSessionState = useCallback(() => {
    activeSessionIdRef.current = null;
    lastCompletedSessionIdRef.current = null;
    elapsedSecondsRef.current = 0;
    reachedBlockEndRef.current = false;
    startingModeRef.current = false;
    setRunning(false);
    setPhase('focus');
    setMode('foco_25');
    setSecondsLeft(SESSION_MODES.foco_25.minutes * 60);
    setFinishedBannerVisible(false);
    setPauseModalOpen(false);
  }, []);

  // Tick puro de 1s (sem side-effects dentro do updater)
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      if (phaseRef.current === 'focus') {
        elapsedSecondsRef.current += 1;
      }
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  // Efeito dedicado ao término do contador (fora do state updater)
  useEffect(() => {
    if (!running || secondsLeft > 0) return;
    setRunning(false);

    if (phase === 'focus') {
      const finishedId = activeSessionIdRef.current;
      reachedBlockEndRef.current = true;
      lastCompletedSessionIdRef.current = finishedId;
      activeSessionIdRef.current = null;
      setFinishedBannerVisible(true);
      if (finishedId !== null) {
        void port
          .updateStudySession(finishedId, {
            duracaoSeg: elapsedSecondsRef.current,
            concluida: true,
          })
          .then(() => refresh());
      }
    } else {
      setPhase('focus');
      setSecondsLeft(SESSION_MODES[mode].minutes * 60);
    }
  }, [running, secondsLeft, phase, mode, port, refresh]);

  // Atalho global Alt + T com guarda de inputs/modais
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (shouldIgnorePageShortcut(e, { allowAlt: true, blockSpaceEnterOnInteractive: false })) {
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 't' || e.key === 'T')) {
        e.preventDefault();
        togglePauseResume();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePauseResume]);

  const actionsValue = useMemo<SessionActionsValue>(
    () => ({
      mode,
      running,
      phase,
      finishedBannerVisible,
      pauseModalOpen,
      startMode,
      togglePauseResume,
      addTenMinutes,
      openPauseModal,
      closePauseModal,
      dismissFinishedBanner,
      completePauseWithHook,
      endBreak,
      resetSessionState,
    }),
    [
      mode,
      running,
      phase,
      finishedBannerVisible,
      pauseModalOpen,
      startMode,
      togglePauseResume,
      addTenMinutes,
      openPauseModal,
      closePauseModal,
      dismissFinishedBanner,
      completePauseWithHook,
      endBreak,
      resetSessionState,
    ],
  );

  const tickValue = useMemo<SessionTickValue>(
    () => ({ secondsLeft, phase, running, mode }),
    [secondsLeft, phase, running, mode],
  );

  return (
    <SessionActionsContext.Provider value={actionsValue}>
      <SessionTickContext.Provider value={tickValue}>{children}</SessionTickContext.Provider>
    </SessionActionsContext.Provider>
  );
}

export function useSessionActions(): SessionActionsValue {
  const ctx = useContext(SessionActionsContext);
  if (!ctx) {
    throw new Error('useSessionActions deve ser usado dentro de SessionProvider');
  }
  return ctx;
}

export function useSessionTick(): SessionTickValue {
  const ctx = useContext(SessionTickContext);
  if (!ctx) {
    throw new Error('useSessionTick deve ser usado dentro de SessionProvider');
  }
  return ctx;
}
