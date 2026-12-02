import type { ConfidenceLevel } from '../../engines/code-challenge/engine.ts';

interface ConfidencePickerProps {
  value: ConfidenceLevel | null;
  onChange: (level: ConfidenceLevel) => void;
  disabled?: boolean;
}

const LEVELS: { id: ConfidenceLevel; label: string; hint: string }[] = [
  { id: 'chute', label: 'Chute', hint: 'Estou tentando na sorte' },
  { id: 'acho', label: 'Acho', hint: 'Tenho uma hipótese, mas sem 100%' },
  { id: 'certeza', label: 'Certeza', hint: 'Apostaria nisso na prova' },
];

export function ConfidencePicker({ value, onChange, disabled = false }: ConfidencePickerProps) {
  return (
    <div className="mt-4">
      <div className="text-xs font-medium text-[var(--text-secondary)] mb-2">
        Nível de certeza antes de revelar (Hipercorreção):
      </div>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Nível de certeza">
        {LEVELS.map((lvl) => {
          const active = value === lvl.id;
          return (
            <button
              key={lvl.id}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              title={lvl.hint}
              onClick={() => onChange(lvl.id)}
              className={`min-h-[36px] rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-[var(--sem-blue)] bg-[var(--sem-blue-bg)] text-[var(--sem-blue-text)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
              } disabled:opacity-60`}
            >
              {lvl.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
