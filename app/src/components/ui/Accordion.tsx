import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

export interface AccordionProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onToggle?: (open: boolean) => void;
  rightMeta?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function Accordion({
  title,
  subtitle,
  defaultOpen = false,
  open: controlledOpen,
  onToggle,
  rightMeta,
  children,
  className = '',
}: AccordionProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  useEffect(() => {
    if (!isControlled) {
      setInternalOpen(defaultOpen);
    }
  }, [defaultOpen, isControlled]);

  function handleToggle() {
    const next = !isOpen;
    if (!isControlled) {
      setInternalOpen(next);
    }
    onToggle?.(next);
  }

  return (
    <section
      className={`rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden ${className}`}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={handleToggle}
        className="w-full flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-4 py-3.5 sm:px-5 text-left hover:bg-[var(--bg-elevated)]/60 transition-colors"
      >
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <span className="mt-0.5 shrink-0 text-[var(--text-muted)]">
            {isOpen ? (
              <ChevronDown className="h-4 w-4 text-[var(--sem-blue-text)]" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
              {title}
            </div>
            {subtitle ? (
              <div className="mt-0.5 text-xs text-[var(--text-secondary)] prose-66ch">
                {subtitle}
              </div>
            ) : null}
          </div>
        </div>

        {rightMeta ? (
          <div className="shrink-0 flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            {rightMeta}
          </div>
        ) : null}
      </button>

      {isOpen ? (
        <div className="border-t border-[var(--border-subtle)] p-4 sm:p-5">{children}</div>
      ) : null}
    </section>
  );
}
