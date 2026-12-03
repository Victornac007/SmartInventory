import React, { lazy, Suspense } from 'react';
import { Loader2 } from 'lucide-react';

const LandingPage = lazy(() => import('./LandingPage').then(m => ({ default: m.LandingPage })));

export function AuthGuard({ children, user, loading, authError }: { children: React.ReactNode, user: any, loading: boolean, authError?: string | null }) {
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0f172a] gap-4">
        <Loader2 className="animate-spin text-brand-gold" size={32} />
        <p className="text-gray-200 font-medium animate-pulse">Sincronizando configuraciones...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <Suspense fallback={
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#0f172a] gap-4">
          <Loader2 className="animate-spin text-brand-gold" size={32} />
        </div>
      }>
        <LandingPage error={authError} />
      </Suspense>
    );
  }

  return <>{children}</>;
}
