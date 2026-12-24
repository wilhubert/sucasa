// Shared UI primitives for the SuCasa design system ("Ocean & Warm Stone").
// Class patterns follow the Stitch exports in design-screens/ exactly.

import type { ButtonHTMLAttributes, ReactNode } from 'react';

export function Icon({
  name,
  fill = false,
  className = '',
}: {
  name: string;
  fill?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={fill ? { fontVariationSettings: "'FILL' 1" } : undefined}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'neutral' | 'icon';

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary:
    'inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container transition-colors duration-state-change',
  secondary:
    'inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-secondary-container text-light-on-secondary-container hover:bg-light-surface-variant transition-colors duration-state-change',
  tertiary:
    'inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-tertiary text-light-on-tertiary shadow-sm hover:bg-light-tertiary-container transition-colors duration-state-change',
  neutral:
    'inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant/60 hover:bg-light-surface-container transition-colors duration-state-change',
  icon:
    'inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest text-light-on-surface shadow-sm border border-light-outline-variant/60 hover:bg-light-surface-container transition-colors duration-state-change',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeClass =
    size === 'lg'
      ? 'px-gutter-xl py-gutter-md shadow-md gap-gutter-sm'
      : size === 'sm'
        ? 'px-gutter-sm py-gutter-xs'
        : '';
  return (
    <button
      type="button"
      className={`${VARIANT_CLASS[variant]} ${sizeClass} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({
  className = '',
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <article
      className={`rounded-xl bg-light-surface-container-lowest p-gutter-md shadow-sm border border-light-outline-variant/40 ${className}`}
    >
      {children}
    </article>
  );
}

export function CoinPill({ coins, showWord = false }: { coins: number; showWord?: boolean }) {
  return (
    <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant/50 shadow-sm">
      <Icon name="toll" fill className="text-title-md text-light-primary" />
      <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
        {`$${coins}`}
        {showWord ? ' shared pot' : ''}
      </span>
    </div>
  );
}

export function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon
          key={i}
          name="star"
          fill={i <= Math.round(value)}
          className={`text-body-sm ${i <= Math.round(value) ? 'text-light-primary' : 'text-light-outline-variant'}`}
        />
      ))}
    </span>
  );
}

export function ProgressBar({ fraction, tone = 'primary' }: { fraction: number; tone?: 'primary' | 'tertiary' }) {
  const pct = Math.max(0, Math.min(1, fraction)) * 100;
  return (
    <div className="w-full h-2 rounded-full bg-light-surface-container-highest overflow-hidden">
      <div
        className={`h-full rounded-full ${tone === 'primary' ? 'bg-light-primary' : 'bg-light-tertiary'}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Page({
  children,
  maxW = 'md:max-w-6xl',
  className = '',
}: {
  children: ReactNode;
  /** Desktop max-width class; the design exports use 5xl or 6xl per screen. */
  maxW?: string;
  className?: string;
}) {
  // Mobile: single centered column. Desktop (md+): wider centered column.
  return (
    <div
      className={`min-h-[100dvh] w-full mx-auto flex flex-col gap-gutter-lg md:gap-gutter-xl px-page-margin py-gutter-xl ${maxW} md:px-gutter-xl ${className}`}
    >
      {children}
    </div>
  );
}
