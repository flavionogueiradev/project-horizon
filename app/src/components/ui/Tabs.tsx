export interface TabItem {
  id: string;
  label: string;
  badge?: string | number;
}

export interface TabsProps {
  tabs: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
}

export function Tabs({ tabs, activeId, onChange, ariaLabel = 'Abas de navegação' }: TabsProps) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex flex-wrap rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 gap-1"
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              active
                ? 'bg-[var(--sem-blue-solid)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>{tab.label}</span>
            {tab.badge !== undefined ? (
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-2xs tabular-nums ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--bg-inset)] text-[var(--text-muted)]'
                }`}
              >
                {tab.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
