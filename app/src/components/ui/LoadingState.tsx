import { useEffect, useState } from 'react';

export interface LoadingStateProps {
  label: string;
  /** `page` para telas inteiras, `inline` para blocos dentro de um card. */
  variant?: 'page' | 'inline';
  /** Espera antes de aparecer, para não piscar em carregamentos rápidos. */
  delayMs?: number;
}

export function LoadingState({ label, variant = 'page', delayMs = 150 }: LoadingStateProps) {
  const [visible, setVisible] = useState(delayMs <= 0);

  useEffect(() => {
    if (delayMs <= 0) return;
    const timer = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  const box =
    variant === 'page'
      ? 'py-16'
      : 'rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6';

  return (
    <div role="status" aria-live="polite" className={`flex justify-center ${box}`}>
      {visible ? (
        <div className="inline-flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
          <span
            aria-hidden="true"
            className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--sem-blue-text)]"
          />
          <span>{label}</span>
        </div>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </div>
  );
}
