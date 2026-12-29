import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  X,
  Gift,
  ChevronRight,
  Sun,
  Moon,
  UtensilsCrossed,
  ShoppingBag,
  Sparkles,
  Check,
  AlertCircle,
} from 'lucide-react';
import { fetchPublicMenu, buildPublicRewardsUrl } from '../lib/qrAndRewards';
import { resolveMenuBackgroundPreset } from '../lib/menuBackgrounds';
import { cn, formatCurrency } from '../lib/utils';
import type { PublicMenu, PublicMenuProduct } from '../types';

interface PublicMenuViewProps {
  tenantId: string;
  tableLabel?: string | null;
}

export function PublicMenuView({ tenantId, tableLabel }: PublicMenuViewProps) {
  const [menu, setMenu] = useState<PublicMenu | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<PublicMenuProduct | null>(null);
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
    fetchPublicMenu(tenantId)
      .then((data) => {
        if (!active) return;
        if (!data || !data.isPublished) {
          setError('Esta carta no está disponible en este momento.');
          setMenu(null);
        } else {
          setMenu(data);
          // Match initial light/dark polarity to chosen photographic background when visitor hasn't picked one manually
          const hasStored =
            typeof window !== 'undefined' &&
            (window.localStorage.getItem('si360_public_theme') === 'dark' ||
              window.localStorage.getItem('si360_public_theme') === 'light');
          if (!hasStored) {
            const preset = resolveMenuBackgroundPreset(data.backgroundPresetId);
            if (preset.tone === 'dark') setIsDark(true);
            else if (preset.tone === 'light') setIsDark(false);
          }
        }
      })
      .catch(() => {
        if (!active) return;
        setError('No pudimos cargar la carta. Verifica tu conexión o vuelve a escanear el código QR.');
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
    if (menu?.colorPalette) root.setAttribute('data-palette', menu.colorPalette);
    return () => {
      if (prevDark) root.classList.add('dark');
      else root.classList.remove('dark');
      if (prevPalette) root.setAttribute('data-palette', prevPalette);
      else root.removeAttribute('data-palette');
    };
  }, [isDark, menu?.colorPalette]);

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

  const categories = useMemo(() => {
    if (!menu) return [];
    return [...menu.categories].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  }, [menu]);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  const filteredProducts = useMemo(() => {
    if (!menu) return [];
    const q = searchQuery.trim().toLowerCase();
    return menu.products.filter((p) => {
      if (activeCategory !== 'all' && p.categoryId !== activeCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (categoryMap.get(p.categoryId) || '').toLowerCase().includes(q)
      );
    });
  }, [menu, activeCategory, searchQuery, categoryMap]);

  const groupedProducts = useMemo(() => {
    if (activeCategory !== 'all' || searchQuery.trim()) {
      return [
        {
          id: activeCategory,
          name: activeCategory === 'all' ? 'Resultados' : categoryMap.get(activeCategory) || 'Productos',
          items: filteredProducts,
        },
      ].filter((g) => g.items.length > 0);
    }
    const groups: { id: string; name: string; items: PublicMenuProduct[] }[] = [];
    for (const cat of categories) {
      const items = filteredProducts.filter((p) => p.categoryId === cat.id);
      if (items.length > 0) groups.push({ id: cat.id, name: cat.name, items });
    }
    const uncategorized = filteredProducts.filter((p) => !categoryMap.has(p.categoryId));
    if (uncategorized.length > 0) groups.push({ id: 'other', name: 'Otros', items: uncategorized });
    return groups;
  }, [activeCategory, searchQuery, filteredProducts, categories, categoryMap]);

  const rewardsUrl = buildPublicRewardsUrl(tenantId);
  const decimals = menu?.currencyDecimals ?? 0;

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6" style={{ backgroundColor: 'var(--app-bg)' }}>
        <div className="w-16 h-16 rounded-2xl skeleton-shimmer mb-5" />
        <div className="w-48 h-6 rounded-xl skeleton-shimmer mb-3" />
        <div className="w-32 h-4 rounded-lg skeleton-shimmer" />
      </div>
    );
  }

  if (error || !menu) {
    return (
      <div
        className="min-h-screen ambient-canvas-rich flex flex-col items-center justify-center px-6 text-center"
        style={{ color: 'var(--app-text)' }}
      >
        <div className="apple-surface border rounded-3xl p-8 max-w-sm w-full">
          <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center bg-amber-500/12 text-amber-600 dark:text-amber-400">
            <AlertCircle size={28} />
          </div>
          <h1 className="font-display text-xl font-bold mb-2">Carta no disponible</h1>
          <p className="text-sm opacity-75 leading-relaxed mb-6">
            {error || 'Este local aún no ha publicado su carta digital.'}
          </p>
          <a
            href={rewardsUrl}
            className="apple-press inline-flex items-center justify-center gap-2 w-full py-3 rounded-2xl bg-brand-gold text-brand-blue-dark font-semibold text-sm"
          >
            <Gift size={16} />
            Ver recompensas del local
          </a>
        </div>
      </div>
    );
  }

  const businessInitial = (menu.businessName || 'M').trim().charAt(0).toUpperCase();
  const bgPreset = resolveMenuBackgroundPreset(menu.backgroundPresetId);
  const hasPhotoBg = Boolean(bgPreset.imageUrl);

  return (
    <div
      className={cn(
        'min-h-screen pb-28 transition-colors duration-200 relative isolate',
        !hasPhotoBg && 'ambient-canvas-rich'
      )}
      style={{ color: 'var(--app-text)' }}
    >
      {/* Editorial Background Image + Calibrated Contrast Scrim */}
      {hasPhotoBg && (
        <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
          <img
            src={bgPreset.imageUrl}
            alt=""
            className="w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0 transition-colors duration-300"
            style={{ background: isDark ? bgPreset.darkScrim : bgPreset.lightScrim }}
          />
        </div>
      )}

      {/* iOS Frosted Sticky Header */}
      <header className="sticky top-0 z-30 apple-frosted border-b">
        <div className="max-w-2xl mx-auto px-4 pt-3.5 pb-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {menu.logoUrl ? (
                <img
                  src={menu.logoUrl}
                  alt={menu.businessName}
                  className="w-10 h-10 rounded-xl object-cover shrink-0 border"
                  style={{ borderColor: 'var(--app-border)' }}
                />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-brand-gold text-brand-blue-dark font-display font-bold text-lg flex items-center justify-center shrink-0">
                  {businessInitial}
                </div>
              )}
              <div className="min-w-0">
                <h1 className="font-display font-bold text-base leading-tight truncate">
                  {menu.businessName}
                </h1>
                <div className="flex items-center gap-2 text-xs opacity-70 mt-0.5">
                  <span className="truncate">
                    {menu.businessType === 'restaurant' ? 'Carta digital' : 'Catálogo'}
                  </span>
                  {tableLabel && (
                    <span className="font-semibold text-brand-gold">· Mesa {tableLabel}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen((prev) => !prev);
                  if (searchOpen) setSearchQuery('');
                }}
                aria-label="Buscar en la carta"
                className="apple-press w-9 h-9 rounded-xl flex items-center justify-center border transition-colors"
                style={{
                  backgroundColor: searchOpen ? 'var(--app-brand-gold)' : 'var(--app-surface-muted)',
                  color: searchOpen ? 'var(--app-on-accent)' : 'var(--app-text)',
                  borderColor: 'var(--app-border)',
                }}
              >
                {searchOpen ? <X size={17} /> : <Search size={17} />}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                className="apple-press w-9 h-9 rounded-xl flex items-center justify-center border transition-colors"
                style={{
                  backgroundColor: 'var(--app-surface-muted)',
                  borderColor: 'var(--app-border)',
                }}
              >
                {isDark ? <Sun size={17} /> : <Moon size={17} />}
              </button>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {searchOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0, marginTop: 0 }}
                animate={{ opacity: 1, height: 'auto', marginTop: 10 }}
                exit={{ opacity: 0, height: 0, marginTop: 0 }}
                className="overflow-hidden"
              >
                <div className="relative">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 opacity-50" />
                  <input
                    type="search"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar platos, bebidas o productos..."
                    className="w-full pl-10 pr-9 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold"
                    style={{
                      backgroundColor: 'var(--app-surface)',
                      borderColor: 'var(--app-border)',
                    }}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 opacity-60 hover:opacity-100"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Sliding Segmented Category Bar */}
          {categories.length > 0 && (
            <div className="mt-3 -mx-4 px-4 overflow-x-auto hide-scrollbar">
              <div className="inline-flex items-center p-1 rounded-xl apple-segmented-track gap-0.5">
                {[{ id: 'all', name: 'Todo' }, ...categories].map((cat) => {
                  const isActive = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id)}
                      className={cn(
                        'relative px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors apple-press',
                        isActive ? '' : 'opacity-70 hover:opacity-100'
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="public-menu-cat-thumb"
                          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                          className="absolute inset-0 rounded-lg apple-segmented-thumb"
                        />
                      )}
                      <span className="relative z-10">{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="relative z-10 max-w-2xl mx-auto px-4 pt-5 space-y-6">
        {/* Welcome Banner */}
        {menu.tagline && activeCategory === 'all' && !searchQuery && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              'apple-surface border rounded-2xl px-4 py-3.5 flex items-center gap-3',
              hasPhotoBg && 'backdrop-blur-md'
            )}
            style={
              hasPhotoBg
                ? {
                    backgroundColor: isDark
                      ? 'color-mix(in srgb, var(--app-surface) 80%, transparent)'
                      : 'color-mix(in srgb, var(--app-surface) 86%, transparent)',
                  }
                : undefined
            }
          >
            <div className="w-9 h-9 rounded-xl bg-brand-gold/15 text-brand-gold flex items-center justify-center shrink-0">
              <Sparkles size={18} />
            </div>
            <p className="text-sm opacity-90 leading-snug">{menu.tagline}</p>
          </motion.div>
        )}

        {/* Quick link to Rewards Card */}
        <motion.a
          href={rewardsUrl}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="apple-card-hover group block rounded-2xl p-4 border relative overflow-hidden"
          style={{
            background:
              'linear-gradient(135deg, var(--app-brand-blue) 0%, var(--app-brand-blue-light) 100%)',
            borderColor: 'rgba(255,255,255,0.12)',
            color: '#ffffff',
          }}
        >
          <div
            className="pointer-events-none absolute -right-10 -top-12 w-36 h-36 rounded-full blur-2xl opacity-35"
            style={{ backgroundColor: 'var(--app-brand-gold)' }}
          />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--app-brand-gold)', color: 'var(--app-on-accent)' }}
              >
                <Gift size={21} />
              </div>
              <div className="min-w-0">
                <p className="font-display font-bold text-sm leading-tight text-white">
                  Tarjeta de recompensas
                </p>
                <p className="text-xs text-white/75 truncate mt-0.5">
                  Suma sellos y desbloquea premios en cada visita
                </p>
              </div>
            </div>
            <ChevronRight
              size={19}
              className="text-white/70 shrink-0 transition-transform group-hover:translate-x-0.5"
            />
          </div>
        </motion.a>

        {/* Menu Sections */}
        {groupedProducts.length === 0 ? (
          <div className="apple-surface border rounded-2xl py-12 px-6 text-center">
            <div className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center apple-well border opacity-70">
              {menu.businessType === 'restaurant' ? <UtensilsCrossed size={22} /> : <ShoppingBag size={22} />}
            </div>
            <p className="font-semibold text-sm">No encontramos productos</p>
            <p className="text-xs opacity-65 mt-1">
              {searchQuery ? 'Prueba con otra palabra o cambia de categoría.' : 'Vuelve pronto para ver las novedades.'}
            </p>
          </div>
        ) : (
          groupedProducts.map((group) => (
            <section key={group.id} className="space-y-3">
              <div className="flex items-baseline justify-between px-0.5">
                <h2 className="font-display text-lg font-bold tracking-tight">{group.name}</h2>
                <span className="text-xs opacity-55 tabular-nums">
                  {group.items.length} {group.items.length === 1 ? 'opción' : 'opciones'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {group.items.map((item) => (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => setSelectedProduct(item)}
                    className={cn(
                      'apple-surface apple-card-hover border rounded-2xl p-3 text-left flex gap-3 items-stretch h-full transition-opacity',
                      hasPhotoBg && 'backdrop-blur-md',
                      !item.available && 'opacity-55'
                    )}
                    style={
                      hasPhotoBg
                        ? {
                            backgroundColor: isDark
                              ? 'color-mix(in srgb, var(--app-surface) 78%, transparent)'
                              : 'color-mix(in srgb, var(--app-surface) 88%, transparent)',
                          }
                        : undefined
                    }
                  >
                    <div
                      className="w-24 h-24 rounded-xl overflow-hidden shrink-0 border flex items-center justify-center"
                      style={{
                        backgroundColor: 'var(--app-surface-muted)',
                        borderColor: 'var(--app-border)',
                      }}
                    >
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="opacity-35">
                          {menu.businessType === 'restaurant' ? (
                            <UtensilsCrossed size={24} />
                          ) : (
                            <ShoppingBag size={24} />
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                      <div>
                        <h3 className="font-semibold text-[15px] leading-snug line-clamp-2">
                          {item.name}
                        </h3>
                        {item.description && (
                          <p className="text-xs opacity-65 line-clamp-2 mt-1 leading-relaxed">
                            {item.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 mt-auto">
                        <span className="font-display font-bold text-base tabular-nums">
                          ${formatCurrency(item.price, decimals)}
                          {item.saleByWeight && (
                            <span className="text-[11px] font-medium opacity-60 ml-0.5">/kg</span>
                          )}
                        </span>
                        {!item.available ? (
                          <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                            Agotado
                          </span>
                        ) : item.modifierGroups && item.modifierGroups.length > 0 ? (
                          <span className="text-[11px] font-semibold text-brand-gold">
                            Opciones
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </section>
          ))
        )}
      </main>

      {/* Product Detail iOS Bottom Sheet */}
      <AnimatePresence>
        {selectedProduct && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProduct(null)}
            className="fixed inset-0 z-50 apple-sheet-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="apple-sheet w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden max-h-[88vh] flex flex-col"
            >
              {/* Drag handle on mobile */}
              <div className="sm:hidden flex justify-center pt-2.5 pb-1">
                <div className="w-10 h-1 rounded-full bg-slate-400/40" />
              </div>

              {selectedProduct.imageUrl && (
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900/10 shrink-0">
                  <img
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(null)}
                    aria-label="Cerrar"
                    className="apple-press absolute top-3 right-3 w-9 h-9 rounded-full apple-frosted border flex items-center justify-center"
                  >
                    <X size={18} />
                  </button>
                </div>
              )}

              <div className="p-5 overflow-y-auto space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium opacity-60 mb-1">
                      {categoryMap.get(selectedProduct.categoryId) || 'Producto'}
                    </p>
                    <h2 className="font-display text-xl font-bold leading-tight">
                      {selectedProduct.name}
                    </h2>
                  </div>
                  {!selectedProduct.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(null)}
                      aria-label="Cerrar"
                      className="apple-press w-9 h-9 rounded-full apple-well border flex items-center justify-center shrink-0"
                    >
                      <X size={18} />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-display text-2xl font-bold tabular-nums">
                    ${formatCurrency(selectedProduct.price, decimals)}
                    {selectedProduct.saleByWeight && (
                      <span className="text-sm font-medium opacity-60 ml-1">/kg</span>
                    )}
                  </span>
                  {selectedProduct.available ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <Check size={14} /> Disponible
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                      Agotado por hoy
                    </span>
                  )}
                </div>

                {selectedProduct.description && (
                  <p className="text-sm opacity-80 leading-relaxed">{selectedProduct.description}</p>
                )}

                {selectedProduct.modifierGroups && selectedProduct.modifierGroups.length > 0 && (
                  <div className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--app-border)' }}>
                    {selectedProduct.modifierGroups.map((group) => (
                      <div key={group.id} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold uppercase tracking-wide opacity-70">
                            {group.name}
                          </h3>
                          {group.isRequired && (
                            <span className="text-[11px] font-medium text-brand-gold">
                              A elección
                            </span>
                          )}
                        </div>
                        <div className="space-y-1.5">
                          {group.options.map((opt, idx) => (
                            <div
                              key={`${group.id}-${idx}`}
                              className="apple-well border rounded-xl px-3.5 py-2.5 flex items-center justify-between text-sm"
                            >
                              <span>{opt.name}</span>
                              {opt.priceModifier ? (
                                <span className="font-semibold tabular-nums opacity-75">
                                  +${formatCurrency(opt.priceModifier, decimals)}
                                </span>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="apple-press w-full py-3 rounded-2xl bg-brand-gold text-brand-blue-dark font-semibold text-sm mt-2"
                >
                  Listo
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle Bottom Frosted Bar */}
      <div className="fixed bottom-0 inset-x-0 z-20 p-3 pb-safe pointer-events-none">
        <div className="max-w-md mx-auto pointer-events-auto">
          <a
            href={rewardsUrl}
            className="apple-frosted apple-card border rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Gift size={18} className="text-brand-gold shrink-0" />
              <span className="text-xs font-semibold truncate">
                {tableLabel ? `Mesa ${tableLabel} · ` : ''}¿Tienes un código de sello?
              </span>
            </div>
            <span className="text-xs font-bold text-brand-gold shrink-0">Mis recompensas</span>
          </a>
        </div>
      </div>
    </div>
  );
}
