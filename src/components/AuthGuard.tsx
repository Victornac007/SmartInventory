import React, { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth } from '../firebase';
import { Package, Loader2 } from 'lucide-react';
import { LandingPage } from './LandingPage';

export function AuthGuard({ children, user, loading, authError }: { children: React.ReactNode, user: any, loading: boolean, authError?: string | null }) {
  const [isSigningIn, setIsSigningIn] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0f172a] gap-4">
        <Loader2 className="animate-spin text-brand-gold" size={32} />
        <p className="text-gray-200 font-medium animate-pulse">Sincronizando configuraciones...</p>
      </div>
    );
  }

  if (!user) {
    return <LandingPage error={authError} />;
  }

  return <>{children}</>;
}
