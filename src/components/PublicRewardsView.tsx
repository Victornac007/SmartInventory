import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Gift,
  Sparkles,
  Check,
  Ticket,
  Plus,
  Share2,
  Smartphone,
  LogOut,
  X,
  Sun,
  Moon,
  BookOpen,
  AlertCircle,
  Trophy,
  ArrowRight,
  PartyPopper,
} from 'lucide-react';
import {
  buildPublicMenuUrl,
  clearRewardIdentity,
  fetchPublicLoyalty,
  fetchPublicRewardCard,
  getSavedRewardIdentity,
  hashRewardKey,
  normalizeRewardIdentifier,
  redeemClaimCodeOnCard,
  saveRewardIdentity,
} from '../lib/qrAndRewards';
import { cn } from '../lib/utils';
import type { PublicLoyaltyCampaign, PublicLoyaltyProgram, PublicRewardCard } from '../types';

interface PublicRewardsViewProps {
  tenantId: string;
}

export function PublicRewardsView({ tenantId }: PublicRewardsViewProps) {
  const [program, setProgram] = useState<PublicLoyaltyProgram | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [identity, setIdentity] = useState<{ identifier: string; firstName: string } | null>(() =>
    getSavedRewardIdentity(tenantId)
  );
  const [cardKey, setCardKey] = useState<string | null>(null);
  const [card, setCard] = useState<PublicRewardCard | null>(null);
  const [loadingCard, setLoadingCard] = useState(false);

  // Onboarding form state
  const [inputIdentifier, setInputIdentifier] = useState('');
  const [inputName, setInputName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Claim code modal state
  const [claimOpen, setClaimOpen] = useState(false);
  const [claimCode, setClaimCode] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<{ campaignName: string; stampsAdded: number } | null>(null);

  // Install tip modal state
  const [installOpen, setInstallOpen] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const stored = window.localStorage.getItem('si360_public_theme');
    if (stored === 'dark' || stored === 'light') return stored === 'dark';
    return false;
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetchPublicLoyalty(tenantId)
      .then((data) => {
        if (!active) return;
        if (!data || !data.isEnabled) {
          setError('El programa de recompensas de este local no está activo en este momento.');
          setProgram(null);
        } else {
          setProgram(data);
        }
      })
      .catch(() => {
        if (!active) return;
        setError('No pudimos cargar tu tarjeta de recompensas. Verifica tu conexión.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tenantId]);

  useEffect(() => {
    const root = document.documentElement;
    const prevDark = root.classList.contains('dark');
    const prevPalette = root.getAttribute('data-palette');
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    if (program?.colorPalette) root.setAttribute('data-palette', program.colorPalette);
    return () => {
      if (prevDark) root.classList.add('dark');
      else root.classList.remove('dark');
      if (prevPalette) root.setAttribute('data-palette', prevPalette);
      else root.removeAttribute('data-palette');
    };
  }, [isDark, program?.colorPalette]);

  useEffect(() => {
    if (!identity || !program) {
      setCardKey(null);
      setCard(null);
      return;
    }
    let active = true;
    setLoadingCard(true);
    hashRewardKey(tenantId, identity.identifier)
      .then(async (key) => {
        if (!active) return;
        setCardKey(key);
        try {
          const existingCard = await fetchPublicRewardCard(tenantId, key);
          if (active) setCard(existingCard);
        } catch {
          if (active) setCard(null);
        }
      })
      .finally(() => {
        if (active) setLoadingCard(false);
      });
    return () => {
      active = false;
    };
  }, [identity, program, tenantId]);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('si360_public_theme', next ? 'dark' : 'light');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleOpenCard = (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeRewardIdentifier(inputIdentifier);
    if (!norm || norm.length < 5) {
      setFormError('Ingresa un teléfono (con al menos 6 dígitos) o un correo electrónico válido.');
      return;
    }
    const cleanName = inputName.trim().slice(0, 40) || 'Cliente';
    setFormError(null);
    saveRewardIdentity(tenantId, inputIdentifier.trim(), cleanName);
    setIdentity({ identifier: inputIdentifier.trim(), firstName: cleanName });
  };

  const handleForgetDevice = () => {
    clearRewardIdentity(tenantId);
    setIdentity(null);
    setCardKey(null);
    setCard(null);
    setInputIdentifier('');
    setInputName('');
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardKey || !identity) return;
    setClaimError(null);
    setClaiming(true);
    try {
      const res = await redeemClaimCodeOnCard({
        tenantId,
        cardKey,
        firstName: identity.firstName,
        rawCode: claimCode,
      });
      setCard(res.card);
      setClaimCode('');
      setClaimOpen(false);
      setCelebration({ campaignName: res.campaignName, stampsAdded: res.stampsAdded });
      window.setTimeout(() => setCelebration(null), 5000);
    } catch (err: any) {
      const msg = err?.message || '';
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
        setClaimError('El código no es válido, ya fue utilizado o expiró.');
      } else {
        setClaimError(msg || 'No pudimos canjear el código. Inténtalo nuevamente.');
      }
    } finally {
      setClaiming(false);
    }
  };

  const menuUrl = buildPublicMenuUrl(tenantId);
  const stampLabel = program?.stampLabel || 'Sello';

  const getRewardDescription = (camp: PublicLoyaltyCampaign) => {
    if (camp.rewardType === 'free_product') {
      return camp.rewardProductName ? `${camp.rewardProductName} gratis` : 'Producto gratis';
    }
    return `${camp.rewardValue || 0}% de descuento`;
  };

  const handleWhatsAppShare = () => {
    if (!program) return;
    const text = `¡Mira mi tarjeta de recompensas de ${program.businessName}! ${window.location.href}`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.location.href = url;
  };

  const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6" style={{ backgroundColor: 'var(--app-bg)' }}>
        <div className="w-full max-w-sm h-56 rounded-3xl skeleton-shimmer mb-5" />
        <div className="w-48 h-5 rounded-xl skeleton-shimmer mb-3" />
        <div className="w-64 h-12 rounded-2xl skeleton-shimmer" />
      </div>
    );
  }

  if (error || !program) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center px-6 text-center"
        style={{ backgroundColor: 'var(--app-bg)', color: 'var(--app-text)' }}
      >
        <div className="apple-surface border rounded-3xl p-8 max-w-sm w-full">
          <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center bg-amber-500/12 text-amber-600 dark:text-amber-400">
            <AlertCircle size={28} />
          </div>
          <h1 className="font-display text-xl font-bold mb-2">Recompensas no disponibles</h1>
          <p className="text-sm opacity-75 leading-relaxed mb-6">{error}</p>
          <a
            href={menuUrl}
            className="apple-press inline-flex items-center justify-center gap-2 w-full py-3 rounded-2xl bg-brand-gold text-brand-blue-dark font-semibold text-sm"
          >
            <BookOpen size={16} />
            Ver carta digital
          </a>
        </div>
      </div>
    );
  }

  const businessInitial = (program.businessName || 'R').trim().charAt(0).toUpperCase();
  const totalStamps = card?.totalStamps || 0;
  const redeemedCount = card?.redeemedCount || 0;

  return (
    <div
      className="min-h-screen pb-16 transition-colors duration-200"
      style={{ backgroundColor: 'var(--app-bg)', color: 'var(--app-text)' }}
    >
      {/* Frosted Header */}
      <header className="sticky top-0 z-30 apple-frosted border-b">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {program.logoUrl ? (
              <img
                src={program.logoUrl}
                alt={program.businessName}
                className="w-9 h-9 rounded-xl object-cover border shrink-0"
                style={{ borderColor: 'var(--app-border)' }}
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-brand-gold text-brand-blue-dark font-display font-bold flex items-center justify-center shrink-0">
                {businessInitial}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-display font-bold text-sm truncate leading-tight">
                {program.businessName}
              </p>
              <p className="text-[11px] opacity-65">Tarjeta de recompensas</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={menuUrl}
              className="apple-press px-3 h-9 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5"
              style={{
                backgroundColor: 'var(--app-surface-muted)',
                borderColor: 'var(--app-border)',
              }}
            >
              <BookOpen size={14} />
              Carta
            </a>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Cambiar tema"
              className="apple-press w-9 h-9 rounded-xl border flex items-center justify-center"
              style={{
                backgroundColor: 'var(--app-surface-muted)',
                borderColor: 'var(--app-border)',
              }}
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-6 space-y-5">
        {/* Celebration Toast Banner */}
        <AnimatePresence>
          {celebration && (
            <motion.div
              initial={{ opacity: 0, y: -14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              className="rounded-2xl p-4 bg-emerald-600 text-white flex items-center gap-3 apple-card-elevated"
            >
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <PartyPopper size={20} />
              </div>
              <div className="min-w-0">
                <p className="font-display font-bold text-sm">
                  +{celebration.stampsAdded} {celebration.stampsAdded === 1 ? stampLabel : `${stampLabel}s`} sumado
                </p>
                <p className="text-xs text-white/85 truncate">{celebration.campaignName}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hero Apple Wallet-Style Card */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          className="relative rounded-[28px] p-6 overflow-hidden text-white apple-card-elevated"
          style={{
            background:
              'linear-gradient(145deg, var(--app-brand-blue-light) 0%, var(--app-brand-blue) 52%, var(--app-brand-blue-dark) 100%)',
            border: '1px solid rgba(255,255,255,0.14)',
          }}
        >
          {/* Specular Apple Wallet sheen */}
          <div
            className="pointer-events-none absolute -top-24 -right-20 w-64 h-64 rounded-full blur-3xl opacity-35"
            style={{ backgroundColor: 'var(--app-brand-gold)' }}
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              background:
                'linear-gradient(115deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 36%, rgba(255,255,255,0) 64%, rgba(255,255,255,0.08) 100%)',
            }}
          />

          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              {program.logoUrl ? (
                <img
                  src={program.logoUrl}
                  alt={program.businessName}
                  className="w-12 h-12 rounded-2xl object-cover ring-2 ring-white/20 shrink-0"
                />
              ) : (
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center font-display font-extrabold text-xl shrink-0"
                  style={{
                    backgroundColor: 'var(--app-brand-gold)',
                    color: 'var(--app-on-accent)',
                  }}
                >
                  {businessInitial}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/65">
                  Pase de Cliente
                </p>
                <h1 className="font-display font-bold text-xl leading-tight truncate text-white">
                  {program.businessName}
                </h1>
              </div>
            </div>

            <Sparkles size={20} style={{ color: 'var(--app-brand-gold)' }} className="shrink-0 mt-1" />
          </div>

          <div className="relative mt-8 pt-5 border-t border-white/12 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] text-white/60 mb-0.5">Titular</p>
              <p className="font-display font-semibold text-base text-white truncate max-w-[180px]">
                {identity ? identity.firstName : 'Tu nombre aquí'}
              </p>
            </div>
            <div className="flex items-end gap-5 text-right">
              <div>
                <p className="text-[11px] text-white/60 mb-0.5">Sellos</p>
                <p className="font-display font-extrabold text-2xl leading-none tabular-nums text-white">
                  {identity ? totalStamps : '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-white/60 mb-0.5">Canjes</p>
                <p className="font-display font-extrabold text-2xl leading-none tabular-nums text-white">
                  {identity ? redeemedCount : '—'}
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Identity Form OR Active Campaigns Progress */}
        {!identity ? (
          <motion.form
            onSubmit={handleOpenCard}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="apple-surface border rounded-3xl p-5 space-y-4"
          >
            <div>
              <h2 className="font-display font-bold text-lg">Abre tu tarjeta al instante</h2>
              <p className="text-sm opacity-70 mt-1 leading-relaxed">
                {program.welcomeMessage || 'Ingresa tu número o correo para guardar tus sellos en este teléfono. Sin contraseñas ni apps extra.'}
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold opacity-75 block mb-1.5">
                  Tu nombre
                </label>
                <input
                  type="text"
                  value={inputName}
                  onChange={(e) => setInputName(e.target.value)}
                  placeholder="Ej. Camila"
                  maxLength={40}
                  className="w-full px-4 py-3 rounded-2xl border text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
                  style={{
                    backgroundColor: 'var(--app-surface-muted)',
                    borderColor: 'var(--app-border)',
                  }}
                />
              </div>

              <div>
                <label className="text-xs font-semibold opacity-75 block mb-1.5">
                  Teléfono o correo electrónico
                </label>
                <input
                  type="text"
                  required
                  value={inputIdentifier}
                  onChange={(e) => setInputIdentifier(e.target.value)}
                  placeholder="+56 9 1234 5678 o tu@correo.com"
                  className="w-full px-4 py-3 rounded-2xl border text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
                  style={{
                    backgroundColor: 'var(--app-surface-muted)',
                    borderColor: 'var(--app-border)',
                  }}
                />
              </div>
            </div>

            {formError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{formError}</p>
            )}

            <button
              type="submit"
              className="apple-press w-full py-3.5 rounded-2xl bg-brand-gold text-brand-blue-dark font-bold text-sm inline-flex items-center justify-center gap-2"
            >
              Ver mi tarjeta
              <ArrowRight size={16} />
            </button>

            <p className="text-[11px] opacity-55 text-center leading-relaxed">
              Tu número o correo se protege con cifrado y solo se usa para encontrar tu progreso.
            </p>
          </motion.form>
        ) : (
          <div className="space-y-4">
            {/* Primary Action: Claim Stamp Code */}
            <button
              type="button"
              onClick={() => {
                setClaimError(null);
                setClaimOpen(true);
              }}
              className="apple-press w-full py-4 px-5 rounded-2xl bg-brand-gold text-brand-blue-dark font-bold text-sm flex items-center justify-center gap-2 apple-card"
            >
              <Ticket size={18} />
              Ingresar código de sello
            </button>

            {/* Stamp Progress Cards per Campaign */}
            {loadingCard ? (
              <div className="space-y-3">
                <div className="h-36 rounded-3xl skeleton-shimmer" />
                <div className="h-36 rounded-3xl skeleton-shimmer" />
              </div>
            ) : program.campaigns.length === 0 ? (
              <div className="apple-surface border rounded-3xl p-6 text-center">
                <Gift size={28} className="mx-auto mb-2 opacity-40" />
                <p className="font-semibold text-sm">Aún no hay campañas activas</p>
                <p className="text-xs opacity-65 mt-1">Vuelve pronto para descubrir nuevos premios.</p>
              </div>
            ) : (
              program.campaigns.map((camp) => {
                const rawStamps = Number(card?.progress?.[camp.id] || 0);
                const req = Math.max(1, camp.requiredQuantity || 5);
                const rewardsReady = Math.floor(rawStamps / req);
                const displayStamps = rewardsReady > 0 && rawStamps % req === 0 ? req : rawStamps % req;
                const progressPct = Math.min(100, Math.round((displayStamps / req) * 100));
                const showSlots = req <= 12;

                return (
                  <motion.div
                    key={camp.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="apple-surface border rounded-3xl p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display font-bold text-base leading-tight">
                          {camp.name}
                        </h3>
                        <p className="text-xs opacity-65 mt-1">
                          Premio: <strong className="opacity-100">{getRewardDescription(camp)}</strong>
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-display font-extrabold text-xl tabular-nums text-brand-gold">
                          {displayStamps}/{req}
                        </span>
                        <p className="text-[11px] opacity-60">{stampLabel}s</p>
                      </div>
                    </div>

                    {rewardsReady > 0 && (
                      <div className="rounded-2xl px-3.5 py-2.5 bg-emerald-500/12 border border-emerald-500/25 flex items-center gap-2.5 text-emerald-700 dark:text-emerald-300">
                        <Trophy size={18} className="shrink-0" />
                        <p className="text-xs font-bold">
                          {rewardsReady === 1
                            ? '¡Tienes 1 premio listo! Muéstralo en caja para canjear.'
                            : `¡Tienes ${rewardsReady} premios listos! Muéstralos en caja para canjear.`}
                        </p>
                      </div>
                    )}

                    {/* Animated Stamp Dots */}
                    {showSlots ? (
                      <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5 pt-1">
                        {Array.from({ length: req }).map((_, idx) => {
                          const filled = idx < displayStamps;
                          const isFinal = idx === req - 1;
                          return (
                            <motion.div
                              key={idx}
                              initial={false}
                              animate={filled ? { scale: [0.82, 1.12, 1] } : { scale: 1 }}
                              transition={{ duration: 0.28 }}
                              className={cn(
                                'aspect-square rounded-2xl border flex items-center justify-center transition-colors',
                                filled
                                  ? 'bg-brand-gold border-transparent text-brand-blue-dark shadow-sm'
                                  : 'apple-well opacity-65'
                              )}
                            >
                              {filled ? (
                                isFinal ? <Gift size={18} /> : <Check size={18} strokeWidth={3} />
                              ) : isFinal ? (
                                <Gift size={16} className="opacity-50" />
                              ) : (
                                <span className="text-xs font-bold tabular-nums opacity-50">
                                  {idx + 1}
                                </span>
                              )}
                            </motion.div>
                          );
                        })}
                      </div>
                    ) : (
                      <div
                        className="h-3 rounded-full overflow-hidden border"
                        style={{
                          backgroundColor: 'var(--app-surface-muted)',
                          borderColor: 'var(--app-border)',
                        }}
                      >
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${progressPct}%` }}
                          transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                          className="h-full rounded-full bg-brand-gold"
                        />
                      </div>
                    )}

                    {camp.description && (
                      <p className="text-xs opacity-65 leading-relaxed">{camp.description}</p>
                    )}
                  </motion.div>
                );
              })
            )}

            {/* Utility Actions */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setInstallOpen(true)}
                className="apple-surface apple-press border rounded-2xl px-4 py-3 text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Smartphone size={16} className="text-brand-gold" />
                Guardar en inicio
              </button>
              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="apple-surface apple-press border rounded-2xl px-4 py-3 text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Share2 size={16} className="text-brand-gold" />
                Enviar a WhatsApp
              </button>
            </div>

            <div className="flex items-center justify-center pt-2">
              <button
                type="button"
                onClick={handleForgetDevice}
                className="inline-flex items-center gap-1.5 text-xs font-medium opacity-60 hover:opacity-100 transition-opacity py-1.5 px-3"
              >
                <LogOut size={13} />
                Cambiar cuenta en este teléfono
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Claim Code iOS Sheet Modal */}
      <AnimatePresence>
        {claimOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setClaimOpen(false)}
            className="fixed inset-0 z-50 apple-sheet-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.form
              onSubmit={handleClaim}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="apple-sheet w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl p-6 space-y-4"
            >
              <div className="sm:hidden flex justify-center -mt-2 pb-1">
                <div className="w-10 h-1 rounded-full bg-slate-400/40" />
              </div>

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold">Sumar sello</h2>
                  <p className="text-xs opacity-65 mt-0.5">
                    Escribe el código de un solo uso que te entregaron en caja.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setClaimOpen(false)}
                  className="apple-press w-8 h-8 rounded-full apple-well border flex items-center justify-center"
                >
                  <X size={16} />
                </button>
              </div>

              <input
                type="text"
                autoFocus
                required
                value={claimCode}
                onChange={(e) =>
                  setClaimCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12))
                }
                placeholder="EJ. K7M9P2"
                className="w-full py-4 px-4 rounded-2xl border text-center font-mono text-2xl font-bold tracking-[0.22em] uppercase focus:outline-none focus:ring-2 focus:ring-brand-gold"
                style={{
                  backgroundColor: 'var(--app-surface-muted)',
                  borderColor: 'var(--app-border)',
                }}
              />

              {claimError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400 text-center">
                  {claimError}
                </p>
              )}

              <button
                type="submit"
                disabled={claiming || claimCode.trim().length < 4}
                className="apple-press w-full py-3.5 rounded-2xl bg-brand-gold text-brand-blue-dark font-bold text-sm disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                <Plus size={16} />
                {claiming ? 'Validando...' : 'Validar y sumar sello'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add to Home Screen Guide Sheet */}
      <AnimatePresence>
        {installOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInstallOpen(false)}
            className="fixed inset-0 z-50 apple-sheet-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="apple-sheet w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl p-6 space-y-4"
            >
              <div className="sm:hidden flex justify-center -mt-2 pb-1">
                <div className="w-10 h-1 rounded-full bg-slate-400/40" />
              </div>

              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-lg font-bold">Llévala como una app</h2>
                <button
                  type="button"
                  onClick={() => setInstallOpen(false)}
                  className="apple-press w-8 h-8 rounded-full apple-well border flex items-center justify-center"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-3 text-sm">
                <div className="apple-well border rounded-2xl p-3.5">
                  <p className="font-bold text-xs mb-1">
                    {isIOS ? 'En tu iPhone (Safari)' : 'En iPhone (Safari)'}
                  </p>
                  <p className="text-xs opacity-75 leading-relaxed">
                    Toca el botón <strong>Compartir</strong> en la barra inferior y elige{' '}
                    <strong>“Añadir a pantalla de inicio”</strong>.
                  </p>
                </div>
                <div className="apple-well border rounded-2xl p-3.5">
                  <p className="font-bold text-xs mb-1">
                    {!isIOS ? 'En tu Android (Chrome)' : 'En Android (Chrome)'}
                  </p>
                  <p className="text-xs opacity-75 leading-relaxed">
                    Toca el menú de tres puntos arriba a la derecha y selecciona{' '}
                    <strong>“Añadir a pantalla principal”</strong>.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInstallOpen(false)}
                className="apple-press w-full py-3 rounded-2xl bg-brand-gold text-brand-blue-dark font-bold text-sm"
              >
                Entendido
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
