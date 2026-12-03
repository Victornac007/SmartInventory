import React, { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { auth } from '../firebase';
import {
  Package,
  Loader2,
  ChefHat,
  Smartphone,
  BarChart3,
  Store,
  ChevronRight,
  TrendingUp,
  Clock,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { cn } from '../lib/utils'; // if exists, otherwise I should check if it exists
import { BrandLogo } from './BrandLogo';

export function LandingPage({ error }: { error?: string | null }) {
  const [isSigningIn, setIsSigningIn] = useState(false);

  const handleSignIn = () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    signInWithPopup(auth, new GoogleAuthProvider()).catch(err => {
      if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
        console.error('Sign in error:', err);
      }
    }).finally(() => {
      setIsSigningIn(false);
    });
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-white font-sans selection:bg-brand-gold selection:text-brand-blue-dark overflow-x-hidden flex flex-col">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-[#0f172a]/80 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-3">
              <BrandLogo size="md" />
              <span className="text-2xl font-display font-bold tracking-tight text-white">SI360</span>
            </div>
            
            <div className="flex items-center gap-4">
              <button 
                onClick={handleSignIn}
                disabled={isSigningIn}
                className="hidden sm:flex text-sm font-bold text-gray-300 hover:text-white transition-colors"
              >
                Iniciar sesión
              </button>
              <button 
                onClick={handleSignIn}
                disabled={isSigningIn}
                className="bg-brand-gold hover:bg-yellow-500 text-brand-blue-dark px-5 py-2.5 rounded-full text-sm font-bold transition-all hover:scale-105 active:scale-95 disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-brand-gold/20"
              >
                {isSigningIn ? <Loader2 size={16} className="animate-spin" /> : 'Comenzar ahora'}
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-grow pt-20">
        {/* Error Message */}
        {error && (
          <div className="max-w-7xl mx-auto mt-4 px-4 sm:px-6 lg:px-8">
            <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-sm font-bold flex items-center justify-center">
              {error}
            </div>
          </div>
        )}

        {/* Hero Section */}
        <section className="relative pt-20 pb-32 lg:pt-32 lg:pb-40 overflow-hidden">
          <div className="absolute inset-0 z-0">
            <div className="absolute inset-0 bg-gradient-to-br from-brand-blue via-[#0f172a] to-brand-blue-dark opacity-90" />
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-gold/10 rounded-full blur-[100px] animate-pulse" />
            <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[120px]" />
          </div>
          
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-4xl sm:text-5xl lg:text-7xl font-display font-extrabold tracking-tight text-white mb-6 leading-tight">
              El sistema perfecto para<br className="hidden sm:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-gold to-yellow-300">
                potenciar tu restaurante
              </span>
            </h1>
            <p className="mt-4 text-xl sm:text-2xl text-gray-300 max-w-3xl mx-auto mb-10 leading-relaxed font-light">
              Toma pedidos, controla tu inventario y analiza tus ventas en tiempo real. 
              Moderniza tu operación con SI360 y lleva la gestión de tu negocio al siguiente nivel.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button 
                onClick={handleSignIn}
                disabled={isSigningIn}
                className="w-full sm:w-auto px-8 py-4 bg-brand-gold hover:bg-yellow-500 text-brand-blue-dark rounded-full text-lg font-bold transition-all hover:scale-105 active:scale-95 shadow-xl shadow-brand-gold/20 flex items-center justify-center gap-2"
              >
                {isSigningIn ? (
                  <><Loader2 size={24} className="animate-spin" /> Conectando...</>
                ) : (
                  <>Comenzar gratis <ChevronRight size={20}/></>
                )}
              </button>
            </div>
            
            <div className="mt-16 relative max-w-5xl mx-auto flex flex-col items-center">
              <div className="absolute inset-0 bg-gradient-to-t from-[#0f172a] via-transparent to-transparent z-20 pointer-events-none" />
              <div className="w-full h-80 sm:h-[450px] relative rounded-t-2xl border-t border-l border-r border-white/10 bg-white/5 backdrop-blur-sm overflow-hidden shadow-2xl flex">
                {/* Sidebar mock */}
                <div className="hidden sm:flex w-64 h-full border-r border-white/5 bg-black/20 flex-col p-4 gap-4">
                  <div className="w-full h-8 bg-white/10 rounded-lg mb-4" />
                  {[1, 2, 3, 4, 5].map(i => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-5 h-5 bg-white/10 rounded" />
                      <div className="w-24 h-3 bg-white/10 rounded-full" />
                    </div>
                  ))}
                </div>
                {/* Main content mock */}
                <div className="flex-1 p-6 flex flex-col gap-6">
                  {/* Header */}
                  <div className="flex justify-between items-center">
                    <div className="w-48 h-6 bg-white/10 rounded-full" />
                    <div className="flex gap-2">
                       <div className="w-10 h-10 bg-brand-gold/20 rounded-xl" />
                       <div className="w-10 h-10 bg-white/10 rounded-xl" />
                    </div>
                  </div>
                  {/* Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(i =>(
                       <div key={i} className="h-24 bg-white/5 border border-white/5 rounded-xl p-4 flex flex-col justify-between hover:bg-white/10 transition-colors">
                          <div className="w-8 h-8 rounded-full bg-white/10" />
                          <div className="w-16 h-3 bg-white/10 rounded-full" />
                       </div>
                    ))}
                  </div>
                  {/* Charts row */}
                  <div className="flex-1 flex gap-4 mt-2">
                     <div className="flex-1 bg-white/5 border border-white/5 rounded-xl p-6 relative overflow-hidden">
                        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-brand-gold/20 to-transparent" />
                        <div className="w-32 h-4 rounded-full bg-white/10 mb-4" />
                        <div className="flex items-end gap-2 h-24">
                          {[40, 70, 45, 90, 65, 80, 100].map((h, i) => (
                             <div key={i} className="flex-1 bg-brand-gold/30 rounded-t-sm" style={{ height: `${h}%` }} />
                          ))}
                        </div>
                     </div>
                     <div className="w-1/3 hidden md:flex bg-white/5 border border-white/5 rounded-xl p-6 flex-col gap-4">
                       <div className="w-24 h-4 rounded-full bg-white/10" />
                       {[1, 2, 3].map(i => (
                         <div key={i} className="flex gap-3 items-center">
                           <div className="w-10 h-10 bg-white/10 rounded-lg" />
                           <div className="flex-1 space-y-2">
                             <div className="w-full h-2 bg-white/10 rounded-full" />
                             <div className="w-1/2 h-2 bg-white/5 rounded-full" />
                           </div>
                         </div>
                       ))}
                     </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-4 text-sm font-medium text-gray-400">
              <div className="flex items-center gap-2"><CheckCircle2 size={18} className="text-brand-gold" /> Módulos completos sin costo extra</div>
              <div className="flex items-center gap-2"><CheckCircle2 size={18} className="text-brand-gold" /> Actualizaciones gratuitas</div>
              <div className="flex items-center gap-2"><CheckCircle2 size={18} className="text-brand-gold" /> Modo offline y sincronización en la nube</div>
            </div>
          </div>
        </section>

        {/* Social Proof / Trust layer */}
        <section className="py-12 border-y border-white/5 bg-white/[0.02]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <p className="text-center text-sm font-bold tracking-widest text-gray-500 uppercase mb-8">La tecnología que ya usan cientos de emprendedores</p>
            <div className="flex flex-wrap justify-center gap-12 sm:gap-24 items-center opacity-50 grayscale select-none">
               {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="flex items-center gap-2">
                     <div className="w-8 h-8 rounded-full bg-white/20" />
                     <div className="h-4 w-24 bg-white/20 rounded" />
                  </div>
               ))}
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="py-24 bg-[#0d121e]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-display font-bold text-white mb-4">Todo en un solo lugar</h2>
              <p className="text-gray-400 text-lg max-w-2xl mx-auto">Diseñado para hacer que la operación de tu negocio sea rápida, sencilla y sin errores.</p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[
                {
                  icon: <Smartphone size={32} className="text-blue-400" />,
                  title: 'Punto de Venta (POS)',
                  desc: 'Toma pedidos de forma rápida y eficiente. Interfaz intuitiva diseñada para el ajetreo diario.',
                  bg: 'bg-blue-400/10',
                  border: 'border-blue-400/20'
                },
                {
                  icon: <ChefHat size={32} className="text-brand-gold" />,
                  title: 'Monitor de Cocina (KDS)',
                  desc: 'Comandas digitales directas a cocina. Optimiza tiempos y di adiós a los tickets de papel perdidos.',
                  bg: 'bg-brand-gold/10',
                  border: 'border-brand-gold/20'
                },
                {
                  icon: <Store size={32} className="text-emerald-400" />,
                  title: 'Gestión de Mesas',
                  desc: 'Control visual de tu salón. Ve al instante qué mesas están libres, ocupadas o por pagar.',
                  bg: 'bg-emerald-400/10',
                  border: 'border-emerald-400/20'
                },
                {
                  icon: <Package size={32} className="text-purple-400" />,
                  title: 'Control de Inventario',
                  desc: 'Realiza un seguimiento de tus ingredientes y productos en tiempo real. Configura alertas de stock mínimo.',
                  bg: 'bg-purple-400/10',
                  border: 'border-purple-400/20'
                },
                {
                  icon: <BarChart3 size={32} className="text-rose-400" />,
                  title: 'Reportes y Analíticas',
                  desc: 'Toma decisiones basadas en datos. Conoce tus productos estrella y los días de mayores ventas.',
                  bg: 'bg-rose-400/10',
                  border: 'border-rose-400/20'
                },
                {
                  icon: <ShieldCheck size={32} className="text-cyan-400" />,
                  title: 'Control de Cajas',
                  desc: 'Aperturas y cierres de turno transparentes. Maneja efectivo y múltiples métodos de pago con seguridad.',
                  bg: 'bg-cyan-400/10',
                  border: 'border-cyan-400/20'
                }
              ].map((feature, i) => (
                <div key={i} className="bg-white/5 border border-white/10 rounded-3xl p-8 hover:bg-white/10 transition-colors group">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 ${feature.bg} ${feature.border} border group-hover:scale-110 transition-transform`}>
                    {feature.icon}
                  </div>
                  <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                  <p className="text-gray-400 leading-relaxed text-sm">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Call to Action */}
        <section className="py-24 relative overflow-hidden">
          <div className="absolute inset-0 bg-brand-blue-dark">
             <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-brand-gold/5 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/3" />
          </div>
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl sm:text-5xl font-display font-bold text-white mb-6">¿Listo para transformar tu restaurante?</h2>
            <p className="text-xl text-gray-300 mb-10">
              Únete a los negocios que ya gestionan sus operaciones de manera inteligente y sin complicaciones con SI360.
            </p>
            <button 
              onClick={handleSignIn}
              disabled={isSigningIn}
              className="px-10 py-5 bg-brand-gold hover:bg-yellow-500 text-brand-blue-dark rounded-full text-xl font-bold transition-all hover:scale-105 active:scale-95 shadow-2xl shadow-brand-gold/20 flex items-center justify-center gap-3 mx-auto"
            >
              Comenzar a usar SI360 <ChevronRight size={24}/>
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#0a0f18] py-12 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span className="text-xl font-display font-bold text-white">SI360</span>
          </div>
          <p className="text-gray-500 text-sm">
            © {new Date().getFullYear()} SI360. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
