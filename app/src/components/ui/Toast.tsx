import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastProps {
  type: 'success' | 'error' | 'info';
  message: string;
  onDismiss?: () => void;
}

const STYLE_MAP: Record<ToastProps['type'], string> = {
  success:
    'border-[var(--sem-green-border)] bg-[var(--sem-green-bg)] text-[var(--sem-green-text)]',
  error:
    'border-[var(--sem-coral-border)] bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)]',
  info: 'border-[var(--sem-blue-border)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]',
};

export function Toast({ type, message, onDismiss }: ToastProps) {
  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`flex items-center justify-between gap-3 rounded-[var(--radius-md)] border px-4 py-2.5 text-xs font-medium ${STYLE_MAP[type]}`}
    >
      <div className="flex items-center gap-2">
        {type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : null}
        {type === 'error' ? <AlertTriangle className="h-4 w-4 shrink-0" /> : null}
        {type === 'info' ? <Info className="h-4 w-4 shrink-0" /> : null}
        <span>{message}</span>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fechar aviso"
          className="rounded p-0.5 opacity-80 hover:opacity-100 transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}
