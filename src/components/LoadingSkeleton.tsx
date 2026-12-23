import React from 'react';
import { cn } from '../lib/utils';

export function ModuleLoadingSkeleton({ isDark }: { isDark?: boolean }) {
  const pulseBlock = isDark
    ? 'bg-white/[0.07]'
    : 'bg-slate-200/80';

  return (
    <div
      className="w-full space-y-6 animate-pulse"
      role="status"
      aria-busy="true"
      aria-label="Cargando módulo"
    >
      {/* Top heading skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className={cn('h-7 w-52 rounded-xl', pulseBlock)} />
          <div className={cn('h-4 w-72 max-w-full rounded-lg', pulseBlock)} />
        </div>
        <div className={cn('h-10 w-36 rounded-xl shrink-0', pulseBlock)} />
      </div>

      {/* KPI row skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className={cn(
              'p-5 rounded-2xl border space-y-3 min-h-[7.5rem]',
              isDark ? 'bg-brand-blue/60 border-white/10' : 'bg-white border-slate-200'
            )}
          >
            <div className="flex items-center justify-between">
              <div className={cn('w-9 h-9 rounded-xl', pulseBlock)} />
              <div className={cn('h-4 w-12 rounded-md', pulseBlock)} />
            </div>
            <div className="space-y-2 pt-1">
              <div className={cn('h-3 w-24 rounded-md', pulseBlock)} />
              <div className={cn('h-6 w-28 rounded-lg', pulseBlock)} />
            </div>
          </div>
        ))}
      </div>

      {/* Main panel skeleton */}
      <div
        className={cn(
          'p-5 sm:p-6 rounded-2xl border space-y-4',
          isDark ? 'bg-brand-blue/60 border-white/10' : 'bg-white border-slate-200'
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className={cn('h-5 w-44 rounded-lg', pulseBlock)} />
          <div className={cn('h-9 w-56 max-w-full rounded-xl', pulseBlock)} />
        </div>
        <div className="space-y-3 pt-2">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className={cn(
                'flex items-center justify-between gap-4 py-3 border-b last:border-b-0',
                isDark ? 'border-white/5' : 'border-slate-100'
              )}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className={cn('w-10 h-10 rounded-xl shrink-0', pulseBlock)} />
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className={cn('h-4 w-48 max-w-[70%] rounded-md', pulseBlock)} />
                  <div className={cn('h-3 w-32 max-w-[50%] rounded-md', pulseBlock)} />
                </div>
              </div>
              <div className={cn('h-5 w-20 rounded-md shrink-0', pulseBlock)} />
            </div>
          ))}
        </div>
      </div>

      <span className="sr-only">Cargando contenido del módulo...</span>
    </div>
  );
}

export function FullScreenSkeleton({ label = 'Sincronizando configuraciones...' }: { label?: string }) {
  return (
    <div
      className="min-h-screen flex items-center justify-center bg-[#0f172a] p-6"
      role="status"
      aria-busy="true"
      aria-label={label}
    >
      <div className="w-full max-w-sm space-y-6 animate-pulse">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-brand-gold/25 border border-brand-gold/40" />
          <div className="h-5 w-44 rounded-lg bg-white/15" />
          <p className="text-sm text-slate-300 font-medium">{label}</p>
        </div>
        <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <div className="h-3.5 w-full rounded-md bg-white/10" />
          <div className="h-3.5 w-4/5 rounded-md bg-white/10" />
          <div className="h-3.5 w-3/5 rounded-md bg-white/10" />
        </div>
      </div>
    </div>
  );
}
