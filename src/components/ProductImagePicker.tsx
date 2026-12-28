import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Camera,
  Check,
  Grid,
  Loader2,
  Package,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { BusinessType } from '../types';
import { cn } from '../lib/utils';
import {
  PRESET_PRODUCT_IMAGES,
  getDefaultGalleryFilterForBusiness,
  type PresetGalleryCategory,
} from '../lib/productImageGallery';
import {
  estimateProductImageSizeKb,
  processProductImageFile,
  type ProcessedProductImage,
} from '../lib/productImage';
import { appToast } from './AppFeedbackProvider';

interface ProductImagePickerProps {
  isDark: boolean;
  businessType?: BusinessType | string;
  imageUrl?: string;
  disabled?: boolean;
  onChange: (nextUrl: string | undefined) => void;
}

export function ProductImagePicker({
  isDark,
  businessType,
  imageUrl,
  disabled = false,
  onChange,
}: ProductImagePickerProps) {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [showPresetGrid, setShowPresetGrid] = useState(false);
  const [galleryFilter, setGalleryFilter] = useState<PresetGalleryCategory | 'all'>(() =>
    getDefaultGalleryFilterForBusiness(businessType)
  );
  const [gallerySearch, setGallerySearch] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastStats, setLastStats] = useState<ProcessedProductImage | null>(null);

  const currentDataSizeKb = estimateProductImageSizeKb(imageUrl);

  const categoryCounts = useMemo(() => {
    const counts = { restaurant: 0, store: 0, pharmacy: 0, all: PRESET_PRODUCT_IMAGES.length };
    for (const item of PRESET_PRODUCT_IMAGES) {
      counts[item.category] += 1;
    }
    return counts;
  }, []);

  const filteredPresets = useMemo(() => {
    const q = gallerySearch.trim().toLowerCase();
    return PRESET_PRODUCT_IMAGES.filter((item) => {
      if (galleryFilter !== 'all' && item.category !== galleryFilter) return false;
      if (q && !item.label.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [galleryFilter, gallerySearch]);

  const handleFile = async (file: File | undefined) => {
    if (!file || disabled) return;
    setErrorMsg(null);
    setIsProcessing(true);
    try {
      const processed = await processProductImageFile(file);
      setLastStats(processed);
      onChange(processed.dataUrl);
      setShowPresetGrid(false);
      appToast(
        `Foto optimizada: ${processed.width}×${processed.height}px · ${processed.sizeKb} KB (-${processed.savedPct}%)`,
        'success'
      );
    } catch (err: any) {
      const msg = err?.message || 'No se pudo procesar la imagen.';
      setErrorMsg(msg);
      appToast(msg, 'error');
    } finally {
      setIsProcessing(false);
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const handleSelectPreset = (url: string, label: string) => {
    if (disabled) return;
    setErrorMsg(null);
    setLastStats(null);
    onChange(url);
    setShowPresetGrid(false);
    appToast(`Imagen "${label}" seleccionada`, 'info');
  };

  const handleRemove = () => {
    if (disabled) return;
    setErrorMsg(null);
    setLastStats(null);
    onChange(undefined);
  };

  return (
    <div
      className={cn(
        'sm:col-span-2 rounded-2xl border p-4 space-y-3',
        isDark ? 'bg-black/20 border-white/10' : 'bg-slate-50 border-slate-200'
      )}
    >
      {/* Hidden inputs: rear camera capture & device gallery */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => handleFile(e.target.files?.[0])}
        className="hidden"
        disabled={disabled || isProcessing}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => handleFile(e.target.files?.[0])}
        className="hidden"
        disabled={disabled || isProcessing}
      />

      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        {/* Square Preview / Dropzone */}
        <div
          onDragOver={(e) => {
            if (disabled || isProcessing) return;
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            if (disabled || isProcessing) return;
            e.preventDefault();
            setIsDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            'relative w-24 h-24 rounded-xl border overflow-hidden shrink-0 flex items-center justify-center transition-all self-start',
            isDragging
              ? 'border-brand-gold ring-2 ring-brand-gold/40 scale-[1.03]'
              : imageUrl
                ? 'border-black/10 dark:border-white/15 bg-[#f4f4f5]'
                : isDark
                  ? 'border-dashed border-white/20 bg-white/[0.03] text-slate-400'
                  : 'border-dashed border-slate-300 bg-white text-slate-400'
          )}
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Vista previa del producto"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-1 text-center px-2">
              <Package size={22} />
              <span className="text-[10px] font-medium leading-tight">Sin foto</span>
            </div>
          )}

          {isProcessing && (
            <div className="absolute inset-0 bg-black/55 backdrop-blur-[1px] flex flex-col items-center justify-center gap-1 text-white">
              <Loader2 size={18} className="animate-spin" />
              <span className="text-[10px] font-bold">Comprimiendo</span>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className={cn('text-xs font-bold uppercase tracking-widest', isDark ? 'text-slate-300' : 'text-slate-600')}>
                Imagen del producto
              </p>
              <p className={cn('text-[11px] mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
                Elige de la galería, toma una foto o súbela: se comprime automáticamente.
              </p>
            </div>
            {currentDataSizeKb !== null && (
              <span
                className={cn(
                  'text-[11px] font-mono tabular-nums font-semibold',
                  isDark ? 'text-emerald-300' : 'text-emerald-700'
                )}
              >
                {currentDataSizeKb} KB
                {lastStats && lastStats.savedPct > 0 ? ` · -${lastStats.savedPct}%` : ' optimizado'}
              </span>
            )}
          </div>

          {!disabled && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => setShowPresetGrid((v) => !v)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:opacity-50',
                  showPresetGrid
                    ? 'bg-brand-gold text-brand-blue-dark border-brand-gold'
                    : isDark
                      ? 'bg-white/5 hover:bg-white/10 border-white/15 text-white'
                      : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
                )}
              >
                <Grid size={14} />
                Galería
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => cameraInputRef.current?.click()}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:opacity-50',
                  isDark
                    ? 'bg-white/5 hover:bg-white/10 border-white/15 text-white'
                    : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
                )}
              >
                <Camera size={14} />
                Tomar foto
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => galleryInputRef.current?.click()}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:opacity-50',
                  isDark
                    ? 'bg-white/5 hover:bg-white/10 border-white/15 text-white'
                    : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
                )}
              >
                <Upload size={14} />
                Subir
              </button>

              {imageUrl && (
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleRemove}
                  className={cn(
                    'inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50',
                    isDark
                      ? 'border-red-500/25 text-red-300 hover:bg-red-500/15'
                      : 'border-red-200 text-red-700 hover:bg-red-50'
                  )}
                >
                  <Trash2 size={13} />
                  Quitar
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Expandable Preset Studio Gallery */}
      <AnimatePresence initial={false}>
        {showPresetGrid && !disabled && (
          <motion.div
            key="preset-gallery"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div
              className={cn(
                'pt-3 mt-1 border-t space-y-3',
                isDark ? 'border-white/10' : 'border-slate-200'
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {([
                    { id: 'restaurant', label: `Restaurante (${categoryCounts.restaurant})` },
                    { id: 'store', label: `Tienda (${categoryCounts.store})` },
                    { id: 'pharmacy', label: `Farmacia (${categoryCounts.pharmacy})` },
                    { id: 'all', label: `Todos (${categoryCounts.all})` },
                  ] as const).map((tab) => {
                    const active = galleryFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setGalleryFilter(tab.id)}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer border',
                          active
                            ? isDark
                              ? 'bg-brand-gold/15 border-brand-gold/50 text-brand-gold'
                              : 'bg-amber-100 border-amber-400 text-amber-900'
                            : isDark
                              ? 'bg-transparent border-white/10 text-slate-400 hover:text-white'
                              : 'bg-transparent border-slate-200 text-slate-600 hover:text-slate-900'
                        )}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
                <span className={cn('text-[11px]', isDark ? 'text-slate-400' : 'text-slate-500')}>
                  Carga instantánea (sin peso extra)
                </span>
              </div>

              <div className="relative">
                <Search
                  size={13}
                  className={cn(
                    'absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none',
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  )}
                />
                <input
                  type="search"
                  value={gallerySearch}
                  onChange={(e) => setGallerySearch(e.target.value)}
                  placeholder="Buscar ej: italiano, chacarero, huevo, aliado..."
                  className={cn(
                    'w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs focus:outline-none focus:ring-2 focus:ring-brand-gold',
                    isDark
                      ? 'bg-black/25 border-white/10 text-white placeholder:text-slate-500'
                      : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400'
                  )}
                />
              </div>

              {filteredPresets.length === 0 ? (
                <p
                  className={cn(
                    'text-xs text-center py-6',
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  )}
                >
                  No se encontraron imágenes para “{gallerySearch}”.
                </p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                  {filteredPresets.map((item) => {
                    const selected = imageUrl === item.url;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectPreset(item.url, item.label)}
                        title={item.label}
                        className={cn(
                          'group relative rounded-xl border overflow-hidden text-left transition-all cursor-pointer flex flex-col',
                          selected
                            ? 'border-brand-gold ring-2 ring-brand-gold/50'
                            : isDark
                              ? 'border-white/10 hover:border-white/30 bg-white/[0.03]'
                              : 'border-slate-200 hover:border-slate-400 bg-white'
                        )}
                      >
                        <div className="relative aspect-square w-full bg-[#f4f4f5] overflow-hidden">
                          <img
                            src={item.url}
                            alt={item.label}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                          {selected && (
                            <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-md bg-brand-gold text-brand-blue-dark flex items-center justify-center shadow">
                              <Check size={12} strokeWidth={3} />
                            </span>
                          )}
                        </div>
                        <span
                          className={cn(
                            'px-1.5 py-1 text-[10px] font-semibold line-clamp-2 leading-tight w-full',
                            isDark ? 'text-slate-200' : 'text-slate-700'
                          )}
                        >
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Inline validation error */}
      <AnimatePresence>
        {errorMsg && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className={cn(
              'flex items-start gap-2 rounded-xl px-3 py-2 text-xs font-medium border',
              isDark
                ? 'bg-red-500/15 border-red-500/30 text-red-200'
                : 'bg-red-50 border-red-200 text-red-700'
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
