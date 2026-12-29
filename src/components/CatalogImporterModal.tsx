import React, { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Search,
  PackagePlus,
  Check,
  CheckCircle2,
  Loader2,
  Package,
  Scale,
  RotateCcw,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useModalAccessibility } from '../hooks/useModalAccessibility';
import { getStarterCatalogForType } from '../lib/starterCatalogs';
import { appToast } from './AppFeedbackProvider';
import type { BusinessType, Category, Product } from '../types';

export interface CatalogImporterModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  businessType: BusinessType | string;
  existingCategories: Category[];
  existingProducts: Product[];
  onImport: (
    categoriesToAdd: Category[],
    productsToAdd: Product[]
  ) => Promise<{ addedCategories: number; addedProducts: number }>;
}

const normalizeKey = (value?: string) =>
  (value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const formatCLP = (amount?: number) => {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '—';
  return `$${Math.round(amount).toLocaleString('es-CL')}`;
};

export function CatalogImporterModal({
  isOpen,
  onClose,
  isDark,
  businessType,
  existingCategories,
  existingProducts,
  onImport,
}: CatalogImporterModalProps) {
  useModalAccessibility(isOpen, onClose);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [stockMode, setStockMode] = useState<'zero' | 'demo'>('zero');
  const [isImporting, setIsImporting] = useState(false);

  const catalog = useMemo(() => getStarterCatalogForType(businessType), [businessType]);

  // Reset modal transient filters when reopened
  useEffect(() => {
    if (isOpen) {
      setSearchTerm('');
      setSelectedCategoryId('all');
      setSelectedIds(new Set());
      setStockMode('zero');
      setIsImporting(false);
    }
  }, [isOpen]);

  // Fast lookup sets for duplicate detection
  const existingMatchers = useMemo(() => {
    const ids = new Set<string>();
    const barcodes = new Set<string>();
    const names = new Set<string>();
    existingProducts.forEach((p) => {
      if (p.id) ids.add(p.id);
      const bc = (p.barcode || '').trim().toLowerCase();
      if (bc) barcodes.add(bc);
      const nm = normalizeKey(p.name);
      if (nm) names.add(nm);
    });
    return { ids, barcodes, names };
  }, [existingProducts]);

  const categoryNameById = useMemo(() => {
    const map = new Map<string, string>();
    catalog?.categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [catalog]);

  const existingCategoryById = useMemo(
    () => new Map<string, Category>(existingCategories.map((c) => [c.id, c])),
    [existingCategories]
  );

  const existingCategoryByName = useMemo(() => {
    const map = new Map<string, Category>();
    existingCategories.forEach((c) => {
      const k = normalizeKey(c.name);
      if (k) map.set(k, c);
    });
    return map;
  }, [existingCategories]);

  const annotatedProducts = useMemo(() => {
    if (!catalog) return [];
    return catalog.products.map((prod) => {
      const bc = (prod.barcode || '').trim().toLowerCase();
      const nm = normalizeKey(prod.name);
      const alreadyExists =
        existingMatchers.ids.has(prod.id) ||
        (bc.length > 0 && existingMatchers.barcodes.has(bc)) ||
        (nm.length > 0 && existingMatchers.names.has(nm));
      return {
        product: prod,
        categoryName: categoryNameById.get(prod.categoryId) || 'General',
        alreadyExists,
      };
    });
  }, [catalog, existingMatchers, categoryNameById]);

  const categoryStats = useMemo(() => {
    const stats = new Map<string, { total: number; missing: number }>();
    annotatedProducts.forEach(({ product, alreadyExists }) => {
      const prev = stats.get(product.categoryId) || { total: 0, missing: 0 };
      prev.total += 1;
      if (!alreadyExists) prev.missing += 1;
      stats.set(product.categoryId, prev);
    });
    return stats;
  }, [annotatedProducts]);

  const totalMissingCount = useMemo(
    () => annotatedProducts.filter((item) => !item.alreadyExists).length,
    [annotatedProducts]
  );

  const filteredItems = useMemo(() => {
    const q = normalizeKey(searchTerm);
    return annotatedProducts.filter(({ product, categoryName }) => {
      if (selectedCategoryId !== 'all' && product.categoryId !== selectedCategoryId) {
        return false;
      }
      if (!q) return true;
      return (
        normalizeKey(product.name).includes(q) ||
        normalizeKey(product.barcode).includes(q) ||
        normalizeKey(categoryName).includes(q) ||
        normalizeKey(product.activeIngredient).includes(q) ||
        normalizeKey(product.laboratory).includes(q)
      );
    });
  }, [annotatedProducts, selectedCategoryId, searchTerm]);

  const visibleMissingIds = useMemo(
    () => filteredItems.filter((i) => !i.alreadyExists).map((i) => i.product.id),
    [filteredItems]
  );

  const allVisibleSelected =
    visibleMissingIds.length > 0 && visibleMissingIds.every((id) => selectedIds.has(id));

  const toggleProduct = (id: string, disabled: boolean) => {
    if (disabled || isImporting) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectVisible = () => {
    if (isImporting || visibleMissingIds.length === 0) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        visibleMissingIds.forEach((id) => next.delete(id));
      } else {
        visibleMissingIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleClearSelection = () => {
    if (isImporting) return;
    setSelectedIds(new Set());
  };

  const handleConfirmImport = async () => {
    if (!catalog || selectedIds.size === 0 || isImporting) return;

    const chosenEntries = annotatedProducts.filter(
      (item) => !item.alreadyExists && selectedIds.has(item.product.id)
    );
    if (chosenEntries.length === 0) return;

    setIsImporting(true);
    try {
      const categoryIdMap = new Map<string, string>();
      const categoriesToAdd: Category[] = [];
      const queuedCategoryIds = new Set<string>();

      chosenEntries.forEach(({ product }) => {
        const catId = product.categoryId;
        if (categoryIdMap.has(catId)) return;

        const starterCat = catalog.categories.find((c) => c.id === catId);
        if (!starterCat) {
          categoryIdMap.set(catId, catId);
          return;
        }

        const byId = existingCategoryById.get(catId);
        if (byId) {
          categoryIdMap.set(catId, byId.id);
          return;
        }

        const byName = existingCategoryByName.get(normalizeKey(starterCat.name));
        if (byName) {
          categoryIdMap.set(catId, byName.id);
          return;
        }

        categoryIdMap.set(catId, starterCat.id);
        if (!queuedCategoryIds.has(starterCat.id)) {
          queuedCategoryIds.add(starterCat.id);
          categoriesToAdd.push(starterCat);
        }
      });

      const productsToAdd: Product[] = chosenEntries.map(({ product }) => ({
        ...product,
        categoryId: categoryIdMap.get(product.categoryId) || product.categoryId,
        currentStock: stockMode === 'zero' ? 0 : product.currentStock,
        supplierId: '',
      }));

      const result = await onImport(categoriesToAdd, productsToAdd);
      appToast(
        result.addedCategories > 0
          ? `Se agregaron ${result.addedProducts} producto(s) y ${result.addedCategories} categoría(s) a tu inventario.`
          : `Se agregaron ${result.addedProducts} producto(s) a tu inventario.`,
        'success'
      );
      setSelectedIds(new Set());
      onClose();
    } catch (err: any) {
      appToast(err?.message || 'No se pudieron importar los productos seleccionados.', 'error');
    } finally {
      setIsImporting(false);
    }
  };

  if (!catalog) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !isImporting && onClose()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              'w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden',
              isDark
                ? 'bg-brand-blue-dark border-white/10 text-white'
                : 'bg-white border-gray-200 text-slate-900'
            )}
          >
            {/* Header */}
            <div
              className={cn(
                'px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0',
                isDark ? 'bg-brand-blue border-white/10' : 'bg-gray-50 border-gray-200'
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-brand-gold/15 border border-brand-gold/30 flex items-center justify-center shrink-0">
                  <PackagePlus size={20} className="text-brand-gold" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-extrabold tracking-tight truncate">
                    Catálogo Base
                  </h2>
                  <p
                    className={cn(
                      'text-xs truncate',
                      isDark ? 'text-gray-300' : 'text-gray-600'
                    )}
                  >
                    {catalog.label} · {totalMissingCount} disponible(s) por agregar
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isImporting && onClose()}
                aria-label="Cerrar catálogo base"
                className={cn(
                  'p-2 rounded-xl transition-colors cursor-pointer shrink-0',
                  isDark
                    ? 'hover:bg-white/10 text-gray-300'
                    : 'hover:bg-gray-200/80 text-gray-600'
                )}
              >
                <X size={20} />
              </button>
            </div>

            {/* Search, Category Filter & Stock Mode Controls */}
            <div
              className={cn(
                'px-5 py-3.5 border-b space-y-3 shrink-0',
                isDark ? 'border-white/10 bg-brand-blue-dark/60' : 'border-gray-100 bg-white'
              )}
            >
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                <div
                  className={cn(
                    'relative flex-1 flex items-center rounded-xl border px-3',
                    isDark
                      ? 'bg-brand-blue border-white/10 focus-within:border-brand-gold/60'
                      : 'bg-gray-50 border-gray-200 focus-within:border-brand-gold'
                  )}
                >
                  <Search
                    size={16}
                    className={cn('shrink-0', isDark ? 'text-gray-400' : 'text-gray-500')}
                  />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar por nombre, marca, código o categoría..."
                    className="w-full py-2.5 px-2.5 bg-transparent outline-none text-sm"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="p-1 rounded-lg opacity-70 hover:opacity-100 cursor-pointer"
                      aria-label="Limpiar búsqueda"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* Stock mode toggle */}
                <div
                  className={cn(
                    'inline-flex rounded-xl p-1 border shrink-0',
                    isDark ? 'bg-brand-blue border-white/10' : 'bg-gray-100 border-gray-200'
                  )}
                  role="group"
                  aria-label="Stock inicial al importar"
                >
                  <button
                    type="button"
                    onClick={() => setStockMode('zero')}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap',
                      stockMode === 'zero'
                        ? 'bg-brand-gold text-on-accent shadow-xs'
                        : isDark
                          ? 'text-gray-300 hover:text-white'
                          : 'text-gray-600 hover:text-slate-900'
                    )}
                  >
                    Stock en 0 (real)
                  </button>
                  <button
                    type="button"
                    onClick={() => setStockMode('demo')}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap',
                      stockMode === 'demo'
                        ? 'bg-brand-gold text-on-accent shadow-xs'
                        : isDark
                          ? 'text-gray-300 hover:text-white'
                          : 'text-gray-600 hover:text-slate-900'
                    )}
                  >
                    Stock referencial
                  </button>
                </div>
              </div>

              {/* Category filter chips */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId('all')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-bold border shrink-0 transition-all cursor-pointer',
                    selectedCategoryId === 'all'
                      ? 'bg-brand-gold text-on-accent border-brand-gold'
                      : isDark
                        ? 'bg-brand-blue border-white/10 text-gray-300 hover:border-white/25'
                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                  )}
                >
                  Todos ({totalMissingCount}/{catalog.products.length})
                </button>
                {catalog.categories.map((cat) => {
                  const st = categoryStats.get(cat.id) || { total: 0, missing: 0 };
                  const active = selectedCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-xs font-bold border shrink-0 transition-all cursor-pointer',
                        active
                          ? 'bg-brand-gold text-on-accent border-brand-gold'
                          : isDark
                            ? 'bg-brand-blue border-white/10 text-gray-300 hover:border-white/25'
                            : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                      )}
                    >
                      {cat.name}{' '}
                      <span className="opacity-75">
                        ({st.missing}/{st.total})
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Quick selection bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={visibleMissingIds.length === 0 || isImporting}
                    onClick={handleToggleSelectVisible}
                    className={cn(
                      'px-2.5 py-1 rounded-lg font-semibold border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed',
                      isDark
                        ? 'border-white/15 hover:bg-white/10 text-gray-200'
                        : 'border-gray-300 hover:bg-gray-100 text-slate-700'
                    )}
                  >
                    {allVisibleSelected
                      ? `Quitar visibles (${visibleMissingIds.length})`
                      : `Seleccionar visibles faltantes (${visibleMissingIds.length})`}
                  </button>
                  {selectedIds.size > 0 && (
                    <button
                      type="button"
                      disabled={isImporting}
                      onClick={handleClearSelection}
                      className={cn(
                        'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer',
                        isDark
                          ? 'text-gray-300 hover:bg-white/10'
                          : 'text-gray-600 hover:bg-gray-100'
                      )}
                    >
                      <RotateCcw size={12} />
                      Limpiar selección
                    </button>
                  )}
                </div>
                <span className={isDark ? 'text-gray-400' : 'text-gray-500'}>
                  Mostrando {filteredItems.length} de {catalog.products.length}
                </span>
              </div>
            </div>

            {/* Product List */}
            <div className="flex-1 overflow-y-auto px-5 py-3">
              {filteredItems.length === 0 ? (
                <div className="py-16 text-center">
                  <Package
                    size={36}
                    className={cn('mx-auto mb-3', isDark ? 'text-gray-500' : 'text-gray-400')}
                  />
                  <p className="font-bold text-sm">No se encontraron productos</p>
                  <p
                    className={cn(
                      'text-xs mt-1',
                      isDark ? 'text-gray-400' : 'text-gray-500'
                    )}
                  >
                    Prueba con otro término de búsqueda o cambia la categoría.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredItems.map(({ product, categoryName, alreadyExists }) => {
                    const isChecked = !alreadyExists && selectedIds.has(product.id);
                    return (
                      <button
                        key={product.id}
                        type="button"
                        disabled={alreadyExists || isImporting}
                        onClick={() => toggleProduct(product.id, alreadyExists)}
                        className={cn(
                          'w-full text-left flex items-center gap-3 p-3 rounded-xl border transition-all',
                          alreadyExists
                            ? isDark
                              ? 'bg-white/[0.03] border-white/5 opacity-60 cursor-not-allowed'
                              : 'bg-gray-50 border-gray-200/70 opacity-65 cursor-not-allowed'
                            : isChecked
                              ? isDark
                                ? 'bg-brand-gold/12 border-brand-gold/60 cursor-pointer'
                                : 'bg-brand-gold/10 border-brand-gold cursor-pointer'
                              : isDark
                                ? 'bg-brand-blue/60 border-white/10 hover:border-white/25 cursor-pointer'
                                : 'bg-white border-gray-200 hover:border-brand-gold/60 cursor-pointer'
                        )}
                      >
                        {/* Checkbox */}
                        <div
                          className={cn(
                            'w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors',
                            alreadyExists
                              ? isDark
                                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                                : 'bg-emerald-100 border-emerald-300 text-emerald-700'
                              : isChecked
                                ? 'bg-brand-gold border-brand-gold text-on-accent'
                                : isDark
                                  ? 'border-white/25 bg-transparent'
                                  : 'border-gray-300 bg-white'
                          )}
                        >
                          {(alreadyExists || isChecked) && <Check size={13} strokeWidth={3} />}
                        </div>

                        {/* Thumbnail */}
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt=""
                            loading="lazy"
                            className="w-11 h-11 rounded-lg object-cover shrink-0 border border-black/10"
                          />
                        ) : (
                          <div
                            className={cn(
                              'w-11 h-11 rounded-lg shrink-0 flex items-center justify-center border',
                              isDark
                                ? 'bg-brand-blue-dark border-white/10 text-gray-400'
                                : 'bg-gray-100 border-gray-200 text-gray-400'
                            )}
                          >
                            <Package size={18} />
                          </div>
                        )}

                        {/* Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-bold leading-snug truncate">
                              {product.name}
                            </p>
                            {alreadyExists && (
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0',
                                  isDark
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-emerald-50 text-emerald-700'
                                )}
                              >
                                <CheckCircle2 size={10} />
                                Ya agregado
                              </span>
                            )}
                          </div>
                          <div
                            className={cn(
                              'mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]',
                              isDark ? 'text-gray-400' : 'text-gray-500'
                            )}
                          >
                            <span className="truncate">{categoryName}</span>
                            {product.saleByWeight && (
                              <span className="inline-flex items-center gap-0.5 text-brand-gold font-semibold">
                                <Scale size={10} />
                                Pesable ({product.unit})
                              </span>
                            )}
                            {product.barcode && (
                              <span className="font-mono opacity-80">{product.barcode}</span>
                            )}
                          </div>
                        </div>

                        {/* Price & Stock Preview */}
                        <div className="text-right shrink-0 pl-1">
                          <p className="text-sm font-extrabold tabular-nums">
                            {formatCLP(product.price)}
                          </p>
                          <p
                            className={cn(
                              'text-[10px] tabular-nums',
                              isDark ? 'text-gray-400' : 'text-gray-500'
                            )}
                          >
                            Stock: {stockMode === 'zero' ? 0 : product.currentStock} {product.unit}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div
              className={cn(
                'px-5 py-3.5 border-t flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0',
                isDark ? 'bg-brand-blue border-white/10' : 'bg-gray-50 border-gray-200'
              )}
            >
              <p
                className={cn(
                  'text-xs font-medium text-center sm:text-left',
                  isDark ? 'text-gray-300' : 'text-gray-600'
                )}
              >
                {selectedIds.size === 0
                  ? 'Selecciona los productos que deseas sumar a tu inventario.'
                  : `${selectedIds.size} producto(s) seleccionado(s) · Stock inicial: ${
                      stockMode === 'zero' ? '0 unidades' : 'referencial'
                    }`}
              </p>
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  disabled={isImporting}
                  onClick={onClose}
                  className={cn(
                    'px-4 py-2.5 rounded-xl text-sm font-bold border transition-colors cursor-pointer disabled:opacity-50',
                    isDark
                      ? 'border-white/15 hover:bg-white/10 text-gray-200'
                      : 'border-gray-300 hover:bg-gray-100 text-slate-700'
                  )}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={selectedIds.size === 0 || isImporting}
                  onClick={handleConfirmImport}
                  className="px-5 py-2.5 rounded-xl bg-brand-gold text-on-accent text-sm font-extrabold flex items-center justify-center gap-2 hover:brightness-105 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shadow-xs"
                >
                  {isImporting ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Importando...
                    </>
                  ) : (
                    <>
                      <PackagePlus size={16} />
                      Agregar ({selectedIds.size})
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
