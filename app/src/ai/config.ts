import { useCallback, useState } from 'react';
import type { AiRole } from './models.ts';

/** Preferências da IA (só escolhas de modelo e revisão; a chave NUNCA passa por aqui). */
export interface AiConfig {
  modelos: Partial<Record<AiRole, string>>;
  /** Um segundo modelo revisa as respostas livres do Monitor (mais lento, mais seguro). */
  revisaoDupla: boolean;
}

const KEY = 'horizon:ia:config';
const DEFAULT_CONFIG: AiConfig = { modelos: {}, revisaoDupla: true };

export function loadAiConfig(): AiConfig {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AiConfig>;
    return {
      modelos: typeof parsed.modelos === 'object' && parsed.modelos ? parsed.modelos : {},
      revisaoDupla: typeof parsed.revisaoDupla === 'boolean' ? parsed.revisaoDupla : true,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveAiConfig(config: AiConfig): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(config));
  } catch {
    // sem armazenamento: vale só nesta sessão
  }
}

export function useAiConfig(): [AiConfig, (patch: Partial<AiConfig>) => void] {
  const [config, setConfig] = useState<AiConfig>(() => loadAiConfig());
  const update = useCallback((patch: Partial<AiConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      saveAiConfig(next);
      return next;
    });
  }, []);
  return [config, update];
}
