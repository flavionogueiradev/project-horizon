import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  variant?: 'default' | 'elevated' | 'inset' | 'highlight';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  as?: 'section' | 'div' | 'article';
}

const VARIANT_CLASSES: Record<NonNullable<CardProps['variant']>, string> = {
  default: 'border border-[var(--border-subtle)] bg-[var(--bg-surface)]',
  elevated: 'border border-[var(--border-strong)] bg-[var(--bg-elevated)]',
  inset: 'border border-[var(--border-subtle)] bg-[var(--bg-inset)]',
  highlight: 'border border-[var(--sem-blue-border)] bg-[var(--bg-surface)]',
};

const PADDING_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-5',
};

export function Card({
  variant = 'default',
  padding = 'md',
  as: Component = 'section',
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <Component
      className={['rounded-[var(--radius-lg)]', VARIANT_CLASSES[variant], PADDING_CLASSES[padding], className]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </Component>
  );
}
