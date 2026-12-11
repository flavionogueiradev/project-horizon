interface ChecklistItem {
  id: string;
  titulo: string;
  criterio: string;
}

interface MasteryChecklistProps {
  items: ChecklistItem[];
  checked: boolean[];
  onToggle: (index: number) => void;
  onReset: () => void;
}

export function MasteryChecklist({
  items,
  checked,
  onToggle,
  onReset,
}: MasteryChecklistProps) {
  const doneCount = items.filter((_, idx) => Boolean(checked[idx])).length;
  const pct = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

  return (
    <section className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Seu progresso nesta lição
          </div>
          <div className="mt-0.5 text-sm font-semibold text-[var(--text-primary)] tabular-nums">
            {doneCount} / {items.length} critérios dominados
          </div>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="text-xs text-[var(--text-muted)] underline hover:text-[var(--text-secondary)]"
        >
          Reiniciar acompanhamento
        </button>
      </div>

      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-inset)]">
        <div
          className="h-full bg-[var(--sem-green)] transition-all duration-150"
          style={{ width: `${pct}%` }}
        />
      </div>

      <ul className="mt-3 space-y-2">
        {items.map((item, idx) => {
          const isChecked = Boolean(checked[idx]);
          return (
            <li key={item.id}>
              <label className="flex items-start gap-3 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 cursor-pointer hover:border-[var(--border-strong)]">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggle(idx)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--sem-green)]"
                />
                <div>
                  <div className="text-sm font-medium text-[var(--text-primary)]">
                    {item.titulo}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">{item.criterio}</div>
                </div>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
