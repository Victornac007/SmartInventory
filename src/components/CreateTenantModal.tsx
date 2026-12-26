import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, CheckCircle2, Clock, Loader2, Mail, X } from 'lucide-react';
import type { BusinessType, SubscriptionPlan, UserProfile } from '../types';
import { cn } from '../lib/utils';
import { COLOR_PALETTES, type ColorPaletteId } from '../lib/colorPalettes';
import {
  TENANT_BUSINESS_OPTIONS,
  getRecommendedPaletteForType,
  type InitialTenantSettings,
} from '../lib/tenantBusinessOptions';
import { getStarterCatalogForType } from '../lib/starterCatalogs';

export interface CreateTenantOptions {
  ownerEmail?: string;
  planId?: string;
  includeStarterCatalog?: boolean;
}

export interface CreateTenantResult {
  tenantId: string;
  ownerStatus: 'none' | 'assigned' | 'invited' | 'self';
  seededProductsCount?: number;
}

interface CreateTenantModalProps {
  isOpen: boolean;
  isDark: boolean;
  plans?: SubscriptionPlan[];
  existingUsers?: UserProfile[];
  onClose: () => void;
  onCreate: (
    name: string,
    type: BusinessType,
    initialSettings: InitialTenantSettings,
    options?: CreateTenantOptions
  ) => Promise<CreateTenantResult | void> | void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function CreateTenantModal({
  isOpen,
  isDark,
  plans = [],
  existingUsers = [],
  onClose,
  onCreate,
}: CreateTenantModalProps) {
  const prefersReduced = useReducedMotion();
  const [name, setName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [planId, setPlanId] = useState<string>('starter');
  const [selectedType, setSelectedType] = useState<BusinessType>('generic');
  const [includeStarterCatalog, setIncludeStarterCatalog] = useState(true);
  const [paletteId, setPaletteId] = useState<ColorPaletteId>('market-emerald');
  const [hasCustomPalette, setHasCustomPalette] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName('');
    setOwnerEmail('');
    setPlanId(plans.some((p) => p.id === 'starter') ? 'starter' : (plans[0]?.id || 'starter'));
    setSelectedType('generic');
    setIncludeStarterCatalog(true);
    setPaletteId('market-emerald');
    setHasCustomPalette(false);
    setError(null);
    setEmailError(null);
    setIsSubmitting(false);
    const id = window.setTimeout(() => inputRef.current?.focus(), 100);
    return () => window.clearTimeout(id);
  }, [isOpen, plans]);

  useEffect(() => {
    if (!hasCustomPalette) {
      setPaletteId(getRecommendedPaletteForType(selectedType));
    }
  }, [selectedType, hasCustomPalette]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const ownerEmailNormalized = ownerEmail.trim().toLowerCase();
  const isOwnerEmailValid = ownerEmailNormalized.length > 0 && EMAIL_REGEX.test(ownerEmailNormalized);

  const matchedUser = useMemo(() => {
    if (!isOwnerEmailValid) return undefined;
    return existingUsers.find((u) => (u.email || '').trim().toLowerCase() === ownerEmailNormalized);
  }, [existingUsers, isOwnerEmailValid, ownerEmailNormalized]);

  const starterCatalog = useMemo(
    () => getStarterCatalogForType(selectedType),
    [selectedType]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Ingresa el nombre comercial del negocio.');
      inputRef.current?.focus();
      return;
    }
    if (ownerEmailNormalized && !isOwnerEmailValid) {
      setEmailError('Ingresa un correo electrónico válido (ej. dueno@negocio.com).');
      emailRef.current?.focus();
      return;
    }
    setError(null);
    setEmailError(null);
    setIsSubmitting(true);
    try {
      await onCreate(
        trimmed,
        selectedType,
        { colorPalette: paletteId },
        {
          ownerEmail: ownerEmailNormalized || undefined,
          planId: planId || 'starter',
          includeStarterCatalog: Boolean(starterCatalog && includeStarterCatalog),
        }
      );
      onClose();
    } catch (err: any) {
      setError(err?.message || 'No se pudo crear el negocio.');
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-tenant-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => !isSubmitting && onClose()}
          className="fixed inset-0 z-[120] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden',
              isDark ? 'bg-[#0f172a] border-white/15 text-white' : 'bg-white border-slate-200 text-slate-900'
            )}
          >
            {/* Header */}
            <div
              className={cn(
                'px-6 py-4 border-b flex items-center justify-between gap-4 shrink-0',
                isDark ? 'border-white/10' : 'border-slate-200'
              )}
            >
              <div>
                <h2 id="create-tenant-modal-title" className="text-lg font-bold tracking-tight">
                  Crear nuevo negocio
                </h2>
                <p className={cn('text-xs mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
                  Configura el local y asigna un dueño por correo para darle acceso directo.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                aria-label="Cerrar"
                className={cn(
                  'w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40',
                  isDark ? 'hover:bg-white/10 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'
                )}
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5 overflow-y-auto custom-scrollbar flex-1">
              <div className={cn('grid gap-4', plans.length > 0 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1')}>
                <div className={plans.length > 0 ? 'sm:col-span-2' : ''}>
                  <label
                    htmlFor="sa-tenant-name"
                    className={cn('block text-xs font-bold uppercase tracking-wider mb-1.5', isDark ? 'text-slate-300' : 'text-slate-600')}
                  >
                    Nombre comercial *
                  </label>
                  <input
                    id="sa-tenant-name"
                    ref={inputRef}
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Ej. Minimarket Los Andes"
                    maxLength={80}
                    className={cn(
                      'w-full px-4 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2',
                      error
                        ? 'border-red-500 focus:ring-red-500/30'
                        : isDark
                          ? 'bg-black/25 border-white/15 text-white placeholder:text-slate-500 focus:ring-brand-gold/40'
                          : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:ring-brand-gold/40'
                    )}
                  />
                </div>

                {plans.length > 0 && (
                  <div>
                    <label
                      htmlFor="sa-tenant-plan"
                      className={cn('block text-xs font-bold uppercase tracking-wider mb-1.5', isDark ? 'text-slate-300' : 'text-slate-600')}
                    >
                      Plan inicial
                    </label>
                    <select
                      id="sa-tenant-plan"
                      value={planId}
                      onChange={(e) => setPlanId(e.target.value)}
                      className={cn(
                        'w-full px-3 py-3 rounded-xl border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-gold/40 cursor-pointer',
                        isDark
                          ? 'bg-black/25 border-white/15 text-white'
                          : 'bg-slate-50 border-slate-300 text-slate-900'
                      )}
                    >
                      {plans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {error && <p className="-mt-3 text-xs font-semibold text-red-500">{error}</p>}

              {/* Owner Email */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="sa-tenant-owner-email"
                    className={cn('text-xs font-bold uppercase tracking-wider', isDark ? 'text-slate-300' : 'text-slate-600')}
                  >
                    Correo del dueño
                  </label>
                  <span className={cn('text-[11px]', isDark ? 'text-slate-500' : 'text-slate-400')}>
                    Opcional (puedes asignarlo después)
                  </span>
                </div>
                <div className="relative">
                  <Mail
                    size={16}
                    className={cn(
                      'absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none',
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    )}
                  />
                  <input
                    id="sa-tenant-owner-email"
                    ref={emailRef}
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => {
                      setOwnerEmail(e.target.value);
                      if (emailError) setEmailError(null);
                    }}
                    placeholder="dueno@correo.com"
                    maxLength={200}
                    className={cn(
                      'w-full pl-10 pr-4 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2',
                      emailError
                        ? 'border-red-500 focus:ring-red-500/30'
                        : isDark
                          ? 'bg-black/25 border-white/15 text-white placeholder:text-slate-500 focus:ring-brand-gold/40'
                          : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:ring-brand-gold/40'
                    )}
                  />
                </div>

                {emailError ? (
                  <p className="mt-1.5 text-xs font-semibold text-red-500">{emailError}</p>
                ) : isOwnerEmailValid ? (
                  matchedUser ? (
                    <div
                      className={cn(
                        'mt-2 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs',
                        isDark
                          ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      )}
                    >
                      <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
                      <span>
                        Usuario encontrado:{' '}
                        <strong>{matchedUser.displayName || matchedUser.email}</strong>. Se
                        asignará de inmediato como administrador dueño.
                      </span>
                    </div>
                  ) : (
                    <div
                      className={cn(
                        'mt-2 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs',
                        isDark
                          ? 'bg-brand-gold/10 border-brand-gold/25 text-brand-gold'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      )}
                    >
                      <Clock size={14} className="shrink-0 mt-0.5" />
                      <span>
                        Aún no tiene cuenta. Quedará pre-autorizado y entrará directo a este negocio
                        al iniciar sesión con Google usando este correo.
                      </span>
                    </div>
                  )
                ) : (
                  <p className={cn('mt-1.5 text-[11px] leading-relaxed', isDark ? 'text-slate-400' : 'text-slate-500')}>
                    Si el dueño ya entró antes, tendrá acceso inmediato. Si es nuevo, se guardará su
                    invitación como dueño.
                  </p>
                )}
              </div>

              {/* Business Type */}
              <div>
                <p className={cn('text-xs font-bold uppercase tracking-wider mb-2', isDark ? 'text-slate-300' : 'text-slate-600')}>
                  Rubro / Tipo de negocio
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {TENANT_BUSINESS_OPTIONS.map((opt) => {
                    const selected = selectedType === opt.id;
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSelectedType(opt.id)}
                        className={cn(
                          'p-3.5 rounded-xl border text-left flex flex-col gap-2.5 transition-all cursor-pointer relative',
                          selected
                            ? 'border-brand-gold bg-brand-gold/10 ring-1 ring-brand-gold'
                            : isDark
                              ? 'border-white/10 hover:bg-white/5'
                              : 'border-slate-200 hover:bg-slate-50'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={cn(
                              'w-8 h-8 rounded-lg flex items-center justify-center',
                              selected
                                ? 'bg-brand-gold text-brand-blue-dark'
                                : isDark
                                  ? 'bg-white/10 text-slate-200'
                                  : 'bg-slate-100 text-slate-700'
                            )}
                          >
                            <Icon size={16} />
                          </span>
                          {selected && (
                            <span className="w-5 h-5 rounded-full bg-brand-gold text-brand-blue-dark flex items-center justify-center">
                              <Check size={12} strokeWidth={3} />
                            </span>
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-bold leading-snug">{opt.shortLabel}</p>
                          <p className={cn('text-[11px] leading-tight mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
                            {opt.tagline}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Starter Catalog Option (Tienda / Farmacia) */}
              {starterCatalog && (
                <label
                  className={cn(
                    'flex items-start gap-3.5 p-3.5 rounded-xl border transition-colors cursor-pointer select-none',
                    includeStarterCatalog
                      ? isDark
                        ? 'border-brand-gold/50 bg-brand-gold/[0.08]'
                        : 'border-amber-400 bg-amber-50/70'
                      : isDark
                        ? 'border-white/10 bg-white/[0.02] hover:bg-white/[0.04]'
                        : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70'
                  )}
                >
                  <input
                    type="checkbox"
                    checked={includeStarterCatalog}
                    onChange={(e) => setIncludeStarterCatalog(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-brand-gold shrink-0 cursor-pointer"
                  />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div>
                      <p className="text-xs font-bold leading-snug">
                        Cargar catálogo inicial ({starterCatalog.label})
                      </p>
                      <p className={cn('text-[11px] mt-0.5 leading-relaxed', isDark ? 'text-slate-400' : 'text-slate-600')}>
                        Incluye categorías, precios, códigos y fotografías de referencia listas para editar o eliminar.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {starterCatalog.products.slice(0, 5).map((item) => (
                        <div
                          key={item.id}
                          title={item.name}
                          className="w-9 h-9 rounded-lg overflow-hidden border border-black/10 dark:border-white/10 bg-[#f4f4f5] shrink-0"
                        >
                          {item.imageUrl && (
                            <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                          )}
                        </div>
                      ))}
                      {starterCatalog.products.length > 5 && (
                        <span className={cn('text-[11px] font-semibold pl-1', isDark ? 'text-slate-400' : 'text-slate-600')}>
                          +{starterCatalog.products.length - 5}
                        </span>
                      )}
                    </div>
                  </div>
                </label>
              )}

              {/* Palette */}
              <div>
                <p className={cn('text-xs font-bold uppercase tracking-wider mb-2', isDark ? 'text-slate-300' : 'text-slate-600')}>
                  Paleta inicial
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {COLOR_PALETTES.map((p) => {
                    const selected = paletteId === p.id;
                    const sw = isDark ? p.swatches.darkAccent : p.swatches.lightAccent;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setPaletteId(p.id);
                          setHasCustomPalette(true);
                        }}
                        title={p.name}
                        aria-label={p.name}
                        className={cn(
                          'px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-2 transition-all cursor-pointer',
                          selected
                            ? isDark
                              ? 'border-white/50 bg-white/10 text-white'
                              : 'border-slate-800 bg-slate-100 text-slate-900'
                            : isDark
                              ? 'border-white/10 text-slate-400 hover:bg-white/5'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        )}
                      >
                        <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: sw }} />
                        <span>{p.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div
              className={cn(
                'px-6 py-4 border-t flex items-center justify-end gap-2.5 shrink-0',
                isDark ? 'border-white/10 bg-black/15' : 'border-slate-200 bg-slate-50/70'
              )}
            >
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className={cn(
                  'px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50',
                  isDark ? 'text-slate-300 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-200/70'
                )}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !name.trim()}
                className="px-5 py-2.5 rounded-xl bg-brand-gold text-brand-blue-dark text-sm font-bold hover:brightness-105 transition-all disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Creando...
                  </>
                ) : (
                  'Crear negocio'
                )}
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
