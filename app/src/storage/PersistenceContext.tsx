import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_USER_SETTINGS, persistence } from './dexie-db.ts';
import type { FullAppSnapshot, PersistencePort } from './persistence-port.ts';

interface PersistenceContextValue {
  port: PersistencePort;
  snapshot: FullAppSnapshot;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const EMPTY_SNAPSHOT: FullAppSnapshot = {
  settings: DEFAULT_USER_SETTINGS,
  lessonProgress: [],
  beecrowdProgress: [],
  fsrsCards: [],
  reviewLogs: [],
  trapsVault: [],
  studySessions: [],
  challengeProgress: [],
  sprintBossResults: [],
};

const PersistenceContext = createContext<PersistenceContextValue | null>(null);

export function PersistenceProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<FullAppSnapshot>(EMPTY_SNAPSHOT);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const next = await persistence.getFullSnapshot();
      setSnapshot(next);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível acessar o armazenamento local (IndexedDB).',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<PersistenceContextValue>(
    () => ({ port: persistence, snapshot, loading, error, refresh }),
    [snapshot, loading, error, refresh],
  );

  if (error && !loading && snapshot.lessonProgress.length === 0 && snapshot.fsrsCards.length === 0) {
    return (
      <PersistenceContext.Provider value={value}>
        <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] p-4">
          <div className="mx-auto max-w-[1120px] mb-4 rounded-[var(--radius-md)] border border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] px-4 py-3 text-xs text-[var(--sem-coral-text)]">
            <strong>Armazenamento local indisponível:</strong> {error}. Se você estiver em janela
            anônima restrita, use uma aba normal para salvar seu progresso no navegador.
          </div>
          {children}
        </div>
      </PersistenceContext.Provider>
    );
  }

  return <PersistenceContext.Provider value={value}>{children}</PersistenceContext.Provider>;
}

export function usePersistence(): PersistenceContextValue {
  const ctx = useContext(PersistenceContext);
  if (!ctx) {
    throw new Error('usePersistence deve ser usado dentro de PersistenceProvider');
  }
  return ctx;
}
