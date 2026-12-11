import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'success' | 'danger';
  size?: 'sm' | 'md';
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[var(--sem-blue-solid)] border border-[var(--sem-blue-solid)] text-white hover:bg-[var(--sem-blue-solid-hover)] hover:border-[var(--sem-blue-solid-hover)]',
  secondary:
    'bg-[var(--bg-inset)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--sem-blue)]',
  ghost:
    'bg-transparent border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]',
  success:
    'bg-[var(--sem-green)] border border-[var(--sem-green)] text-black hover:opacity-90',
  danger:
    'bg-[var(--sem-coral-solid)] border border-[var(--sem-coral-solid)] text-white hover:bg-[var(--sem-coral-solid-hover)] hover:border-[var(--sem-coral-solid-hover)]',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'min-h-[36px] px-3 py-1.5 text-xs',
  md: 'min-h-[40px] px-4 py-2 text-sm',
};

export function Button({
  variant = 'secondary',
  size = 'sm',
  leftIcon,
  rightIcon,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        'inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-sm)] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[var(--sem-blue)] disabled:opacity-50 disabled:pointer-events-none',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {leftIcon}
      <span>{children}</span>
      {rightIcon}
    </button>
  );
}
