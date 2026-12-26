import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, Trash2, Image as ImageIcon, Loader2, Receipt, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { cn } from '../lib/utils';
import { processStoreLogoFile, estimateLogoSizeKb } from '../lib/storeLogo';
import { appToast } from './AppFeedbackProvider';

export interface StoreLogoUploaderProps {
  isDark: boolean;
  logoUrl?: string;
  businessName?: string;
  onSaveLogo: (dataUrl: string, updatedAt: string) => void | Promise<void>;
  onRemoveLogo: () => void | Promise<void>;
  /** Optional receipt visibility toggle shown inline */
  showOnReceipt?: boolean;
  onToggleShowOnReceipt?: (visible: boolean) => void;
  /** Compact variant fits cleanly inside settings drawers & side cards */
  compact?: boolean;
  disabled?: boolean;
  title?: string;
  description?: string;
}

export function StoreLogoUploader({
  isDark,
  logoUrl,
  businessName,
  onSaveLogo,
  onRemoveLogo,
  showOnReceipt,
  onToggleShowOnReceipt,
  compact = false,
  disabled = false,
  title = 'Logo del Local',
  description = 'Se imprimirá en tus boletas y quedará listo para futuras facturas, notas de venta y cotizaciones.',
}: StoreLogoUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'thermal' | 'color'>('thermal');
  const [justSaved, setJustSaved] = useState(false);

  const logoSizeKb = estimateLogoSizeKb(logoUrl);

  const handleFile = async (file: File | undefined) => {
    if (!file || disabled) return;
    setErrorMsg(null);
    setIsProcessing(true);
    try {
      const processed = await processStoreLogoFile(file);
      await onSaveLogo(processed.dataUrl, new Date().toISOString());
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2200);
      appToast(`Logo guardado (${processed.width}×${processed.height}px · ${processed.sizeKb} KB)`, 'success');
    } catch (err: any) {
      const msg = err?.message || 'No se pudo cargar el logo.';
      setErrorMsg(msg);
      appToast(msg, 'error');
    } finally {
      setIsProcessing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleRemove = async () => {
    if (disabled) return;
    setErrorMsg(null);
    await onRemoveLogo();
    appToast('Logo eliminado del local', 'info');
  };

  const openFilePicker = () => {
    if (disabled || isProcessing) return;
    inputRef.current?.click();
  };

  return (
    <div
      className={cn(
        'rounded-2xl border transition-colors',
        compact ? 'p-4 space-y-3' : 'p-5 space-y-4',
        isDark ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50/90 border-slate-200'
      )}
    >
      {/* Hidden input */}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => handleFile(e.target.files?.[0])}
        className="hidden"
        disabled={disabled || isProcessing}
      />

      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'w-7 h-7 rounded-lg flex items-center justify-center shrink-0',
                isDark ? 'bg-brand-gold/15 text-brand-gold' : 'bg-brand-gold/20 text-brand-blue-dark'
              )}
            >
              <ImageIcon size={15} />
            </span>
            <h4 className={cn('font-bold leading-tight', compact ? 'text-sm' : 'text-sm sm:text-base')}>
              {title}
            </h4>
            <AnimatePresence>
              {justSaved && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.85, x: -4 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 28 }}
                  className={cn(
                    'inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full',
                    isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-800'
                  )}
                >
                  <CheckCircle2 size={12} /> Guardado
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <p className={cn('text-xs mt-1 leading-relaxed', isDark ? 'text-slate-300' : 'text-slate-600')}>
            {description}
          </p>
        </div>

        {/* Optional show-on-receipt animated switch */}
        {typeof showOnReceipt === 'boolean' && onToggleShowOnReceipt && (
          <div className="flex items-center gap-2.5 shrink-0">
            <span className={cn('text-xs font-bold', isDark ? 'text-slate-200' : 'text-slate-700')}>
              Mostrar en boleta
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={showOnReceipt}
              aria-label="Mostrar logo en la boleta impresa"
              disabled={disabled}
              onClick={() => onToggleShowOnReceipt(!showOnReceipt)}
              className={cn(
                'switch-track relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent focus:outline-none shadow-inner disabled:opacity-50',
                showOnReceipt ? 'bg-brand-gold justify-end' : isDark ? 'bg-zinc-600 justify-start' : 'bg-slate-300 justify-start'
              )}
            >
              <motion.span
                layout
                transition={{ type: 'spring', stiffness: 560, damping: 29 }}
                className="pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md"
              />
            </button>
          </div>
        )}
      </div>

      {/* Main content area */}
      <AnimatePresence mode="wait" initial={false}>
        {logoUrl ? (
          <motion.div
            key="has-logo"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              'flex flex-col sm:flex-row items-stretch sm:items-center gap-4 rounded-xl border p-3',
              isDark ? 'bg-black/25 border-white/10' : 'bg-white border-slate-200'
            )}
          >
            {/* Preview frame (paper-white so dark/transparent logos read accurately) */}
            <div className="relative flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 shrink-0 sm:w-44 h-24 overflow-hidden">
              <motion.img
                key={previewMode}
                src={logoUrl}
                alt={businessName ? `Logo de ${businessName}` : 'Logo del local'}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  'max-h-16 max-w-full object-contain transition-[filter] duration-200',
                  previewMode === 'thermal' ? 'grayscale contrast-125' : ''
                )}
              />
              {isProcessing && (
                <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
                  <Loader2 size={20} className="animate-spin text-slate-700" />
                </div>
              )}
            </div>

            {/* Info & controls */}
            <div className="flex-1 min-w-0 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className={cn('inline-flex rounded-lg p-0.5 border text-[11px] font-bold', isDark ? 'bg-white/5 border-white/10' : 'bg-slate-100 border-slate-200')}>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('thermal')}
                    className={cn(
                      'inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors cursor-pointer',
                      previewMode === 'thermal'
                        ? 'bg-brand-gold text-brand-blue-dark'
                        : isDark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    <Receipt size={11} />
                    Térmica B/N
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('color')}
                    className={cn(
                      'px-2.5 py-1 rounded-md transition-colors cursor-pointer',
                      previewMode === 'color'
                        ? 'bg-brand-gold text-brand-blue-dark'
                        : isDark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    Color (Factura)
                  </button>
                </div>

                {logoSizeKb !== null && (
                  <span className={cn('text-[11px] font-mono tabular-nums', isDark ? 'text-slate-400' : 'text-slate-500')}>
                    {logoSizeKb} KB optimizado
                  </span>
                )}
              </div>

              <p className={cn('text-[11px] leading-snug', isDark ? 'text-slate-400' : 'text-slate-500')}>
                {previewMode === 'thermal'
                  ? 'Vista previa en escala de grises de alto contraste para boletas térmicas.'
                  : 'Vista original a color para comprobantes digitales y futuras facturas.'}
              </p>

              {!disabled && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={openFilePicker}
                    disabled={isProcessing}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer disabled:opacity-50',
                      isDark
                        ? 'bg-white/10 hover:bg-white/15 border-white/15 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800'
                    )}
                  >
                    <RefreshCw size={12} />
                    Cambiar logo
                  </button>
                  <button
                    type="button"
                    onClick={handleRemove}
                    disabled={isProcessing}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer disabled:opacity-50',
                      isDark
                        ? 'border-red-500/25 text-red-300 hover:bg-red-500/15'
                        : 'border-red-200 text-red-700 hover:bg-red-50'
                    )}
                  >
                    <Trash2 size={12} />
                    Quitar
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.button
            key="empty-logo"
            type="button"
            disabled={disabled || isProcessing}
            onClick={openFilePicker}
            onDragOver={(e) => {
              e.preventDefault();
              if (!disabled && !isProcessing) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFile(e.dataTransfer.files?.[0]);
            }}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              'w-full rounded-xl border-2 border-dashed flex flex-col sm:flex-row items-center justify-center gap-3 text-center sm:text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
              compact ? 'p-4' : 'p-5',
              isDragging
                ? 'border-brand-gold bg-brand-gold/10 scale-[1.01]'
                : isDark
                  ? 'border-white/15 bg-black/20 hover:border-brand-gold/60 hover:bg-white/[0.04]'
                  : 'border-slate-300 bg-white hover:border-brand-gold hover:bg-amber-50/40'
            )}
          >
            <div
              className={cn(
                'w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200',
                isDragging && 'scale-110',
                isDark ? 'bg-brand-gold/15 text-brand-gold' : 'bg-brand-gold/20 text-brand-blue-dark'
              )}
            >
              {isProcessing ? <Loader2 size={20} className="animate-spin" /> : <Upload size={20} />}
            </div>
            <div className="min-w-0">
              <p className={cn('text-xs sm:text-sm font-bold', isDark ? 'text-white' : 'text-slate-900')}>
                {isProcessing ? 'Optimizando imagen para impresión...' : 'Adjuntar logo del local'}
              </p>
              <p className={cn('text-[11px] mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
                Arrastra una imagen o haz clic para elegir · PNG, JPG o WebP (se ajusta automáticamente)
              </p>
            </div>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Validation error */}
      <AnimatePresence>
        {errorMsg && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className={cn(
              'flex items-start gap-2 rounded-xl px-3 py-2 text-xs font-medium border',
              isDark ? 'bg-red-500/15 border-red-500/30 text-red-200' : 'bg-red-50 border-red-200 text-red-700'
            )}
          >
            <AlertCircle size={14} className="shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
