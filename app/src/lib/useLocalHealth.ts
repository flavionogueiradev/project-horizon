import { useCallback, useEffect, useState } from 'react';
import { getLocalHealth, type LocalHealth } from './local-api.ts';

export interface LocalHealthState {
  loading: boolean;
  /** null = sem servidor local (site estático ou servidor desligado). */
  health: LocalHealth | null;
  refresh: () => Promise<void>;
}

export function useLocalHealth(): LocalHealthState {
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState<LocalHealth | null>(null);

  const load = useCallback(async (force: boolean) => {
    setLoading(true);
    const value = await getLocalHealth(force);
    setHealth(value);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  const refresh = useCallback(() => load(true), [load]);
  return { loading, health, refresh };
}
