import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Calendar,
  Check,
  ClipboardCheck,
  FileText,
  Minus,
  Package,
  Pill,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShoppingCart,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { appToast } from '../AppFeedbackProvider';

import paracetamolImg from '../../assets/images/demo_pharma_paracetamol_1798300424379.jpg';
import ibuprofenImg from '../../assets/images/demo_pharma_ibuprofen_1798300424589.jpg';
import amoxicillinImg from '../../assets/images/demo_pharma_amoxicillin_1798300424770.jpg';
import clonazepamImg from '../../assets/images/demo_pharma_clonazepam_1798300424487.jpg';
import losartanImg from '../../assets/images/demo_pharma_losartan_1798300424110.jpg';
import vitamincImg from '../../assets/images/demo_pharma_vitaminc_1798300423241.jpg';
import metforminImg from '../../assets/images/demo_pharma_metformin_1798300424634.jpg';
import zolpidemImg from '../../assets/images/demo_pharma_zolpidem_1798300425474.jpg';

type RxLevel = 'libre' | 'simple' | 'retenida';

interface PharmacyDemoProduct {
  id: string;
  name: string;
  activeIngredient: string;
  sku: string;
  lab: string;
  lot: string;
  daysToExpiry: number;
  stock: number;
  minStock: number;
  cost: number;
  price: number;
  rxLevel: RxLevel;
  imageUrl?: string;
}

interface PrescriptionRecord {
  id: string;
  date: string;
  patientName: string;
  patientRut: string;
  doctorReg: string;
  productName: string;
  rxLevel: RxLevel;
  qty: number;
}

const INITIAL_PHARMACY_PRODUCTS: PharmacyDemoProduct[] = [
  { id: 'f1', name: 'Paracetamol 500 mg (x20)', activeIngredient: 'Paracetamol', sku: '841234567891', lab: 'Lab. Chile', lot: 'LOT-2409A', daysToExpiry: 280, stock: 120, minStock: 30, cost: 1150, price: 2490, rxLevel: 'libre', imageUrl: paracetamolImg },
  { id: 'f2', name: 'Ibuprofeno 400 mg (x20)', activeIngredient: 'Ibuprofeno', sku: '841333222111', lab: 'Saval', lot: 'LOT-2411C', daysToExpiry: 195, stock: 88, minStock: 25, cost: 1100, price: 2190, rxLevel: 'libre', imageUrl: ibuprofenImg },
  { id: 'f3', name: 'Amoxicilina 500 mg (x16)', activeIngredient: 'Amoxicilina', sku: '841555333111', lab: 'Bagó', lot: 'LOT-2501B', daysToExpiry: 24, stock: 18, minStock: 15, cost: 3400, price: 7200, rxLevel: 'simple', imageUrl: amoxicillinImg },
  { id: 'f4', name: 'Clonazepam 2 mg (x30)', activeIngredient: 'Clonazepam', sku: '841987654321', lab: 'Lab. Chile', lot: 'LOT-2502R', daysToExpiry: 52, stock: 7, minStock: 15, cost: 4500, price: 9900, rxLevel: 'retenida', imageUrl: clonazepamImg },
  { id: 'f5', name: 'Losartán 50 mg (x30)', activeIngredient: 'Losartán Potásico', sku: '841444555666', lab: 'Andrómaco', lot: 'LOT-2412K', daysToExpiry: 18, stock: 12, minStock: 20, cost: 2100, price: 4990, rxLevel: 'simple', imageUrl: losartanImg },
  { id: 'f6', name: 'Vitamina C Efervescente', activeIngredient: 'Ácido Ascórbico', sku: '841777888999', lab: 'Bayer', lot: 'LOT-2503V', daysToExpiry: 340, stock: 44, minStock: 12, cost: 2800, price: 4890, rxLevel: 'libre', imageUrl: vitamincImg },
  { id: 'f7', name: 'Metformina 850 mg (x30)', activeIngredient: 'Metformina', sku: '841111222333', lab: 'Saval', lot: 'LOT-2504M', daysToExpiry: 41, stock: 14, minStock: 16, cost: 2300, price: 5400, rxLevel: 'simple', imageUrl: metforminImg },
  { id: 'f8', name: 'Zolpidem 10 mg (x30)', activeIngredient: 'Zolpidem', sku: '841666777000', lab: 'Synthon', lot: 'LOT-2505Z', daysToExpiry: 160, stock: 9, minStock: 10, cost: 5900, price: 12490, rxLevel: 'retenida', imageUrl: zolpidemImg },
];

const INITIAL_RX_RECORDS: PrescriptionRecord[] = [
  { id: 'rx1', date: 'Hoy · 09:30', patientName: 'Camila Rojas', patientRut: '17.482.310-4', doctorReg: 'RM-44218', productName: 'Clonazepam 2 mg (x30)', rxLevel: 'retenida', qty: 1 },
  { id: 'rx2', date: 'Hoy · 10:15', patientName: 'Andrés Muñoz', patientRut: '14.901.552-K', doctorReg: 'RM-38105', productName: 'Amoxicilina 500 mg (x16)', rxLevel: 'simple', qty: 1 },
];

const formatCLP = (val: number) => `$${Math.round(val).toLocaleString('es-CL')}`;

const RX_META: Record<RxLevel, { label: string; className: string }> = {
  libre: { label: 'Venta libre', className: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/25' },
  simple: { label: 'Receta simple', className: 'text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border-cyan-500/25' },
  retenida: { label: 'Receta retenida', className: 'text-red-700 dark:text-red-300 bg-red-500/10 border-red-500/25' },
};

export function PharmacyDemoView({ isDark }: { isDark: boolean }) {
  const [subTab, setSubTab] = useState<'pos' | 'inventory' | 'rx' | 'alerts'>('pos');
  const [products, setProducts] = useState<PharmacyDemoProduct[]>(INITIAL_PHARMACY_PRODUCTS);
  const [rxRecords, setRxRecords] = useState<PrescriptionRecord[]>(INITIAL_RX_RECORDS);
  const [cart, setCart] = useState<Array<{ productId: string; qty: number }>>([]);
  const [salesToday, setSalesToday] = useState(148650);
  const [dispensedCount, setDispensedCount] = useState(19);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'expiring' | 'retenida' | 'low'>('all');

  // Prescription form
  const [patientName, setPatientName] = useState('');
  const [patientRut, setPatientRut] = useState('');
  const [doctorReg, setDoctorReg] = useState('');
  const [selectedRxDrugId, setSelectedRxDrugId] = useState('f4');

  const expiringSoon = useMemo(() => products.filter((p) => p.daysToExpiry <= 60), [products]);
  const lowStock = useMemo(() => products.filter((p) => p.stock <= p.minStock), [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.activeIngredient.toLowerCase().includes(q) ||
        p.sku.includes(q) ||
        p.lot.toLowerCase().includes(q);
      const matchesMode =
        filterMode === 'all' ||
        (filterMode === 'expiring' && p.daysToExpiry <= 60) ||
        (filterMode === 'retenida' && p.rxLevel === 'retenida') ||
        (filterMode === 'low' && p.stock <= p.minStock);
      return matchesQ && matchesMode;
    });
  }, [products, search, filterMode]);

  const cartDetails = useMemo(() => {
    return cart
      .map((line) => {
        const product = products.find((p) => p.id === line.productId);
        if (!product) return null;
        return { product, qty: line.qty, subtotal: product.price * line.qty };
      })
      .filter(Boolean) as Array<{ product: PharmacyDemoProduct; qty: number; subtotal: number }>;
  }, [cart, products]);

  const cartHasRestricted = cartDetails.some((c) => c.product.rxLevel !== 'libre');
  const cartTotal = cartDetails.reduce((s, c) => s + c.subtotal, 0);

  const addToCart = (product: PharmacyDemoProduct) => {
    if (product.stock <= 0) {
      appToast(`Sin stock disponible de ${product.name}`, 'warning');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, qty: Math.min(i.qty + 1, product.stock) } : i
        );
      }
      return [...prev, { productId: product.id, qty: 1 }];
    });
  };

  const handleCompleteSale = () => {
    if (cartDetails.length === 0) return;
    setProducts((prev) =>
      prev.map((p) => {
        const line = cartDetails.find((c) => c.product.id === p.id);
        return line ? { ...p, stock: Math.max(0, p.stock - line.qty) } : p;
      })
    );
    setSalesToday((v) => v + cartTotal);
    setDispensedCount((v) => v + 1);
    setCart([]);
    appToast('Dispensación registrada y stock actualizado (FEFO)', 'success');
  };

  const handleRegisterRx = (e: React.FormEvent) => {
    e.preventDefault();
    const drug = products.find((p) => p.id === selectedRxDrugId);
    if (!drug) return;
    if (!patientName.trim() || !patientRut.trim() || !doctorReg.trim()) {
      appToast('Completa paciente, RUT y registro médico', 'warning');
      return;
    }
    if (drug.stock <= 0) {
      appToast('Sin stock disponible para este medicamento', 'error');
      return;
    }
    const nowTime = new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
    setProducts((prev) => prev.map((p) => (p.id === drug.id ? { ...p, stock: p.stock - 1 } : p)));
    setRxRecords((prev) => [
      {
        id: `rx_${Date.now()}`,
        date: `Hoy · ${nowTime}`,
        patientName: patientName.trim(),
        patientRut: patientRut.trim(),
        doctorReg: doctorReg.trim(),
        productName: drug.name,
        rxLevel: drug.rxLevel,
        qty: 1,
      },
      ...prev,
    ]);
    setSalesToday((v) => v + drug.price);
    setDispensedCount((v) => v + 1);
    setPatientName('');
    setPatientRut('');
    setDoctorReg('');
    appToast(`Receta registrada en libro de control (${drug.name})`, 'success');
  };

  const handleResetDemo = () => {
    setProducts(INITIAL_PHARMACY_PRODUCTS);
    setRxRecords(INITIAL_RX_RECORDS);
    setCart([]);
    setSalesToday(148650);
    setDispensedCount(19);
    setSearch('');
    setFilterMode('all');
    appToast('Datos DEMO de Farmacia restaurados', 'info');
  };

  const cardSurface = 'apple-surface';

  return (
    <div className="space-y-6">
      {/* Identity & Sub-navigation */}
      <div className={cn('rounded-2xl border p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4', cardSurface)}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
            <Pill size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-tight truncate">Farmacia Salud+</h2>
            <p className={cn('text-xs truncate', isDark ? 'text-slate-400' : 'text-slate-500')}>
              Modo DEMO interactivo · Principio activo, lotes y recetas
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-center gap-0.5 p-1 rounded-xl apple-segmented-track">
            {([
              { id: 'pos', label: 'Mostrador / POS', icon: ShoppingCart },
              { id: 'inventory', label: 'Fármacos y Lotes', icon: Package },
              { id: 'rx', label: 'Recetas y Control', icon: FileText },
              { id: 'alerts', label: 'Vencimientos', icon: Calendar },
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
                      layoutId="pharmacy-demo-segmented-pill"
                      aria-hidden="true"
                      transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                      className="absolute inset-0 rounded-lg apple-segmented-thumb"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <Icon size={14} className={active ? 'text-cyan-600 dark:text-cyan-400' : undefined} />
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
          { label: 'Ventas de hoy', value: formatCLP(salesToday), sub: `${dispensedCount} dispensaciones` },
          { label: 'Recetas en libro', value: String(rxRecords.length), sub: 'Control sanitario activo' },
          {
            label: 'Lotes por vencer',
            value: String(expiringSoon.length),
            sub: 'Próximos 60 días',
            alert: expiringSoon.length > 0,
          },
          {
            label: 'Stock crítico',
            value: String(lowStock.length),
            sub: 'Bajo el mínimo definido',
            alert: lowStock.length > 0,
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
            key="pharm-pos"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            <div className="lg:col-span-8 space-y-4">
              <div className={cn('rounded-2xl border p-3.5', cardSurface)}>
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar por nombre comercial, principio activo, lote o SKU..."
                    className={cn(
                      'w-full pl-9 pr-3 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/40',
                      isDark ? 'bg-black/25 border-white/10 text-white placeholder:text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {filteredProducts.map((p) => {
                  const rx = RX_META[p.rxLevel];
                  const expWarn = p.daysToExpiry <= 30;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => addToCart(p)}
                      className={cn(
                        'group text-left rounded-2xl border overflow-hidden flex flex-col sm:flex-row transition-all hover:-translate-y-0.5 cursor-pointer',
                        cardSurface,
                        isDark ? 'hover:border-cyan-400/50' : 'hover:border-cyan-600/50'
                      )}
                    >
                      <div className="relative aspect-[4/3] sm:aspect-auto sm:w-28 bg-[#f4f4f5] shrink-0 overflow-hidden">
                        {p.imageUrl ? (
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            <Pill size={24} />
                          </div>
                        )}
                      </div>

                      <div className="p-3.5 flex-1 min-w-0 flex flex-col justify-between gap-2.5">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className={cn('px-2 py-0.5 rounded-md border text-[10px] font-bold', rx.className)}>
                              {rx.label}
                            </span>
                            <span className={cn('text-[10px] font-mono tabular-nums', expWarn ? 'text-amber-600 dark:text-amber-400 font-bold' : 'opacity-60')}>
                              Vence {p.daysToExpiry}d
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-bold leading-snug line-clamp-1">{p.name}</p>
                            <p className={cn('text-xs mt-0.5 truncate', isDark ? 'text-cyan-300/90' : 'text-cyan-700')}>
                              {p.activeIngredient}
                            </p>
                            <p className="text-[10px] opacity-60 font-mono mt-0.5 truncate">{p.lot} · {p.lab}</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-white/10">
                          <div>
                            <span className="text-base font-extrabold tabular-nums">{formatCLP(p.price)}</span>
                            <span className={cn('ml-2 text-[11px] font-mono tabular-nums', p.stock <= p.minStock ? 'text-amber-600 dark:text-amber-400 font-bold' : 'opacity-60')}>
                              ({p.stock} u.)
                            </span>
                          </div>
                          <span className="w-7 h-7 rounded-lg bg-cyan-700 text-white flex items-center justify-center shrink-0">
                            <Plus size={15} />
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dispensation Cart */}
            <div className={cn('lg:col-span-4 rounded-2xl border p-5 space-y-4', cardSurface)}>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <ShoppingCart size={16} className="text-cyan-600 dark:text-cyan-400" />
                Mostrador actual
              </h3>

              {cartHasRestricted && (
                <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
                  <ShieldAlert size={15} className="shrink-0 mt-0.5" />
                  <span>
                    Hay medicamentos con receta en esta venta. Puedes registrarlos en la pestaña <strong>Recetas y Control</strong>.
                  </span>
                </div>
              )}

              {cartDetails.length === 0 ? (
                <p className={cn('text-xs py-8 text-center border border-dashed rounded-xl', isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500')}>
                  Selecciona un medicamento para simular la venta con descuento automático por lote.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-white/10">
                  {cartDetails.map(({ product, qty, subtotal }) => (
                    <div key={product.id} className="py-2.5 flex items-center justify-between gap-2.5 text-xs">
                      <div className="w-10 h-10 rounded-lg bg-[#f4f4f5] overflow-hidden shrink-0 border border-slate-200/70">
                        {product.imageUrl ? (
                          <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400"><Pill size={15} /></div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold truncate">{product.name}</p>
                        <p className="text-[10px] font-mono opacity-60">{product.lot}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setCart((prev) =>
                              qty <= 1
                                ? prev.filter((i) => i.productId !== product.id)
                                : prev.map((i) => (i.productId === product.id ? { ...i, qty: qty - 1 } : i))
                            )
                          }
                          className={cn('w-6 h-6 rounded-md border flex items-center justify-center cursor-pointer', isDark ? 'border-white/15 hover:bg-white/10' : 'border-slate-200 hover:bg-slate-100')}
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-5 text-center font-mono font-bold tabular-nums">{qty}</span>
                        <button
                          type="button"
                          onClick={() => addToCart(product)}
                          className={cn('w-6 h-6 rounded-md border flex items-center justify-center cursor-pointer', isDark ? 'border-white/15 hover:bg-white/10' : 'border-slate-200 hover:bg-slate-100')}
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      <span className="font-mono font-bold tabular-nums w-16 text-right">{formatCLP(subtotal)}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex justify-between text-base font-extrabold tabular-nums">
                <span>Total</span>
                <span className="text-cyan-700 dark:text-cyan-400">{formatCLP(cartTotal)}</span>
              </div>

              <button
                type="button"
                disabled={cartDetails.length === 0}
                onClick={handleCompleteSale}
                className="w-full py-3 rounded-xl bg-cyan-700 text-white text-sm font-bold hover:bg-cyan-600 transition-colors disabled:opacity-45 cursor-pointer"
              >
                Confirmar dispensación
              </button>
            </div>
          </motion.div>
        )}

        {/* SUB-TAB 2: INVENTORY & LOTS */}
        {subTab === 'inventory' && (
          <motion.div
            key="pharm-inv"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            <div className={cn('rounded-2xl border p-3.5 flex flex-wrap items-center gap-2', cardSurface)}>
              {([
                { id: 'all', label: `Todos (${products.length})` },
                { id: 'expiring', label: `Por vencer (${expiringSoon.length})` },
                { id: 'retenida', label: 'Receta retenida' },
                { id: 'low', label: `Stock bajo (${lowStock.length})` },
              ] as const).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterMode(f.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors',
                    filterMode === f.id
                      ? 'bg-cyan-700 text-white'
                      : isDark
                        ? 'text-slate-300 hover:bg-white/5'
                        : 'text-slate-600 hover:bg-slate-100'
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className={cn('rounded-2xl border overflow-x-auto', cardSurface)}>
              <table className="w-full min-w-[700px] text-left text-xs">
                <thead>
                  <tr className={cn('border-b font-bold', isDark ? 'border-white/10 text-slate-300' : 'border-slate-200 text-slate-600')}>
                    <th className="py-3.5 px-4">Fármaco / Principio activo</th>
                    <th className="py-3.5 px-3">Condición</th>
                    <th className="py-3.5 px-3">Lote / Venc.</th>
                    <th className="py-3.5 px-3">Stock</th>
                    <th className="py-3.5 px-3 text-right">Precio</th>
                    <th className="py-3.5 px-4 text-right">Margen</th>
                  </tr>
                </thead>
                <tbody className={cn('divide-y', isDark ? 'divide-white/[0.06]' : 'divide-slate-100')}>
                  {filteredProducts.map((p) => {
                    const rx = RX_META[p.rxLevel];
                    const margin = Math.round(((p.price - p.cost) / p.price) * 100);
                    return (
                      <tr key={p.id}>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-lg bg-[#f4f4f5] overflow-hidden shrink-0 border border-slate-200/70">
                              {p.imageUrl ? (
                                <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-400"><Pill size={16} /></div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-sm truncate">{p.name}</p>
                              <p className="text-[11px] opacity-65 truncate">{p.activeIngredient} · {p.lab}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className={cn('px-2 py-0.5 rounded-md border text-[10px] font-bold', rx.className)}>
                            {rx.label}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono">
                          <p>{p.lot}</p>
                          <p className={cn('text-[10px]', p.daysToExpiry <= 30 ? 'text-amber-600 dark:text-amber-400 font-bold' : 'opacity-60')}>
                            {p.daysToExpiry} días
                          </p>
                        </td>
                        <td className={cn('py-3 px-3 font-mono font-bold tabular-nums', p.stock <= p.minStock ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400')}>
                          {p.stock} u.
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold tabular-nums">{formatCLP(p.price)}</td>
                        <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-cyan-700 dark:text-cyan-400">{margin}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* SUB-TAB 3: PRESCRIPTION BOOK */}
        {subTab === 'rx' && (
          <motion.div
            key="pharm-rx"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            <form onSubmit={handleRegisterRx} className={cn('lg:col-span-5 rounded-2xl border p-5 space-y-4', cardSurface)}>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <ClipboardCheck size={16} className="text-cyan-600 dark:text-cyan-400" />
                Registrar receta médica
              </h3>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold opacity-75 block mb-1">Medicamento controlado</label>
                  <select
                    value={selectedRxDrugId}
                    onChange={(e) => setSelectedRxDrugId(e.target.value)}
                    className={cn('w-full px-3 py-2.5 rounded-xl border', isDark ? 'bg-[#0b1120] border-white/15 text-white' : 'bg-slate-50 border-slate-200')}
                  >
                    {products
                      .filter((p) => p.rxLevel !== 'libre')
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.stock} u.)
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold opacity-75 block mb-1">Nombre del paciente</label>
                  <input
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="Ej. María González"
                    className={cn('w-full px-3 py-2 rounded-xl border', isDark ? 'bg-black/25 border-white/10 text-white' : 'bg-slate-50 border-slate-200')}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="font-semibold opacity-75 block mb-1">RUT paciente</label>
                    <input
                      type="text"
                      value={patientRut}
                      onChange={(e) => setPatientRut(e.target.value)}
                      placeholder="12.345.678-9"
                      className={cn('w-full px-3 py-2 rounded-xl border font-mono', isDark ? 'bg-black/25 border-white/10 text-white' : 'bg-slate-50 border-slate-200')}
                    />
                  </div>
                  <div>
                    <label className="font-semibold opacity-75 block mb-1">Registro médico</label>
                    <input
                      type="text"
                      value={doctorReg}
                      onChange={(e) => setDoctorReg(e.target.value)}
                      placeholder="RM-52190"
                      className={cn('w-full px-3 py-2 rounded-xl border font-mono', isDark ? 'bg-black/25 border-white/10 text-white' : 'bg-slate-50 border-slate-200')}
                    />
                  </div>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-cyan-700 text-white text-xs font-bold hover:bg-cyan-600 cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Check size={15} />
                Validar y descontar stock
              </button>
            </form>

            <div className={cn('lg:col-span-7 rounded-2xl border overflow-x-auto', cardSurface)}>
              <div className="px-4 py-3 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
                <h3 className="text-sm font-bold">Libro de control DEMO</h3>
                <span className="text-xs opacity-60 tabular-nums">{rxRecords.length} registros</span>
              </div>
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead>
                  <tr className={cn('border-b font-bold', isDark ? 'border-white/10 text-slate-300' : 'border-slate-200 text-slate-600')}>
                    <th className="py-3 px-4">Hora</th>
                    <th className="py-3 px-3">Paciente</th>
                    <th className="py-3 px-3">Medicamento</th>
                    <th className="py-3 px-4">Médico</th>
                  </tr>
                </thead>
                <tbody className={cn('divide-y', isDark ? 'divide-white/[0.06]' : 'divide-slate-100')}>
                  {rxRecords.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4 font-mono opacity-70 whitespace-nowrap">{r.date}</td>
                      <td className="py-3 px-3">
                        <p className="font-bold">{r.patientName}</p>
                        <p className="text-[10px] font-mono opacity-60">{r.patientRut}</p>
                      </td>
                      <td className="py-3 px-3 font-medium">{r.productName}</td>
                      <td className="py-3 px-4 font-mono opacity-75">{r.doctorReg}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* SUB-TAB 4: EXPIRY ALERTS */}
        {subTab === 'alerts' && (
          <motion.div
            key="pharm-alerts"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-5"
          >
            <div className={cn('rounded-2xl border p-5 space-y-3', cardSurface)}>
              <h3 className="text-sm font-bold flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <Calendar size={16} />
                Próximos vencimientos (≤ 60 días)
              </h3>
              <div className={cn('divide-y', isDark ? 'divide-white/[0.07]' : 'divide-slate-100')}>
                {expiringSoon.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#f4f4f5] overflow-hidden shrink-0 border border-slate-200/70">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400"><Pill size={14} /></div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold truncate">{p.name}</p>
                        <p className="font-mono text-[11px] opacity-60">{p.lot} · {p.stock} u.</p>
                      </div>
                    </div>
                    <span className={cn('font-mono font-bold tabular-nums shrink-0', p.daysToExpiry <= 30 ? 'text-red-500' : 'text-amber-600 dark:text-amber-400')}>
                      {p.daysToExpiry} días
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className={cn('rounded-2xl border p-5 space-y-3', cardSurface)}>
              <h3 className="text-sm font-bold flex items-center gap-2 text-red-600 dark:text-red-400">
                <AlertTriangle size={16} />
                Stock crítico para pedido
              </h3>
              <div className={cn('divide-y', isDark ? 'divide-white/[0.07]' : 'divide-slate-100')}>
                {lowStock.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#f4f4f5] overflow-hidden shrink-0 border border-slate-200/70">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400"><Pill size={14} /></div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold truncate">{p.name}</p>
                        <p className="text-[11px] opacity-60">{p.lab} · Mínimo {p.minStock} u.</p>
                      </div>
                    </div>
                    <span className="font-mono font-bold tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
                      {p.stock} u.
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
