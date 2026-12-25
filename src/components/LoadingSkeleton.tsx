import React from 'react';
import { cn } from '../lib/utils';

export type SkeletonVariant =
  | 'dashboard'
  | 'pos'
  | 'table'
  | 'grid'
  | 'kanban'
  | 'finance'
  | 'settings';

export function getSkeletonVariantForModule(moduleName?: string): SkeletonVariant {
  switch (moduleName) {
    case 'pos':
      return 'pos';
    case 'inventory':
    case 'suppliers':
    case 'customers':
    case 'agreements':
    case 'auditLogs':
    case 'loyalty':
      return 'table';
    case 'tables':
    case 'mostrador':
    case 'menu':
    case 'signage':
      return 'grid';
    case 'kitchen':
    case 'monitor':
      return 'kanban';
    case 'finances':
      return 'finance';
    case 'users':
    case 'printers':
    case 'landing_preview':
      return 'settings';
    case 'dashboard':
    default:
      return 'dashboard';
  }
}

export function SkeletonBlock({
  className,
}: {
  className?: string;
}) {
  return <div aria-hidden="true" className={cn('skeleton-shimmer rounded-lg', className)} />;
}

export function ModuleLoadingSkeleton({
  isDark,
  variant = 'dashboard',
}: {
  isDark?: boolean;
  variant?: SkeletonVariant;
}) {
  const cardSurface = isDark
    ? 'bg-brand-blue/60 border-white/10'
    : 'bg-white border-slate-200';
  const rowDivider = isDark ? 'border-white/5' : 'border-slate-100';

  if (variant === 'pos') {
    return (
      <div
        className="w-full h-full grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5"
        role="status"
        aria-busy="true"
        aria-label="Cargando punto de venta"
      >
        {/* Left catalog skeleton */}
        <div className="lg:col-span-8 flex flex-col gap-4 min-w-0">
          <div className="flex flex-col sm:flex-row gap-3">
            <SkeletonBlock className="h-11 flex-1 rounded-xl" />
            <SkeletonBlock className="h-11 w-full sm:w-40 rounded-xl shrink-0" />
          </div>
          <div className="flex items-center gap-2 overflow-hidden">
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonBlock key={idx} className="h-9 w-24 rounded-xl shrink-0" />
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className={cn('p-3.5 rounded-2xl border space-y-3', cardSurface)}
              >
                <SkeletonBlock className="h-24 w-full rounded-xl" />
                <div className="space-y-2">
                  <SkeletonBlock className="h-4 w-4/5" />
                  <SkeletonBlock className="h-3 w-1/2" />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <SkeletonBlock className="h-5 w-16" />
                  <SkeletonBlock className="h-7 w-7 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right cart skeleton */}
        <div className={cn('lg:col-span-4 rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 min-h-[24rem]', cardSurface)}>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <SkeletonBlock className="h-6 w-32" />
              <SkeletonBlock className="h-7 w-20 rounded-lg" />
            </div>
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className={cn('flex items-center justify-between gap-3 pb-3 border-b last:border-b-0', rowDivider)}>
                  <div className="space-y-1.5 flex-1">
                    <SkeletonBlock className="h-4 w-3/4" />
                    <SkeletonBlock className="h-3 w-1/2" />
                  </div>
                  <SkeletonBlock className="h-7 w-20 rounded-lg shrink-0" />
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-3 pt-3 border-t border-slate-200/60 dark:border-white/10">
            <div className="flex justify-between">
              <SkeletonBlock className="h-4 w-20" />
              <SkeletonBlock className="h-4 w-24" />
            </div>
            <div className="flex justify-between">
              <SkeletonBlock className="h-6 w-20" />
              <SkeletonBlock className="h-6 w-28" />
            </div>
            <SkeletonBlock className="h-12 w-full rounded-xl" />
          </div>
        </div>
        <span className="sr-only">Cargando punto de venta...</span>
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div
        className="w-full space-y-5"
        role="status"
        aria-busy="true"
        aria-label="Cargando listado"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-2">
            <SkeletonBlock className="h-7 w-56 rounded-xl" />
            <SkeletonBlock className="h-4 w-80 max-w-full" />
          </div>
          <div className="flex items-center gap-2">
            <SkeletonBlock className="h-10 w-28 rounded-xl" />
            <SkeletonBlock className="h-10 w-36 rounded-xl" />
          </div>
        </div>

        <div className={cn('p-4 sm:p-5 rounded-2xl border space-y-4', cardSurface)}>
          <div className="flex flex-col sm:flex-row gap-3">
            <SkeletonBlock className="h-10 flex-1 rounded-xl" />
            <SkeletonBlock className="h-10 w-full sm:w-44 rounded-xl" />
            <SkeletonBlock className="h-10 w-full sm:w-36 rounded-xl" />
          </div>

          {/* Desktop table skeleton */}
          <div className="hidden md:block space-y-1">
            <div className={cn('grid grid-cols-12 gap-4 py-2.5 border-b', rowDivider)}>
              <SkeletonBlock className="h-3.5 col-span-4" />
              <SkeletonBlock className="h-3.5 col-span-2" />
              <SkeletonBlock className="h-3.5 col-span-2" />
              <SkeletonBlock className="h-3.5 col-span-2" />
              <SkeletonBlock className="h-3.5 col-span-2" />
            </div>
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className={cn('grid grid-cols-12 gap-4 items-center py-3.5 border-b last:border-b-0', rowDivider)}>
                <div className="col-span-4 flex items-center gap-3">
                  <SkeletonBlock className="w-9 h-9 rounded-xl shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <SkeletonBlock className="h-4 w-4/5" />
                    <SkeletonBlock className="h-3 w-1/2" />
                  </div>
                </div>
                <SkeletonBlock className="h-4 col-span-2 w-4/5" />
                <SkeletonBlock className="h-4 col-span-2 w-3/4" />
                <SkeletonBlock className="h-4 col-span-2 w-1/2" />
                <div className="col-span-2 flex justify-end gap-2">
                  <SkeletonBlock className="h-8 w-8 rounded-lg" />
                  <SkeletonBlock className="h-8 w-8 rounded-lg" />
                </div>
              </div>
            ))}
          </div>

          {/* Mobile card skeleton */}
          <div className="md:hidden space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className={cn('p-4 rounded-xl border space-y-3', rowDivider)}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <SkeletonBlock className="w-10 h-10 rounded-xl shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <SkeletonBlock className="h-4 w-3/4" />
                      <SkeletonBlock className="h-3 w-1/2" />
                    </div>
                  </div>
                  <SkeletonBlock className="h-5 w-16 shrink-0" />
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200/50 dark:border-white/5">
                  <SkeletonBlock className="h-3.5 w-24" />
                  <SkeletonBlock className="h-8 w-24 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <span className="sr-only">Cargando listado...</span>
      </div>
    );
  }

  if (variant === 'grid') {
    return (
      <div
        className="w-full space-y-5"
        role="status"
        aria-busy="true"
        aria-label="Cargando vista"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-2">
            <SkeletonBlock className="h-7 w-48 rounded-xl" />
            <SkeletonBlock className="h-4 w-64 max-w-full" />
          </div>
          <div className="flex items-center gap-2">
            <SkeletonBlock className="h-10 w-32 rounded-xl" />
            <SkeletonBlock className="h-10 w-32 rounded-xl" />
          </div>
        </div>
        <div className="flex items-center gap-2 overflow-hidden">
          {Array.from({ length: 5 }).map((_, idx) => (
            <SkeletonBlock key={idx} className="h-9 w-24 rounded-xl shrink-0" />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className={cn('p-5 rounded-2xl border space-y-3', cardSurface)}>
              <div className="flex items-center justify-between">
                <SkeletonBlock className="h-5 w-24" />
                <SkeletonBlock className="h-5 w-16" />
              </div>
              <SkeletonBlock className="h-14 w-full rounded-xl" />
              <div className="flex items-center justify-between pt-1">
                <SkeletonBlock className="h-4 w-20" />
                <SkeletonBlock className="h-9 w-24 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
        <span className="sr-only">Cargando vista...</span>
      </div>
    );
  }

  if (variant === 'kanban') {
    return (
      <div
        className="w-full space-y-5"
        role="status"
        aria-busy="true"
        aria-label="Cargando pedidos"
      >
        <div className="flex items-center justify-between gap-3">
          <SkeletonBlock className="h-7 w-52 rounded-xl" />
          <div className="flex items-center gap-2">
            <SkeletonBlock className="h-9 w-28 rounded-xl" />
            <SkeletonBlock className="h-9 w-9 rounded-xl" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className={cn('p-5 rounded-2xl border space-y-4', cardSurface)}>
              <div className="flex items-center justify-between">
                <SkeletonBlock className="h-6 w-28" />
                <SkeletonBlock className="h-6 w-16" />
              </div>
              <div className="space-y-2.5">
                <SkeletonBlock className="h-4 w-full" />
                <SkeletonBlock className="h-4 w-4/5" />
                <SkeletonBlock className="h-4 w-2/3" />
              </div>
              <SkeletonBlock className="h-10 w-full rounded-xl" />
            </div>
          ))}
        </div>
        <span className="sr-only">Cargando pedidos...</span>
      </div>
    );
  }

  if (variant === 'finance') {
    return (
      <div
        className="w-full space-y-6"
        role="status"
        aria-busy="true"
        aria-label="Cargando finanzas"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-2">
            <SkeletonBlock className="h-7 w-60 rounded-xl" />
            <SkeletonBlock className="h-4 w-72 max-w-full" />
          </div>
          <SkeletonBlock className="h-10 w-44 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className={cn('p-5 rounded-2xl border space-y-3', cardSurface)}>
              <SkeletonBlock className="h-3.5 w-24" />
              <SkeletonBlock className="h-7 w-32" />
              <SkeletonBlock className="h-3 w-20" />
            </div>
          ))}
        </div>
        <div className={cn('p-5 rounded-2xl border space-y-4', cardSurface)}>
          <SkeletonBlock className="h-5 w-48" />
          <SkeletonBlock className="h-52 w-full rounded-xl" />
        </div>
        <div className={cn('p-5 rounded-2xl border space-y-3', cardSurface)}>
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className={cn('flex items-center justify-between gap-4 py-3 border-b last:border-b-0', rowDivider)}>
              <div className="space-y-1.5 flex-1">
                <SkeletonBlock className="h-4 w-1/3" />
                <SkeletonBlock className="h-3 w-1/4" />
              </div>
              <SkeletonBlock className="h-5 w-24" />
            </div>
          ))}
        </div>
        <span className="sr-only">Cargando finanzas...</span>
      </div>
    );
  }

  if (variant === 'settings') {
    return (
      <div
        className="w-full space-y-6"
        role="status"
        aria-busy="true"
        aria-label="Cargando configuración"
      >
        <div className="space-y-2">
          <SkeletonBlock className="h-7 w-64 rounded-xl" />
          <SkeletonBlock className="h-4 w-80 max-w-full" />
        </div>
        <div className="flex items-center gap-2 overflow-hidden">
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonBlock key={idx} className="h-10 w-32 rounded-xl shrink-0" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div key={idx} className={cn('p-5 sm:p-6 rounded-2xl border space-y-4', cardSurface)}>
              <SkeletonBlock className="h-5 w-40" />
              <div className="space-y-3">
                <SkeletonBlock className="h-10 w-full rounded-xl" />
                <SkeletonBlock className="h-10 w-full rounded-xl" />
                <SkeletonBlock className="h-24 w-full rounded-xl" />
              </div>
              <SkeletonBlock className="h-10 w-36 rounded-xl" />
            </div>
          ))}
        </div>
        <span className="sr-only">Cargando configuración...</span>
      </div>
    );
  }

  // Default: dashboard
  return (
    <div
      className="w-full space-y-6"
      role="status"
      aria-busy="true"
      aria-label="Cargando módulo"
    >
      {/* Top heading skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBlock className="h-7 w-52 rounded-xl" />
          <SkeletonBlock className="h-4 w-72 max-w-full" />
        </div>
        <SkeletonBlock className="h-10 w-36 rounded-xl shrink-0" />
      </div>

      {/* KPI row skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className={cn('p-5 rounded-2xl border space-y-3 min-h-[7.5rem]', cardSurface)}
          >
            <div className="flex items-center justify-between">
              <SkeletonBlock className="w-9 h-9 rounded-xl" />
              <SkeletonBlock className="h-4 w-12" />
            </div>
            <div className="space-y-2 pt-1">
              <SkeletonBlock className="h-3 w-24" />
              <SkeletonBlock className="h-6 w-28" />
            </div>
          </div>
        ))}
      </div>

      {/* Charts row skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={cn('p-5 rounded-2xl border space-y-4', cardSurface)}>
          <SkeletonBlock className="h-5 w-40" />
          <SkeletonBlock className="h-48 w-full rounded-xl" />
        </div>
        <div className={cn('p-5 rounded-2xl border space-y-4', cardSurface)}>
          <SkeletonBlock className="h-5 w-44" />
          <SkeletonBlock className="h-48 w-full rounded-xl" />
        </div>
      </div>

      {/* Main panel skeleton */}
      <div className={cn('p-5 sm:p-6 rounded-2xl border space-y-4', cardSurface)}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SkeletonBlock className="h-5 w-44" />
          <SkeletonBlock className="h-9 w-56 max-w-full rounded-xl" />
        </div>
        <div className="space-y-3 pt-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className={cn('flex items-center justify-between gap-4 py-3 border-b last:border-b-0', rowDivider)}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <SkeletonBlock className="w-10 h-10 rounded-xl shrink-0" />
                <div className="space-y-1.5 flex-1 min-w-0">
                  <SkeletonBlock className="h-4 w-48 max-w-[70%]" />
                  <SkeletonBlock className="h-3 w-32 max-w-[50%]" />
                </div>
              </div>
              <SkeletonBlock className="h-5 w-20 shrink-0" />
            </div>
          ))}
        </div>
      </div>

      <span className="sr-only">Cargando contenido del módulo...</span>
    </div>
  );
}

export function ModalLoadingSkeleton({
  isDark = false,
  label = 'Cargando...',
}: {
  isDark?: boolean;
  label?: string;
}) {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="status"
      aria-busy="true"
      aria-label={label}
      data-genie-ignore="true"
    >
      <div
        className={cn(
          'w-full max-w-md rounded-2xl border p-6 space-y-4 shadow-2xl',
          isDark
            ? 'bg-brand-blue border-white/10 text-white'
            : 'bg-white border-slate-200 text-slate-900'
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <SkeletonBlock className="h-5 w-44" />
          <SkeletonBlock className="h-8 w-8 rounded-full" />
        </div>
        <div className="space-y-2.5">
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-4/5" />
          <SkeletonBlock className="h-10 w-full rounded-xl" />
          <SkeletonBlock className="h-10 w-full rounded-xl" />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <SkeletonBlock className="h-10 w-24 rounded-xl" />
          <SkeletonBlock className="h-10 w-28 rounded-xl" />
        </div>
        <span className="sr-only">{label}</span>
      </div>
    </div>
  );
}

export function InlineSectionSkeleton({
  isDark = false,
  rows = 4,
}: {
  isDark?: boolean;
  rows?: number;
}) {
  const cardSurface = isDark
    ? 'bg-brand-blue/50 border-white/10'
    : 'bg-white border-slate-200';
  return (
    <div
      className={cn('w-full rounded-2xl border p-5 space-y-3', cardSurface)}
      role="status"
      aria-busy="true"
      aria-label="Cargando sección"
    >
      <div className="flex items-center justify-between gap-3">
        <SkeletonBlock className="h-5 w-40" />
        <SkeletonBlock className="h-8 w-24 rounded-xl" />
      </div>
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="flex items-center gap-3 py-2">
          <SkeletonBlock className="h-9 w-9 rounded-xl shrink-0" />
          <div className="space-y-1.5 flex-1">
            <SkeletonBlock className="h-3.5 w-3/4" />
            <SkeletonBlock className="h-3 w-1/2" />
          </div>
          <SkeletonBlock className="h-5 w-16 shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function FullScreenSkeleton({
  label = 'Sincronizando configuraciones...',
}: {
  label?: string;
}) {
  return (
    <div
      className="min-h-screen flex bg-[#070d1f] text-slate-100 overflow-hidden"
      role="status"
      aria-busy="true"
      aria-label={label}
    >
      {/* Desktop sidebar silhouette */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-white/10 bg-[#0A1128] p-5 gap-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-gold/25 border border-brand-gold/40 skeleton-shimmer" />
          <div className="space-y-1.5 flex-1">
            <div className="h-4 w-28 rounded-md skeleton-shimmer" />
            <div className="h-2.5 w-20 rounded-md skeleton-shimmer" />
          </div>
        </div>
        <div className="space-y-2.5 flex-1">
          {Array.from({ length: 7 }).map((_, idx) => (
            <div key={idx} className="h-10 w-full rounded-xl skeleton-shimmer" />
          ))}
        </div>
        <div className="h-11 w-full rounded-xl skeleton-shimmer" />
      </aside>

      {/* Main workspace silhouette */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-5 sm:px-6 border-b border-white/10 flex items-center justify-between gap-4 bg-[#0A1128]/70">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg md:hidden skeleton-shimmer" />
            <div className="h-5 w-40 rounded-lg skeleton-shimmer" />
          </div>
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-full skeleton-shimmer" />
            <div className="h-9 w-24 rounded-xl hidden sm:block skeleton-shimmer" />
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-2">
              <div className="h-7 w-52 rounded-xl skeleton-shimmer" />
              <p className="text-sm text-slate-300 font-medium">{label}</p>
            </div>
            <div className="h-10 w-36 rounded-xl skeleton-shimmer" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="p-5 rounded-2xl border border-white/10 bg-white/[0.03] space-y-3"
              >
                <div className="h-8 w-8 rounded-xl skeleton-shimmer" />
                <div className="h-3 w-20 rounded-md skeleton-shimmer" />
                <div className="h-6 w-28 rounded-lg skeleton-shimmer" />
              </div>
            ))}
          </div>

          <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03] space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="h-12 w-full rounded-xl skeleton-shimmer" />
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
