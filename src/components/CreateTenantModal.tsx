import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Loader2, X } from 'lucide-react';
import type { BusinessType } from '../types';
import { cn } from '../lib/utils';
import { COLOR_PALETTES, type ColorPaletteId } from '../lib/colorPalettes';
import {
  TENANT_BUSINESS_OPTIONS,
  getRecommendedPaletteForType,
  type InitialTenantSettings,
} from '../lib/tenantBusinessOptions';

interface CreateTenantModalProps {
  isOpen: boolean;
  isDark: boolean;
  onClose: () => void;
  onCreate: (
    name: string,
    type: BusinessType,
    initialSettings: InitialTenantSettings
  ) => Promise<void> | void;
}

export function CreateTenantModal({
  isOpen,
  isDark,
  onClose,
  onCreate,
}: CreateTenantModalProps) {
  const prefersReduced = useReducedMotion();
  const [name, setName] = useState('');
  const [selectedType, setSelectedType] = useState<BusinessType>('generic');
  const [paletteId, setPaletteId] = useState<ColorPaletteId>('market-emerald');
  const [hasCustomPalette, setHasCustomPalette] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName('');
    setSelectedType('generic');
    setPaletteId('market-emerald');
    setHasCustomPalette(false);
    setError(null);
    setIsSubmitting(false);
    const id = window.setTimeout(() => inputRef.current?.focus(), 100);
    return () => window.clearTimeout(id);
  }, [isOpen]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Ingresa el nombre comercial del negocio.');
      inputRef.current?.focus();
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await onCreate(trimmed, selectedType, { colorPalette: paletteId });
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
          className="fixed inset-0 z-[120] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden',
              isDark ? 'bg-[#0f172a] border-white/15 text-white' : 'bg-white border-slate-200 text-slate-900'
            )}
          >
            {/* Header */}
            <div
              className={cn(
                'px-6 py-4 border-b flex items-center justify-between gap-4',
                isDark ? 'border-white/10' : 'border-slate-200'
              )}
            >
              <div>
                <h2 id="create-tenant-modal-title" className="text-lg font-bold tracking-tight">
                  Crear nuevo negocio
                </h2>
                <p className={cn('text-xs mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
                  Define el nombre comercial, el rubro y la paleta inicial.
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
            <div className="p-6 space-y-5">
              <div>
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
                {error && <p className="mt-1.5 text-xs font-semibold text-red-500">{error}</p>}
              </div>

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
                'px-6 py-4 border-t flex items-center justify-end gap-2.5',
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
