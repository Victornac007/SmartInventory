import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  BarChart3,
  Check,
  CreditCard,
  FileSpreadsheet,
  Minus,
  Package,
  Plus,
  Receipt,
  RotateCcw,
  Scale,
  ScanBarcode,
  Search,
  ShoppingCart,
  Store,
  Trash2,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { appToast } from '../AppFeedbackProvider';

import sourdoughImg from '../../assets/images/demo_sourdough_bread_1798300395551.jpg';
import milkImg from '../../assets/images/demo_milk_carton_1798300397574.jpg';
import oilImg from '../../assets/images/demo_sunflower_oil_1798300398213.jpg';
import riceImg from '../../assets/images/demo_rice_bag_1798300398539.jpg';
import coffeeImg from '../../assets/images/demo_coffee_bag_1798300398126.jpg';
import cheeseImg from '../../assets/images/demo_sliced_cheese_1798300400550.jpg';
import waterImg from '../../assets/images/demo_mineral_water_1798300398025.jpg';
import detergentImg from '../../assets/images/demo_laundry_detergent_1798300398162.jpg';

interface StoreDemoProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  unit: 'u.' | 'kg';
  stock: number;
  minStock: number;
  cost: number;
  price: number;
  supplier: string;
  imageUrl?: string;
}

interface StoreDemoSale {
  id: string;
  ticket: string;
  time: string;
  itemsCount: number;
  total: number;
  method: 'Efectivo' | 'Débito' | 'Crédito' | 'Transferencia';
}

interface DemoInvoice {
  id: string;
  number: string;
  supplier: string;
  date: string;
  applied: boolean;
  lines: Array<{
    productId: string;
    name: string;
    qty: number;
    newCost: number;
    prevCost: number;
  }>;
}

const INITIAL_PRODUCTS: StoreDemoProduct[] = [
  { id: 's1', name: 'Pan Masa Madre Artesanal', sku: '2000101', category: 'Panadería', unit: 'kg', stock: 14.5, minStock: 5, cost: 1950, price: 3700, supplier: 'Horno del Sur', imageUrl: sourdoughImg },
  { id: 's2', name: 'Leche Entera 1L', sku: '780290000112', category: 'Lácteos', unit: 'u.', stock: 34, minStock: 12, cost: 890, price: 1290, supplier: 'Lácteos Valle', imageUrl: milkImg },
  { id: 's3', name: 'Aceite Maravilla 1L', sku: '780161000421', category: 'Abarrotes', unit: 'u.', stock: 6, minStock: 12, cost: 1850, price: 2590, supplier: 'Distribuidora Central', imageUrl: oilImg },
  { id: 's4', name: 'Arroz Grado 1 (1 kg)', sku: '780123400881', category: 'Abarrotes', unit: 'u.', stock: 28, minStock: 10, cost: 1080, price: 1650, supplier: 'Molino Grande', imageUrl: riceImg },
  { id: 's5', name: 'Café Grano Molido 500 g', sku: '780998811223', category: 'Desayuno', unit: 'u.', stock: 4, minStock: 8, cost: 4300, price: 6490, supplier: 'Tostaduría Andina', imageUrl: coffeeImg },
  { id: 's6', name: 'Queso Gauda Laminado', sku: '2000205', category: 'Lácteos', unit: 'kg', stock: 3.2, minStock: 4, cost: 6800, price: 10900, supplier: 'Lácteos Valle', imageUrl: cheeseImg },
  { id: 's7', name: 'Agua Mineral sin Gas 1,5L', sku: '780162000511', category: 'Bebidas', unit: 'u.', stock: 42, minStock: 18, cost: 520, price: 990, supplier: 'Embotelladora Norte', imageUrl: waterImg },
  { id: 's8', name: 'Detergente Líquido 3L', sku: '780554433221', category: 'Aseo', unit: 'u.', stock: 11, minStock: 6, cost: 4950, price: 7490, supplier: 'Distribuidora Central', imageUrl: detergentImg },
];

const INITIAL_SALES: StoreDemoSale[] = [
  { id: 'sl1', ticket: '#0425', time: '09:48', itemsCount: 4, total: 12850, method: 'Débito' },
  { id: 'sl2', ticket: '#0426', time: '10:12', itemsCount: 2, total: 5525, method: 'Efectivo' },
  { id: 'sl3', ticket: '#0427', time: '10:35', itemsCount: 6, total: 19470, method: 'Transferencia' },
  { id: 'sl4', ticket: '#0428', time: '11:04', itemsCount: 3, total: 8970, method: 'Crédito' },
];

const INITIAL_INVOICES: DemoInvoice[] = [
  {
    id: 'inv1',
    number: 'F-0482',
    supplier: 'Distribuidora Central S.A.',
    date: 'Hoy · 08:20',
    applied: false,
    lines: [
      { productId: 's3', name: 'Aceite Maravilla 1L', qty: 18, prevCost: 1850, newCost: 1890 },
      { productId: 's4', name: 'Arroz Grado 1 (1 kg)', qty: 24, prevCost: 1080, newCost: 1050 },
      { productId: 's8', name: 'Detergente Líquido 3L', qty: 10, prevCost: 4950, newCost: 5100 },
    ],
  },
  {
    id: 'inv2',
    number: 'F-0479',
    supplier: 'Tostaduría Andina',
    date: 'Hoy · 07:55',
    applied: false,
    lines: [
      { productId: 's5', name: 'Café Grano Molido 500 g', qty: 12, prevCost: 4300, newCost: 4450 },
      { productId: 's2', name: 'Leche Entera 1L', qty: 20, prevCost: 890, newCost: 890 },
    ],
  },
];

const formatCLP = (val: number) => `$${Math.round(val).toLocaleString('es-CL')}`;

export function StoreDemoView({ isDark }: { isDark: boolean }) {
  const [subTab, setSubTab] = useState<'pos' | 'inventory' | 'invoices' | 'cash'>('pos');
  const [products, setProducts] = useState<StoreDemoProduct[]>(INITIAL_PRODUCTS);
  const [sales, setSales] = useState<StoreDemoSale[]>(INITIAL_SALES);
  const [invoices, setInvoices] = useState<DemoInvoice[]>(INITIAL_INVOICES);
  const [cart, setCart] = useState<Array<{ productId: string; qty: number }>>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<StoreDemoSale['method']>('Débito');
  const [lastReceipt, setLastReceipt] = useState<{
    ticket: string;
    total: number;
    method: string;
    items: Array<{ name: string; qty: number; unit: string; subtotal: number }>;
  } | null>(null);

  // Quick add form
  const [newName, setNewName] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newPrice, setNewPrice] = useState('1990');
  const [newStock, setNewStock] = useState('15');

  const categories = useMemo(
    () => ['Todas', ...Array.from(new Set(products.map((p) => p.category)))],
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = categoryFilter === 'Todas' || p.category === categoryFilter;
      const matchesQuery = !q || p.name.toLowerCase().includes(q) || p.sku.includes(q) || p.supplier.toLowerCase().includes(q);
      const matchesLow = !onlyLowStock || p.stock <= p.minStock;
      return matchesCat && matchesQuery && matchesLow;
    });
  }, [products, search, categoryFilter, onlyLowStock]);

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock <= p.minStock).length,
    [products]
  );
  const totalSalesToday = useMemo(
    () => sales.reduce((sum, s) => sum + s.total, 0),
    [sales]
  );
  const avgTicket = sales.length ? totalSalesToday / sales.length : 0;

  const cartDetails = useMemo(() => {
    return cart
      .map((line) => {
        const product = products.find((p) => p.id === line.productId);
        if (!product) return null;
        return {
          product,
          qty: line.qty,
          subtotal: product.price * line.qty,
        };
      })
      .filter(Boolean) as Array<{ product: StoreDemoProduct; qty: number; subtotal: number }>;
  }, [cart, products]);

  const cartTotal = cartDetails.reduce((s, l) => s + l.subtotal, 0);
  const cartNet = Math.round(cartTotal / 1.19);
  const cartTax = cartTotal - cartNet;

  const addToCart = (product: StoreDemoProduct, delta = product.unit === 'kg' ? 0.5 : 1) => {
    if (product.stock <= 0) {
      appToast(`Sin stock disponible de ${product.name}`, 'warning');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        const nextQty = Number((existing.qty + delta).toFixed(2));
        return prev.map((i) => (i.productId === product.id ? { ...i, qty: Math.min(nextQty, product.stock) } : i));
      }
      return [...prev, { productId: product.id, qty: Math.min(delta, product.stock) }];
    });
  };

  const updateCartQty = (productId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCart((prev) => prev.map((i) => (i.productId === productId ? { ...i, qty: Number(nextQty.toFixed(2)) } : i)));
  };

  const handleBarcodeEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    const match = products.find((p) => p.sku === search.trim());
    if (match) {
      addToCart(match);
      setSearch('');
      appToast(`Agregado: ${match.name}`, 'success');
    }
  };

  const handleCompleteSale = () => {
    if (cartDetails.length === 0) return;
    const nextTicket = `#${String(429 + sales.length - INITIAL_SALES.length).padStart(4, '0')}`;
    const nowTime = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });

    setProducts((prev) =>
      prev.map((p) => {
        const line = cartDetails.find((c) => c.product.id === p.id);
        if (!line) return p;
        return { ...p, stock: Math.max(0, Number((p.stock - line.qty).toFixed(2))) };
      })
    );

    setSales((prev) => [
      {
        id: `sl_${Date.now()}`,
        ticket: nextTicket,
        time: nowTime,
        itemsCount: cartDetails.length,
        total: Math.round(cartTotal),
        method: paymentMethod,
      },
      ...prev,
    ]);

    setLastReceipt({
      ticket: nextTicket,
      total: Math.round(cartTotal),
      method: paymentMethod,
      items: cartDetails.map((c) => ({
        name: c.product.name,
        qty: c.qty,
        unit: c.product.unit,
        subtotal: Math.round(c.subtotal),
      })),
    });

    setCart([]);
    appToast(`Venta ${nextTicket} registrada (${paymentMethod})`, 'success');
  };

  const handleApplyInvoice = (invId: string) => {
    const invoice = invoices.find((i) => i.id === invId);
    if (!invoice || invoice.applied) return;
    setProducts((prev) =>
      prev.map((p) => {
        const line = invoice.lines.find((l) => l.productId === p.id);
        if (!line) return p;
        return {
          ...p,
          stock: Number((p.stock + line.qty).toFixed(2)),
          cost: line.newCost,
        };
      })
    );
    setInvoices((prev) => prev.map((i) => (i.id === invId ? { ...i, applied: true } : i)));
    appToast(`Factura ${invoice.number} aplicada al inventario DEMO`, 'success');
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const price = Math.max(0, Number(newPrice) || 0);
    const stock = Math.max(0, Number(newStock) || 0);
    setProducts((prev) => [
      {
        id: `s_${Date.now()}`,
        name: newName.trim(),
        sku: newSku.trim() || `780${Math.floor(100000 + Math.random() * 899999)}`,
        category: 'Abarrotes',
        unit: 'u.',
        stock,
        minStock: 8,
        cost: Math.round(price * 0.68),
        price,
        supplier: 'Proveedor Demo',
      },
      ...prev,
    ]);
    setNewName('');
    setNewSku('');
    appToast('Producto agregado a la maqueta DEMO', 'success');
  };

  const handleResetDemo = () => {
    setProducts(INITIAL_PRODUCTS);
    setSales(INITIAL_SALES);
    setInvoices(INITIAL_INVOICES);
    setCart([]);
    setLastReceipt(null);
    setSearch('');
    setCategoryFilter('Todas');
    setOnlyLowStock(false);
    appToast('Datos DEMO de Tienda restaurados', 'info');
  };

  const paymentTotals = useMemo(() => {
    const map: Record<string, number> = { Efectivo: 0, Débito: 0, Crédito: 0, Transferencia: 0 };
    sales.forEach((s) => {
      map[s.method] = (map[s.method] || 0) + s.total;
    });
    return map;
  }, [sales]);

  const cardSurface = 'apple-surface';

  return (
    <div className="space-y-6">
      {/* Identity & Sub-navigation bar */}
      <div className={cn('rounded-2xl border p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4', cardSurface)}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Store size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-tight truncate">Mercado del Barrio</h2>
            <p className={cn('text-xs truncate', isDark ? 'text-slate-400' : 'text-slate-500')}>
              Modo DEMO interactivo · Los cambios son solo de prueba
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-center gap-0.5 p-1 rounded-xl apple-segmented-track">
            {([
              { id: 'pos', label: 'Caja / POS', icon: ShoppingCart },
              { id: 'inventory', label: 'Inventario', icon: Package },
              { id: 'invoices', label: 'Facturas a Stock', icon: FileSpreadsheet },
              { id: 'cash', label: 'Ventas y Caja', icon: BarChart3 },
            ] as const).map((t) => {
              const Icon = t.icon;
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={cn(
                    'relative px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer apple-press',
                    active
                      ? isDark
                        ? 'text-white'
                        : 'text-slate-900'
                      : isDark
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="store-demo-segmented-pill"
                      aria-hidden="true"
                      transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                      className="absolute inset-0 rounded-lg apple-segmented-thumb"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <Icon size={14} className={active ? 'text-emerald-600 dark:text-emerald-400' : undefined} />
                    <span>{t.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={handleResetDemo}
            title="Restaurar datos de prueba"
            className={cn(
              'ml-1 px-2.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer',
              isDark ? 'border-white/10 text-slate-300 hover:bg-white/10' : 'border-slate-200 text-slate-600 hover:bg-slate-100'
            )}
          >
            <RotateCcw size={13} />
            <span className="hidden sm:inline">Restaurar</span>
          </button>
        </div>
      </div>

      {/* Live KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Ventas de hoy', value: formatCLP(totalSalesToday), sub: `${sales.length} boletas emitidas` },
          { label: 'Ticket promedio', value: formatCLP(avgTicket), sub: 'Actualizado en vivo' },
          { label: 'Productos activos', value: String(products.length), sub: 'Con código y margen' },
          {
            label: 'Stock crítico',
            value: String(lowStockCount),
            sub: lowStockCount > 0 ? 'Requiere reposición' : 'Todo abastecido',
            alert: lowStockCount > 0,
          },
        ].map((kpi) => (
          <div key={kpi.label} className={cn('rounded-2xl border p-4', cardSurface)}>
            <p className={cn('text-xs font-medium', isDark ? 'text-slate-400' : 'text-slate-500')}>{kpi.label}</p>
            <p className={cn('text-xl sm:text-2xl font-extrabold tabular-nums mt-1', kpi.alert && 'text-amber-600 dark:text-amber-400')}>
              {kpi.value}
            </p>
            <p className={cn('text-[11px] mt-0.5', isDark ? 'text-slate-500' : 'text-slate-400')}>{kpi.sub}</p>
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {/* SUB-TAB 1: POS */}
        {subTab === 'pos' && (
          <motion.div
            key="store-pos"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Catalog */}
            <div className="lg:col-span-8 space-y-4">
              <div className={cn('rounded-2xl border p-3.5 flex flex-col sm:flex-row gap-3', cardSurface)}>
                <div className="relative flex-1">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={handleBarcodeEnter}
                    placeholder="Buscar producto o escanear SKU (Enter agrega)..."
                    className={cn(
                      'w-full pl-9 pr-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40',
                      isDark ? 'bg-black/25 border-white/10 text-white placeholder:text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
                    )}
                  />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors',
                        categoryFilter === cat
                          ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                          : isDark
                            ? 'text-slate-400 hover:bg-white/5'
                            : 'text-slate-600 hover:bg-slate-100'
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                {filteredProducts.map((p) => {
                  const isLow = p.stock <= p.minStock;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => addToCart(p)}
                      className={cn(
                        'group text-left rounded-2xl border overflow-hidden flex flex-col justify-between transition-all hover:-translate-y-0.5 cursor-pointer',
                        cardSurface,
                        isDark ? 'hover:border-emerald-400/50' : 'hover:border-emerald-500/50'
                      )}
                    >
                      <div className="relative aspect-[4/3] w-full bg-[#f4f4f5] overflow-hidden">
                        {p.imageUrl ? (
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            <Package size={28} />
                          </div>
                        )}
                        <span
                          className={cn(
                            'absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shadow-xs backdrop-blur-sm',
                            isLow
                              ? 'bg-amber-500 text-white'
                              : 'bg-white/90 text-emerald-700'
                          )}
                        >
                          {p.stock} {p.unit}
                        </span>
                      </div>

                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                        <div className="space-y-1">
                          <span className={cn('font-mono text-[10px] tabular-nums flex items-center gap-1', isDark ? 'text-slate-400' : 'text-slate-500')}>
                            {p.unit === 'kg' ? <Scale size={11} /> : <ScanBarcode size={11} />}
                            {p.sku} · {p.category}
                          </span>
                          <p className="text-sm font-bold leading-snug line-clamp-2">{p.name}</p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/10">
                          <span className="text-base font-extrabold tabular-nums">
                            {formatCLP(p.price)}
                            <span className="text-[11px] font-medium opacity-60"> / {p.unit}</span>
                          </span>
                          <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                            <Plus size={15} />
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cart + Live Receipt */}
            <div className="lg:col-span-4 space-y-4">
              <div className={cn('rounded-2xl border p-5 space-y-4', cardSurface)}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <ShoppingCart size={16} className="text-emerald-600 dark:text-emerald-400" />
                    Venta actual
                  </h3>
                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCart([])}
                      className="text-xs text-slate-400 hover:text-red-500 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 size={12} /> Vaciar
                    </button>
                  )}
                </div>

                {cartDetails.length === 0 ? (
                  <p className={cn('text-xs py-8 text-center border border-dashed rounded-xl', isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500')}>
                    Haz clic en cualquier producto para probar una venta y descontar stock en vivo.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-white/10 max-h-[260px] overflow-y-auto pr-1">
                    {cartDetails.map(({ product, qty, subtotal }) => {
                      const step = product.unit === 'kg' ? 0.25 : 1;
                      return (
                        <div key={product.id} className="py-2.5 flex items-center justify-between gap-2.5 text-xs">
                          <div className="w-10 h-10 rounded-lg bg-[#f4f4f5] overflow-hidden shrink-0 border border-slate-200/70">
                            {product.imageUrl ? (
                              <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-400"><Package size={15} /></div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold truncate">{product.name}</p>
                            <p className={cn('tabular-nums text-[11px]', isDark ? 'text-slate-400' : 'text-slate-500')}>
                              {formatCLP(product.price)} × {qty} {product.unit}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateCartQty(product.id, qty - step)}
                              className={cn('w-6 h-6 rounded-md border flex items-center justify-center cursor-pointer', isDark ? 'border-white/15 hover:bg-white/10' : 'border-slate-200 hover:bg-slate-100')}
                            >
                              <Minus size={12} />
                            </button>
                            <span className="w-9 text-center font-mono font-bold tabular-nums">{qty}</span>
                            <button
                              type="button"
                              onClick={() => addToCart(product, step)}
                              className={cn('w-6 h-6 rounded-md border flex items-center justify-center cursor-pointer', isDark ? 'border-white/15 hover:bg-white/10' : 'border-slate-200 hover:bg-slate-100')}
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                          <span className="font-mono font-bold tabular-nums w-16 text-right shrink-0">
                            {formatCLP(subtotal)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-1.5 text-xs tabular-nums">
                  <div className="flex justify-between opacity-70">
                    <span>Neto</span>
                    <span>{formatCLP(cartNet)}</span>
                  </div>
                  <div className="flex justify-between opacity-70">
                    <span>IVA (19%)</span>
                    <span>{formatCLP(cartTax)}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold pt-1">
                    <span>Total</span>
                    <span className="text-emerald-600 dark:text-emerald-400">{formatCLP(cartTotal)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {(['Débito', 'Efectivo', 'Crédito', 'Transferencia'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={cn(
                        'py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors',
                        paymentMethod === m
                          ? 'border-emerald-600 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300'
                          : isDark
                            ? 'border-white/10 text-slate-400 hover:bg-white/5'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={cartDetails.length === 0}
                  onClick={handleCompleteSale}
                  className="w-full py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-500 transition-colors disabled:opacity-45 cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  <CreditCard size={16} />
                  Cobrar y emitir boleta
                </button>
              </div>

              {lastReceipt && (
                <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 p-4 font-mono text-[11px] shadow-md space-y-2">
                  <div className="text-center space-y-1">
                    <div className="w-8 h-8 mx-auto rounded-lg bg-emerald-600 text-white flex items-center justify-center font-sans font-extrabold text-xs">
                      MB
                    </div>
                    <p className="font-sans font-bold text-xs">Mercado del Barrio</p>
                    <p className="text-[10px] text-slate-500">Boleta {lastReceipt.ticket} · {lastReceipt.method}</p>
                  </div>
                  <div className="border-t border-dashed border-slate-300 pt-2 space-y-1">
                    {lastReceipt.items.map((it) => (
                      <div key={it.name} className="flex justify-between gap-2 tabular-nums">
                        <span className="truncate">{it.qty} {it.unit} {it.name}</span>
                        <span>{formatCLP(it.subtotal)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-dashed border-slate-300 pt-2 flex justify-between font-bold text-xs">
                    <span>TOTAL</span>
                    <span className="text-emerald-700">{formatCLP(lastReceipt.total)}</span>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* SUB-TAB 2: INVENTORY */}
        {subTab === 'inventory' && (
          <motion.div
            key="store-inventory"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            <div className="lg:col-span-8 space-y-4">
              <div className={cn('rounded-2xl border p-3.5 flex flex-wrap items-center gap-3', cardSurface)}>
                <div className="relative flex-1 min-w-[200px]">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filtrar por nombre, código o proveedor..."
                    className={cn(
                      'w-full pl-9 pr-3 py-2 rounded-xl border text-sm focus:outline-none',
                      isDark ? 'bg-black/25 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    )}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setOnlyLowStock((v) => !v)}
                  className={cn(
                    'px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors',
                    onlyLowStock
                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : isDark
                        ? 'border-white/10 text-slate-300 hover:bg-white/5'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  )}
                >
                  <AlertTriangle size={14} />
                  Stock bajo ({lowStockCount})
                </button>
              </div>

              <div className={cn('rounded-2xl border overflow-x-auto', cardSurface)}>
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead>
                    <tr className={cn('border-b font-bold', isDark ? 'border-white/10 text-slate-300' : 'border-slate-200 text-slate-600')}>
                      <th className="py-3.5 px-4">Producto / SKU</th>
                      <th className="py-3.5 px-3">Stock</th>
                      <th className="py-3.5 px-3 text-right">Costo</th>
                      <th className="py-3.5 px-3 text-right">Venta</th>
                      <th className="py-3.5 px-3 text-right">Margen</th>
                      <th className="py-3.5 px-4 text-right">Ajuste</th>
                    </tr>
                  </thead>
                  <tbody className={cn('divide-y', isDark ? 'divide-white/[0.06]' : 'divide-slate-100')}>
                    {filteredProducts.map((p) => {
                      const margin = p.price > 0 ? Math.round(((p.price - p.cost) / p.price) * 100) : 0;
                      const isLow = p.stock <= p.minStock;
                      return (
                        <tr key={p.id} className={isDark ? 'hover:bg-white/[0.02]' : 'hover:bg-slate-50/70'}>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-lg bg-[#f4f4f5] overflow-hidden shrink-0 border border-slate-200/70">
                                {p.imageUrl ? (
                                  <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-slate-400"><Package size={16} /></div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-sm truncate">{p.name}</p>
                                <p className="text-[11px] opacity-60 font-mono truncate">{p.sku} · {p.supplier}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span className={cn('font-mono font-bold tabular-nums', isLow ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400')}>
                              {p.stock} {p.unit}
                            </span>
                            <p className="text-[10px] opacity-55">Mín. {p.minStock}</p>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums opacity-75">{formatCLP(p.cost)}</td>
                          <td className="py-3 px-3 text-right font-mono font-bold tabular-nums">{formatCLP(p.price)}</td>
                          <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{margin}%</td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setProducts((prev) =>
                                    prev.map((item) => (item.id === p.id ? { ...item, stock: Math.max(0, Number((item.stock - 1).toFixed(2))) } : item))
                                  )
                                }
                                className={cn('w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer', isDark ? 'border-white/15 hover:bg-white/10' : 'border-slate-200 hover:bg-slate-100')}
                              >
                                <Minus size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setProducts((prev) =>
                                    prev.map((item) => (item.id === p.id ? { ...item, stock: Number((item.stock + 5).toFixed(2)) } : item))
                                  )
                                }
                                className="px-2 h-7 rounded-lg bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold hover:bg-emerald-600/25 cursor-pointer"
                              >
                                +5
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <form onSubmit={handleAddProduct} className={cn('lg:col-span-4 rounded-2xl border p-5 space-y-4', cardSurface)}>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Plus size={16} className="text-emerald-600 dark:text-emerald-400" />
                Agregar producto DEMO
              </h3>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold opacity-75 block mb-1">Nombre</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ej. Yerba Mate 500 g"
                    className={cn('w-full px-3 py-2 rounded-xl border', isDark ? 'bg-black/25 border-white/10 text-white' : 'bg-slate-50 border-slate-200')}
                  />
                </div>
                <div>
                  <label className="font-semibold opacity-75 block mb-1">Código / SKU (opcional)</label>
                  <input
                    type="text"
                    value={newSku}
                    onChange={(e) => setNewSku(e.target.value)}
                    placeholder="780..."
                    className={cn('w-full px-3 py-2 rounded-xl border font-mono', isDark ? 'bg-black/25 border-white/10 text-white' : 'bg-slate-50 border-slate-200')}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="font-semibold opacity-75 block mb-1">Precio venta</label>
                    <input
                      type="number"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      className={cn('w-full px-3 py-2 rounded-xl border font-mono', isDark ? 'bg-black/25 border-white/10 text-white' : 'bg-slate-50 border-slate-200')}
                    />
                  </div>
                  <div>
                    <label className="font-semibold opacity-75 block mb-1">Stock inicial</label>
                    <input
                      type="number"
                      value={newStock}
                      onChange={(e) => setNewStock(e.target.value)}
                      className={cn('w-full px-3 py-2 rounded-xl border font-mono', isDark ? 'bg-black/25 border-white/10 text-white' : 'bg-slate-50 border-slate-200')}
                    />
                  </div>
                </div>
              </div>
              <button
                type="submit"
                disabled={!newName.trim()}
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 disabled:opacity-45 cursor-pointer"
              >
                Guardar en inventario DEMO
              </button>
            </form>
          </motion.div>
        )}

        {/* SUB-TAB 3: INVOICE TO STOCK */}
        {subTab === 'invoices' && (
          <motion.div
            key="store-invoices"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-5"
          >
            {invoices.map((inv) => (
              <div key={inv.id} className={cn('rounded-2xl border p-5 flex flex-col gap-4', cardSurface)}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono opacity-60">Factura #{inv.number} · {inv.date}</p>
                    <h3 className="text-base font-bold mt-0.5">{inv.supplier}</h3>
                  </div>
                  {inv.applied && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <Check size={14} strokeWidth={3} /> Ingresada
                    </span>
                  )}
                </div>

                <div className={cn('divide-y rounded-xl border', isDark ? 'divide-white/10 border-white/10' : 'divide-slate-100 border-slate-200')}>
                  {inv.lines.map((line) => {
                    const diff = line.newCost - line.prevCost;
                    const linkedProduct = products.find((p) => p.id === line.productId);
                    return (
                      <div key={line.productId} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-[#f4f4f5] overflow-hidden shrink-0 border border-slate-200/70">
                            {linkedProduct?.imageUrl ? (
                              <img src={linkedProduct.imageUrl} alt={line.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-400"><Package size={14} /></div>
                            )}
                          </div>
                          <span className="font-semibold truncate">{line.name}</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">+{line.qty} u.</span>
                          <span>{formatCLP(line.newCost)}</span>
                          <span className={cn('text-[10px] font-bold', diff > 0 ? 'text-amber-600 dark:text-amber-400' : diff < 0 ? 'text-emerald-600 dark:text-emerald-400' : 'opacity-45')}>
                            {diff > 0 ? `+${formatCLP(diff)}` : diff < 0 ? formatCLP(diff) : 'Igual'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  disabled={inv.applied}
                  onClick={() => handleApplyInvoice(inv.id)}
                  className="mt-auto w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 disabled:opacity-45 cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  {inv.applied ? <Check size={15} /> : <FileSpreadsheet size={15} />}
                  {inv.applied ? 'Stock y costos actualizados' : 'Aplicar ingreso a stock'}
                </button>
              </div>
            ))}
          </motion.div>
        )}

        {/* SUB-TAB 4: CASH & SALES */}
        {subTab === 'cash' && (
          <motion.div
            key="store-cash"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              {Object.entries(paymentTotals).map(([method, amount]) => (
                <div key={method} className={cn('rounded-2xl border p-4', cardSurface)}>
                  <p className="text-xs opacity-65 font-medium">{method}</p>
                  <p className="text-lg font-extrabold tabular-nums mt-1">{formatCLP(amount)}</p>
                </div>
              ))}
            </div>
            <div className={cn('lg:col-span-7 rounded-2xl border overflow-x-auto', cardSurface)}>
              <div className="px-4 py-3 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Receipt size={15} className="text-emerald-600 dark:text-emerald-400" />
                  Últimas boletas DEMO
                </h3>
                <span className="text-xs opacity-60 tabular-nums">{sales.length} registros</span>
              </div>
              <table className="w-full text-left text-xs">
                <tbody className={cn('divide-y', isDark ? 'divide-white/[0.06]' : 'divide-slate-100')}>
                  {sales.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 px-4 font-mono font-bold">{s.ticket}</td>
                      <td className="py-3 px-3 opacity-70">{s.time}</td>
                      <td className="py-3 px-3 opacity-70">{s.itemsCount} ítem(s)</td>
                      <td className="py-3 px-3 font-semibold">{s.method}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">{formatCLP(s.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
