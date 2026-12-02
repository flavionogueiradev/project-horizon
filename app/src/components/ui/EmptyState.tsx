import React from 'react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center space-y-3">
      {icon ? (
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-inset)] text-[var(--sem-blue-text)]">
          {icon}
        </div>
      ) : null}
      <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">{title}</h2>
      <p className="mx-auto text-sm text-[var(--text-secondary)] prose-66ch">{description}</p>
      {action ? <div className="pt-1 flex justify-center gap-2.5 flex-wrap">{action}</div> : null}
    </div>
  );
}
