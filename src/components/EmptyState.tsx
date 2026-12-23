import React from 'react';
import { cn } from '../lib/utils';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  isDark?: boolean;
  compact?: boolean;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  isDark,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center mx-auto max-w-md',
        compact ? 'py-10 px-4' : 'py-16 px-6'
      )}
    >
      <div
        className={cn(
          'w-12 h-12 rounded-2xl border flex items-center justify-center mb-4',
          isDark
            ? 'bg-white/[0.04] border-white/10 text-slate-300'
            : 'bg-slate-100 border-slate-200 text-slate-500'
        )}
      >
        {icon}
      </div>
      <h3
        className={cn(
          'text-base font-semibold tracking-tight',
          isDark ? 'text-slate-100' : 'text-slate-900'
        )}
      >
        {title}
      </h3>
      {description && (
        <p
          className={cn(
            'text-sm mt-1.5 leading-relaxed',
            isDark ? 'text-slate-300' : 'text-slate-600'
          )}
        >
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 min-h-[40px] px-4 py-2 rounded-xl bg-brand-gold text-brand-blue-dark text-sm font-bold hover:opacity-90 transition-opacity cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
