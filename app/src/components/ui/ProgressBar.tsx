export interface ProgressBarProps {
  value: number;
  tone?: 'blue' | 'green' | 'amber' | 'coral';
  size?: 'xs' | 'sm';
  label?: string;
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  blue: 'bg-[var(--sem-blue)]',
  green: 'bg-[var(--sem-green)]',
  amber: 'bg-[var(--sem-amber)]',
  coral: 'bg-[var(--sem-coral)]',
};

export function ProgressBar({
  value,
  tone = 'blue',
  size = 'sm',
  label,
  className = '',
}: ProgressBarProps) {
  const safeValue = Number.isFinite(value) ? value : 0;
  const clamped = Math.max(0, Math.min(100, Math.round(safeValue)));
  const heightClass = size === 'xs' ? 'h-1' : 'h-1.5';

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      aria-label={label ?? `Progresso: ${clamped}%`}
      className={`w-full overflow-hidden rounded-full bg-[var(--border-subtle)] ${heightClass} ${className}`}
    >
      <div
        className={`h-full transition-all duration-150 ${TONE_CLASSES[tone]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
