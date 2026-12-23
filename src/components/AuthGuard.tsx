import React, { lazy, Suspense } from 'react';
import { FullScreenSkeleton } from './LoadingSkeleton';

const LandingPage = lazy(() => import('./LandingPage').then(m => ({ default: m.LandingPage })));

export function AuthGuard({ children, user, loading, authError }: { children: React.ReactNode, user: any, loading: boolean, authError?: string | null }) {
  if (loading) {
    return <FullScreenSkeleton label="Sincronizando configuraciones..." />;
  }

  if (!user) {
    return (
      <Suspense fallback={<FullScreenSkeleton label="Cargando acceso..." />}>
        <LandingPage error={authError} />
      </Suspense>
    );
  }

  return <>{children}</>;
}
