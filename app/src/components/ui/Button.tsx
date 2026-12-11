import React from 'react';
import { Link, type LinkProps } from 'react-router-dom';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'success' | 'danger';
export type ButtonSize = 'xs' | 'sm' | 'md';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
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

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'min-h-[28px] px-2.5 py-1 text-xs',
  sm: 'min-h-[36px] px-3 py-1.5 text-xs',
  md: 'min-h-[40px] px-4 py-2 text-sm',
};

/**
 * Classes visuais de botão, reutilizáveis em `<button>`, `<Link>` ou `<a>`.
 * Mantém hover, foco e disabled idênticos em todo o app.
 */
export function buttonClasses({
  variant = 'secondary',
  size = 'sm',
  className = '',
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}): string {
  return [
    'inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-sm)] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--sem-blue)] disabled:opacity-50 disabled:pointer-events-none',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  ]
    .filter(Boolean)
    .join(' ');
}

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
    <button type={type} className={buttonClasses({ variant, size, className })} {...rest}>
      {leftIcon}
      <span>{children}</span>
      {rightIcon}
    </button>
  );
}

export interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

/** Link de navegação com aparência de botão (evita `<button>` dentro de `<a>`). */
export function ButtonLink({
  variant = 'secondary',
  size = 'sm',
  leftIcon,
  rightIcon,
  className = '',
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={buttonClasses({ variant, size, className })} {...rest}>
      {leftIcon}
      <span>{children}</span>
      {rightIcon}
    </Link>
  );
}
