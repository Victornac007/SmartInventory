import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Image as ImageIcon,
  ListChecks,
  Search,
  Eye,
  EyeOff,
  Check,
  Loader2,
  UtensilsCrossed,
  ShoppingBag,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import { useModalAccessibility } from '../hooks/useModalAccessibility';
import {
  MENU_BACKGROUND_PRESETS,
  resolveMenuBackgroundPreset,
  type MenuBackgroundPresetId,
} from '../lib/menuBackgrounds';
import type { BusinessType, Category, Product } from '../types';

export interface QrMenuCustomizationValues {
  backgroundPresetId: MenuBackgroundPresetId;
  hiddenProductIds: string[];
  customDescriptions: Record<string, string>;
}

interface QrMenuCustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  businessName: string;
  businessType: BusinessType;
  currencyDecimals: number;
  categories: Category[];
  products: Product[];
  initialValues: QrMenuCustomizationValues;
  onSaveAndPublish: (values: QrMenuCustomizationValues) => Promise<void>;
}

const normalize = (s?: string) =>
  (s || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export function QrMenuCustomizerModal({
  isOpen,
  onClose,
  isDark,
  businessName,
  businessType,
  currencyDecimals,
  categories,
  products,
  initialValues,
  onSaveAndPublish,
}: QrMenuCustomizerModalProps) {
  useModalAccessibility(isOpen, onClose);

  const [activeTab, setActiveTab] = useState<'background' | 'products'>('background');
  const [backgroundPresetId, setBackgroundPresetId] = useState<MenuBackgroundPresetId>(
    initialValues.backgroundPresetId
  );
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(
    () => new Set(initialValues.hiddenProductIds)
  );
  const [descriptions, setDescriptions] = useState<Record<string, string>>(
    () => ({ ...initialValues.customDescriptions })
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'visible' | 'hidden'>('all');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setBackgroundPresetId(
        resolveMenuBackgroundPreset(initialValues.backgroundPresetId).id
      );
      setHiddenIds(new Set(initialValues.hiddenProductIds));
      setDescriptions({ ...initialValues.customDescriptions });
      setSearchTerm('');
      setCategoryFilter('all');
      setVisibilityFilter('all');
      setSaving(false);
    }
  }, [isOpen, initialValues]);

  // Same eligibility logic as syncPublicMenuSnapshot (excluding hiddenIds so manager can toggle them)
  const eligibleProducts = useMemo(() => {
    return products.filter((p) => {
      if (p.isIngredient && !p.isMenuItem) return false;
      if (businessType === 'restaurant' && p.isMenuItem === false) return false;
      return (p.price || 0) >= 0 && !!p.name;
    });
  }, [products, businessType]);

  const sortedCategories = useMemo(() => {
    const usedIds = new Set(eligibleProducts.map((p) => p.categoryId));
    return [...categories]
      .filter((c) => usedIds.has(c.id))
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  }, [categories, eligibleProducts]);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filteredProducts = useMemo(() => {
    const q = normalize(searchTerm);
    return eligibleProducts.filter((p) => {
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
      const isHidden = hiddenIds.has(p.id);
      if (visibilityFilter === 'visible' && isHidden) return false;
      if (visibilityFilter === 'hidden' && !isHidden) return false;
      if (!q) return true;
      const desc = descriptions[p.id] ?? p.description ?? '';
      return (
        normalize(p.name).includes(q) ||
        normalize(desc).includes(q) ||
        normalize(categoryMap.get(p.categoryId)).includes(q)
      );
    });
  }, [
    eligibleProducts,
    categoryFilter,
    visibilityFilter,
    hiddenIds,
    searchTerm,
    descriptions,
    categoryMap,
  ]);

  const visibleCount = useMemo(
    () => eligibleProducts.filter((p) => !hiddenIds.has(p.id)).length,
    [eligibleProducts, hiddenIds]
  );
  const hiddenCount = eligibleProducts.length - visibleCount;

  const toggleProductVisibility = (productId: string) => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const handleDescriptionChange = (productId: string, value: string) => {
    const clipped = value.slice(0, 280);
    setDescriptions((prev) => {
      const next = { ...prev };
      next[productId] = clipped;
      return next;
    });
  };

  const handleRestoreAllVisible = () => {
    setHiddenIds(new Set());
  };

  const handleHideFiltered = () => {
    setHiddenIds((prev) => {
      const next = new Set(prev);
      filteredProducts.forEach((p) => next.add(p.id));
      return next;
    });
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const cleanedDescs: Record<string, string> = {};
      Object.entries(descriptions).forEach(([id, txt]) => {
        const trimmed = (txt || '').trim().slice(0, 280);
        if (trimmed) cleanedDescs[id] = trimmed;
      });
      await onSaveAndPublish({
        backgroundPresetId,
        hiddenProductIds: Array.from(hiddenIds).slice(0, 300),
        customDescriptions: cleanedDescs,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const activePreset = resolveMenuBackgroundPreset(backgroundPresetId);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !saving && onClose()}
          className="fixed inset-0 z-50 flex items-center justify-center apple-sheet-backdrop p-3 sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              'apple-sheet w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl overflow-hidden',
              isDark ? 'text-white' : 'text-slate-900'
            )}
          >
            {/* Header */}
            <div
              className="px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0"
              style={{ borderColor: 'var(--app-border)' }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-brand-gold/15 text-brand-gold flex items-center justify-center shrink-0">
                  <Sparkles size={19} />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display font-bold text-lg leading-tight truncate">
                    Personalizar Carta QR
                  </h2>
                  <p className={cn('text-xs truncate', isDark ? 'text-slate-300' : 'text-slate-600')}>
                    Fondo visual, descripciones y qué productos mostrar a tus clientes
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                aria-label="Cerrar personalización de carta"
                className="apple-press p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
              >
                <X size={20} />
              </button>
            </div>

            {/* Segmented Tab Switcher */}
            <div
              className="px-5 pt-3.5 pb-3 border-b shrink-0"
              style={{ borderColor: 'var(--app-border)' }}
            >
              <div className="inline-flex p-1 rounded-xl apple-segmented-track gap-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('background')}
                  className={cn(
                    'relative px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer',
                    activeTab === 'background' ? '' : 'opacity-70 hover:opacity-100'
                  )}
                >
                  {activeTab === 'background' && (
                    <motion.span
                      layoutId="qr-customizer-tab"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute inset-0 rounded-lg apple-segmented-thumb"
                    />
                  )}
                  <ImageIcon size={14} className="relative z-10 text-brand-gold" />
                  <span className="relative z-10">Fondo de la carta</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className={cn(
                    'relative px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer',
                    activeTab === 'products' ? '' : 'opacity-70 hover:opacity-100'
                  )}
                >
                  {activeTab === 'products' && (
                    <motion.span
                      layoutId="qr-customizer-tab"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute inset-0 rounded-lg apple-segmented-thumb"
                    />
                  )}
                  <ListChecks size={14} className="relative z-10 text-brand-gold" />
                  <span className="relative z-10">
                    Productos y descripciones ({visibleCount})
                  </span>
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {activeTab === 'background' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {MENU_BACKGROUND_PRESETS.map((preset) => {
                      const isSelected = backgroundPresetId === preset.id;
                      const isRecommended = preset.recommendedFor.includes(businessType);
                      const isDarkCard = preset.tone === 'dark' || (preset.tone === 'adaptive' && isDark);
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setBackgroundPresetId(preset.id)}
                          className={cn(
                            'group text-left rounded-2xl border overflow-hidden transition-all cursor-pointer flex flex-col',
                            isSelected
                              ? 'border-brand-gold ring-2 ring-brand-gold/40 shadow-md'
                              : isDark
                                ? 'border-white/10 hover:border-white/25'
                                : 'border-slate-200 hover:border-slate-300'
                          )}
                        >
                          {/* Mini Phone Preview */}
                          <div
                            className="relative aspect-[9/12] w-full overflow-hidden flex flex-col justify-between p-2.5"
                            style={
                              preset.imageUrl
                                ? { backgroundColor: isDarkCard ? '#0f172a' : '#f1f5f9' }
                                : {
                                    backgroundColor: 'var(--app-bg)',
                                    backgroundImage: 'var(--ambient-bg-rich)',
                                  }
                            }
                          >
                            {preset.imageUrl && (
                              <>
                                <img
                                  src={preset.imageUrl}
                                  alt={preset.name}
                                  loading="lazy"
                                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                                <div
                                  className="absolute inset-0"
                                  style={{
                                    background: isDarkCard
                                      ? preset.darkScrim
                                      : preset.lightScrim,
                                  }}
                                />
                              </>
                            )}

                            {/* Top mini header + selected checkmark */}
                            <div className="relative z-10 flex items-center justify-between gap-1">
                              <span
                                className={cn(
                                  'text-[9px] font-bold px-2 py-0.5 rounded-full truncate backdrop-blur-md',
                                  isDarkCard
                                    ? 'bg-black/45 text-white border border-white/15'
                                    : 'bg-white/75 text-slate-900 border border-black/10'
                                )}
                              >
                                {businessName.slice(0, 14)}
                              </span>
                              {isSelected && (
                                <span className="w-5 h-5 rounded-full bg-brand-gold text-on-accent flex items-center justify-center shrink-0 shadow-xs">
                                  <Check size={12} strokeWidth={3} />
                                </span>
                              )}
                            </div>

                            {/* Mini frosted menu cards */}
                            <div className="relative z-10 space-y-1.5">
                              {[1, 2].map((i) => (
                                <div
                                  key={i}
                                  className={cn(
                                    'rounded-lg p-1.5 flex items-center gap-1.5 backdrop-blur-md border',
                                    isDarkCard
                                      ? 'bg-slate-950/55 border-white/12'
                                      : 'bg-white/82 border-black/8'
                                  )}
                                >
                                  <div
                                    className={cn(
                                      'w-4 h-4 rounded shrink-0',
                                      isDarkCard ? 'bg-white/18' : 'bg-slate-300/70'
                                    )}
                                  />
                                  <div className="flex-1 space-y-1">
                                    <div
                                      className={cn(
                                        'h-1.5 rounded-full w-4/5',
                                        isDarkCard ? 'bg-white/75' : 'bg-slate-800/75'
                                      )}
                                    />
                                    <div
                                      className={cn(
                                        'h-1 rounded-full w-1/2',
                                        isDarkCard ? 'bg-white/35' : 'bg-slate-500/45'
                                      )}
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Label */}
                          <div
                            className="p-2.5 flex-1 flex flex-col justify-between"
                            style={{ backgroundColor: 'var(--app-surface)' }}
                          >
                            <div>
                              <p className="font-bold text-xs leading-tight">{preset.name}</p>
                              <p
                                className={cn(
                                  'text-[10px] mt-0.5 leading-snug line-clamp-2',
                                  isDark ? 'text-slate-400' : 'text-slate-500'
                                )}
                              >
                                {preset.subtitle}
                              </p>
                            </div>
                            {isRecommended && (
                              <span className="mt-1.5 text-[10px] font-bold text-brand-gold">
                                Sugerido para tu rubro
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <p className={cn('text-xs', isDark ? 'text-slate-400' : 'text-slate-500')}>
                    Fondo seleccionado: <strong className={isDark ? 'text-white' : 'text-slate-900'}>{activePreset.name}</strong>. Al publicar, tus clientes lo verán al instante con contraste optimizado para celular.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {/* Filters Row */}
                  <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                    <div
                      className={cn(
                        'relative flex-1 flex items-center rounded-xl border px-3',
                        isDark ? 'bg-black/20 border-white/15' : 'bg-slate-50 border-slate-200'
                      )}
                    >
                      <Search size={15} className="opacity-50 shrink-0" />
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Buscar producto o descripción..."
                        className="w-full py-2.5 px-2.5 bg-transparent outline-none text-sm"
                      />
                      {searchTerm && (
                        <button
                          type="button"
                          onClick={() => setSearchTerm('')}
                          className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>

                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className={cn(
                        'px-3 py-2.5 rounded-xl border text-xs font-semibold outline-none cursor-pointer',
                        isDark ? 'bg-black/20 border-white/15' : 'bg-slate-50 border-slate-200'
                      )}
                    >
                      <option value="all">Todas las categorías</option>
                      {sortedCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={visibilityFilter}
                      onChange={(e) =>
                        setVisibilityFilter(e.target.value as 'all' | 'visible' | 'hidden')
                      }
                      className={cn(
                        'px-3 py-2.5 rounded-xl border text-xs font-semibold outline-none cursor-pointer',
                        isDark ? 'bg-black/20 border-white/15' : 'bg-slate-50 border-slate-200'
                      )}
                    >
                      <option value="all">Todos ({eligibleProducts.length})</option>
                      <option value="visible">Visibles ({visibleCount})</option>
                      <option value="hidden">Ocultos ({hiddenCount})</option>
                    </select>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      {hiddenCount > 0 && (
                        <button
                          type="button"
                          onClick={handleRestoreAllVisible}
                          className="apple-press inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border apple-well font-semibold cursor-pointer"
                        >
                          <RotateCcw size={12} />
                          Mostrar todos ({eligibleProducts.length})
                        </button>
                      )}
                      {filteredProducts.some((p) => !hiddenIds.has(p.id)) && (
                        <button
                          type="button"
                          onClick={handleHideFiltered}
                          className="apple-press inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border apple-well font-semibold cursor-pointer opacity-80 hover:opacity-100"
                        >
                          <EyeOff size={12} />
                          Ocultar filtrados
                        </button>
                      )}
                    </div>
                    <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>
                      Ocultar aquí no borra el producto de tu inventario ni de Caja.
                    </span>
                  </div>

                  {/* Products Editor List */}
                  {filteredProducts.length === 0 ? (
                    <div className="py-12 text-center">
                      <p className="text-sm font-semibold">No hay productos con ese filtro</p>
                      <p className="text-xs opacity-60 mt-1">
                        Cambia la búsqueda o la categoría para ver más elementos.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {filteredProducts.map((p) => {
                        const isHidden = hiddenIds.has(p.id);
                        const currentDesc = descriptions[p.id] ?? p.description ?? '';
                        return (
                          <div
                            key={p.id}
                            className={cn(
                              'rounded-2xl border p-3.5 transition-all space-y-2.5',
                              isHidden
                                ? isDark
                                  ? 'bg-white/[0.02] border-white/5 opacity-65'
                                  : 'bg-slate-50 border-slate-200/70 opacity-70'
                                : isDark
                                  ? 'bg-white/[0.04] border-white/10'
                                  : 'bg-white border-slate-200'
                            )}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border flex items-center justify-center"
                                style={{
                                  backgroundColor: 'var(--app-surface-muted)',
                                  borderColor: 'var(--app-border)',
                                }}
                              >
                                {p.imageUrl ? (
                                  <img
                                    src={p.imageUrl}
                                    alt={p.name}
                                    loading="lazy"
                                    className="w-full h-full object-cover"
                                  />
                                ) : businessType === 'restaurant' ? (
                                  <UtensilsCrossed size={18} className="opacity-35" />
                                ) : (
                                  <ShoppingBag size={18} className="opacity-35" />
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-baseline justify-between gap-2">
                                  <p
                                    className={cn(
                                      'font-bold text-sm truncate',
                                      isHidden && 'line-through opacity-75'
                                    )}
                                  >
                                    {p.name}
                                  </p>
                                  <span className="font-display font-bold text-sm tabular-nums shrink-0">
                                    ${formatCurrency(p.price || 0, currencyDecimals)}
                                  </span>
                                </div>
                                <p className={cn('text-[11px] truncate', isDark ? 'text-slate-400' : 'text-slate-500')}>
                                  {categoryMap.get(p.categoryId) || 'General'}
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => toggleProductVisibility(p.id)}
                                className={cn(
                                  'apple-press px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors',
                                  isHidden
                                    ? isDark
                                      ? 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                                      : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-100'
                                    : 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                                )}
                              >
                                {isHidden ? (
                                  <>
                                    <EyeOff size={13} />
                                    Oculto
                                  </>
                                ) : (
                                  <>
                                    <Eye size={13} />
                                    Visible
                                  </>
                                )}
                              </button>
                            </div>

                            {!isHidden && (
                              <div className="relative">
                                <textarea
                                  rows={2}
                                  value={currentDesc}
                                  onChange={(e) => handleDescriptionChange(p.id, e.target.value)}
                                  maxLength={280}
                                  placeholder="Agrega una descripción atractiva para los clientes (ingredientes, porción, detalles...)"
                                  className={cn(
                                    'w-full px-3 py-2 rounded-xl border text-xs leading-relaxed resize-none outline-none focus:ring-2 focus:ring-brand-gold',
                                    isDark
                                      ? 'bg-black/25 border-white/12 placeholder:text-slate-500'
                                      : 'bg-slate-50 border-slate-200 placeholder:text-slate-400'
                                  )}
                                />
                                <span
                                  className={cn(
                                    'absolute bottom-1.5 right-2.5 text-[10px] tabular-nums pointer-events-none',
                                    isDark ? 'text-slate-500' : 'text-slate-400'
                                  )}
                                >
                                  {currentDesc.length}/280
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div
              className="px-5 py-3.5 border-t flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0"
              style={{ borderColor: 'var(--app-border)' }}
            >
              <p className={cn('text-xs text-center sm:text-left', isDark ? 'text-slate-300' : 'text-slate-600')}>
                Fondo: <strong>{activePreset.name}</strong> · {visibleCount} visible(s)
                {hiddenCount > 0 ? `, ${hiddenCount} oculto(s)` : ''}
              </p>
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={onClose}
                  className="apple-press px-4 py-2.5 rounded-xl border apple-well text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSubmit}
                  className="apple-press px-5 py-2.5 rounded-xl bg-brand-gold text-brand-blue-dark text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-xs"
                >
                  {saving ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Publicando...
                    </>
                  ) : (
                    <>
                      <Check size={14} strokeWidth={2.5} />
                      Guardar y publicar
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
