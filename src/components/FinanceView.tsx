import React, { useState, useMemo, lazy, Suspense } from 'react';
import { motion } from 'motion/react';
import { hasRole } from '../lib/permissions';
import { cn } from '../lib/utils';
import { Wallet, Landmark, TrendingUp, TrendingDown, HandCoins, AlertCircle, Plus, Users, Download, Percent, BarChart3, PieChartIcon, CircleDollarSign, BookOpen, FileSpreadsheet } from 'lucide-react';
import { Sale, StoreSettings, CashSession, CashTransaction, UserProfile, Product, OperatingExpense, Category, Customer, Order } from '../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend, ComposedChart } from 'recharts';
import { PaginationWrapper } from './PaginationWrapper';
import { SubscriptionPaywall } from './SubscriptionPaywall';
import { EmptyState } from './EmptyState';
import { computeSyncedFinanceMetrics, FinanceDataSourceMode, DailyChartPoint } from '../lib/financeSync';
const CustomersView = lazy(() => import('./CustomersView').then(m => ({ default: m.CustomersView })));
const ManagerCashCloseSheet = lazy(() => import('./ManagerCashCloseSheet').then(m => ({ default: m.ManagerCashCloseSheet })));

interface FinanceViewProps {
  isDark: boolean;
  sales: Sale[];
  products: Product[];
  categories: Category[];
  storeSettings: StoreSettings;
  cashSessions: CashSession[];
  cashTransactions: CashTransaction[];
  operatingExpenses: OperatingExpense[];
  currentUserProfile: UserProfile | null;
  formatPrice: (p: number) => string;
  updateStoreSettings: (settings: Partial<StoreSettings>) => void;
  addCashSession: (s: CashSession) => void;
  updateCashSession: (s: CashSession) => void;
  addCashTransaction: (t: CashTransaction) => void;
  updateCashTransaction?: (t: CashTransaction) => void;
  deleteCashTransaction?: (id: string) => void;
  addOperatingExpense: (o: OperatingExpense) => void;
  deleteOperatingExpense: (id: string) => void;
  plans?: any[];
  currentTenant?: any;
  updateTenant?: (id: string, updates: any) => void;
  isAdmin?: boolean;
  customers: Customer[];
  onAddCustomer: (c: Customer) => void;
  onUpdateCustomer: (c: Customer) => void;
  onDeleteCustomer: (id: string) => void;
  orders: Order[];
}

export function FinanceView({
  isDark,
  sales,
  products,
  categories,
  storeSettings,
  cashSessions,
  cashTransactions,
  operatingExpenses,
  currentUserProfile,
  formatPrice,
  updateStoreSettings,
  addCashSession,
  updateCashSession,
  addCashTransaction,
  updateCashTransaction,
  deleteCashTransaction,
  addOperatingExpense,
  deleteOperatingExpense,
  plans = [],
  currentTenant,
  updateTenant,
  isAdmin = false,
  customers,
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  orders
}: FinanceViewProps) {
  const [activeTab, setActiveTab] = useState<'kpis' | 'cash_drawer' | 'manager_excel' | 'reports' | 'tips' | 'cogs' | 'opex' | 'analytics' | 'customers'>('manager_excel');
  const [excelTargetSessionId, setExcelTargetSessionId] = useState<string | null>(null);
  const [metricsSourceMode, setMetricsSourceMode] = useState<FinanceDataSourceMode>('synced');
  const [closeSessionError, setCloseSessionError] = useState<string | null>(null);

  const isSuperAdmin = hasRole(currentUserProfile, 'superadmin');
  const taxPercentage = storeSettings.taxPercentage || 0;

  // Motor financiero sincronizado: combina Planillas Excel del Encargado + Ventas POS por día local
  const syncedMetrics = useMemo(
    () => computeSyncedFinanceMetrics(sales, cashSessions, taxPercentage, metricsSourceMode),
    [sales, cashSessions, taxPercentage, metricsSourceMode]
  );

  // Proyecciones sincronizadas (Excel + POS según modo seleccionado)
  const projections = syncedMetrics.projections;

  // Provide sorted sales (memoized)
  const sortedSales = useMemo(() => {
    return [...sales].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [sales]);

  const exportFiscalSummary = () => {
    // Generate CSV data from sales
    const header = "Fecha,Documento,RUT_Cliente,Razon_Social,Folio/Ticket,Usuario,Metodo,Neto(Local),IVA(Retenido),Total(Bruto)\n";
    const rows = sortedSales.map(s => {
      const docType = s.documentType || 'boleta';
      const custTax = s.customerData?.taxId || '';
      const custName = (s.customerData?.name || '').replace(/,/g, ' ');
      return `${new Date(s.date).toLocaleString()},${docType},${custTax},${custName},#${s.ticketNumber},${s.userName || 'Desconocido'},${s.paymentMethod},${s.netAmount},${s.taxAmount},${s.totalAmount}`;
    }).join("\n");
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Libro_Ventas_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Active session
  const currentSession = cashSessions.find(s => s.status === 'open');

  const currentPlan = plans?.find(p => p.id === currentTenant?.planId) || plans?.[0] || {
    hasCashControl: false,
    hasOpexAndCashflow: false,
    hasProAnalytics: false,
    hasElectronicBilling: false
  };

  // KPI Calculations (sincronizados con Planillas Excel + POS)
  const totalBruto = syncedMetrics.totalBruto;
  const totalIVA = syncedMetrics.totalIVA;
  const totalNeto = syncedMetrics.totalNeto;

  // Monitoreo de Hoy (sincronizado con Planilla Excel si existe para hoy)
  const todayLiveTotal = syncedMetrics.today.totalBruto;
  const todayLiveSalesCount = syncedMetrics.today.salesCount;
  const todayLiveSalesByMethod = syncedMetrics.today.breakdownByMethod;

  // Tips Calculations (sincronizados con Planillas Excel + POS)
  const totalTips = syncedMetrics.tips.totalTips;
  const totalTipsEfectivo = syncedMetrics.tips.totalTipsEfectivo;
  const totalTipsTarjeta = syncedMetrics.tips.totalTipsTarjeta;

  // Breakdown of sales by payment method (Libro de Ventas fiscal)
  const paymentMethodsBreakdown = useMemo(() => {
    const methods = storeSettings?.paymentMethods && storeSettings.paymentMethods.length > 0
      ? storeSettings.paymentMethods
      : ['Efectivo', 'Tarjeta', 'Para Llevar', 'Transferencia'];

    const results: Record<string, { total: number; count: number }> = {};
    
    // Initialize
    methods.forEach(m => {
      results[m] = { total: 0, count: 0 };
    });

    // Accumulate
    sales.forEach(sale => {
      const method = sale.paymentMethod || 'Efectivo';
      if (!results[method]) {
        results[method] = { total: 0, count: 0 };
      }
      results[method].total += sale.totalAmount || 0;
      results[method].count += 1;
    });

    return Object.entries(results).map(([method, data]) => ({
      method,
      total: data.total,
      count: data.count
    }));
  }, [sales, storeSettings?.paymentMethods]);

  // Gráfico de Tendencia de Ingresos Brutos (Últimos 14 días sincronizados)
  const chartData = syncedMetrics.chart14Days;

  // Cash Drawer Handlers
  const handleOpenDrawer = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentUserProfile) return;
    const formData = new FormData(e.currentTarget);
    const amount = Number(formData.get('amount'));
    
    addCashSession({
      id: `session_${Date.now()}`,
      openedAt: new Date().toISOString(),
      openedBy: currentUserProfile.id,
      openedByName: currentUserProfile.email,
      openingAmount: amount,
      status: 'open'
    });
    e.currentTarget.reset();
  };

  const handleWithdrawal = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentUserProfile || !currentSession) return;
    const formData = new FormData(e.currentTarget);
    const amount = Number(formData.get('amount'));
    const reason = formData.get('reason') as string;

    addCashTransaction({
      id: `tx_${Date.now()}`,
      sessionId: currentSession.id,
      type: 'expense',
      amount,
      reason,
      date: new Date().toISOString(),
      userId: currentUserProfile.id,
      userName: currentUserProfile.email
    });
    e.currentTarget.reset();
  };

  const handleCloseDrawer = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentUserProfile || !currentSession) return;
    setCloseSessionError(null);

    // Validar si existen pedidos abiertos/sin cobrar
    const openOrders = orders ? orders.filter(o => o.status !== 'paid') : [];
    if (openOrders.length > 0) {
      setCloseSessionError(`No se puede cerrar la caja. Aún existen ${openOrders.length} pedido(s) abierto(s) o pendiente(s) de cobro (en mesas o mostrador).`);
      return;
    }

    const formData = new FormData(e.currentTarget);
    const countedCash = Number(formData.get('countedCash'));

    // Calcular ventas en efectivo durante la sesión
    const sessionSales = sales.filter(s => s.date >= currentSession.openedAt && s.paymentMethod === 'Efectivo');
    const reportedSalesCash = sessionSales.reduce((sum, s) => sum + s.totalAmount, 0);

    const sessionIncomes = cashTransactions
      .filter(t => t.sessionId === currentSession.id && t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const sessionExpenses = cashTransactions
      .filter(t => t.sessionId === currentSession.id && t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    const expectedCash = currentSession.openingAmount + reportedSalesCash + sessionIncomes - sessionExpenses;
    const variance = countedCash - expectedCash;

    try {
      await updateCashSession({
        ...currentSession,
        closedAt: new Date().toISOString(),
        closedBy: currentUserProfile.id,
        closedByName: currentUserProfile.email,
        closingAmount: countedCash,
        reportedSalesCash,
        totalExpenses: sessionExpenses,
        variance,
        status: 'closed'
      });
    } catch (err: any) {
      setCloseSessionError(err?.message || 'Error al realizar el cierre de caja.');
    }
  };

  // Paginator for history
  const [sessionPage, setSessionPage] = useState(1);
  const SESSIONS_PER_PAGE = 5;
  const closedSessions = useMemo(() => {
    return cashSessions
      .filter(s => s.status === 'closed')
      .sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime());
  }, [cashSessions]);
  const maxSessionPage = Math.ceil(closedSessions.length / SESSIONS_PER_PAGE) || 1;
  const paginatedSessions = useMemo(() => {
    return closedSessions.slice((sessionPage - 1) * SESSIONS_PER_PAGE, sessionPage * SESSIONS_PER_PAGE);
  }, [closedSessions, sessionPage]);

  return (
    <motion.div 
      key="finances"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className="space-y-6"
    >
      {/* Panel de Monitoreo en Vivo de Hoy (Solo para Administradores) */}
      {(currentUserProfile?.role === 'admin' || currentUserProfile?.role === 'superadmin' || isAdmin) && (
        <div className={cn("p-6 rounded-3xl border relative overflow-hidden", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
          <div className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1 bg-amber-500/15 border border-amber-500/30 text-amber-800 dark:text-amber-300 rounded-full text-[11px] font-bold tracking-wider uppercase">
            <span className="w-1.5 h-1.5 bg-amber-600 dark:bg-amber-400 rounded-full" aria-hidden="true"></span>
            En Vivo (Hoy)
          </div>
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="font-display font-bold text-lg flex items-center gap-2">
                <CircleDollarSign className="text-brand-gold" size={20} />
                Monitoreo en Tiempo Real (Administración)
              </h3>
              <p className={cn("text-xs mt-1", isDark ? "text-slate-300" : "text-slate-600")}>
                Resumen instantáneo de todos los cobros concretados durante el día actual ({new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })}), sin importar si la caja del turno se ha cerrado o sigue abierta.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className={cn("p-4 rounded-2xl border flex flex-col justify-between", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}>
              <span className={cn("text-[10px] font-bold uppercase tracking-widest", isDark ? "text-slate-300" : "text-slate-600")}>Total Recaudado Hoy</span>
              <p className="text-2xl font-bold font-mono tabular-nums text-brand-gold mt-1">
                {formatPrice(todayLiveTotal)}
              </p>
              <span className={cn("text-xs mt-1", isDark ? "text-slate-300" : "text-slate-600")}>
                {syncedMetrics.today.isSyncedWithExcel
                  ? `Sincronizado con Planilla Excel · POS: ${formatPrice(syncedMetrics.today.posTotalBruto)}`
                  : 'Suma total de cobros realizados'}
              </span>
            </div>

            <div className={cn("p-4 rounded-2xl border flex flex-col justify-between", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}>
              <span className={cn("text-[10px] font-bold uppercase tracking-widest", isDark ? "text-slate-300" : "text-slate-600")}>Transacciones Cobradas</span>
              <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
                {todayLiveSalesCount} {todayLiveSalesCount === 1 ? 'Venta' : 'Ventas'}
              </p>
              <span className={cn("text-xs mt-1", isDark ? "text-slate-300" : "text-slate-600")}>Frecuencia de clientes atendidos</span>
            </div>

            <div className={cn("p-4 rounded-2xl border flex flex-col justify-between", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}>
              <span className={cn("text-[10px] font-bold uppercase tracking-widest", isDark ? "text-slate-300" : "text-slate-600")}>Desglose por Métodos de Pago</span>
              <div className="space-y-1 mt-2">
                {Object.keys(todayLiveSalesByMethod).length === 0 ? (
                  <p className={cn("text-xs", isDark ? "text-slate-300" : "text-slate-600")}>Ningún cobro registrado aún</p>
                ) : (
                  Object.entries(todayLiveSalesByMethod).map(([method, amount]) => (
                    <div key={method} className="flex justify-between text-xs gap-2">
                      <span className={cn("truncate", isDark ? "text-slate-300" : "text-slate-600")}>{method}:</span>
                      <span className="font-bold font-mono tabular-nums shrink-0">{formatPrice(amount)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-gray-200 dark:border-white/10 mb-6 pb-3">
        <button 
          onClick={() => setActiveTab('manager_excel')}
          className={cn(
            "px-4 py-2 text-xs md:text-sm font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer",
            activeTab === 'manager_excel' 
              ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20" 
              : "bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
          )}
        >
          <FileSpreadsheet size={16} />
          <span>Cierre de Caja Encargado (Excel)</span>
        </button>
        <button 
          onClick={() => setActiveTab('cash_drawer')}
          className={cn(
            "px-4 py-2 text-xs md:text-sm font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer",
            activeTab === 'cash_drawer' 
              ? "bg-brand-gold text-brand-blue-dark shadow-md" 
              : "hover:bg-black/5 dark:hover:bg-white/5 text-gray-600 dark:text-gray-300"
          )}
        >
          <Wallet size={16} />
          <span>Ajuste de Caja</span>
        </button>
        <button 
          onClick={() => setActiveTab('kpis')}
          className={cn(
            "px-4 py-2 text-xs md:text-sm font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer",
            activeTab === 'kpis' 
              ? "bg-brand-gold text-brand-blue-dark shadow-md" 
              : "hover:bg-black/5 dark:hover:bg-white/5 text-gray-600 dark:text-gray-300"
          )}
        >
          <TrendingUp size={16} />
          <span>Métricas y Configuración</span>
        </button>
        <button 
          onClick={() => setActiveTab('reports')}
          className={cn(
            "px-4 py-2 text-xs md:text-sm font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer",
            activeTab === 'reports' 
              ? "bg-brand-gold text-brand-blue-dark shadow-md" 
              : "hover:bg-black/5 dark:hover:bg-white/5 text-gray-600 dark:text-gray-300"
          )}
        >
          <Landmark size={16} />
          <span>Reportes y Auditoría</span>
        </button>
        <button 
          onClick={() => setActiveTab('tips')}
          className={cn(
            "px-4 py-2 text-xs md:text-sm font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer",
            activeTab === 'tips' 
              ? "bg-brand-gold text-brand-blue-dark shadow-md" 
              : "hover:bg-black/5 dark:hover:bg-white/5 text-gray-600 dark:text-gray-300"
          )}
        >
          <HandCoins size={16} />
          <span>Propinas (Tips)</span>
        </button>
        <button 
          onClick={() => setActiveTab('cogs')}
          className={cn(
            "px-4 py-2 text-xs md:text-sm font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer",
            activeTab === 'cogs' 
              ? "bg-brand-gold text-brand-blue-dark shadow-md" 
              : "hover:bg-black/5 dark:hover:bg-white/5 text-gray-600 dark:text-gray-300"
          )}
        >
          <Percent size={16} />
          <span>COGS & Rentabilidad</span>
        </button>
        <button 
          onClick={() => setActiveTab('opex')}
          className={cn(
            "px-4 py-2 text-xs md:text-sm font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer",
            activeTab === 'opex' 
              ? "bg-brand-gold text-brand-blue-dark shadow-md" 
              : "hover:bg-black/5 dark:hover:bg-white/5 text-gray-600 dark:text-gray-300"
          )}
        >
          <TrendingDown size={16} />
          <span>OPEX & Flujo Neto</span>
        </button>
        <button 
          onClick={() => setActiveTab('analytics')}
          className={cn(
            "px-4 py-2 text-xs md:text-sm font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer",
            activeTab === 'analytics' 
              ? "bg-brand-gold text-brand-blue-dark shadow-md" 
              : "hover:bg-black/5 dark:hover:bg-white/5 text-gray-600 dark:text-gray-300"
          )}
        >
          <PieChartIcon size={16} />
          <span>Analítica Pro</span>
        </button>
        <button
          onClick={() => setActiveTab('customers')}
          className={cn(
            "px-4 py-2 text-xs md:text-sm font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer",
            activeTab === 'customers' 
              ? "bg-brand-gold text-brand-blue-dark shadow-md" 
              : "hover:bg-black/5 dark:hover:bg-white/5 text-gray-600 dark:text-gray-300"
          )}
        >
          <BookOpen size={16} />
          <span>Cartera de Clientes</span>
        </button>
      </div>

      {activeTab === 'customers' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Suspense fallback={<div className="p-12 text-center text-sm opacity-70">Cargando cartera de clientes...</div>}>
            <CustomersView 
              customers={customers}
              isDark={isDark}
              onAddCustomer={onAddCustomer}
              onUpdateCustomer={onUpdateCustomer}
              onDeleteCustomer={onDeleteCustomer}
              onAddCashTransaction={addCashTransaction}
            />
          </Suspense>
        </motion.div>
      )}

      {activeTab === 'manager_excel' && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Suspense fallback={<div className="p-12 text-center text-sm opacity-70">Cargando planilla de cierre...</div>}>
            <ManagerCashCloseSheet
              isDark={isDark}
              currentUserProfile={currentUserProfile}
              cashSessions={cashSessions}
              cashTransactions={cashTransactions}
              sales={sales}
              orders={orders}
              storeSettings={storeSettings}
              formatPrice={formatPrice}
              updateStoreSettings={updateStoreSettings}
              addCashSession={addCashSession}
              updateCashSession={updateCashSession}
              addCashTransaction={addCashTransaction}
              updateCashTransaction={updateCashTransaction}
              deleteCashTransaction={deleteCashTransaction}
              initialSessionId={excelTargetSessionId}
            />
          </Suspense>
        </motion.div>
      )}

      {activeTab === 'cash_drawer' && (
        !currentPlan.hasCashControl ? (
          <SubscriptionPaywall 
            isDark={isDark}
            featureName="Control de Arqueo y Turnos"
            featureDescription="Gestione aperturas y cierres de caja ciegos, registre egresos de turno y audite descuadraraturas de efectivo en tiempo real para evitar pérdida de dinero o robos hormiga."
            requiredPlan="Pro"
            currentTenant={currentTenant}
            plans={plans}
            onUpdateTenant={updateTenant!}
            isAdmin={isAdmin}
          />
        ) : (
        <div className="space-y-6">
          {!currentSession ? (
            <div className={cn("p-8 rounded-3xl border flex flex-col items-center text-center", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
              <div className="w-16 h-16 rounded-full bg-brand-gold/20 flex items-center justify-center text-brand-gold mb-4">
                <HandCoins size={32} />
              </div>
              <h3 className="font-display font-bold text-2xl mb-2">Apertura de Caja</h3>
              <p className={cn("text-sm mb-6 max-w-md", isDark ? "text-slate-300" : "text-slate-600")}>Ingresa el monto inicial o fondo fijo disponible en caja antes de comenzar a operar.</p>
              
              <form onSubmit={handleOpenDrawer} className="w-full max-w-sm space-y-4">
                <div>
                  <label className={cn("block text-sm font-bold mb-1", isDark ? "text-slate-200" : "text-slate-700")}>Monto de Apertura</label>
                  <input 
                    name="amount"
                    type="number"
                    step="any"
                    required
                    min={0}
                    className={cn("w-full px-4 py-3 text-lg font-bold rounded-xl border focus:outline-none focus:border-brand-gold", isDark ? "bg-black/30 border-white/10 text-white" : "bg-gray-50 border-gray-200 text-gray-900")}
                    placeholder="0.00"
                  />
                </div>
                <button type="submit" className="w-full py-3 bg-brand-gold text-brand-blue-dark font-bold rounded-xl hover:scale-[1.02] active:scale-95 transition-all">
                  Abrir Turno
                </button>
              </form>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Egresos de Turno */}
              <div className={cn("p-6 rounded-3xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <div className="flex items-center gap-3 mb-6">
                  <HandCoins className="text-red-700 dark:text-red-400" />
                  <h3 className="font-display font-bold text-lg">Egresos de Turno (Retiros)</h3>
                </div>
                
                <form onSubmit={handleWithdrawal} className="space-y-4 mb-8">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className={cn("block text-xs font-bold mb-1", isDark ? "text-slate-200" : "text-slate-700")}>Monto a retirar</label>
                      <input 
                        name="amount"
                        type="number"
                        step="any"
                        required
                        min={0.01}
                        className={cn("w-full px-3 py-2 text-sm font-bold rounded-lg border focus:outline-none", isDark ? "bg-black/30 border-white/10 text-white" : "bg-gray-50 border-gray-200 text-gray-900")}
                        placeholder="0.00"
                      />
                    </div>
                    <div>
                      <label className={cn("block text-xs font-bold mb-1", isDark ? "text-slate-200" : "text-slate-700")}>Motivo (Hielo, Insumo)</label>
                      <input 
                        name="reason"
                        type="text"
                        required
                        className={cn("w-full px-3 py-2 text-sm font-bold rounded-lg border focus:outline-none", isDark ? "bg-black/30 border-white/10 text-white" : "bg-gray-50 border-gray-200 text-gray-900")}
                        placeholder="Ej: Compra de Hielo"
                      />
                    </div>
                  </div>
                  <button type="submit" className="w-full py-2 bg-red-100 dark:bg-red-500/15 text-red-700 dark:text-red-300 font-bold rounded-lg hover:bg-red-200 dark:hover:bg-red-500/25 transition-all text-sm">
                    Registrar Egreso
                  </button>
                </form>

                <div className="space-y-2">
                  <h4 className={cn("text-xs font-bold uppercase tracking-widest mb-2", isDark ? "text-slate-300" : "text-slate-600")}>Retiros Recientes</h4>
                  {cashTransactions.filter(t => t.sessionId === currentSession.id && t.type === 'expense').length === 0 ? (
                    <p className={cn("text-sm text-center py-4", isDark ? "text-slate-300" : "text-slate-600")}>No hay egresos registrados</p>
                  ) : (
                    cashTransactions.filter(t => t.sessionId === currentSession.id && t.type === 'expense').map(tx => (
                      <div key={tx.id} className={cn("p-3 rounded-lg border flex justify-between items-center", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}>
                        <div>
                          <p className="text-sm font-bold">{tx.reason}</p>
                          <p className={cn("text-xs", isDark ? "text-slate-300" : "text-slate-600")}>{new Date(tx.date).toLocaleTimeString()} - {tx.userName}</p>
                        </div>
                        <p className="text-sm font-bold text-red-700 dark:text-red-400">-{formatPrice(tx.amount)}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Cierre de Caja */}
              <div className={cn("p-6 rounded-3xl border flex flex-col", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <div className="flex items-center gap-3 mb-6">
                  <AlertCircle className="text-brand-gold" />
                  <h3 className="font-display font-bold text-lg">Cierre de Caja (X/Z Report)</h3>
                </div>
                
                {closeSessionError && (
                  <div className="mb-4 p-3.5 bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-300 rounded-xl text-sm font-bold flex items-center gap-2">
                    <AlertCircle size={16} />
                    <span>{closeSessionError}</span>
                  </div>
                )}

                <div className="flex-1">
                  <div className={cn("space-y-3 mb-6 text-sm", isDark ? "text-slate-200" : "text-slate-700")}>
                    <div className="flex justify-between">
                      <span>Fondo Inicial:</span>
                      <span className="font-mono font-bold">{formatPrice(currentSession.openingAmount)}</span>
                    </div>
                    <div className="flex justify-between text-brand-gold font-semibold">
                      <span>Ventas en Efectivo (POS):</span>
                      <span className="font-mono">
                        +{formatPrice(sales.filter(s => s.date >= currentSession.openedAt && s.paymentMethod === 'Efectivo').reduce((sum, s) => sum + s.totalAmount, 0))}
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                      <span>Ingresos / Abonos Efectivo:</span>
                      <span className="font-mono">
                        +{formatPrice(cashTransactions.filter(t => t.sessionId === currentSession.id && t.type === 'income' && (!t.paymentMethod || t.paymentMethod === 'Efectivo')).reduce((sum, t) => sum + t.amount, 0))}
                      </span>
                    </div>
                    <div className="flex justify-between text-red-700 dark:text-red-400 font-semibold">
                      <span>Total Egresos:</span>
                      <span className="font-mono">
                        -{formatPrice(cashTransactions.filter(t => t.sessionId === currentSession.id && t.type === 'expense').reduce((sum, t) => sum + t.amount, 0))}
                      </span>
                    </div>
                    <div className="flex justify-between font-bold text-base pt-2 border-t border-gray-200 dark:border-white/10">
                      <span>Efectivo Esperado:</span>
                      <span className="font-mono">
                        {formatPrice(
                          currentSession.openingAmount + 
                          sales.filter(s => s.date >= currentSession.openedAt && s.paymentMethod === 'Efectivo').reduce((sum, s) => sum + s.totalAmount, 0) +
                          cashTransactions.filter(t => t.sessionId === currentSession.id && t.type === 'income' && (!t.paymentMethod || t.paymentMethod === 'Efectivo')).reduce((sum, t) => sum + t.amount, 0) - 
                          cashTransactions.filter(t => t.sessionId === currentSession.id && t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)
                        )}
                      </span>
                    </div>
                  </div>

                  <form onSubmit={handleCloseDrawer} className="space-y-4">
                    <div>
                      <label className={cn("block text-sm font-bold mb-1", isDark ? "text-slate-200" : "text-slate-700")}>Efectivo Físico Contado</label>
                      <input 
                        name="countedCash"
                        type="number"
                        step="any"
                        required
                        className={cn("w-full px-4 py-3 text-lg font-bold rounded-xl border focus:outline-none focus:border-brand-gold", isDark ? "bg-black/30 border-white/10 text-white" : "bg-gray-50 border-gray-200 text-gray-900")}
                        placeholder="0.00"
                      />
                    </div>
                    <button type="submit" className="w-full py-3 bg-brand-gold text-brand-blue-dark font-bold rounded-xl hover:scale-[1.02] active:scale-95 transition-all">
                      Cerrar Turno y Calcular
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* Ingresos y Abonos de Convenios / Otros */}
          {(() => {
            const incomeTxs = cashTransactions
              .filter(t => t.type === 'income')
              .slice()
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
            const totalIncomes = incomeTxs.reduce((s, t) => s + t.amount, 0);
            return (
              <div className={cn("p-6 rounded-3xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h3 className="font-display font-bold text-lg">Ingresos por Abonos y Convenios</h3>
                    <p className={cn("text-xs", isDark ? "text-slate-400" : "text-slate-600")}>
                      Liquidaciones y pagos parciales registrados desde Empresas en Convenio o caja.
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <span className={cn("text-xs block", isDark ? "text-slate-400" : "text-slate-500")}>Total Recaudado</span>
                    <strong className="text-lg text-emerald-600 dark:text-emerald-400">+{formatPrice(totalIncomes)}</strong>
                  </div>
                </div>
                {incomeTxs.length === 0 ? (
                  <p className={cn("text-sm text-center py-4", isDark ? "text-slate-400" : "text-slate-500")}>
                    No hay abonos ni ingresos adicionales registrados aún.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
                    {incomeTxs.slice(0, 20).map(tx => (
                      <div key={tx.id} className={cn("p-3 rounded-xl border flex justify-between items-center gap-3", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}>
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">{tx.reason}</p>
                          <p className={cn("text-xs", isDark ? "text-slate-400" : "text-slate-600")}>
                            {new Date(tx.date).toLocaleString('es-CL')} · {tx.paymentMethod || 'Efectivo'} · {tx.userName || 'Sistema'}
                          </p>
                        </div>
                        <p className="text-sm font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                          +{formatPrice(tx.amount)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Historial de Turnos */}
          <div className={cn("p-6 rounded-3xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
            <h3 className="font-display font-bold text-lg mb-4">Historial de Turnos</h3>
            {/* Mobile cards */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {paginatedSessions.map((session) => {
                const hasSheet = Boolean(session.managerCloseSheet);
                const canManageSheets = Boolean(
                  currentUserProfile && (
                    hasRole(currentUserProfile, 'superadmin') ||
                    hasRole(currentUserProfile, 'admin') ||
                    hasRole(currentUserProfile, 'editor') ||
                    (currentUserProfile.role as string) === 'manager' ||
                    ((currentUserProfile.roles as string[]) || []).includes('manager')
                  )
                );
                return (
                  <div
                    key={session.id}
                    className={cn(
                      "p-4 rounded-2xl border space-y-3",
                      isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm tabular-nums">{new Date(session.openedAt).toLocaleDateString()}</p>
                        <p className={cn("text-xs truncate", isDark ? "text-slate-400" : "text-slate-600")}>{session.openedByName}</p>
                      </div>
                      {session.variance !== undefined && (
                        <span className={cn(
                          "font-mono tabular-nums text-sm font-bold shrink-0",
                          session.variance > 0 ? "text-emerald-700 dark:text-emerald-400" : session.variance < 0 ? "text-red-700 dark:text-red-400" : (isDark ? "text-slate-300" : "text-slate-600")
                        )}>
                          {session.variance > 0 ? '+' : ''}{formatPrice(session.variance)}
                        </span>
                      )}
                    </div>
                    <div className={cn("grid grid-cols-2 gap-x-3 gap-y-2 pt-2.5 border-t text-xs", isDark ? "border-white/10" : "border-slate-200")}>
                      <div>
                        <p className={cn("text-[11px]", isDark ? "text-slate-400" : "text-slate-500")}>Apertura</p>
                        <p className="font-mono tabular-nums font-semibold">{formatPrice(session.openingAmount)}</p>
                      </div>
                      <div className="text-right">
                        <p className={cn("text-[11px]", isDark ? "text-slate-400" : "text-slate-500")}>Cierre</p>
                        <p className="font-mono tabular-nums font-semibold">{session.closingAmount !== undefined ? formatPrice(session.closingAmount) : '—'}</p>
                      </div>
                      <div>
                        <p className={cn("text-[11px]", isDark ? "text-slate-400" : "text-slate-500")}>Ventas Efec.</p>
                        <p className="font-mono tabular-nums font-semibold text-amber-800 dark:text-brand-gold">+{formatPrice(session.reportedSalesCash || 0)}</p>
                      </div>
                      <div className="text-right">
                        <p className={cn("text-[11px]", isDark ? "text-slate-400" : "text-slate-500")}>Egresos</p>
                        <p className="font-mono tabular-nums font-semibold text-red-700 dark:text-red-400">-{formatPrice(session.totalExpenses || 0)}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setExcelTargetSessionId(session.id);
                        setActiveTab('manager_excel');
                      }}
                      className={cn(
                        "w-full min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer",
                        !hasSheet && canManageSheets
                          ? "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-600"
                          : isDark
                            ? "bg-white/5 hover:bg-white/10 text-slate-200 border-white/15"
                            : "bg-white hover:bg-slate-100 text-slate-800 border-slate-300"
                      )}
                    >
                      {!hasSheet
                        ? (canManageSheets ? 'Rellenar planilla' : 'Sin planilla')
                        : (canManageSheets ? 'Editar planilla' : 'Ver planilla')}
                    </button>
                  </div>
                );
              })}
              {paginatedSessions.length === 0 && (
                <EmptyState
                  compact
                  isDark={isDark}
                  icon={<FileSpreadsheet size={20} />}
                  title="No hay turnos cerrados todavía"
                  description="Cuando cierres un turno de caja aparecerá aquí junto a su planilla Excel."
                />
              )}
            </div>

            <div className="overflow-auto max-h-[58vh] custom-scrollbar">
              <div className="hidden md:block">
                <table className="w-full text-sm border-collapse">
                  <thead className={cn("sticky top-0 z-10 border-b", isDark ? "bg-slate-900 border-white/10" : "bg-white border-slate-200")}>
                    <tr className="text-left text-xs font-semibold">
                      <th className={cn("py-3 pr-4", isDark ? "text-slate-300" : "text-slate-600")}>Fecha</th>
                      <th className={cn("py-3 pr-4 text-right", isDark ? "text-slate-300" : "text-slate-600")}>Apertura</th>
                      <th className={cn("py-3 pr-4 text-right", isDark ? "text-slate-300" : "text-slate-600")}>Cierre</th>
                      <th className={cn("py-3 pr-4 text-right", isDark ? "text-slate-300" : "text-slate-600")}>Ventas Efec.</th>
                      <th className={cn("py-3 pr-4 text-right", isDark ? "text-slate-300" : "text-slate-600")}>Egresos</th>
                      <th className={cn("py-3 pr-4 text-right", isDark ? "text-slate-300" : "text-slate-600")}>Descuadre</th>
                      <th className={cn("py-3 text-right", isDark ? "text-slate-300" : "text-slate-600")}>Planilla Excel</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-white/5">
                    {paginatedSessions.map((session) => {
                      const hasSheet = Boolean(session.managerCloseSheet);
                      const canManageSheets = Boolean(
                        currentUserProfile && (
                          hasRole(currentUserProfile, 'superadmin') ||
                          hasRole(currentUserProfile, 'admin') ||
                          hasRole(currentUserProfile, 'editor') ||
                          (currentUserProfile.role as string) === 'manager' ||
                          ((currentUserProfile.roles as string[]) || []).includes('manager')
                        )
                      );
                      return (
                      <tr key={session.id} className={cn("transition-colors", isDark ? "hover:bg-white/[0.03]" : "hover:bg-slate-50")}>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <div className="font-semibold tabular-nums">{new Date(session.openedAt).toLocaleDateString()}</div>
                          <div className={cn("text-xs", isDark ? "text-slate-300" : "text-slate-600")}>{session.openedByName}</div>
                        </td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums">{formatPrice(session.openingAmount)}</td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums">{session.closingAmount !== undefined ? formatPrice(session.closingAmount) : '—'}</td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums text-amber-800 dark:text-brand-gold">+{formatPrice(session.reportedSalesCash || 0)}</td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums text-red-700 dark:text-red-400">-{formatPrice(session.totalExpenses || 0)}</td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums">
                          {session.variance !== undefined ? (
                            <span className={session.variance > 0 ? "text-emerald-700 dark:text-emerald-400 font-bold" : session.variance < 0 ? "text-red-700 dark:text-red-400 font-bold" : (isDark ? "text-slate-300" : "text-slate-600")}>
                              {session.variance > 0 ? '+' : ''}{formatPrice(session.variance)}
                            </span>
                          ) : '—'}
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setExcelTargetSessionId(session.id);
                              setActiveTab('manager_excel');
                            }}
                            className={cn(
                              "px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer",
                              !hasSheet && canManageSheets
                                ? "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-600"
                                : isDark
                                  ? "bg-white/5 hover:bg-white/10 text-slate-200 border-white/15"
                                  : "bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-300"
                            )}
                          >
                            {!hasSheet
                              ? (canManageSheets ? 'Rellenar planilla' : 'Sin planilla')
                              : (canManageSheets ? 'Editar planilla' : 'Ver planilla')}
                          </button>
                        </td>
                      </tr>
                      );
                    })}
                    {paginatedSessions.length === 0 && (
                      <tr>
                        <td colSpan={7}>
                          <EmptyState
                            compact
                            isDark={isDark}
                            icon={<FileSpreadsheet size={20} />}
                            title="No hay turnos cerrados todavía"
                            description="Cuando cierres un turno de caja aparecerá aquí junto a su planilla Excel."
                          />
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              
              {maxSessionPage > 1 && (
                <div className="flex justify-between items-center mt-4">
                  <button 
                    onClick={() => setSessionPage(p => Math.max(1, p - 1))}
                    disabled={sessionPage === 1}
                    className={cn("px-3 py-1.5 text-sm font-bold rounded-lg border disabled:opacity-40 transition-colors", isDark ? "bg-white/10 border-white/15 text-white hover:bg-white/20" : "bg-gray-100 border-gray-300 text-gray-800 hover:bg-gray-200")}
                  >
                    Anterior
                  </button>
                  <span className={cn("text-sm font-medium", isDark ? "text-slate-300" : "text-slate-600")}>Página {sessionPage} de {maxSessionPage}</span>
                  <button 
                    onClick={() => setSessionPage(p => Math.min(maxSessionPage, p + 1))}
                    disabled={sessionPage === maxSessionPage}
                    className={cn("px-3 py-1.5 text-sm font-bold rounded-lg border disabled:opacity-40 transition-colors", isDark ? "bg-white/10 border-white/15 text-white hover:bg-white/20" : "bg-gray-100 border-gray-300 text-gray-800 hover:bg-gray-200")}
                  >
                    Siguiente
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
        )
      )}

      {activeTab === 'kpis' && (
        <div className="space-y-6">
          {/* Configuration */}
          {isSuperAdmin && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className={cn("p-6 rounded-3xl border flex items-center justify-between gap-4", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <div>
                  <h3 className="font-display font-bold text-lg">Configuración de Impuestos</h3>
                  <p className={cn("text-sm", isDark ? "text-slate-300" : "text-slate-600")}>El porcentaje definido se aplicará a todas las nuevas ventas.</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold">IVA:</span>
                  <input 
                    type="number" 
                    defaultValue={taxPercentage}
                    onBlur={(e) => updateStoreSettings({ taxPercentage: Number(e.target.value) })}
                    className={cn("w-20 px-3 py-2 text-center font-bold rounded-lg border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                  />
                  <span className="font-bold">%</span>
                </div>
              </div>
              <div className={cn("p-6 rounded-3xl border flex items-center justify-between gap-4", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <div>
                  <h3 className="font-display font-bold text-lg">Formato de Moneda</h3>
                  <p className={cn("text-sm", isDark ? "text-slate-300" : "text-slate-600")}>Cantidad de decimales para mostrar en precios.</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold">Decimales:</span>
                  <select
                    value={storeSettings.currencyDecimals ?? 0}
                    onChange={(e) => updateStoreSettings({ currencyDecimals: Number(e.target.value) })}
                    className={cn("w-20 px-3 py-2 text-center font-bold rounded-lg border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                  >
                    <option value={0}>0</option>
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                  </select>
                </div>
              </div>
              <div className={cn("md:col-span-2 p-6 rounded-3xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                 <h3 className="font-display font-bold text-lg mb-4">Datos Legales para Facturación Electrónica</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   <div>
                     <label className={cn("text-xs font-bold uppercase tracking-widest mb-1 block", isDark ? "text-slate-300" : "text-slate-600")}>RUT / NIT (Identificador Fiscal)</label>
                     <input
                       type="text"
                       defaultValue={storeSettings.taxId || ''}
                       onBlur={(e) => updateStoreSettings({ taxId: e.target.value })}
                       placeholder="Ej: 76.123.456-K"
                       className={cn("w-full px-3 py-2 text-sm font-bold rounded-lg border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                     />
                   </div>
                   <div>
                     <label className={cn("text-xs font-bold uppercase tracking-widest mb-1 block", isDark ? "text-slate-300" : "text-slate-600")}>Razón Social</label>
                     <input
                       type="text"
                       defaultValue={storeSettings.legalName || ''}
                       onBlur={(e) => updateStoreSettings({ legalName: e.target.value })}
                       className={cn("w-full px-3 py-2 text-sm font-bold rounded-lg border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                     />
                   </div>
                   <div>
                     <label className={cn("text-xs font-bold uppercase tracking-widest mb-1 block", isDark ? "text-slate-300" : "text-slate-600")}>Giro Comercial (Actividad Económica)</label>
                     <input
                       type="text"
                       defaultValue={storeSettings.taxActivity || ''}
                       onBlur={(e) => updateStoreSettings({ taxActivity: e.target.value })}
                       className={cn("w-full px-3 py-2 text-sm font-bold rounded-lg border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                     />
                   </div>
                   <div>
                     <label className={cn("text-xs font-bold uppercase tracking-widest mb-1 block", isDark ? "text-slate-300" : "text-slate-600")}>Dirección Matriz</label>
                     <input
                       type="text"
                       defaultValue={storeSettings.legalAddress || ''}
                       onBlur={(e) => updateStoreSettings({ legalAddress: e.target.value })}
                       className={cn("w-full px-3 py-2 text-sm font-bold rounded-lg border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                     />
                   </div>
                 </div>
              </div>
            </div>
          )}

          {/* Barra de sincronización con Planillas Excel */}
          <div className={cn("p-4 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-3", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 text-sm font-bold">
                <FileSpreadsheet size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Sincronización con Planillas de Cierre Excel</span>
              </div>
              <p className={cn("text-xs tabular-nums", isDark ? "text-slate-300" : "text-slate-600")}>
                {syncedMetrics.excelDaysCount} {syncedMetrics.excelDaysCount === 1 ? 'día' : 'días'} con Planilla Excel
                <span className="mx-1.5" aria-hidden="true">·</span>
                {syncedMetrics.posOnlyDaysCount} {syncedMetrics.posOnlyDaysCount === 1 ? 'día' : 'días'} solo POS
                {metricsSourceMode === 'synced' && Math.abs(syncedMetrics.excelAdjustmentDelta) >= 1 && (
                  <>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className={cn("font-mono font-semibold", syncedMetrics.excelAdjustmentDelta >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400")}>
                      Ajuste Excel vs POS: {syncedMetrics.excelAdjustmentDelta > 0 ? '+' : ''}{formatPrice(syncedMetrics.excelAdjustmentDelta)}
                    </span>
                  </>
                )}
              </p>
            </div>

            <div className={cn("flex items-center gap-1 p-1 rounded-xl border self-start lg:self-auto", isDark ? "bg-black/25 border-white/10" : "bg-slate-100 border-slate-200")}>
              <button
                type="button"
                onClick={() => setMetricsSourceMode('synced')}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  metricsSourceMode === 'synced'
                    ? "bg-emerald-600 text-white shadow-sm"
                    : isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                )}
              >
                Sincronizado (Excel + POS)
              </button>
              <button
                type="button"
                onClick={() => setMetricsSourceMode('excel_only')}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  metricsSourceMode === 'excel_only'
                    ? "bg-emerald-600 text-white shadow-sm"
                    : isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                )}
              >
                Solo Planillas Excel
              </button>
              <button
                type="button"
                onClick={() => setMetricsSourceMode('pos_only')}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer",
                  metricsSourceMode === 'pos_only'
                    ? "bg-brand-gold text-brand-blue-dark shadow-sm"
                    : isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                )}
              >
                Solo POS
              </button>
            </div>
          </div>

          {/* Scorecards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className={cn("p-6 rounded-3xl border flex flex-col justify-between h-40", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
              <div className={cn("flex items-center gap-3 mb-2", isDark ? "text-slate-200" : "text-slate-700")}>
                <Wallet size={20} className="text-brand-gold" />
                <span className="font-bold text-sm uppercase tracking-widest">Cartera del Local</span>
              </div>
              <div>
                <p className="text-3xl font-bold font-mono tabular-nums tracking-tighter text-brand-gold mb-1">
                  {formatPrice(totalNeto)}
                </p>
                <p className={cn("text-sm font-bold", isDark ? "text-slate-300" : "text-slate-600")}>Ganancia Neta Real (Sin IVA)</p>
              </div>
            </div>
            
            <div className={cn("p-6 rounded-3xl border flex flex-col justify-between h-40", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
              <div className="flex items-center gap-3 mb-2">
                <Landmark size={20} className="text-blue-700 dark:text-blue-400" />
                <span className="font-bold text-sm uppercase tracking-widest text-blue-700 dark:text-blue-400">Cartera de IVA</span>
              </div>
              <div>
                <p className="text-3xl font-bold font-mono tabular-nums tracking-tighter text-blue-700 dark:text-blue-400 mb-1">
                  {formatPrice(totalIVA)}
                </p>
                <p className={cn("text-sm font-bold", isDark ? "text-slate-300" : "text-slate-600")}>
                  Retención Fiscal Acumulada {taxPercentage > 0 ? `(${taxPercentage}%)` : ''}
                </p>
              </div>
            </div>

            <div className={cn("p-6 rounded-3xl border flex flex-col justify-between h-40", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
              <div className="flex items-center gap-3 mb-2">
                <TrendingUp size={20} className="text-emerald-700 dark:text-emerald-400" />
                <span className="font-bold text-sm uppercase tracking-widest text-emerald-700 dark:text-emerald-400">Ingresos Totales</span>
              </div>
              <div>
                <p className="text-3xl font-bold font-mono tabular-nums tracking-tighter text-emerald-700 dark:text-emerald-400 mb-1">
                  {formatPrice(totalBruto)}
                </p>
                <p className={cn("text-sm font-bold", isDark ? "text-slate-300" : "text-slate-600")}>
                  {metricsSourceMode === 'synced'
                    ? 'Monto Bruto Sincronizado (Excel + POS)'
                    : metricsSourceMode === 'excel_only'
                      ? 'Monto Bruto Declarado en Excel'
                      : 'Monto Bruto Registrado en POS'}
                </p>
              </div>
            </div>
          </div>

          {/* Chart */}
          <div className={cn("p-6 rounded-3xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <div>
                <h3 className={cn("font-bold text-base", isDark ? "text-slate-100" : "text-slate-800")}>
                  Tendencia de Ingresos Brutos (Últimos 14 días)
                </h3>
                <p className={cn("text-xs mt-0.5", isDark ? "text-slate-400" : "text-slate-600")}>
                  {metricsSourceMode === 'synced'
                    ? 'Se actualiza automáticamente con cada cierre o edición en las planillas Excel · Haz clic en un día con planilla para abrirla.'
                    : metricsSourceMode === 'excel_only'
                      ? 'Mostrando únicamente los totales declarados en las planillas Excel de cierre.'
                      : 'Mostrando únicamente las ventas brutas registradas directamente en el POS.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setExcelTargetSessionId(null);
                  setActiveTab('manager_excel');
                }}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer",
                  isDark
                    ? "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30"
                    : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
                )}
              >
                <FileSpreadsheet size={14} />
                <span>Editar Planillas Excel</span>
              </button>
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  onClick={(state: any) => {
                    const clickedPoint: DailyChartPoint | undefined = state?.activePayload?.[0]?.payload;
                    if (clickedPoint?.sessionId) {
                      setExcelTargetSessionId(clickedPoint.sessionId);
                      setActiveTab('manager_excel');
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"} />
                  <XAxis dataKey="date" stroke={isDark ? "rgba(255,255,255,0.65)" : "rgba(15,23,42,0.7)"} fontSize={12} />
                  <YAxis stroke={isDark ? "rgba(255,255,255,0.65)" : "rgba(15,23,42,0.7)"} fontSize={12} tickFormatter={(val) => formatPrice(val)} width={84} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const pt = payload[0]?.payload as DailyChartPoint | undefined;
                      if (!pt) return null;
                      const sourceLabel =
                        pt.source === 'excel'
                          ? 'Planilla Excel'
                          : pt.source === 'mixed'
                            ? 'Planilla Excel + POS'
                            : pt.source === 'pos'
                              ? 'Ventas POS'
                              : 'Sin movimientos';
                      return (
                        <div className={cn("p-3 rounded-xl border text-xs shadow-lg min-w-[200px]", isDark ? "bg-slate-900 border-slate-700 text-slate-100" : "bg-white border-slate-200 text-slate-900")}>
                          <p className="font-bold capitalize mb-1.5">{pt.fullDateLabel} ({pt.date})</p>
                          <div className="space-y-1 font-mono tabular-nums">
                            <div className="flex justify-between gap-4">
                              <span className={isDark ? "text-slate-300" : "text-slate-600"}>Ingresos Brutos:</span>
                              <span className="font-bold text-amber-500">{formatPrice(pt.Total)}</span>
                            </div>
                            <div className="flex justify-between gap-4 font-sans">
                              <span className={isDark ? "text-slate-400" : "text-slate-500"}>Fuente:</span>
                              <span className={cn("font-semibold", pt.PlanillaExcel !== null ? "text-emerald-600 dark:text-emerald-400" : isDark ? "text-slate-300" : "text-slate-700")}>
                                {sourceLabel}
                              </span>
                            </div>
                            {pt.PlanillaExcel !== null && metricsSourceMode === 'synced' && (
                              <>
                                <div className="flex justify-between gap-4 pt-1 border-t border-slate-200 dark:border-slate-800">
                                  <span className={isDark ? "text-slate-400" : "text-slate-500"}>Ventas POS:</span>
                                  <span>{formatPrice(pt.VentasPOS)}</span>
                                </div>
                                {Math.abs(pt.Delta) > 0 && (
                                  <div className="flex justify-between gap-4">
                                    <span className={isDark ? "text-slate-400" : "text-slate-500"}>Ajuste Excel:</span>
                                    <span className={pt.Delta >= 0 ? "text-emerald-600 dark:text-emerald-400 font-bold" : "text-red-500 font-bold"}>
                                      {pt.Delta > 0 ? '+' : ''}{formatPrice(pt.Delta)}
                                    </span>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                          {pt.sessionId && (
                            <p className={cn("mt-2 pt-1.5 border-t text-[11px] font-sans", isDark ? "border-slate-800 text-emerald-400" : "border-slate-100 text-emerald-700")}>
                              Clic para abrir la planilla de este día
                            </p>
                          )}
                        </div>
                      );
                    }}
                  />
                  {metricsSourceMode === 'synced' && syncedMetrics.hasExcelAdjustmentsIn14Days && (
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  )}
                  <Line
                    type="monotone"
                    dataKey="Total"
                    name={metricsSourceMode === 'synced' ? 'Ingresos Brutos (Sincronizado)' : metricsSourceMode === 'excel_only' ? 'Planillas Excel' : 'Ventas POS'}
                    stroke="#FBBF24"
                    strokeWidth={3}
                    dot={(dotProps: any) => {
                      const { cx, cy, payload, index } = dotProps;
                      if (cx == null || cy == null || !payload) return <g key={`empty-${index}`} />;
                      if (payload.PlanillaExcel !== null) {
                        return (
                          <circle
                            key={`dot-excel-${index}`}
                            cx={cx}
                            cy={cy}
                            r={4.5}
                            fill="#10B981"
                            stroke={isDark ? '#0F172A' : '#FFFFFF'}
                            strokeWidth={1.5}
                            className="cursor-pointer"
                          />
                        );
                      }
                      if (payload.Total > 0) {
                        return (
                          <circle
                            key={`dot-pos-${index}`}
                            cx={cx}
                            cy={cy}
                            r={3}
                            fill="#FBBF24"
                            stroke={isDark ? '#0F172A' : '#FFFFFF'}
                            strokeWidth={1}
                          />
                        );
                      }
                      return <g key={`zero-${index}`} />;
                    }}
                    activeDot={{ r: 6, className: 'cursor-pointer' }}
                  />
                  {metricsSourceMode === 'synced' && syncedMetrics.hasExcelAdjustmentsIn14Days && (
                    <Line
                      type="monotone"
                      dataKey="VentasPOS"
                      name="Referencia POS Sistema"
                      stroke={isDark ? '#64748B' : '#94A3B8'}
                      strokeWidth={1.75}
                      strokeDasharray="4 4"
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Proyecciones de Rendimiento Financiero */}
          <div className={cn("p-6 rounded-3xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="text-brand-gold" size={20} />
              <h3 className="font-display font-bold text-lg">Proyecciones y Estimación de Rendimiento</h3>
            </div>
            <p className={cn("text-sm mb-6", isDark ? "text-slate-300" : "text-slate-600")}>
              Proyección aproximada del rendimiento del restaurante basada en {projections.daysCount} {projections.daysCount === 1 ? 'día' : 'días'} con ingresos registrados ({metricsSourceMode === 'synced' ? 'Planillas Excel + POS' : metricsSourceMode === 'excel_only' ? 'Planillas Excel' : 'POS'}).
            </p>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className={cn("p-4 rounded-2xl border", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}>
                <span className={cn("text-[10px] font-bold uppercase tracking-widest", isDark ? "text-slate-300" : "text-slate-600")}>Estimado Diario</span>
                <p className="text-xl font-bold font-mono tabular-nums text-brand-gold mt-1">
                  {formatPrice(projections.dailyAverage)}
                </p>
                <span className={cn("text-xs block mt-1", isDark ? "text-slate-300" : "text-slate-600")}>Ingreso promedio por día</span>
              </div>
              <div className={cn("p-4 rounded-2xl border", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}>
                <span className={cn("text-[10px] font-bold uppercase tracking-widest", isDark ? "text-slate-300" : "text-slate-600")}>Estimado Semanal</span>
                <p className="text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
                  {formatPrice(projections.weeklyAverage)}
                </p>
                <span className={cn("text-xs block mt-1", isDark ? "text-slate-300" : "text-slate-600")}>Proyección para 7 días</span>
              </div>
              <div className={cn("p-4 rounded-2xl border", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}>
                <span className={cn("text-[10px] font-bold uppercase tracking-widest", isDark ? "text-slate-300" : "text-slate-600")}>Estimado Quincenal</span>
                <p className="text-xl font-bold font-mono tabular-nums text-blue-700 dark:text-blue-400 mt-1">
                  {formatPrice(projections.biweeklyAverage)}
                </p>
                <span className={cn("text-xs block mt-1", isDark ? "text-slate-300" : "text-slate-600")}>Proyección para 15 días</span>
              </div>
              <div className={cn("p-4 rounded-2xl border", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}>
                <span className={cn("text-[10px] font-bold uppercase tracking-widest", isDark ? "text-slate-300" : "text-slate-600")}>Estimado Mensual</span>
                <p className="text-xl font-bold font-mono tabular-nums text-purple-700 dark:text-purple-400 mt-1">
                  {formatPrice(projections.monthlyAverage)}
                </p>
                <span className={cn("text-xs block mt-1", isDark ? "text-slate-300" : "text-slate-600")}>Proyección para 30 días</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        !currentPlan.hasElectronicBilling ? (
          <SubscriptionPaywall 
            isDark={isDark}
            featureName="Facturación Electrónica y Libro de Ventas"
            featureDescription="Exporte su libro de ventas y facturación para contabilidad, genere reportes validados por el SII y gestione los montos retenidos o declarables centralizadamente."
            requiredPlan="Premium"
            currentTenant={currentTenant}
            plans={plans}
            onUpdateTenant={updateTenant!}
            isAdmin={isAdmin}
          />
        ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-2xl">Libro de Ventas y Auditoría</h2>
              <p className={cn("text-sm", isDark ? "text-slate-300" : "text-slate-600")}>Listado detallado de todas las transacciones realizadas.</p>
            </div>
            <button 
              onClick={exportFiscalSummary}
              className="flex items-center gap-2 px-4 py-2 bg-brand-gold text-brand-blue-dark font-bold rounded-lg hover:scale-105 transition-transform"
            >
              <Download size={18} />
              Exportar CSV
            </button>
          </div>

          {/* Resumen de Ventas por Medio de Pago (Administración) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {paymentMethodsBreakdown.map((item, index) => {
              let methodColor = "text-blue-700 dark:text-blue-400 bg-blue-500/10 border-blue-500/25";
              let textHighlightColor = "text-blue-700 dark:text-blue-400";
              if (item.method.toLowerCase().includes('tarjeta')) {
                methodColor = "text-purple-700 dark:text-purple-400 bg-purple-500/10 border-purple-500/25";
                textHighlightColor = "text-purple-700 dark:text-purple-400";
              }
              if (item.method.toLowerCase().includes('transferencia')) {
                methodColor = "text-cyan-700 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/25";
                textHighlightColor = "text-cyan-700 dark:text-cyan-400";
              }
              if (item.method.toLowerCase().includes('llevar')) {
                methodColor = "text-orange-700 dark:text-orange-400 bg-orange-500/10 border-orange-500/25";
                textHighlightColor = "text-orange-700 dark:text-orange-400";
              }
              if (item.method.toLowerCase().includes('efectivo')) {
                methodColor = "text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25";
                textHighlightColor = "text-emerald-700 dark:text-emerald-400";
              }

              return (
                <div 
                  key={index} 
                  className={cn(
                    "p-5 rounded-3xl border flex flex-col justify-between transition-all hover:scale-[1.02]", 
                    isDark ? "bg-white/5 text-white" : "bg-white text-gray-900 shadow-sm",
                    methodColor
                  )}
                >
                  <span className="text-[10px] items-center font-bold tracking-widest uppercase flex gap-1.5">
                    <CircleDollarSign size={14} />
                    {item.method}
                  </span>
                  <div className="mt-3">
                    <span className={cn("text-2xl font-bold font-mono block", textHighlightColor)}>{formatPrice(item.total)}</span>
                    <span className={cn("text-[10px] font-medium block mt-1", isDark ? "text-slate-300" : "text-slate-600")}>{item.count} transacciones</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className={cn("p-6 rounded-3xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
            {/* Mobile cards */}
            <div className="grid grid-cols-1 gap-3 md:hidden max-h-[60vh] overflow-y-auto custom-scrollbar">
              {sortedSales.slice(0, 100).map((sale) => (
                <div
                  key={sale.id}
                  className={cn(
                    "p-4 rounded-2xl border space-y-2.5",
                    isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="capitalize font-semibold text-sm text-brand-blue dark:text-brand-gold truncate">
                        {sale.documentType || 'Boleta'} #{sale.ticketNumber}
                      </p>
                      <p className={cn("text-xs font-mono tabular-nums mt-0.5", isDark ? "text-slate-400" : "text-slate-600")}>
                        {new Date(sale.date).toLocaleDateString()} · {new Date(sale.date).toLocaleTimeString()}
                      </p>
                    </div>
                    <p className="font-mono tabular-nums font-bold text-base shrink-0">{formatPrice(sale.totalAmount)}</p>
                  </div>
                  <div className={cn("flex items-center justify-between gap-2 pt-2 border-t text-xs", isDark ? "border-white/10" : "border-slate-200")}>
                    <div className="min-w-0 truncate">
                      <span className={cn(isDark ? "text-slate-300" : "text-slate-700")}>
                        {sale.customerData?.name || sale.customerData?.taxId || sale.userName}
                      </span>
                    </div>
                    <span className={cn(
                      "text-xs font-semibold shrink-0",
                      (sale.paymentMethod || '').toLowerCase().includes('tarjeta') ? "text-purple-700 dark:text-purple-300" :
                      (sale.paymentMethod || '').toLowerCase().includes('transferencia') ? "text-cyan-700 dark:text-cyan-300" :
                      (sale.paymentMethod || '').toLowerCase().includes('llevar') ? "text-orange-700 dark:text-orange-300" :
                      "text-emerald-700 dark:text-emerald-300"
                    )}>
                      {sale.paymentMethod}
                    </span>
                  </div>
                </div>
              ))}
              {sortedSales.length === 0 && (
                <EmptyState
                  compact
                  isDark={isDark}
                  icon={<BookOpen size={20} />}
                  title="No hay ventas registradas"
                  description="Las boletas y facturas cobradas en el punto de venta aparecerán aquí."
                />
              )}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-auto max-h-[58vh] custom-scrollbar">
              <table className="w-full text-sm border-collapse">
                <thead className={cn("sticky top-0 z-10 border-b", isDark ? "bg-slate-900 border-white/10" : "bg-white border-slate-200")}>
                  <tr className="text-left text-xs font-semibold">
                    <th className={cn("py-3 pr-4", isDark ? "text-slate-300" : "text-slate-600")}>Fecha y hora</th>
                    <th className={cn("py-3 pr-4", isDark ? "text-slate-300" : "text-slate-600")}>Documento</th>
                    <th className={cn("py-3 pr-4", isDark ? "text-slate-300" : "text-slate-600")}>RUT / Cliente</th>
                    <th className={cn("py-3 pr-4 text-right", isDark ? "text-slate-300" : "text-slate-600")}>Total bruto</th>
                    <th className={cn("py-3", isDark ? "text-slate-300" : "text-slate-600")}>Método</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-white/5">
                  {sortedSales.slice(0, 100).map((sale) => (
                    <tr key={sale.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <div className="font-semibold tabular-nums">{new Date(sale.date).toLocaleDateString()}</div>
                        <div className={cn("text-xs font-mono tabular-nums", isDark ? "text-slate-300" : "text-slate-600")}>{new Date(sale.date).toLocaleTimeString()}</div>
                      </td>
                      <td className="py-3 pr-4">
                        <span className="capitalize font-semibold text-brand-blue dark:text-brand-gold">
                          {sale.documentType || 'Boleta'}
                        </span>
                        <div className={cn("text-xs tabular-nums", isDark ? "text-slate-300" : "text-slate-600")}>#{sale.ticketNumber} · {sale.userName}</div>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-semibold tabular-nums">{sale.customerData?.taxId || '—'}</div>
                        <div className={cn("text-xs truncate max-w-[150px]", isDark ? "text-slate-300" : "text-slate-600")}>{sale.customerData?.name || ''}</div>
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums font-bold text-base">
                        {formatPrice(sale.totalAmount)}
                      </td>
                      <td className="py-3">
                        <span className={cn(
                          "text-xs font-semibold",
                          (sale.paymentMethod || '').toLowerCase().includes('tarjeta') ? "text-purple-700 dark:text-purple-300" :
                          (sale.paymentMethod || '').toLowerCase().includes('transferencia') ? "text-cyan-700 dark:text-cyan-300" :
                          (sale.paymentMethod || '').toLowerCase().includes('llevar') ? "text-orange-700 dark:text-orange-300" :
                          "text-emerald-700 dark:text-emerald-300"
                        )}>
                          {sale.paymentMethod}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {sortedSales.length === 0 && (
                    <tr>
                      <td colSpan={5}>
                        <EmptyState
                          compact
                          isDark={isDark}
                          icon={<BookOpen size={20} />}
                          title="No hay ventas registradas"
                          description="Las boletas y facturas cobradas en el punto de venta aparecerán aquí."
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {sortedSales.length > 100 && (
              <p className={cn("text-center text-xs mt-4", isDark ? "text-slate-300" : "text-slate-600")}>Mostrando últimas 100 transacciones. Descargue el CSV para ver el listado total.</p>
            )}
          </div>
        </div>
        )
      )}

      {activeTab === 'tips' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className={cn("p-6 rounded-3xl border flex flex-col justify-between h-40", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
              <div className="flex items-center gap-3 mb-2">
                <Users size={20} className="text-brand-gold" />
                <span className="font-bold text-sm uppercase tracking-widest text-brand-gold">Total Propinas</span>
              </div>
              <div>
                <p className="text-3xl font-bold font-mono tracking-tighter text-brand-gold mb-1">
                  {formatPrice(totalTips)}
                </p>
                <p className={cn("text-sm font-bold", isDark ? "text-slate-300" : "text-slate-600")}>Acumulado global</p>
              </div>
            </div>
            
            <div className={cn("p-6 rounded-3xl border flex flex-col justify-between h-40", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
              <div className="flex items-center gap-3 mb-2">
                <HandCoins size={20} className="text-emerald-700 dark:text-emerald-400" />
                <span className="font-bold text-sm uppercase tracking-widest text-emerald-700 dark:text-emerald-400">Propinas en Efectivo</span>
              </div>
              <div>
                <p className="text-3xl font-bold font-mono tracking-tighter text-emerald-700 dark:text-emerald-400 mb-1">
                  {formatPrice(totalTipsEfectivo)}
                </p>
                <p className={cn("text-sm font-bold", isDark ? "text-slate-300" : "text-slate-600")}>Recaudadas en billetes</p>
              </div>
            </div>

            <div className={cn("p-6 rounded-3xl border flex flex-col justify-between h-40", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
              <div className="flex items-center gap-3 mb-2">
                <Landmark size={20} className="text-blue-700 dark:text-blue-400" />
                <span className="font-bold text-sm uppercase tracking-widest text-blue-700 dark:text-blue-400">Propinas en Tarjeta</span>
              </div>
              <div>
                <p className="text-3xl font-bold font-mono tracking-tighter text-blue-700 dark:text-blue-400 mb-1">
                  {formatPrice(totalTipsTarjeta)}
                </p>
                <p className={cn("text-sm font-bold", isDark ? "text-slate-300" : "text-slate-600")}>Por dispersar a staff</p>
              </div>
            </div>
          </div>

          {/* Listado de propinas por mesero */}
          <div className={cn("p-6 rounded-3xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-bold text-lg">Distribución de Propinas por Mesero</h3>
            </div>
            {/* Mobile cards */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {Array.from(new Set(sales.filter(s => (s.tipAmount || 0) > 0).map(s => s.userName || 'Usuario Desconocido'))).map(userName => {
                const userSales = sales.filter(s => (s.userName || 'Usuario Desconocido') === userName && (s.tipAmount || 0) > 0);
                const userTotal = userSales.reduce((sum, s) => sum + (s.tipAmount || 0), 0);
                const userCash = userSales.filter(s => s.paymentMethod === 'Efectivo').reduce((sum, s) => sum + (s.tipAmount || 0), 0);
                const userCard = userTotal - userCash;
                return (
                  <div
                    key={userName}
                    className={cn(
                      "p-4 rounded-2xl border space-y-2.5",
                      isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-sm truncate">{userName}</p>
                      <p className="font-mono tabular-nums font-bold text-amber-800 dark:text-brand-gold shrink-0">{formatPrice(userTotal)}</p>
                    </div>
                    <div className={cn("grid grid-cols-2 gap-2 pt-2 border-t text-xs", isDark ? "border-white/10" : "border-slate-200")}>
                      <div>
                        <p className={cn("text-[11px]", isDark ? "text-slate-400" : "text-slate-500")}>En tarjeta</p>
                        <p className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400">{formatPrice(userCard)}</p>
                      </div>
                      <div className="text-right">
                        <p className={cn("text-[11px]", isDark ? "text-slate-400" : "text-slate-500")}>En efectivo</p>
                        <p className="font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">{formatPrice(userCash)}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
              {sales.filter(s => (s.tipAmount || 0) > 0).length === 0 && (
                <EmptyState
                  compact
                  isDark={isDark}
                  icon={<HandCoins size={20} />}
                  title="No hay propinas registradas"
                  description="Las propinas cobradas en salón o mostrador se agruparán automáticamente por usuario."
                />
              )}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-auto max-h-[58vh] custom-scrollbar">
              <table className="w-full text-sm border-collapse">
                <thead className={cn("sticky top-0 z-10 border-b", isDark ? "bg-slate-900 border-white/10" : "bg-white border-slate-200")}>
                  <tr className="text-left text-xs font-semibold">
                    <th className={cn("py-3 pr-4", isDark ? "text-slate-300" : "text-slate-600")}>Usuario / Mesero</th>
                    <th className={cn("py-3 pr-4 text-right", isDark ? "text-slate-300" : "text-slate-600")}>Total generado</th>
                    <th className={cn("py-3 pr-4 text-right", isDark ? "text-slate-300" : "text-slate-600")}>En tarjeta (pendiente)</th>
                    <th className={cn("py-3 text-right", isDark ? "text-slate-300" : "text-slate-600")}>En efectivo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-white/5">
                  {Array.from(new Set(sales.filter(s => (s.tipAmount || 0) > 0).map(s => s.userName || 'Usuario Desconocido'))).map(userName => {
                    const userSales = sales.filter(s => (s.userName || 'Usuario Desconocido') === userName && (s.tipAmount || 0) > 0);
                    const userTotal = userSales.reduce((sum, s) => sum + (s.tipAmount || 0), 0);
                    const userCash = userSales.filter(s => s.paymentMethod === 'Efectivo').reduce((sum, s) => sum + (s.tipAmount || 0), 0);
                    const userCard = userTotal - userCash;

                    return (
                      <tr key={userName} className={cn("transition-colors", isDark ? "hover:bg-white/[0.03]" : "hover:bg-slate-50")}>
                        <td className="py-3.5 pr-4 font-semibold">{userName}</td>
                        <td className="py-3.5 pr-4 text-right font-mono tabular-nums text-amber-800 dark:text-brand-gold font-semibold">{formatPrice(userTotal)}</td>
                        <td className="py-3.5 pr-4 text-right font-mono tabular-nums text-blue-700 dark:text-blue-400">{formatPrice(userCard)}</td>
                        <td className="py-3.5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">{formatPrice(userCash)}</td>
                      </tr>
                    );
                  })}
                  {sales.filter(s => (s.tipAmount || 0) > 0).length === 0 && (
                    <tr>
                      <td colSpan={4}>
                        <EmptyState
                          compact
                          isDark={isDark}
                          icon={<HandCoins size={20} />}
                          title="No hay propinas registradas"
                          description="Las propinas cobradas en salón o mostrador se agruparán automáticamente por usuario."
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'cogs' && (
        !currentPlan.hasOpexAndCashflow ? (
          <SubscriptionPaywall 
            isDark={isDark}
            featureName="COGS y Rentabilidad"
            featureDescription="Visualice el Costo de los Bienes Vendidos (COGS), analice rentabilidad por producto e identifique áreas clave donde optimizar el menú."
            requiredPlan="Pro"
            currentTenant={currentTenant}
            plans={plans}
            onUpdateTenant={updateTenant!}
            isAdmin={isAdmin}
          />
        ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-2xl">Costo de Ventas e Inventario (COGS)</h2>
              <p className={cn("text-sm", isDark ? "text-slate-300" : "text-slate-600")}>Análisis de rentabilidad por producto basado en los costos de proveedores.</p>
            </div>
          </div>

          <div className={cn("p-6 rounded-3xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
            {/* Mobile cards */}
            <div className="grid grid-cols-1 gap-3 md:hidden max-h-[60vh] overflow-y-auto custom-scrollbar">
              {(() => {
                const stats: Record<string, { name: string, qty: number, revenue: number, cost: number }> = {};
                sales.forEach(s => {
                  s.items.forEach(item => {
                    if (!stats[item.productId]) {
                      const prod = products.find(p => p.id === item.productId);
                      stats[item.productId] = { name: item.name, qty: 0, revenue: 0, cost: prod?.cost || 0 };
                    }
                    stats[item.productId].qty += item.quantity;
                    stats[item.productId].revenue += item.price * item.quantity;
                  });
                });
                const rows = Object.values(stats).sort((a, b) => b.revenue - a.revenue);
                if (rows.length === 0) {
                  return (
                    <EmptyState
                      compact
                      isDark={isDark}
                      icon={<BarChart3 size={20} />}
                      title="No hay ventas para analizar costos"
                      description="Registra ventas y asigna costos a tus productos para visualizar la rentabilidad."
                    />
                  );
                }
                return rows.map(r => {
                  const avgPrice = r.revenue / r.qty;
                  const totalCogs = r.qty * r.cost;
                  const margin = r.revenue - totalCogs;
                  const marginPercent = r.revenue > 0 ? (margin / r.revenue) * 100 : 0;
                  let statusEl = null;
                  if (r.cost === 0) {
                    statusEl = <span className={cn("text-xs font-semibold", isDark ? "text-slate-300" : "text-slate-600")}>Sin costo</span>;
                  } else if (marginPercent >= 60) {
                    statusEl = <span className="text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1"><TrendingUp size={13}/> Estrella</span>;
                  } else if (marginPercent >= 30) {
                    statusEl = <span className="text-blue-700 dark:text-blue-300 text-xs font-semibold">Rentable</span>;
                  } else {
                    statusEl = <span className="text-red-700 dark:text-red-300 text-xs font-semibold inline-flex items-center gap-1"><TrendingDown size={13}/> Bajo margen</span>;
                  }
                  return (
                    <div
                      key={r.name}
                      className={cn(
                        "p-4 rounded-2xl border space-y-2.5",
                        isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate">{r.name}</p>
                          <p className={cn("text-xs font-mono tabular-nums mt-0.5", isDark ? "text-slate-400" : "text-slate-500")}>
                            {r.qty} uds. · Prom. {formatPrice(avgPrice)}
                          </p>
                        </div>
                        <div className="shrink-0">{statusEl}</div>
                      </div>
                      <div className={cn("grid grid-cols-3 gap-2 pt-2 border-t text-xs", isDark ? "border-white/10" : "border-slate-200")}>
                        <div>
                          <p className={cn("text-[11px]", isDark ? "text-slate-400" : "text-slate-500")}>Ingreso</p>
                          <p className="font-mono tabular-nums font-semibold text-amber-800 dark:text-[#FFB800]">{formatPrice(r.revenue)}</p>
                        </div>
                        <div>
                          <p className={cn("text-[11px]", isDark ? "text-slate-400" : "text-slate-500")}>Costo</p>
                          <p className="font-mono tabular-nums font-semibold text-red-700 dark:text-red-400">{formatPrice(totalCogs)}</p>
                        </div>
                        <div className="text-right">
                          <p className={cn("text-[11px]", isDark ? "text-slate-400" : "text-slate-500")}>Margen</p>
                          <p className={cn("font-mono tabular-nums font-semibold", margin > 0 ? "text-emerald-700 dark:text-emerald-400" : margin < 0 ? "text-red-700 dark:text-red-400" : (isDark ? "text-slate-300" : "text-slate-600"))}>
                            {marginPercent.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-auto max-h-[58vh] custom-scrollbar">
              <table className="w-full text-sm border-collapse">
                <thead className={cn("sticky top-0 z-10 border-b", isDark ? "bg-slate-900 border-white/10" : "bg-white border-slate-200")}>
                  <tr className="text-left text-xs font-semibold">
                    <th className={cn("py-3 pr-4", isDark ? "text-slate-300" : "text-slate-600")}>Plato / Producto</th>
                    <th className={cn("py-3 pr-4 text-right", isDark ? "text-slate-300" : "text-slate-600")}>Unidades</th>
                    <th className={cn("py-3 pr-4 text-right", isDark ? "text-slate-300" : "text-slate-600")}>Costo unit.</th>
                    <th className={cn("py-3 pr-4 text-right", isDark ? "text-slate-300" : "text-slate-600")}>Precio prom.</th>
                    <th className={cn("py-3 pr-4 text-right", isDark ? "text-slate-300" : "text-slate-600")}>Ingreso total</th>
                    <th className={cn("py-3 pr-4 text-right", isDark ? "text-slate-300" : "text-slate-600")}>Costo total</th>
                    <th className={cn("py-3 pr-4 text-right", isDark ? "text-slate-300" : "text-slate-600")}>Margen</th>
                    <th className={cn("py-3", isDark ? "text-slate-300" : "text-slate-600")}>Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                  {(() => {
                    // Group sales by product
                    const stats: Record<string, { name: string, qty: number, revenue: number, cost: number }> = {};
                    sales.forEach(s => {
                      s.items.forEach(item => {
                        if (!stats[item.productId]) {
                          // Find product to get the latest cost
                          const prod = products.find(p => p.id === item.productId);
                          stats[item.productId] = {
                            name: item.name,
                            qty: 0,
                            revenue: 0,
                            cost: prod?.cost || 0
                          };
                        }
                        stats[item.productId].qty += item.quantity;
                        stats[item.productId].revenue += item.price * item.quantity;
                      });
                    });

                    const rows = Object.values(stats).sort((a, b) => b.revenue - a.revenue);

                    if (rows.length === 0) {
                      return (
                        <tr>
                          <td colSpan={8}>
                            <EmptyState
                              compact
                              isDark={isDark}
                              icon={<BarChart3 size={20} />}
                              title="No hay ventas para analizar costos"
                              description="Registra ventas y asigna costos a tus productos para visualizar la rentabilidad."
                            />
                          </td>
                        </tr>
                      );
                    }

                    return rows.map(r => {
                      const avgPrice = r.revenue / r.qty;
                      const totalCogs = r.qty * r.cost;
                      const margin = r.revenue - totalCogs;
                      const marginPercent = r.revenue > 0 ? (margin / r.revenue) * 100 : 0;
                      
                      let statusEl = null;
                      if (r.cost === 0) {
                         statusEl = <span className={cn("text-xs font-semibold", isDark ? "text-slate-300" : "text-slate-600")}>Sin costo</span>;
                      } else if (marginPercent >= 60) {
                         statusEl = <span className="text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1"><TrendingUp size={13}/> Estrella</span>;
                      } else if (marginPercent >= 30) {
                         statusEl = <span className="text-blue-700 dark:text-blue-300 text-xs font-semibold">Rentable</span>;
                      } else {
                         statusEl = <span className="text-red-700 dark:text-red-300 text-xs font-semibold inline-flex items-center gap-1"><TrendingDown size={13}/> Bajo margen</span>;
                      }

                      return (
                        <tr key={r.name} className={cn("transition-colors", isDark ? "hover:bg-white/[0.03]" : "hover:bg-slate-50")}>
                          <td className="py-3.5 pr-4 font-semibold">{r.name}</td>
                          <td className="py-3.5 pr-4 text-right font-mono tabular-nums">{r.qty}</td>
                          <td className="py-3.5 pr-4 text-right font-mono tabular-nums text-red-700 dark:text-red-400">{formatPrice(r.cost)}</td>
                          <td className="py-3.5 pr-4 text-right font-mono tabular-nums">{formatPrice(avgPrice)}</td>
                          <td className="py-3.5 pr-4 text-right font-mono tabular-nums font-semibold text-amber-800 dark:text-[#FFB800]">{formatPrice(r.revenue)}</td>
                          <td className="py-3.5 pr-4 text-right font-mono tabular-nums text-red-700 dark:text-red-400">{formatPrice(totalCogs)}</td>
                          <td className="py-3.5 pr-4 text-right font-mono tabular-nums font-semibold">
                            <span className={margin > 0 ? "text-emerald-700 dark:text-emerald-400" : margin < 0 ? "text-red-700 dark:text-red-400" : (isDark ? "text-slate-300" : "text-slate-600")}>
                              {formatPrice(margin)} ({marginPercent.toFixed(1)}%)
                            </span>
                          </td>
                          <td className="py-3.5">
                            {statusEl}
                          </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        )
      )}

      {activeTab === 'opex' && (
        !currentPlan.hasOpexAndCashflow ? (
          <SubscriptionPaywall 
            isDark={isDark}
            featureName="OPEX y Flujo de Caja Maestro"
            featureDescription="Gestione sus gastos operativos (OPEX) fijos y variables. Conectado al módulo de Arqueo, visualice en tiempo real su flujo de caja, EBITDA y utilidades netas del periodo para maximizar su éxito."
            requiredPlan="Pro"
            currentTenant={currentTenant}
            plans={plans}
            onUpdateTenant={updateTenant!}
            isAdmin={isAdmin}
          />
        ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-2xl">Gastos Operativos (OPEX) y Flujo Neto</h2>
              <p className={cn("text-sm", isDark ? "text-slate-300" : "text-slate-600")}>Control de gastos fijos y cálculo de Utilidad Neta Real.</p>
            </div>
          </div>

          {/* NET CASH FLOW SCORECARDS */}
          {(() => {
            const totalRevenue = totalNeto;
            
            let totalCogs = 0;
            sales.forEach(s => {
              s.items.forEach(item => {
                const p = products.find(prod => prod.id === item.productId);
                totalCogs += (p?.cost || 0) * item.quantity;
              });
            });

            const grossMargin = totalRevenue - totalCogs;
            const totalOpex = operatingExpenses.reduce((acc, exp) => acc + exp.amount, 0);
            const netProfit = grossMargin - totalOpex;

            return (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className={cn("p-4 rounded-2xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
                  <p className={cn("text-xs font-bold uppercase tracking-wider mb-1", isDark ? "text-slate-300" : "text-slate-600")}>Ingreso Neto (Sin IVA)</p>
                  <p className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400">{formatPrice(totalRevenue)}</p>
                </div>
                <div className={cn("p-4 rounded-2xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
                  <p className={cn("text-xs font-bold uppercase tracking-wider mb-1", isDark ? "text-slate-300" : "text-slate-600")}>COGS (Costo Ventas)</p>
                  <p className="text-xl font-bold font-mono text-red-700 dark:text-red-400">-{formatPrice(totalCogs)}</p>
                </div>
                <div className={cn("p-4 rounded-2xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
                  <p className={cn("text-xs font-bold uppercase tracking-wider mb-1", isDark ? "text-slate-300" : "text-slate-600")}>OPEX (Gastos)</p>
                  <p className="text-xl font-bold font-mono text-orange-700 dark:text-orange-400">-{formatPrice(totalOpex)}</p>
                </div>
                <div className={cn("p-4 rounded-2xl border bg-brand-gold/10", isDark ? "border-brand-gold/30" : "border-brand-gold/50")}>
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-[#FFB800] mb-1">Utilidad Neta Real</p>
                  <p className={cn("text-2xl font-bold font-mono", netProfit >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400")}>
                    {netProfit >= 0 ? '+' : ''}{formatPrice(netProfit)}
                  </p>
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Formulario OPEX */}
            <div className={cn("p-6 rounded-3xl border h-fit", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
              <h3 className="font-display font-bold text-lg mb-4">Registrar Nuevo Gasto</h3>
              <form onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                addOperatingExpense({
                  id: `opex_${Date.now()}`,
                  name: fd.get('name') as string,
                  category: fd.get('category') as any,
                  amount: Number(fd.get('amount')),
                  recurrence: fd.get('recurrence') as any,
                  date: new Date().toISOString()
                });
                e.currentTarget.reset();
              }} className="space-y-4">
                <div>
                  <label className={cn("block text-xs font-bold mb-1", isDark ? "text-slate-300" : "text-slate-700")}>Nombre del Gasto</label>
                  <input name="name" required placeholder="Ej: Pago de Luz" className={cn("w-full px-3 py-2 text-sm font-bold rounded-lg border focus:outline-none", isDark ? "bg-slate-900 border-white/15 text-white placeholder-slate-400" : "bg-gray-50 border-gray-300 text-gray-900 placeholder-slate-400")} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={cn("block text-xs font-bold mb-1", isDark ? "text-slate-300" : "text-slate-700")}>Categoría</label>
                    <select name="category" className={cn("w-full px-3 py-2 text-sm font-bold rounded-lg border focus:outline-none", isDark ? "bg-slate-900 border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}>
                      <option>Alquiler</option>
                      <option>Sueldos</option>
                      <option>Servicios</option>
                      <option>Software</option>
                      <option>Otros</option>
                    </select>
                  </div>
                  <div>
                    <label className={cn("block text-xs font-bold mb-1", isDark ? "text-slate-300" : "text-slate-700")}>Monto</label>
                    <input name="amount" type="number" step="any" required min={0} placeholder="0.00" className={cn("w-full px-3 py-2 text-sm font-bold rounded-lg border focus:outline-none", isDark ? "bg-slate-900 border-white/15 text-white placeholder-slate-400" : "bg-gray-50 border-gray-300 text-gray-900 placeholder-slate-400")} />
                  </div>
                </div>
                <div>
                  <label className={cn("block text-xs font-bold mb-1", isDark ? "text-slate-300" : "text-slate-700")}>Recurrencia</label>
                  <select name="recurrence" className={cn("w-full px-3 py-2 text-sm font-bold rounded-lg border focus:outline-none", isDark ? "bg-slate-900 border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}>
                    <option>Mensual</option>
                    <option>Anual</option>
                    <option>Único</option>
                  </select>
                </div>
                <button type="submit" className="w-full py-2 bg-brand-gold text-brand-blue-dark font-bold rounded-lg hover:scale-[1.02] active:scale-95 transition-all text-sm">
                  Registrar Gasto
                </button>
              </form>
            </div>

            {/* Listado OPEX */}
            <div className={cn("lg:col-span-2 p-6 rounded-3xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
              <h3 className="font-display font-bold text-lg mb-4">Gastos Operativos Registrados</h3>
              {/* Mobile cards */}
              <div className="grid grid-cols-1 gap-3 md:hidden max-h-[60vh] overflow-y-auto custom-scrollbar">
                {operatingExpenses.slice().sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(exp => (
                  <div
                    key={exp.id}
                    className={cn(
                      "p-4 rounded-2xl border space-y-2.5",
                      isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{exp.name}</p>
                        <p className={cn("text-xs mt-0.5", isDark ? "text-slate-400" : "text-slate-600")}>
                          {new Date(exp.date).toLocaleDateString()} · {exp.category} · <span className="capitalize">{exp.recurrence}</span>
                        </p>
                      </div>
                      <p className="font-mono tabular-nums font-bold text-orange-700 dark:text-orange-400 shrink-0">-{formatPrice(exp.amount)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteOperatingExpense(exp.id)}
                      className="w-full min-h-[40px] text-red-700 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-500/20 text-xs font-semibold px-3 py-2 bg-red-100 dark:bg-red-500/10 rounded-xl transition-colors cursor-pointer"
                    >
                      Eliminar
                    </button>
                  </div>
                ))}
                {operatingExpenses.length === 0 && (
                  <EmptyState
                    compact
                    isDark={isDark}
                    icon={<Wallet size={20} />}
                    title="No hay gastos operativos registrados"
                    description="Agrega arriendos, servicios o sueldos para calcular tu utilidad neta real."
                  />
                )}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-auto max-h-[58vh] custom-scrollbar">
                <table className="w-full text-sm border-collapse">
                  <thead className={cn("sticky top-0 z-10 border-b", isDark ? "bg-slate-900 border-white/10" : "bg-white border-slate-200")}>
                    <tr className="text-left text-xs font-semibold">
                      <th className={cn("py-3 pr-4", isDark ? "text-slate-300" : "text-slate-600")}>Fecha</th>
                      <th className={cn("py-3 pr-4", isDark ? "text-slate-300" : "text-slate-600")}>Gasto</th>
                      <th className={cn("py-3 pr-4", isDark ? "text-slate-300" : "text-slate-600")}>Categoría</th>
                      <th className={cn("py-3 pr-4", isDark ? "text-slate-300" : "text-slate-600")}>Frecuencia</th>
                      <th className={cn("py-3 pr-4 text-right", isDark ? "text-slate-300" : "text-slate-600")}>Monto</th>
                      <th className="py-3"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                    {operatingExpenses.slice().sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(exp => (
                      <tr key={exp.id} className={cn("transition-colors", isDark ? "hover:bg-white/[0.03]" : "hover:bg-slate-50")}>
                        <td className={cn("py-3 pr-4 font-medium tabular-nums whitespace-nowrap", isDark ? "text-slate-300" : "text-slate-700")}>{new Date(exp.date).toLocaleDateString()}</td>
                        <td className="py-3 pr-4 font-semibold">{exp.name}</td>
                        <td className={cn("py-3 pr-4 text-xs font-medium", isDark ? "text-slate-200" : "text-slate-700")}>
                          {exp.category}
                        </td>
                        <td className={cn("py-3 pr-4 text-xs capitalize", isDark ? "text-slate-300" : "text-slate-600")}>{exp.recurrence}</td>
                        <td className="py-3 pr-4 text-right font-mono tabular-nums text-orange-700 dark:text-orange-400 font-semibold">-{formatPrice(exp.amount)}</td>
                        <td className="py-3 text-right">
                          <button type="button" onClick={() => deleteOperatingExpense(exp.id)} className="text-red-700 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-500/20 text-xs font-semibold px-2.5 py-1.5 bg-red-100 dark:bg-red-500/10 rounded-lg transition-colors cursor-pointer">
                            Eliminar
                          </button>
                        </td>
                      </tr>
                    ))}
                    {operatingExpenses.length === 0 && (
                      <tr>
                        <td colSpan={6}>
                          <EmptyState
                            compact
                            isDark={isDark}
                            icon={<Wallet size={20} />}
                            title="No hay gastos operativos registrados"
                            description="Agrega arriendos, servicios o sueldos para calcular tu utilidad neta real."
                          />
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        )
      )}

      {activeTab === 'analytics' && (
        !currentPlan.hasProAnalytics ? (
          <SubscriptionPaywall 
            isDark={isDark}
            featureName="Inteligencia Analítica Pro"
            featureDescription="Gráficos combinados, tendencias de comportamiento de compra cruzada y reportes de rentabilidad multi-variable para elevar las métricas operativas al siguiente nivel."
            requiredPlan="Premium"
            currentTenant={currentTenant}
            plans={plans}
            onUpdateTenant={updateTenant!}
            isAdmin={isAdmin}
          />
        ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-2xl">Tableros Analíticos Pro</h2>
              <p className={cn("text-sm", isDark ? "text-slate-300" : "text-slate-600")}>Visualizaciones avanzadas de rendimiento y comportamiento.</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pie Chart - Contribución por Categoría */}
            <div className={cn("p-6 rounded-3xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
              <h3 className="font-display font-bold text-lg mb-2">Contribución al Margen por Categoría</h3>
              <p className={cn("text-xs mb-6", isDark ? "text-slate-300" : "text-slate-600")}>¿Qué familias de productos generan la mayor rentabilidad (Ingresos - COGS)?</p>
              
              <div className="h-64 w-full">
                {(() => {
                  const catStats: Record<string, { name: string, margin: number }> = {};
                  sales.forEach(s => {
                    s.items.forEach(item => {
                      const prod = products.find(p => p.id === item.productId);
                      const cat = categories.find(c => c.id === prod?.categoryId);
                      const catName = cat?.name || 'Otras';
                      const cost = prod?.cost || 0;
                      const margin = (item.price - cost) * item.quantity;
                      
                      if (!catStats[catName]) {
                        catStats[catName] = { name: catName, margin: 0 };
                      }
                      // only add positive margins to PieChart so it renders properly
                      if (margin > 0) catStats[catName].margin += margin;
                    });
                  });

                  const data = Object.values(catStats).filter(d => d.margin > 0).sort((a,b) => b.margin - a.margin);
                  const COLORS = ['#FFB800', '#00C49F', '#0088FE', '#FF8042', '#AF19FF', '#FF19A3'];

                  if (data.length === 0) {
                    return <div className={cn("h-full flex items-center justify-center text-sm", isDark ? "text-slate-300" : "text-slate-600")}>Sin datos de margen suficientes</div>;
                  }

                  return (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={90}
                          paddingAngle={2}
                          dataKey="margin"
                        >
                          {data.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value: number) => formatPrice(value)}
                          contentStyle={{ backgroundColor: isDark ? '#1C2541' : '#fff', borderRadius: '8px', border: 'none', color: isDark ? '#fff' : '#000', fontWeight: 'bold' }} 
                        />
                        <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 'bold' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  );
                })()}
              </div>
            </div>

            {/* Composed Chart - Ingresos y Ticket Promedio por Hora */}
            <div className={cn("p-6 rounded-3xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
              <h3 className="font-display font-bold text-lg mb-2">Ingresos y Ticket Promedio por Hora</h3>
              <p className={cn("text-xs mb-6", isDark ? "text-slate-300" : "text-slate-600")}>Visualiza la concentración de ventas y el valor promedio de compra por cada hora.</p>

              <div className="h-64 w-full">
                {(() => {
                  const hourStats: Record<string, { count: number, total: number }> = {};
                  sales.forEach(s => {
                    const h = new Date(s.date).getHours();
                    const label = `${h.toString().padStart(2, '0')}:00`;
                    if (!hourStats[label]) hourStats[label] = { count: 0, total: 0 };
                    hourStats[label].count += 1;
                    hourStats[label].total += s.netAmount;
                  });

                  const data = Object.keys(hourStats).sort().map(h => ({
                    time: h,
                    total: hourStats[h].total,
                    ticket: hourStats[h].total / hourStats[h].count
                  }));

                  if (data.length === 0) {
                    return <div className={cn("h-full flex items-center justify-center text-sm", isDark ? "text-slate-300" : "text-slate-600")}>Sin datos de ventas</div>;
                  }

                  return (
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={data}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)"} vertical={false} />
                        <XAxis dataKey="time" stroke={isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.7)"} fontSize={10} tickMargin={10} />
                        <YAxis yAxisId="left" stroke={isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.7)"} fontSize={10} tickFormatter={(val) => `$${val}`} width={60} />
                        <YAxis yAxisId="right" orientation="right" stroke={isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.7)"} fontSize={10} tickFormatter={(val) => `$${val}`} width={60} />
                        <Tooltip 
                          formatter={(value: number, name: string) => [formatPrice(value), name === 'total' ? 'Ingreso Total' : 'Ticket Promedio']}
                          contentStyle={{ backgroundColor: isDark ? '#1C2541' : '#fff', borderRadius: '8px', border: 'none', color: isDark ? '#fff' : '#000', fontWeight: 'bold' }} 
                        />
                        <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 'bold' }} />
                        <Bar yAxisId="left" dataKey="total" fill="#10B981" radius={[4, 4, 0, 0]} name="total" />
                        <Line yAxisId="right" type="monotone" dataKey="ticket" stroke="#FFB800" strokeWidth={3} name="ticket" />
                      </ComposedChart>
                    </ResponsiveContainer>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
        )
      )}

    </motion.div>
  );
}
