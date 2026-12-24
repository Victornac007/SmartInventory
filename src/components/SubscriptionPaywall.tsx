import React, { useState } from 'react';
import { CheckCircle2, Sparkles, CreditCard, ShieldAlert, ArrowRight, Star } from 'lucide-react';
import { cn } from '../lib/utils';
import { defaultPlans } from '../lib/plans';

interface SubscriptionPaywallProps {
  isDark: boolean;
  featureName: string;
  featureDescription: string;
  requiredPlan: 'Pro' | 'Premium';
  currentTenant: any;
  plans: any[];
  onUpdateTenant: (tenantId: string, updates: any) => Promise<void> | void;
  isAdmin: boolean;
}

export function SubscriptionPaywall({
  isDark,
  featureName,
  featureDescription,
  requiredPlan,
  currentTenant,
  plans = [],
  onUpdateTenant,
  isAdmin
}: SubscriptionPaywallProps) {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Use dynamic database plans if they exist, otherwise fallback to default plans
  const rawPlans = plans.length > 0 ? plans : defaultPlans;
  const activePlans = rawPlans.map(plan => {
    const match = defaultPlans.find(dp => dp.id === plan.id);
    if (!match) return plan;
    return {
      ...plan,
      targetAudience: plan.targetAudience || match.targetAudience,
      possibilities: plan.possibilities && plan.possibilities.length > 0 ? plan.possibilities : match.possibilities,
      limitations: plan.limitations && plan.limitations.length > 0 ? plan.limitations : match.limitations,
      name: plan.name === 'Básico' || plan.name === 'Pro' || plan.name === 'Premium' ? match.name : plan.name,
      description: plan.description || match.description,
    };
  });

  const currentPlanId = currentTenant?.planId || 'starter';
  const currentPlan = activePlans.find(p => p.id === currentPlanId) || defaultPlans[0];

  const handleUpgrade = async (planId: string) => {
    if (!isAdmin) return;
    setLoadingPlan(planId);
    try {
      await onUpdateTenant(currentTenant.id, { planId });
      setSuccessMsg(`¡Excelente! El local ha sido actualizado correctamente al plan.`);
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-10 px-4">
      {/* Banner de Advertencia de Funcionalidad */}
      <div className={cn(
        "p-6 rounded-3xl border mb-10 flex flex-col md:flex-row items-center gap-6 shadow-xl relative overflow-hidden transition-all duration-300",
        isDark ? "bg-white/5 border-white/10" : "bg-brand-gold/5 border-brand-gold/30"
      )}>
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Sparkles size={120} className="text-brand-gold" />
        </div>

        <div className="w-14 h-14 rounded-2xl bg-brand-gold/15 flex items-center justify-center shrink-0 border border-brand-gold/30">
          <Star className="text-brand-gold fill-brand-gold" size={28} aria-hidden="true" />
        </div>

        <div className="flex-1 text-center md:text-left relative z-10">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-1.5">
            <span className="text-[11px] font-black uppercase tracking-widest bg-brand-gold/20 text-brand-gold px-2.5 py-0.5 rounded-full">
              Módulo Bloqueado
            </span>
            <span className="text-[11px] font-black uppercase tracking-widest bg-brand-blue/20 text-brand-blue dark:text-brand-gold px-2.5 py-0.5 rounded-full">
              Se requiere Plan {requiredPlan} o superior
            </span>
          </div>
          <h4 className="text-xl font-bold font-sans tracking-tight mb-1">
            {featureName}
          </h4>
          <p className="text-sm opacity-80 leading-relaxed max-w-2xl">
            {featureDescription} Su local actual está en el plan <strong className="text-brand-gold uppercase">{currentPlan.name}</strong>, el cual no incluye esta herramienta.
          </p>
        </div>
      </div>

      {successMsg && (
        <div className="mb-6 p-4 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 font-medium text-sm text-center animate-fade-in flex items-center justify-center gap-2">
          <CheckCircle2 size={18} className="text-green-400" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Planes Disponibles */}
      <div className="text-center mb-8">
        <h3 className="text-2xl font-display font-black tracking-tight mb-2">
          Elija una suscripción y active esta funcionalidad al instante
        </h3>
        <p className={cn("text-sm", isDark ? "text-gray-300" : "text-gray-600")}>
          Obtenga acceso ilimitado a todo el ecosistema de herramientas de SI360.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {activePlans
          .filter(p => p.id !== 'starter') // Only show upgrading options
          .map((plan) => {
            const isTarget = plan.id === 'pro' || plan.id === 'premium';
            const isCurrent = plan.id === currentPlanId;

            return (
              <div
                key={plan.id}
                className={cn(
                  "rounded-3xl border p-6 flex flex-col relative transition-all duration-300 hover:shadow-2xl overflow-hidden",
                  plan.isPopular || plan.id === 'premium'
                    ? (isDark ? "bg-[#0b1221] border-brand-gold/40 shadow-xl" : "bg-amber-50/20 border-brand-gold/60 shadow-lg")
                    : (isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")
                )}
              >
                {(plan.isPopular || plan.id === 'premium') && (
                  <div className="absolute top-0 right-0 bg-brand-gold text-brand-blue-dark px-3 py-1 rounded-bl-xl text-[9px] font-black tracking-widest uppercase flex items-center gap-1 leading-none shadow-sm font-sans z-10">
                    <Sparkles size={10} />
                    <span>Recomendado</span>
                  </div>
                )}

                <div className="mb-4 mt-2">
                  <span className={cn(
                    "inline-block px-3 py-1 rounded-full text-[10px] font-black tracking-wider uppercase",
                    plan.isPopular || plan.id === 'premium'
                      ? "bg-brand-gold/15 text-brand-gold border border-brand-gold/20"
                      : "bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300"
                  )}>
                    {plan.name}
                  </span>
                </div>

                <div className="flex items-baseline gap-1 mb-1">
                  <span className="text-4xl font-display font-black tracking-tight">
                    {new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(plan.price)}
                  </span>
                  <span className="text-xs text-gray-500 font-semibold font-sans">/ mes</span>
                </div>

                <p className="text-xs text-gray-500 mb-6 border-b border-gray-100 dark:border-white/5 pb-4 leading-relaxed">
                  {plan.description || "Habilita herramientas avanzadas para optimizar tus utilidades."}
                </p>

                {/* Público Objetivo */}
                <div className={cn(
                  "p-4 rounded-2xl text-xs mb-5 flex flex-col gap-1 border",
                  isDark ? "bg-[#121c30] border-brand-gold/10 text-gray-300" : "bg-gradient-to-br from-amber-50 to-orange-50/30 border-brand-gold/20 text-gray-700"
                )}>
                  <div className="flex items-center gap-1.5 font-black uppercase text-[10px] tracking-wider text-brand-gold">
                    <span>🎯 DIRIGIDO A:</span>
                  </div>
                  <p className="leading-snug font-sans font-medium">{plan.targetAudience}</p>
                </div>

                {/* Posibilidades vs Limitaciones */}
                <div className="space-y-5 flex-1 mb-6">
                  {/* Posibilidades */}
                  <div>
                    <h5 className="text-[10px] font-black tracking-widest text-[#10B981] dark:text-[#34D399] uppercase mb-2 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] dark:bg-[#34D399]" />
                      Posibilidades (Lo que incluye)
                    </h5>
                    <ul className="space-y-2.5">
                      {plan.possibilities?.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs font-semibold text-gray-700 dark:text-gray-200 text-left">
                          <CheckCircle2 size={13} className="text-[#10B981] dark:text-[#34D399] shrink-0 mt-0.5" />
                          <span className="leading-tight">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Limitaciones */}
                  {plan.limitations && plan.limitations.length > 0 && (
                    <div className="pt-3 border-t border-gray-100 dark:border-white/5">
                      <h5 className="text-[10px] font-black tracking-widest text-red-500 dark:text-red-400 uppercase mb-2 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 dark:bg-red-400" />
                        Limitaciones (Restricciones)
                      </h5>
                      <ul className="space-y-2.5">
                        {plan.limitations.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-gray-500 dark:text-gray-400 text-left">
                            <ShieldAlert size={13} className="text-red-500/80 dark:text-red-400/80 shrink-0 mt-0.5" />
                            <span className="leading-tight">{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {isAdmin ? (
                  <button
                    type="button"
                    disabled={isCurrent || loadingPlan !== null}
                    onClick={() => handleUpgrade(plan.id)}
                    className={cn(
                      "w-full py-3.5 rounded-xl text-xs font-bold font-sans uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all duration-300 shadow bg-gradient-to-r",
                      isCurrent 
                        ? (isDark ? "bg-white/10 text-gray-300 border border-white/15 cursor-not-allowed" : "bg-gray-200 text-gray-700 border border-gray-300 cursor-not-allowed")
                        : (plan.isPopular || plan.id === 'premium'
                            ? "from-brand-gold to-amber-500 text-brand-blue-dark hover:from-white hover:to-brand-gold shadow-lg shadow-brand-gold/15"
                            : "from-brand-blue to-blue-700 text-white hover:opacity-90")
                    )}
                  >
                    {loadingPlan === plan.id ? (
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    ) : isCurrent ? (
                      <span>Plan Actual Activo</span>
                    ) : (
                      <>
                        <CreditCard size={14} />
                        <span>Adquirir Plan / Activar</span>
                        <ArrowRight size={13} />
                      </>
                    )}
                  </button>
                ) : (
                  <div className={cn("p-3 text-center rounded-xl border border-dashed text-[11px] font-medium", isDark ? "bg-white/5 border-white/15 text-gray-300" : "bg-gray-100 border-gray-300 text-gray-700")}>
                    🔒 Comuníquese con el administrador del local para solicitar actualización
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}
