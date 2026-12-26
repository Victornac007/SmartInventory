import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  KeyRound,
  Loader2,
  LogOut,
  Moon,
  Palette,
  Plus,
  Receipt,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { BusinessType } from '../types';
import { BrandLogo } from './BrandLogo';
import { StoreLogoUploader } from './StoreLogoUploader';
import { cn } from '../lib/utils';
import { COLOR_PALETTES, type ColorPaletteId } from '../lib/colorPalettes';
import {
  TENANT_BUSINESS_OPTIONS,
  buildStoreInitials,
  getRecommendedPaletteForType,
  getTenantBusinessOption,
  type InitialTenantSettings,
} from '../lib/tenantBusinessOptions';
import { getStarterCatalogForType } from '../lib/starterCatalogs';

interface TenantOnboardingWizardProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onSignOut: () => void;
  initialType?: BusinessType;
  cameFromLandingPreselection?: boolean;
  onCreateTenant: (
    name: string,
    type: BusinessType,
    initialSettings: InitialTenantSettings,
    options?: { includeStarterCatalog?: boolean }
  ) => Promise<void>;
  onJoinTenant: (code: string) => Promise<void>;
}

type WizardScreen = 'hub' | 'step-type' | 'step-identity';

export function TenantOnboardingWizard({
  isDark,
  onToggleTheme,
  onSignOut,
  initialType = 'generic',
  cameFromLandingPreselection = false,
  onCreateTenant,
  onJoinTenant,
}: TenantOnboardingWizardProps) {
  const prefersReduced = useReducedMotion();
  const [screen, setScreen] = useState<WizardScreen>(
    cameFromLandingPreselection ? 'step-type' : 'hub'
  );
  const [selectedType, setSelectedType] = useState<BusinessType>(initialType);
  const [hasCustomPalette, setHasCustomPalette] = useState(false);
  const [paletteId, setPaletteId] = useState<ColorPaletteId>(() =>
    getRecommendedPaletteForType(initialType)
  );
  const [storeName, setStoreName] = useState('');
  const [includeStarterCatalog, setIncludeStarterCatalog] = useState(true);
  const [logoUrl, setLogoUrl] = useState<string | undefined>(undefined);
  const [logoUpdatedAt, setLogoUpdatedAt] = useState<string | undefined>(undefined);
  const [nameError, setNameError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Join-by-code inline panel in the hub screen
  const [showJoinInput, setShowJoinInput] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);

  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const activeOption = useMemo(
    () => getTenantBusinessOption(selectedType),
    [selectedType]
  );

  const activePalette = useMemo(
    () => COLOR_PALETTES.find((p) => p.id === paletteId) || COLOR_PALETTES[0],
    [paletteId]
  );

  const accentColor = isDark
    ? activePalette.swatches.darkAccent
    : activePalette.swatches.lightAccent;
  const accentTextOnAccent =
    isDark && paletteId !== 'classic-gold'
      ? '#0b1120'
      : paletteId === 'classic-gold'
        ? '#0a1128'
        : '#ffffff';

  // Auto-match palette to selected business type until user chooses manually
  useEffect(() => {
    if (!hasCustomPalette) {
      setPaletteId(getRecommendedPaletteForType(selectedType));
    }
  }, [selectedType, hasCustomPalette]);

  // Autofocus name input when entering Step 2
  useEffect(() => {
    if (screen === 'step-identity') {
      const id = window.setTimeout(() => nameInputRef.current?.focus(), 140);
      return () => window.clearTimeout(id);
    }
  }, [screen]);

  const starterCatalog = useMemo(
    () => getStarterCatalogForType(selectedType),
    [selectedType]
  );

  const handleSubmitCreate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = storeName.trim();
    if (!trimmed) {
      setNameError('Ingresa el nombre comercial de tu local para continuar.');
      nameInputRef.current?.focus();
      return;
    }
    setNameError(null);
    setSubmitError(null);
    setIsCreating(true);
    try {
      await onCreateTenant(
        trimmed,
        selectedType,
        {
          colorPalette: paletteId,
          ...(logoUrl ? { logoUrl, logoUpdatedAt: logoUpdatedAt || new Date().toISOString() } : {}),
        },
        { includeStarterCatalog: Boolean(starterCatalog && includeStarterCatalog) }
      );
    } catch (err: any) {
      setSubmitError(err?.message || 'No se pudo crear el negocio. Intenta nuevamente.');
      setIsCreating(false);
    }
  };

  const handleSubmitJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCode.trim();
    if (!clean) {
      setJoinError('Ingresa el código de acceso provisto por tu administrador.');
      return;
    }
    setJoinError(null);
    setIsJoining(true);
    try {
      await onJoinTenant(clean);
    } catch (err: any) {
      setJoinError(err?.message || 'No se pudo unir al negocio.');
      setIsJoining(false);
    }
  };

  const displayName = storeName.trim() || activeOption.placeholderName.replace(/^Ej\.\s*/i, '');
  const initials = buildStoreInitials(storeName, activeOption.shortLabel);
  const ActiveIcon = activeOption.icon;

  const transitionAnim = prefersReduced
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.16 },
      }
    : {
        initial: { opacity: 0, y: 14, filter: 'blur(8px)' },
        animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
        exit: { opacity: 0, y: -10, filter: 'blur(6px)' },
        transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] as const },
      };

  const stepNumber = screen === 'step-type' ? 1 : screen === 'step-identity' ? 2 : 0;

  return (
    <div
      className={cn(
        'min-h-screen flex flex-col transition-colors duration-300',
        isDark ? 'bg-[#080c15] text-slate-100' : 'bg-[#f8fafc] text-slate-900'
      )}
    >
      {/* Clean top bar matching landing language */}
      <header
        className={cn(
          'sticky top-0 z-30 border-b backdrop-blur-md',
          isDark ? 'bg-[#080c15]/88 border-white/[0.08]' : 'bg-white/90 border-slate-200/90'
        )}
      >
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" />
            <span className="font-bold tracking-tight text-lg">SI360</span>
            {stepNumber > 0 && (
              <span
                className={cn(
                  'hidden sm:inline-flex items-center gap-2 ml-3 pl-3 border-l text-xs font-medium',
                  isDark ? 'border-white/15 text-slate-400' : 'border-slate-200 text-slate-500'
                )}
              >
                <span className="font-mono font-bold" style={{ color: accentColor }}>
                  0{stepNumber} / 02
                </span>
                <span>{stepNumber === 1 ? 'Elige tu rubro' : 'Nombre y marca'}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={isDark ? 'Modo claro' : 'Modo oscuro'}
              className={cn(
                'w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer',
                isDark
                  ? 'border-white/15 bg-white/5 text-amber-300 hover:bg-white/10'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              )}
            >
              <span key={isDark ? 'wiz-sun' : 'wiz-moon'} className="icon-swap-in flex items-center justify-center">
                {isDark ? <Sun size={16} /> : <Moon size={16} />}
              </span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className={cn(
                'h-9 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer',
                isDark
                  ? 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              )}
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Cerrar sesión</span>
            </button>
          </div>
        </div>

        {/* Hairline step progress bar */}
        {stepNumber > 0 && (
          <div className={cn('h-[2px] w-full', isDark ? 'bg-white/10' : 'bg-slate-200')}>
            <motion.div
              initial={false}
              animate={{ scaleX: stepNumber === 1 ? 0.5 : 1 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              style={{ backgroundColor: accentColor, transformOrigin: '0% 50%' }}
              className="h-full w-full"
            />
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-5 sm:px-8 py-10 sm:py-14">
        <div className="w-full max-w-6xl">
          <AnimatePresence mode="wait" initial={false}>
            {/* HUB SCREEN */}
            {screen === 'hub' && (
              <motion.div
                key="hub"
                {...transitionAnim}
                className="max-w-3xl mx-auto"
              >
                <div className="text-center mb-10">
                  <BrandLogo size="lg" className="mx-auto mb-5" />
                  <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                    Bienvenido a SI360
                  </h1>
                  <p
                    className={cn(
                      'mt-3 text-sm sm:text-base max-w-xl mx-auto leading-relaxed',
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    )}
                  >
                    Tu cuenta aún no está asignada a ningún local. Crea un entorno configurado para tu rubro o únete al equipo de tu negocio con un código de acceso.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Create business card */}
                  <button
                    type="button"
                    onClick={() => setScreen('step-type')}
                    className={cn(
                      'group text-left rounded-2xl border p-6 sm:p-7 flex flex-col justify-between gap-6 transition-all duration-200 cursor-pointer hover:-translate-y-0.5 shadow-sm',
                      isDark
                        ? 'bg-white/[0.04] border-white/12 hover:border-amber-400/60 hover:bg-white/[0.06]'
                        : 'bg-white border-slate-200 hover:border-amber-500/60 hover:shadow-md'
                    )}
                  >
                    <div className="space-y-4">
                      <div className="w-11 h-11 rounded-xl bg-brand-gold text-brand-blue-dark flex items-center justify-center shadow-sm">
                        <Plus size={22} strokeWidth={2.4} />
                      </div>
                      <div>
                        <h2 className="text-lg font-bold tracking-tight">Crear mi negocio</h2>
                        <p
                          className={cn(
                            'mt-1.5 text-sm leading-relaxed',
                            isDark ? 'text-slate-400' : 'text-slate-600'
                          )}
                        >
                          Elige entre Minimarket, Farmacia o Restaurante, personaliza tu color y agrega tu logo.
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-amber-600 dark:text-amber-400 group-hover:translate-x-0.5 transition-transform">
                      Configurar ahora
                      <ArrowRight size={16} />
                    </span>
                  </button>

                  {/* Join existing business card */}
                  <div
                    className={cn(
                      'rounded-2xl border p-6 sm:p-7 flex flex-col justify-between gap-6 transition-all duration-200 shadow-sm',
                      isDark
                        ? 'bg-white/[0.025] border-white/12'
                        : 'bg-white border-slate-200'
                    )}
                  >
                    <div className="space-y-4">
                      <div
                        className={cn(
                          'w-11 h-11 rounded-xl border flex items-center justify-center',
                          isDark
                            ? 'bg-white/5 border-white/15 text-slate-200'
                            : 'bg-slate-100 border-slate-200 text-slate-700'
                        )}
                      >
                        <KeyRound size={20} />
                      </div>
                      <div>
                        <h2 className="text-lg font-bold tracking-tight">Unirme con un código</h2>
                        <p
                          className={cn(
                            'mt-1.5 text-sm leading-relaxed',
                            isDark ? 'text-slate-400' : 'text-slate-600'
                          )}
                        >
                          Si eres parte del equipo, ingresa el código de local entregado por tu administrador.
                        </p>
                      </div>
                    </div>

                    {showJoinInput ? (
                      <form onSubmit={handleSubmitJoin} className="space-y-2.5">
                        <input
                          type="text"
                          autoFocus
                          value={joinCode}
                          onChange={(e) => {
                            setJoinCode(e.target.value);
                            if (joinError) setJoinError(null);
                          }}
                          placeholder="Ej. t_1735123456"
                          className={cn(
                            'w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-gold/50',
                            isDark
                              ? 'bg-black/30 border-white/15 text-white placeholder:text-slate-500'
                              : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                          )}
                        />
                        {joinError && (
                          <p className="text-xs font-medium text-red-500">{joinError}</p>
                        )}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setShowJoinInput(false);
                              setJoinError(null);
                            }}
                            disabled={isJoining}
                            className={cn(
                              'px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer',
                              isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                            )}
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            disabled={isJoining || !joinCode.trim()}
                            className="flex-1 py-2.5 px-4 rounded-xl bg-brand-gold text-brand-blue-dark text-xs font-bold hover:brightness-105 disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            {isJoining ? <Loader2 size={14} className="animate-spin" /> : 'Unirme al local'}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowJoinInput(true)}
                        className={cn(
                          'w-full py-2.5 px-4 rounded-xl border text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer',
                          isDark
                            ? 'border-white/15 text-slate-200 hover:bg-white/10'
                            : 'border-slate-300 text-slate-800 hover:bg-slate-50'
                        )}
                      >
                        Tengo un código de acceso
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 1: CHOOSE BUSINESS TYPE */}
            {screen === 'step-type' && (
              <motion.div key="step-type" {...transitionAnim} className="space-y-8">
                <div className="max-w-2xl">
                  <p
                    className="text-xs font-mono font-bold tracking-wider uppercase mb-2"
                    style={{ color: accentColor }}
                  >
                    Paso 01 de 02
                  </p>
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                    ¿Qué tipo de negocio vas a administrar?
                  </h1>
                  <p
                    className={cn(
                      'mt-2.5 text-sm sm:text-base leading-relaxed',
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    )}
                  >
                    Activaremos automáticamente los módulos y pantallas ideales para tu rubro. Podrás personalizarlos en cualquier momento desde Configuración.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {TENANT_BUSINESS_OPTIONS.map((opt) => {
                    const selected = selectedType === opt.id;
                    const Icon = opt.icon;
                    const optPalette = COLOR_PALETTES.find((p) => p.id === opt.defaultPalette);
                    const optAccent = optPalette
                      ? isDark
                        ? optPalette.swatches.darkAccent
                        : optPalette.swatches.lightAccent
                      : accentColor;
                    const isPreselectedCard =
                      cameFromLandingPreselection && initialType === opt.id && selected;

                    return (
                      <motion.button
                        key={opt.id}
                        type="button"
                        aria-pressed={selected}
                        whileHover={prefersReduced ? undefined : { y: -3 }}
                        whileTap={prefersReduced ? undefined : { scale: 0.99 }}
                        onClick={() => setSelectedType(opt.id)}
                        style={
                          selected
                            ? {
                                borderColor: optAccent,
                                boxShadow: `0 0 0 1px ${optAccent}, 0 18px 40px -22px ${optAccent}66`,
                              }
                            : undefined
                        }
                        className={cn(
                          'group text-left rounded-2xl border overflow-hidden flex flex-col transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
                          isDark
                            ? 'bg-white/[0.03] border-white/12 hover:bg-white/[0.05] focus-visible:ring-offset-[#080c15]'
                            : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm focus-visible:ring-offset-white'
                        )}
                      >
                        {/* Photographic header */}
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
                          <img
                            src={opt.image}
                            alt={opt.imageAlt}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

                          {/* Selection indicator */}
                          <div
                            style={
                              selected
                                ? { backgroundColor: optAccent, color: isDark ? '#0b1120' : '#ffffff' }
                                : undefined
                            }
                            className={cn(
                              'absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center border transition-all duration-200',
                              selected
                                ? 'border-transparent scale-100 shadow-md'
                                : 'bg-black/35 border-white/40 text-transparent backdrop-blur-sm scale-95'
                            )}
                          >
                            <Check size={15} strokeWidth={3} />
                          </div>

                          {/* Preselection subtle note */}
                          {isPreselectedCard && (
                            <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-black/65 backdrop-blur-sm text-[10px] font-semibold text-white border border-white/15">
                              <Sparkles size={11} style={{ color: optAccent }} />
                              Preseleccionado
                            </span>
                          )}

                          {/* Bottom icon + label */}
                          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center gap-2.5 text-white">
                            <span
                              style={{ backgroundColor: selected ? optAccent : 'rgba(255,255,255,0.16)', color: selected ? (isDark ? '#0b1120' : '#ffffff') : '#ffffff' }}
                              className="w-8 h-8 rounded-lg flex items-center justify-center backdrop-blur-sm transition-colors duration-200 shrink-0"
                            >
                              <Icon size={17} />
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold leading-tight truncate">{opt.label}</p>
                              <p className="text-[11px] text-white/80 truncate">{opt.tagline}</p>
                            </div>
                          </div>
                        </div>

                        {/* Body */}
                        <div className="p-5 flex-1 flex flex-col gap-4">
                          <p
                            className={cn(
                              'text-xs sm:text-sm leading-relaxed',
                              isDark ? 'text-slate-300' : 'text-slate-600'
                            )}
                          >
                            {opt.description}
                          </p>
                          <ul
                            className={cn(
                              'mt-auto pt-3.5 border-t space-y-2 text-xs',
                              isDark ? 'border-white/[0.08] text-slate-300' : 'border-slate-100 text-slate-700'
                            )}
                          >
                            {opt.modules.map((mod) => (
                              <li key={mod} className="flex items-start gap-2">
                                <Check
                                  size={14}
                                  className="shrink-0 mt-0.5"
                                  style={{ color: optAccent }}
                                />
                                <span>{mod}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Actions */}
                <div
                  className={cn(
                    'flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-6 border-t',
                    isDark ? 'border-white/10' : 'border-slate-200'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setScreen('hub')}
                    className={cn(
                      'px-5 py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer',
                      isDark ? 'text-slate-300 hover:bg-white/5 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    )}
                  >
                    <ArrowLeft size={16} />
                    Volver
                  </button>

                  <button
                    type="button"
                    onClick={() => setScreen('step-identity')}
                    style={{ backgroundColor: accentColor, color: accentTextOnAccent }}
                    className="px-7 py-3.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 hover:brightness-105 active:scale-[0.98] shadow-sm cursor-pointer"
                  >
                    Continuar con {activeOption.shortLabel}
                    <ArrowRight size={16} />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 2: NAME, PALETTE, LOGO & LIVE PREVIEW */}
            {screen === 'step-identity' && (
              <motion.form
                key="step-identity"
                onSubmit={handleSubmitCreate}
                {...transitionAnim}
                className="space-y-8"
              >
                <div className="max-w-2xl">
                  <p
                    className="text-xs font-mono font-bold tracking-wider uppercase mb-2"
                    style={{ color: accentColor }}
                  >
                    Paso 02 de 02 · {activeOption.label}
                  </p>
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                    Dale identidad a tu local
                  </h1>
                  <p
                    className={cn(
                      'mt-2.5 text-sm sm:text-base leading-relaxed',
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    )}
                  >
                    Asigna un nombre comercial, elige los colores de tu marca y opcionalmente adjunta tu logo para imprimirlo en boletas y futuras facturas.
                  </p>
                </div>

                {submitError && (
                  <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-300 text-sm font-medium">
                    {submitError}
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  {/* Left form controls */}
                  <div className="lg:col-span-7 space-y-6">
                    {/* Store Name */}
                    <div
                      className={cn(
                        'rounded-2xl border p-5 sm:p-6 space-y-3',
                        isDark ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200 shadow-sm'
                      )}
                    >
                      <label
                        htmlFor="tenant-store-name"
                        className={cn(
                          'block text-xs font-bold uppercase tracking-wider',
                          isDark ? 'text-slate-300' : 'text-slate-600'
                        )}
                      >
                        Nombre del local o negocio *
                      </label>
                      <input
                        id="tenant-store-name"
                        ref={nameInputRef}
                        type="text"
                        value={storeName}
                        onChange={(e) => {
                          setStoreName(e.target.value);
                          if (nameError) setNameError(null);
                        }}
                        placeholder={activeOption.placeholderName}
                        maxLength={80}
                        className={cn(
                          'w-full px-4 py-3.5 rounded-xl border text-base font-medium focus:outline-none focus:ring-2 transition-shadow',
                          nameError
                            ? 'border-red-500 focus:ring-red-500/30'
                            : isDark
                              ? 'bg-black/25 border-white/15 text-white placeholder:text-slate-500 focus:ring-white/25'
                              : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:ring-slate-300'
                        )}
                      />
                      {nameError && (
                        <p className="text-xs font-semibold text-red-500">{nameError}</p>
                      )}
                    </div>

                    {/* Color Palette */}
                    <div
                      className={cn(
                        'rounded-2xl border p-5 sm:p-6 space-y-4',
                        isDark ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200 shadow-sm'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={cn('text-xs font-bold uppercase tracking-wider flex items-center gap-2', isDark ? 'text-slate-300' : 'text-slate-600')}>
                          <Palette size={14} style={{ color: accentColor }} />
                          Paleta de color
                        </span>
                        <span className={cn('text-xs font-semibold', isDark ? 'text-slate-200' : 'text-slate-800')}>
                          {activePalette.name}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {COLOR_PALETTES.map((p) => {
                          const isSelected = p.id === paletteId;
                          const sw = isDark ? p.swatches.darkAccent : p.swatches.lightAccent;
                          const recommended = p.recommendedFor.includes(selectedType);
                          return (
                            <button
                              key={p.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => {
                                setPaletteId(p.id);
                                setHasCustomPalette(true);
                              }}
                              style={isSelected ? { borderColor: sw } : undefined}
                              className={cn(
                                'px-3.5 py-2.5 rounded-xl border flex items-center gap-3 text-left transition-all cursor-pointer',
                                isSelected
                                  ? isDark
                                    ? 'bg-white/[0.07]'
                                    : 'bg-slate-50 shadow-xs'
                                  : isDark
                                    ? 'border-white/10 hover:bg-white/[0.04]'
                                    : 'border-slate-200 hover:bg-slate-50/70'
                              )}
                            >
                              <span
                                style={{ backgroundColor: sw }}
                                className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 shadow-xs"
                              >
                                {isSelected && (
                                  <Check
                                    size={13}
                                    strokeWidth={3}
                                    style={{
                                      color:
                                        isDark && p.id !== 'classic-gold'
                                          ? '#0b1120'
                                          : p.id === 'classic-gold'
                                            ? '#0a1128'
                                            : '#ffffff',
                                    }}
                                  />
                                )}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold truncate flex items-center gap-1.5">
                                  {p.name}
                                  {recommended && (
                                    <span className={cn('text-[10px] font-medium', isDark ? 'text-slate-400' : 'text-slate-500')}>
                                      · Sugerida
                                    </span>
                                  )}
                                </p>
                                <p className={cn('text-[11px] truncate', isDark ? 'text-slate-400' : 'text-slate-500')}>
                                  {p.subtitle}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Optional Store Logo Uploader */}
                    <StoreLogoUploader
                      isDark={isDark}
                      compact
                      logoUrl={logoUrl}
                      businessName={displayName}
                      disabled={isCreating}
                      title="Logo del local (opcional)"
                      description="Puedes adjuntarlo ahora o más tarde desde Configuración. Se usará en tus boletas térmicas y futuras facturas."
                      onSaveLogo={(dataUrl, updatedAt) => {
                        setLogoUrl(dataUrl);
                        setLogoUpdatedAt(updatedAt);
                      }}
                      onRemoveLogo={() => {
                        setLogoUrl(undefined);
                        setLogoUpdatedAt(undefined);
                      }}
                    />

                    {/* Optional Starter Catalog with reference photos */}
                    {starterCatalog && (
                      <label
                        className={cn(
                          'flex items-start gap-3.5 p-4 rounded-2xl border transition-colors cursor-pointer select-none',
                          includeStarterCatalog
                            ? isDark
                              ? 'border-brand-gold/50 bg-brand-gold/[0.08]'
                              : 'border-amber-400 bg-amber-50/70'
                            : isDark
                              ? 'border-white/10 bg-white/[0.02] hover:bg-white/[0.04]'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={includeStarterCatalog}
                          onChange={(e) => setIncludeStarterCatalog(e.target.checked)}
                          disabled={isCreating}
                          className="mt-0.5 h-4 w-4 rounded accent-brand-gold shrink-0 cursor-pointer"
                        />
                        <div className="min-w-0 flex-1 space-y-2.5">
                          <div>
                            <p className="text-sm font-bold leading-snug">
                              Empezar con catálogo inicial ({starterCatalog.label})
                            </p>
                            <p className={cn('text-xs mt-0.5 leading-relaxed', isDark ? 'text-slate-400' : 'text-slate-600')}>
                              Cargamos categorías, precios y fotografías de referencia para que pruebes el POS de inmediato. Podrás editarlos o borrarlos cuando quieras.
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {starterCatalog.products.slice(0, 5).map((item) => (
                              <div
                                key={item.id}
                                title={item.name}
                                className="w-10 h-10 rounded-lg overflow-hidden border border-black/10 dark:border-white/10 bg-[#f4f4f5] shrink-0"
                              >
                                {item.imageUrl && (
                                  <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                                )}
                              </div>
                            ))}
                            {starterCatalog.products.length > 5 && (
                              <span className={cn('text-xs font-semibold pl-1', isDark ? 'text-slate-400' : 'text-slate-600')}>
                                +{starterCatalog.products.length - 5}
                              </span>
                            )}
                          </div>
                        </div>
                      </label>
                    )}
                  </div>

                  {/* Right sticky live preview */}
                  <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
                    <div
                      className={cn(
                        'rounded-2xl border p-5 space-y-5',
                        isDark ? 'bg-white/[0.03] border-white/10' : 'bg-white border-slate-200 shadow-sm'
                      )}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className={cn('font-bold uppercase tracking-wider flex items-center gap-1.5', isDark ? 'text-slate-300' : 'text-slate-600')}>
                          <Receipt size={14} style={{ color: accentColor }} />
                          Vista previa en vivo
                        </span>
                        <span className={cn('text-[11px]', isDark ? 'text-slate-400' : 'text-slate-500')}>
                          Así se verá tu marca
                        </span>
                      </div>

                      {/* Mini Sidebar Brand Header Preview */}
                      <div
                        className={cn(
                          'rounded-xl border p-3.5 flex items-center gap-3',
                          isDark ? 'bg-[#0b1120] border-white/10' : 'bg-slate-50 border-slate-200'
                        )}
                      >
                        <div
                          style={{ backgroundColor: accentColor, color: accentTextOnAccent }}
                          className="w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm overflow-hidden shrink-0 shadow-sm"
                        >
                          {logoUrl ? (
                            <img src={logoUrl} alt={displayName} className="w-full h-full object-contain bg-white p-0.5" />
                          ) : (
                            initials
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold truncate">{displayName}</p>
                          <p className={cn('text-[11px] flex items-center gap-1 truncate', isDark ? 'text-slate-400' : 'text-slate-500')}>
                            <ActiveIcon size={12} />
                            {activeOption.label}
                          </p>
                        </div>
                      </div>

                      {/* Mini Thermal Receipt Preview */}
                      <div className="rounded-xl border border-slate-200 bg-white text-slate-900 p-4 font-mono text-[11px] shadow-md space-y-2.5">
                        <div className="text-center space-y-1.5">
                          {logoUrl ? (
                            <img
                              src={logoUrl}
                              alt={displayName}
                              className="h-10 max-w-[140px] mx-auto object-contain grayscale contrast-125"
                            />
                          ) : (
                            <div
                              style={{ backgroundColor: accentColor, color: accentTextOnAccent }}
                              className="w-9 h-9 mx-auto rounded-lg flex items-center justify-center font-sans font-extrabold text-xs"
                            >
                              {initials}
                            </div>
                          )}
                          <p className="font-sans font-bold text-xs text-slate-900 truncate px-2">
                            {displayName}
                          </p>
                          <p className="text-[10px] text-slate-500">Boleta #00001</p>
                        </div>

                        <div className="border-t border-dashed border-slate-300 pt-2 space-y-1">
                          {activeOption.sampleReceiptItems.map((item) => (
                            <div key={item.name} className="flex justify-between gap-2 tabular-nums">
                              <span className="truncate">
                                <span className="font-semibold">{item.qty}</span> {item.name}
                              </span>
                              <span className="shrink-0">{item.price}</span>
                            </div>
                          ))}
                        </div>

                        <div className="border-t border-dashed border-slate-300 pt-2 space-y-0.5 text-[10px] text-slate-600 tabular-nums">
                          <div className="flex justify-between">
                            <span>Neto</span>
                            <span>{activeOption.sampleNet}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>IVA (19%)</span>
                            <span>{activeOption.sampleTax}</span>
                          </div>
                          <div className="flex justify-between text-xs font-bold text-slate-900 pt-1">
                            <span>TOTAL</span>
                            <span style={{ color: isDark ? activePalette.swatches.lightAccent : accentColor }}>
                              {activeOption.sampleTotal}
                            </span>
                          </div>
                        </div>

                        <p className="text-center text-[10px] italic text-slate-500 pt-1 border-t border-dashed border-slate-200">
                          ¡Gracias por su compra!
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div
                  className={cn(
                    'flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-6 border-t',
                    isDark ? 'border-white/10' : 'border-slate-200'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setScreen('step-type')}
                    disabled={isCreating}
                    className={cn(
                      'px-5 py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50',
                      isDark ? 'text-slate-300 hover:bg-white/5 hover:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    )}
                  >
                    <ArrowLeft size={16} />
                    Cambiar rubro
                  </button>

                  <button
                    type="submit"
                    disabled={isCreating}
                    style={{ backgroundColor: accentColor, color: accentTextOnAccent }}
                    className="px-7 py-3.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-transform duration-150 hover:brightness-105 active:scale-[0.98] shadow-sm disabled:opacity-60 cursor-pointer"
                  >
                    {isCreating ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Configurando tu local...
                      </>
                    ) : (
                      <>
                        Crear negocio y entrar
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
