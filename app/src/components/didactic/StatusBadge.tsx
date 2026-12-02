import { CheckCircle2, AlertTriangle, Clock, ShieldCheck } from 'lucide-react';

export type StatusVariant =
  | 'fresco'
  | 'pedindo_revisao'
  | 'esfriando'
  | 'sem_cards'
  | 'essencial'
  | 'reforco'
  | 'superada'
  | 'em_treino'
  | 'concluida'
  | 'em_andamento';

const VARIANT_STYLES: Record<
  StatusVariant,
  { label: string; classes: string; icon: 'check' | 'alert' | 'clock' | 'shield' | 'none' }
> = {
  fresco: {
    label: 'Fresco',
    classes: 'bg-[var(--sem-green-bg)] text-[var(--sem-green-text)] border-[var(--sem-green-border)]',
    icon: 'check',
  },
  pedindo_revisao: {
    label: 'Pedindo revisão',
    classes: 'bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)] border-[var(--sem-blue-border)]',
    icon: 'clock',
  },
  esfriando: {
    label: 'Esfriando',
    classes: 'bg-[var(--sem-coral-bg)] text-[var(--sem-coral-text)] border-[var(--sem-coral-border)]',
    icon: 'alert',
  },
  sem_cards: {
    label: 'Sem cards ativos',
    classes: 'bg-[var(--sem-off-bg)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
    icon: 'none',
  },
  essencial: {
    label: 'Essencial',
    classes: 'bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)] border-[var(--sem-blue-border)]',
    icon: 'none',
  },
  reforco: {
    label: 'Reforço',
    classes: 'bg-[var(--sem-off-bg)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
    icon: 'none',
  },
  superada: {
    label: 'Superada',
    classes: 'bg-[var(--sem-green-bg)] text-[var(--sem-green-text)] border-[var(--sem-green-border)]',
    icon: 'shield',
  },
  em_treino: {
    label: 'Em treino',
    classes: 'bg-[var(--sem-amber-bg)] text-[var(--sem-amber-text)] border-[var(--sem-amber-border)]',
    icon: 'clock',
  },
  concluida: {
    label: 'Concluída',
    classes: 'bg-[var(--sem-green-bg)] text-[var(--sem-green-text)] border-[var(--sem-green-border)]',
    icon: 'check',
  },
  em_andamento: {
    label: 'Em andamento',
    classes: 'bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)] border-[var(--sem-blue-border)]',
    icon: 'clock',
  },
};

export function StatusBadge({
  variant,
  customLabel,
}: {
  variant: StatusVariant;
  customLabel?: string;
}) {
  const cfg = VARIANT_STYLES[variant];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.classes}`}
    >
      {cfg.icon === 'check' && <CheckCircle2 className="h-3.5 w-3.5" />}
      {cfg.icon === 'alert' && <AlertTriangle className="h-3.5 w-3.5" />}
      {cfg.icon === 'clock' && <Clock className="h-3.5 w-3.5" />}
      {cfg.icon === 'shield' && <ShieldCheck className="h-3.5 w-3.5" />}
      <span>{customLabel ?? cfg.label}</span>
    </span>
  );
}
