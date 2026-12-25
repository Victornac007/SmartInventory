import React, { useState, useMemo, lazy, Suspense } from 'react';
import { motion } from 'motion/react';
import { X, HandCoins, AlertCircle, History, Info, TrendingUp, ArrowDownLeft, ArrowUpRight, ArrowRight, User, Calendar, CircleDollarSign, FileSpreadsheet } from 'lucide-react';
import { CashSession, CashTransaction, Sale, StoreSettings, UserProfile, Order } from '../types';
import { hasRole } from '../lib/permissions';
import { cn } from '../lib/utils';
import { appToast } from './AppFeedbackProvider';
import { useModalAccessibility } from '../hooks/useModalAccessibility';
import { InlineSectionSkeleton } from './LoadingSkeleton';
const ManagerCashCloseSheet = lazy(() => import('./ManagerCashCloseSheet').then(m => ({ default: m.ManagerCashCloseSheet })));

interface POSCashRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  currentUserProfile: UserProfile | null;
  cashSessions: CashSession[];
  cashTransactions: CashTransaction[];
  sales: Sale[];
  storeSettings: StoreSettings;
  updateStoreSettings?: (settings: Partial<StoreSettings>) => void;
  addCashSession: (session: any) => Promise<void> | void;
  updateCashSession: (session: any) => Promise<void> | void;
  addCashTransaction: (tx: any) => Promise<void> | void;
  updateCashTransaction?: (tx: any) => Promise<void> | void;
  deleteCashTransaction?: (id: string) => Promise<void> | void;
  orders: Order[];
}

export function POSCashRegisterModal({
  isOpen,
  onClose,
  isDark,
  currentUserProfile,
  cashSessions,
  cashTransactions,
  sales,
  storeSettings,
  updateStoreSettings,
  addCashSession,
  updateCashSession,
  addCashTransaction,
  updateCashTransaction,
  deleteCashTransaction,
  orders
}: POSCashRegisterModalProps) {
  useModalAccessibility(isOpen, onClose);
  const [activeTab, setActiveTab] = useState<'control' | 'manager_excel' | 'history'>('control');
  const [excelTargetSessionId, setExcelTargetSessionId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Blind Cash Register States
  const [hasDeclaredCash, setHasDeclaredCash] = useState(false);
  const [declaredCash, setDeclaredCash] = useState<number>(0);
  const [varianceReasonInput, setVarianceReasonInput] = useState<string>('');

  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [billCounts, setBillCounts] = useState<Record<number, number>>({
    20000: 0, 10000: 0, 5000: 0, 2000: 0, 1000: 0, 500: 0, 100: 0, 50: 0, 10: 0
  });

  const calculatorTotal = useMemo(() => {
    return Object.entries(billCounts).reduce((sum, [val, count]) => sum + (Number(val) * count), 0);
  }, [billCounts]);

  const BILL_DENOMINATIONS = [20000, 10000, 5000, 2000, 1000, 500, 100, 50, 10];

  // Dynamic Cashier Adjustment Forms
  const [adjType, setAdjType] = useState<'expense' | 'income'>('expense');
  const [adjAmount, setAdjAmount] = useState<string>('');
  const [adjReason, setAdjReason] = useState<string>('');

  // Sizing based on admin config (always wide in Excel view)
  const modalWidthClass = useMemo(() => {
    if (activeTab === 'manager_excel') return 'max-w-6xl';
    switch (storeSettings?.modalWidthMode) {
      case 'compact': return 'max-w-md';
      case 'medium': return 'max-w-2xl';
      case 'large': return 'max-w-4xl';
      case 'full': return 'max-w-6xl';
      default: return 'max-w-3xl';
    }
  }, [storeSettings?.modalWidthMode, activeTab]);

  const activeSession = useMemo(() => {
    return cashSessions.find(s => s.status === 'open');
  }, [cashSessions]);

  const sortedSessions = useMemo(() => {
    return [...cashSessions].sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime());
  }, [cashSessions]);

  const paymentMethodsList = useMemo(() => {
    return storeSettings?.paymentMethods && storeSettings.paymentMethods.length > 0
      ? storeSettings.paymentMethods
      : ['Efectivo', 'Tarjeta', 'Para Llevar', 'Transferencia'];
  }, [storeSettings?.paymentMethods]);

  // Calculations for current active session
  const sessionData = useMemo(() => {
    if (!activeSession) return null;

    const openedAtStr = activeSession.openedAt;

    // Filter sales since opening
    const sessionSales = sales.filter(s => s.date >= openedAtStr);

    // Filter transactions associated
    const sessionTxs = cashTransactions.filter(t => t.sessionId === activeSession.id);

    // Sum of cash sales
    const salesCash = sessionSales
      .filter(s => (s.paymentMethod || 'Efectivo') === 'Efectivo')
      .reduce((sum, s) => sum + s.totalAmount, 0);

    // Sum of other payment methods
    const methodTotals = paymentMethodsList.map(method => {
      const total = sessionSales
        .filter(s => (s.paymentMethod || 'Efectivo') === method)
        .reduce((sum, s) => sum + s.totalAmount, 0);
      const count = sessionSales.filter(s => (s.paymentMethod || 'Efectivo') === method).length;
      return { method, total, count };
    });

    // Sum of expenses (egresos)
    const expenses = sessionTxs
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    // Sum of inputs (ingresos / aportes en efectivo)
    const incomes = sessionTxs
      .filter(t => t.type === 'income' && (!t.paymentMethod || t.paymentMethod === 'Efectivo'))
      .reduce((sum, t) => sum + t.amount, 0);

    const expectedCashValue = activeSession.openingAmount + salesCash + incomes - expenses;

    return {
      salesCash,
      methodTotals,
      expenses,
      incomes,
      expectedCashValue,
      sessionTxs,
      sessionSalesCount: sessionSales.length
    };
  }, [activeSession, sales, cashTransactions, paymentMethodsList]);

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      maximumFractionDigits: 0
    }).format(val);
  };

  const handleOpenDrawer = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentUserProfile) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    const formData = new FormData(e.currentTarget);
    const amount = Number(formData.get('amount')) || 0;
    const registerId = formData.get('registerId') as string;
    const isPreOpen = formData.get('isPreOpen') === 'true';
    const customTime = formData.get('customTime') as string;

    const openingTime = customTime ? new Date(customTime).toISOString() : new Date().toISOString();

    if (!isPreOpen && (isNaN(amount) || amount < 0)) {
      setErrorMessage('Monto de apertura inválido');
      return;
    }

    const selectedRegister = storeSettings?.cashRegisters?.find(r => r.id === registerId);

    try {
      await addCashSession({
        id: `session_${Date.now()}`,
        openedAt: openingTime,
        openedBy: currentUserProfile.id,
        openedByName: currentUserProfile.displayName || currentUserProfile.email,
        registerId: selectedRegister?.id,
        registerName: selectedRegister?.name,
        openingAmount: isPreOpen ? 0 : amount,
        adminOpened: isPreOpen,
        cashierConfirmed: !isPreOpen,
        cashierConfirmedAt: isPreOpen ? undefined : new Date().toISOString(),
        status: 'open'
      });
      setSuccessMessage('¡Caja abierta con éxito!');
      e.currentTarget.reset();
    } catch (err: any) {
      setErrorMessage('Error al abrir la caja registradora.');
      console.error(err);
    }
  };

  const handleCashierConfirmSetup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentUserProfile || !activeSession) return;
    setErrorMessage(null);
    
    const formData = new FormData(e.currentTarget);
    const amount = Number(formData.get('amount'));
    
    if (isNaN(amount) || amount < 0) {
      setErrorMessage('Monto inválido.');
      return;
    }
    
    try {
      await updateCashSession({
        ...activeSession,
        openingAmount: amount,
        cashierConfirmed: true,
        cashierConfirmedAt: new Date().toISOString(),
        cashierConfirmedBy: currentUserProfile.id
      });
      setSuccessMessage('Has aperturado correctamente la caja pre-asignada.');
    } catch (err) {
      console.error(err);
      setErrorMessage('Error confirmando apertura.');
    }
  };

  const handleCreateAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserProfile || !activeSession) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    const amountNum = Number(adjAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setErrorMessage('Monto de ajuste inválido');
      return;
    }

    if (!adjReason.trim()) {
      setErrorMessage('Escriba el motivo del ajuste');
      return;
    }

    try {
      await addCashTransaction({
        id: `tx_${Date.now()}`,
        sessionId: activeSession.id,
        type: adjType,
        amount: amountNum,
        reason: adjReason.trim(),
        date: new Date().toISOString(),
        userId: currentUserProfile.id,
        userName: currentUserProfile.displayName || currentUserProfile.email
      });
      setSuccessMessage('Ajuste de caja aplicado');
      setAdjAmount('');
      setAdjReason('');
    } catch (err: any) {
      setErrorMessage('Error al registrar el ajuste');
      console.error(err);
    }
  };

  const handleDeclareCash = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const amount = isCalculatorOpen ? calculatorTotal : Number(new FormData(e.currentTarget).get('countedCash'));
    
    if (isNaN(amount) || amount < 0) {
      setErrorMessage('El efectivo contado no puede ser negativo');
      return;
    }
    
    setDeclaredCash(amount);
    setHasDeclaredCash(true);
  };

  const handleCloseDrawerConfirm = async () => {
    if (!currentUserProfile || !activeSession || !sessionData) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    // Validar si existen pedidos abiertos/sin cobrar
    const openOrders = orders.filter(o => o.status !== 'paid');
    if (openOrders.length > 0) {
      setErrorMessage(`No se puede cerrar la caja. Aún existen ${openOrders.length} pedido(s) abierto(s) o pendiente(s) de cobro (en mesas o mostrador).`);
      return;
    }

    const variance = declaredCash - sessionData.expectedCashValue;

    if (Math.abs(variance) > 5000 && !varianceReasonInput.trim()) {
      setErrorMessage('Por favor, indique el motivo de la diferencia de caja.');
      return;
    }

    try {
      await updateCashSession({
        ...activeSession,
        closedAt: new Date().toISOString(),
        closedBy: currentUserProfile.id,
        closedByName: currentUserProfile.displayName || currentUserProfile.email,
        closingAmount: declaredCash,
        reportedSalesCash: sessionData.salesCash,
        totalExpenses: sessionData.expenses,
        variance,
        varianceReason: varianceReasonInput.trim() || undefined,
        status: 'closed'
      });
      setSuccessMessage('¡Caja cerrada correctamente!');
      setHasDeclaredCash(false);
      setDeclaredCash(0);
      setVarianceReasonInput('');
      setBillCounts({
        20000: 0, 10000: 0, 5000: 0, 2000: 0, 1000: 0, 500: 0, 100: 0, 50: 0, 10: 0
      });
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error al realizar el cierre.');
      console.error(err);
    }
  };

  if (!isOpen) return null;

  return (
    <div id="pos-cash-register-modal" className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div 
        aria-hidden="true"
        className="absolute inset-0 bg-brand-blue-dark/80 backdrop-blur-sm" 
        onClick={onClose}
      />
      
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pos-cash-register-title"
        className={cn(
          "relative w-full rounded-3xl shadow-2xl z-10 transition-all flex flex-col max-h-[90vh] overflow-hidden",
          modalWidthClass,
          isDark ? 'bg-brand-blue border border-white/10 text-white' : 'bg-white border border-gray-200 text-gray-900'
        )}
      >
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-200 dark:border-white/10 shrink-0">
          <div>
            <h3 id="pos-cash-register-title" className="font-bold text-xl flex items-center gap-2 font-display">
              <HandCoins className="text-brand-gold" size={24} aria-hidden="true" />
              Control de Arqueo y Caja del Turno
            </h3>
            <p className={cn("text-xs", isDark ? "text-slate-300" : "text-slate-600")}>Sincronizado con la base de datos central de local</p>
          </div>
          <button 
            type="button"
            onClick={onClose} 
            aria-label="Cerrar control de caja"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 hover:bg-black/15 dark:hover:bg-white/10 rounded-full transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-gray-200 dark:border-white/10 shrink-0">
          {(
            [
              { id: 'control', label: 'Arqueo de Turno Activo', icon: <TrendingUp size={16} />, excel: false },
              { id: 'manager_excel', label: 'Cierre Encargado (Excel)', icon: <FileSpreadsheet size={16} />, excel: true },
              { id: 'history', label: 'Historial de Turnos', icon: <History size={16} />, excel: false },
            ] as const
          ).map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative flex-1 py-4 font-bold text-sm tracking-wide transition-colors flex items-center justify-center gap-2 cursor-pointer",
                  isActive
                    ? (tab.excel ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10" : "text-brand-gold bg-brand-gold/5")
                    : (tab.excel ? "text-emerald-600 dark:text-emerald-400 opacity-80 hover:opacity-100" : "opacity-65 hover:opacity-100")
                )}
              >
                {tab.icon}
                {tab.label}
                {isActive && (
                  <motion.span
                    layoutId="cash-modal-active-bar"
                    aria-hidden="true"
                    transition={{ type: "spring", stiffness: 480, damping: 34 }}
                    className={cn(
                      "absolute bottom-0 left-0 right-0 h-0.5",
                      tab.excel ? "bg-emerald-500" : "bg-brand-gold"
                    )}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Messages */}
        {(errorMessage || successMessage) && (
          <div className="px-6 pt-4 shrink-0">
            {errorMessage && (
              <div className="p-3.5 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-sm font-bold flex items-center gap-2">
                <AlertCircle size={16} />
                {errorMessage}
              </div>
            )}
            {successMessage && (
              <div className="p-3.5 bg-green-500/10 border border-green-500/20 text-green-500 rounded-xl text-sm font-bold flex items-center gap-2">
                <Info size={16} />
                {successMessage}
              </div>
            )}
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
          {activeTab === 'control' ? (
            !activeSession ? (
              // Closed State - Open Cash Form
              <div className="flex flex-col items-center py-8 text-center max-w-md mx-auto">
                <div className="w-16 h-16 rounded-full bg-brand-gold/20 flex items-center justify-center text-brand-gold mb-4">
                  <HandCoins size={32} />
                </div>
                <h3 className="font-display font-bold text-2xl mb-2">Apertura de Caja Obligatoria</h3>
                <p className="text-sm opacity-70 mb-6 leading-relaxed">
                  Antes de registrar ventas u operaciones en el punto de venta, debe ingresar el monto inicial o fondo fijo en el cajón de efectivo.
                </p>

                <form onSubmit={handleOpenDrawer} className="w-full space-y-4">
                  {storeSettings?.cashRegisters && storeSettings.cashRegisters.length > 0 && (
                    <div className="text-left mb-4">
                      <label className="block text-xs font-bold uppercase tracking-wider opacity-70 mb-1.5 text-center">Seleccionar Caja (Punto de Venta)</label>
                      <select
                        name="registerId"
                        required
                        className={cn(
                          "w-full px-4 py-3 text-center font-bold rounded-2xl border focus:outline-none focus:border-brand-gold transition-all appearance-none cursor-pointer",
                          isDark ? "bg-black/30 border-white/10 text-white" : "bg-gray-50 border-gray-200 text-gray-900"
                        )}
                      >
                        <option value="">-- Seleccione una caja --</option>
                        {storeSettings.cashRegisters.map(r => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="text-left">
                    <label className="block text-xs font-bold uppercase tracking-wider opacity-70 mb-1.5 text-center">Fondo de Apertura (Efectivo disponible)</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold opacity-50">$</span>
                      <input 
                        name="amount"
                        type="number"
                        inputMode="decimal"
                        step="any"
                        min={0}
                        className={cn(
                          "w-full pl-8 pr-4 py-3.5 text-xl text-center font-bold rounded-2xl border focus:outline-none focus:border-brand-gold transition-all",
                          isDark ? "bg-black/30 border-white/10 text-white" : "bg-gray-50 border-gray-200 text-gray-900"
                        )}
                        placeholder="0"
                      />
                    </div>
                  </div>

                  {(hasRole(currentUserProfile, 'admin') || hasRole(currentUserProfile, 'superadmin')) && (
                    <div className={cn("p-4 rounded-xl text-left border mt-4 text-sm", isDark ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")}>
                      <span className="font-bold flex items-center gap-2 mb-2">
                        Opciones de Administrador
                      </span>
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input type="checkbox" name="isPreOpen" value="true" className="w-4 h-4 text-brand-gold bg-black border-white/20 rounded focus:ring-brand-gold focus:ring-2 cursor-pointer" />
                        <span>Pre-aperturar caja sin fondo (un cajero confirmará el saldo después)</span>
                      </label>
                      <label className="block mt-4 mb-1 text-xs uppercase tracking-wider font-bold opacity-70">Hora real de apertura (Opcional)</label>
                      <input 
                        type="datetime-local" 
                        name="customTime"
                        className={cn(
                          "w-full px-3 py-2 text-sm font-bold rounded-lg border focus:outline-none",
                          isDark ? "bg-black/80 border-white/10 text-white" : "bg-white border-gray-300 text-gray-900"
                        )}
                      />
                    </div>
                  )}

                  <button type="submit" className="w-full py-4 bg-brand-gold text-brand-blue-dark font-black rounded-2xl hover:scale-[1.01] active:scale-95 transition-all shadow-lg shadow-brand-gold/15 mt-4">
                    Declarar Fondo e Iniciar Turno
                  </button>
                </form>
              </div>
            ) : (activeSession.adminOpened && !activeSession.cashierConfirmed) ? (
              // Cashier Confirmation State
              <div className="flex flex-col items-center py-8 text-center max-w-md mx-auto">
                <div className="w-16 h-16 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-500 mb-4 border border-blue-500/20">
                  <HandCoins size={32} />
                </div>
                <h3 className="font-display font-bold text-2xl mb-2 text-blue-600 dark:text-blue-400">Confirmar Efectivo Inicial</h3>
                <p className="text-sm opacity-70 mb-6 leading-relaxed">
                  El turno ya fue iniciado por un administrador a las {new Date(activeSession.openedAt).toLocaleTimeString('es-CL')}. 
                  Por favor, ingresa el monto en efectivo con el que recibes la caja para tomar el control.
                </p>

                <form onSubmit={handleCashierConfirmSetup} className="w-full space-y-4">
                  <div className="text-left">
                    <label className="block text-xs font-bold uppercase tracking-wider opacity-70 mb-1.5 text-center">Efectivo Recibido en Caja</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold opacity-50">$</span>
                      <input 
                        name="amount"
                        type="number"
                        inputMode="decimal"
                        step="any"
                        required
                        min={0}
                        className={cn(
                          "w-full pl-8 pr-4 py-3.5 text-xl text-center font-bold rounded-2xl border focus:outline-none focus:border-blue-500 transition-all",
                          isDark ? "bg-black/30 border-white/10 text-white" : "bg-gray-50 border-gray-200 text-gray-900"
                        )}
                        placeholder="0"
                      />
                    </div>
                  </div>
                  <button type="submit" className="w-full py-4 bg-blue-600 text-white font-black rounded-2xl hover:bg-blue-700 active:scale-95 transition-all shadow-lg shadow-blue-500/20">
                    Confirmar Monto y Tomar Control
                  </button>
                </form>
              </div>
            ) : (
              // Open State - Active Session Details
              <div className="space-y-6">
                {/* Meta details dashboard */}
                <div className={cn("p-5 rounded-2xl border grid grid-cols-1 md:grid-cols-3 gap-4", isDark ? "bg-white/5 border-white/5" : "bg-gray-50 border-gray-100")}>
                  <div>
                    <span className="text-[10px] font-bold text-gray-500 uppercase block">Cajero de Turno</span>
                    <span className="font-bold flex items-center gap-1.5 mt-1 text-sm">
                      <User size={14} className="opacity-60" />
                      {activeSession.openedByName || 'Desconocido'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-gray-500 uppercase block">Inicio del Turno</span>
                    <span className="font-bold flex items-center gap-1.5 mt-1 text-sm">
                      <Calendar size={14} className="opacity-60" />
                      {new Date(activeSession.openedAt).toLocaleTimeString('es-CL')} ({new Date(activeSession.openedAt).toLocaleDateString('es-CL')})
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-gray-500 uppercase block">Total Ventas en Turno</span>
                    <span className="font-bold text-brand-gold mt-1 text-sm block">
                      {sessionData?.sessionSalesCount || 0} registradas
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Ledger summary */}
                  <div className="space-y-6">
                    <div className={cn("p-6 rounded-3xl border flex flex-col h-full", isDark ? "bg-black/20 border-white/5" : "bg-white border-gray-100 shadow-sm")}>
                      <h4 className="font-bold text-sm tracking-wide uppercase opacity-70 mb-4 flex items-center gap-2 border-b pb-2">
                        <TrendingUp size={16} className="text-brand-gold" />
                        Flujo de Caja Físico (Efectivo)
                      </h4>

                      <div className="space-y-3.5 text-sm flex-1">
                        <div className="flex justify-between items-center">
                          <span className="opacity-65">Fondo Inicial:</span>
                          <span className="font-semibold font-mono">{formatPrice(activeSession.openingAmount)}</span>
                        </div>
                        <div className="flex justify-between items-center text-green-500">
                          <span>(+) Ventas Efectivo:</span>
                          {hasDeclaredCash ? (
                            <span className="font-semibold font-mono">+{formatPrice(sessionData?.salesCash || 0)}</span>
                          ) : (
                            <span className="filter blur-sm select-none opacity-50 font-mono">+$***.***</span>
                          )}
                        </div>
                        <div className="flex justify-between items-center text-green-400">
                          <span>(+) Aportes / Ingresos:</span>
                          {hasDeclaredCash ? (
                            <span className="font-semibold font-mono">+{formatPrice(sessionData?.incomes || 0)}</span>
                          ) : (
                            <span className="filter blur-sm select-none opacity-50 font-mono">+$***.***</span>
                          )}
                        </div>
                        <div className="flex justify-between items-center text-red-500 dark:text-red-400">
                          <span>(-) Egresos / Retiros:</span>
                          {hasDeclaredCash ? (
                            <span className="font-semibold font-mono">-{formatPrice(sessionData?.expenses || 0)}</span>
                          ) : (
                            <span className="filter blur-sm select-none opacity-50 font-mono">-$***.***</span>
                          )}
                        </div>
                        
                        <div className="border-t border-dashed border-gray-200 dark:border-white/10 pt-3 flex justify-between items-center font-bold text-base mt-2">
                          <span>Efectivo Esperado:</span>
                          {hasDeclaredCash ? (
                            <span className="font-semibold font-mono text-brand-gold">{formatPrice(sessionData?.expectedCashValue || 0)}</span>
                          ) : (
                            <span className="filter blur-sm select-none opacity-50 font-mono font-bold text-brand-gold">$***.***</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Payment methods list */}
                  <div className="space-y-6">
                    <div className={cn("p-6 rounded-3xl border flex flex-col h-full", isDark ? "bg-black/20 border-white/5" : "bg-white border-gray-100 shadow-sm")}>
                      <h4 className="font-bold text-sm tracking-wide uppercase opacity-70 mb-4 flex items-center gap-2 border-b pb-2">
                        <CircleDollarSign size={16} className="text-blue-400" />
                        Otros Medios de Pago (Auditoría)
                      </h4>

                      <div className="space-y-3">
                        {sessionData?.methodTotals.filter(m => m.method !== 'Efectivo').map((item, index) => {
                          let methodColor = "text-blue-500 bg-blue-500/10";
                          if (item.method.toLowerCase().includes('tarjeta')) methodColor = "text-purple-500 bg-purple-500/10";
                          if (item.method.toLowerCase().includes('transferencia')) methodColor = "text-cyan-500 bg-cyan-500/10";
                          if (item.method.toLowerCase().includes('llevar')) methodColor = "text-orange-500 bg-orange-500/10";

                          return (
                            <div key={index} className="flex justify-between items-center text-sm p-2 rounded-lg border border-transparent hover:border-gray-200 dark:hover:border-white/10 transition-colors">
                              <div className="flex items-center gap-2">
                                <span className={cn("px-2 py-1 rounded-md text-[10px] font-bold uppercase", methodColor)}>
                                  {item.method}
                                </span>
                              </div>
                              <div className="text-right font-mono">
                                <span className="font-bold">{formatPrice(item.total)}</span>
                                <span className="text-[10px] opacity-40 block">{item.count} transac.</span>
                              </div>
                            </div>
                          );
                        })}
                        {sessionData?.methodTotals.filter(m => m.method !== 'Efectivo').length === 0 && (
                          <p className="text-center py-6 text-xs opacity-50">No hay otros métodos de pago disponibles.</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Adjustments: Ingresos & Egresos */}
                <div className={cn("p-6 rounded-3xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                  <h4 className="font-bold text-sm uppercase opacity-75 mb-4 flex items-center gap-2">
                    <HandCoins size={16} /> Ajuste de Caja Registradora (Comprobación de Turno)
                  </h4>
                  <form onSubmit={handleCreateAdjustment} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold opacity-60 mb-1">Tipo de Ajuste</label>
                        <select
                          value={adjType}
                          onChange={(e) => setAdjType(e.target.value as any)}
                          className={cn("w-full px-3 py-2 text-sm font-bold rounded-lg border focus:outline-none", isDark ? "bg-black/30 border-white/10 text-white" : "bg-gray-50 border-gray-200 text-gray-900")}
                        >
                          <option value="expense">Egreso (-) (Retiro ordinario / Giga pago)</option>
                          <option value="income">Ingreso (+) (Ingreso de sencillo / Cambio)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold opacity-60 mb-1">Monto del Ajuste</label>
                        <input
                          type="number"
                          inputMode="decimal"
                          value={adjAmount}
                          required
                          min={0.01}
                          onChange={(e) => setAdjAmount(e.target.value)}
                          className={cn("w-full px-3 py-2 text-sm font-bold rounded-lg border focus:outline-none", isDark ? "bg-black/30 border-white/10 text-white" : "bg-gray-50 border-gray-200 text-gray-900")}
                          placeholder="0.00"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold opacity-60 mb-1">Motivo / Descripción</label>
                        <input
                          type="text"
                          value={adjReason}
                          required
                          onChange={(e) => setAdjReason(e.target.value)}
                          className={cn("w-full px-3 py-2 text-sm font-bold rounded-lg border focus:outline-none", isDark ? "bg-black/30 border-white/10 text-white" : "bg-gray-50 border-gray-200 text-gray-900")}
                          placeholder="Ej: Cambio de $20000"
                        />
                      </div>
                    </div>
                    <button type="submit" className="px-5 py-2.5 bg-brand-gold text-brand-blue-dark font-black rounded-xl hover:scale-105 active:scale-95 transition-all text-sm shadow">
                      Aplicar Ajuste de Caja
                    </button>
                  </form>

                  {/* List recent transactions */}
                  <div className="mt-4 border-t border-gray-200 dark:border-white/10 pt-4">
                    <h5 className="text-xs font-bold uppercase opacity-50 mb-3">Movimientos de Turno de Caja</h5>
                    <div className="space-y-2 max-h-[140px] overflow-y-auto custom-scrollbar">
                      {sessionData?.sessionTxs.length === 0 ? (
                        <p className="text-xs opacity-50 py-2">No se han registrado retiros o abonos de caja en este turno.</p>
                      ) : (
                        sessionData?.sessionTxs.map((tx) => (
                          <div key={tx.id} className={cn("p-2.5 rounded-lg border flex justify-between items-center text-xs", isDark ? "bg-black/20 border-white/5" : "bg-gray-50 border-gray-100")}>
                            <div>
                              <p className="font-bold flex items-center gap-1">
                                {tx.type === 'income' ? <ArrowUpRight size={12} className="text-green-500" /> : <ArrowDownLeft size={12} className="text-red-500" />}
                                {tx.reason}
                              </p>
                              <p className="opacity-50 text-[10px]">{new Date(tx.date).toLocaleTimeString()} - {tx.userName}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={cn("font-bold", tx.type === 'income' ? "text-green-500" : "text-red-500")}>
                                {tx.type === 'income' ? '+' : '-'}{formatPrice(tx.amount)}
                              </span>
                              <button 
                                type="button"
                                onClick={() => {
                                  // Mock print functionality for Retiro/Ingreso
                                  appToast(`Imprimiendo vale de ${tx.type === 'income' ? 'Ingreso' : 'Retiro'}: ${tx.reason} - ${formatPrice(tx.amount)}`, 'info');
                                }}
                                className="p-1 hover:bg-black/10 dark:hover:bg-white/10 rounded transition-colors text-brand-gold"
                                title="Imprimir Vale"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Closing Form */}
                <div className={cn("p-6 rounded-3xl border flex flex-col", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-300 shadow-sm")}>
                  <h4 className="font-bold text-sm tracking-wide uppercase opacity-75 mb-4 flex items-center gap-2">
                    <AlertCircle className="text-brand-gold" aria-hidden="true" />
                    Corte & Cierre de Caja (Arqueo Ciego)
                  </h4>
                  <p className="text-xs opacity-60 mb-4">
                    {!hasDeclaredCash 
                      ? "Realice el arqueo de caja físico ingresando el monto contado. (Puede usar la calculadora para mayor precisión)."
                      : "Verifique el descuadre. Si la diferencia es mayor a $5.000, debe ingresar un motivo."}
                  </p>

                  {!hasDeclaredCash ? (
                    <form onSubmit={handleDeclareCash} className="space-y-4">
                      
                      {/* Toggle Calculator */}
                      <div className="flex items-center gap-2 mb-3">
                        <button type="button" onClick={() => setIsCalculatorOpen(!isCalculatorOpen)} className="text-xs font-bold text-brand-gold hover:underline">
                          {isCalculatorOpen ? "Ocultar Calculadora de Billetes" : "Usar Calculadora de Billetes"}
                        </button>
                      </div>

                      {isCalculatorOpen ? (
                        <div className="space-y-3 p-4 rounded-xl border mb-4 bg-black/5 dark:bg-white/5 border-gray-200 dark:border-white/10">
                          <h5 className="font-bold text-xs uppercase opacity-70 mb-2">Conteo Físico</h5>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            {BILL_DENOMINATIONS.map(den => (
                              <div key={den} className="flex flex-col">
                                <label className="text-[11px] font-bold opacity-80 mb-1">{formatPrice(den)}</label>
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  min={0}
                                  value={billCounts[den] || ''}
                                  onChange={(e) => setBillCounts(prev => ({ ...prev, [den]: parseInt(e.target.value) || 0 }))}
                                  className={cn("px-2 py-1.5 text-sm font-bold rounded-lg border focus:outline-none text-center", isDark ? "bg-black/30 border-white/10 text-white" : "bg-white border-gray-200 text-gray-900")}
                                  placeholder="0 cant."
                                />
                              </div>
                            ))}
                          </div>
                          <div className="pt-3 border-t border-gray-200 dark:border-white/10 flex justify-between items-center text-sm font-bold uppercase">
                            <span>Total Contado:</span>
                            <span className="text-lg text-brand-gold">{formatPrice(calculatorTotal)}</span>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-xs font-bold opacity-70 mb-1.5">Monto de Efectivo Físico Contado ($)</label>
                          <input 
                            name="countedCash"
                            type="number"
                            inputMode="decimal"
                            step="any"
                            required
                            className={cn("w-full px-4 py-2.5 text-lg font-bold rounded-xl border focus:outline-none focus:border-brand-gold", isDark ? "bg-black/30 border-white/10 text-white" : "bg-gray-50 border-gray-200 text-gray-900")}
                            placeholder="Monto de dinero físico contado"
                          />
                        </div>
                      )}

                      <button type="submit" className="w-full py-3 bg-brand-gold text-brand-blue-dark font-black rounded-xl hover:scale-[1.01] transition-all">
                        Declarar Efectivo Físico y Ver Resultados
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl border bg-black/5 dark:bg-white/5 border-gray-200 dark:border-white/10">
                        <div className="flex justify-between items-center text-sm mb-2">
                          <span className="opacity-70 font-bold">Monto Declarado:</span>
                          <span className="font-mono font-bold">{formatPrice(declaredCash)}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm mb-2">
                          <span className="opacity-70 font-bold">Monto Esperado Sistema:</span>
                          <span className="font-mono font-bold text-brand-gold">{formatPrice(sessionData?.expectedCashValue || 0)}</span>
                        </div>
                        
                        <div className="border-t border-dashed border-gray-300 dark:border-white/20 my-3 pt-3 flex justify-between items-center font-bold">
                          <span>Diferencia (Descuadre):</span>
                          <span className={cn(
                            "font-mono text-lg",
                            (declaredCash - (sessionData?.expectedCashValue || 0)) > 0 ? "text-green-500" :
                            (declaredCash - (sessionData?.expectedCashValue || 0)) < 0 ? "text-red-500" :
                            "text-gray-500"
                          )}>
                            {(declaredCash - (sessionData?.expectedCashValue || 0)) > 0 ? '+' : ''}
                            {formatPrice(declaredCash - (sessionData?.expectedCashValue || 0))}
                          </span>
                        </div>
                        
                        {Math.abs(declaredCash - (sessionData?.expectedCashValue || 0)) > 5000 && (
                          <div className="mt-4 animate-in fade-in zoom-in duration-300">
                            <label className="block text-[10px] uppercase font-bold text-red-500 mb-1.5 flex items-center gap-1">
                              <AlertCircle size={12} /> Descuadre importante ({'>'} $5.000). Justifique el motivo: <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              value={varianceReasonInput}
                              onChange={(e) => setVarianceReasonInput(e.target.value)}
                              required
                              className={cn(
                                "w-full px-3 py-2 text-sm font-bold rounded-lg border border-red-500/50 focus:outline-none focus:border-red-500 bg-red-500/10 text-red-500 placeholder:text-red-500/50"
                              )}
                              placeholder="Ej: Billete falso, error en vuelto, dinero tomado para compras"
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex gap-3">
                        <button 
                          onClick={() => setHasDeclaredCash(false)} 
                          className="px-4 py-3 border font-bold rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-all text-sm flex-1 opacity-70"
                        >
                          Volver a Contar
                        </button>
                        <button 
                          onClick={handleCloseDrawerConfirm} 
                          className="px-6 py-3 bg-red-600 dark:bg-red-500/10 text-white dark:text-red-500 hover:bg-red-700 dark:hover:bg-red-500/20 font-black rounded-xl transition-all flex-[2] shadow-lg"
                        >
                          Cerrar Turno de Caja
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          ) : activeTab === 'manager_excel' ? (
            <Suspense fallback={<InlineSectionSkeleton isDark={isDark} rows={5} />}>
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
          ) : (
            // History Tab
            <div className="space-y-4">
              <h4 className="font-bold text-sm uppercase opacity-70 flex items-center gap-2">
                <History className="opacity-80" /> Registro Histórico de Cierres de Caja
              </h4>
              {/* Mobile cards */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {sortedSessions.map((session) => {
                  const finalExpected = session.openingAmount + (session.reportedSalesCash || 0) - (session.totalExpenses || 0);
                  const canManageSheets = Boolean(
                    currentUserProfile && (
                      hasRole(currentUserProfile, 'superadmin') ||
                      hasRole(currentUserProfile, 'admin') ||
                      hasRole(currentUserProfile, 'editor') ||
                      (currentUserProfile.role as string) === 'manager' ||
                      ((currentUserProfile.roles as string[]) || []).includes('manager')
                    )
                  );
                  const hasSheet = Boolean(session.managerCloseSheet);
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
                          <p className="font-bold text-sm tabular-nums">{new Date(session.openedAt).toLocaleDateString()}</p>
                          <p className={cn("text-xs mt-0.5 truncate", isDark ? "text-slate-400" : "text-slate-600")}>
                            {session.status === 'open' ? 'En curso' : 'Cerrada por ' + session.closedByName}
                          </p>
                        </div>
                        {session.status === 'open' ? (
                          <span className="text-[11px] font-bold uppercase text-emerald-600 dark:text-emerald-400 shrink-0">Abierta</span>
                        ) : session.variance !== undefined ? (
                          <span className={cn(
                            "text-sm font-mono tabular-nums font-bold shrink-0",
                            session.variance > 0 ? "text-emerald-600 dark:text-emerald-400" : session.variance < 0 ? "text-red-600 dark:text-red-400" : "opacity-60"
                          )}>
                            {session.variance > 0 ? '+' : ''}{formatPrice(session.variance)}
                          </span>
                        ) : null}
                      </div>

                      <div className={cn("grid grid-cols-3 gap-2 pt-2.5 border-t text-xs", isDark ? "border-white/10" : "border-slate-200")}>
                        <div>
                          <p className={cn("text-[11px]", isDark ? "text-slate-400" : "text-slate-500")}>Apertura</p>
                          <p className="font-mono tabular-nums font-semibold mt-0.5">{formatPrice(session.openingAmount)}</p>
                        </div>
                        <div>
                          <p className={cn("text-[11px]", isDark ? "text-slate-400" : "text-slate-500")}>Cierre</p>
                          <p className="font-mono tabular-nums font-semibold mt-0.5">{session.status === 'closed' ? formatPrice(session.closingAmount || 0) : '—'}</p>
                        </div>
                        <div className="text-right">
                          <p className={cn("text-[11px]", isDark ? "text-slate-400" : "text-slate-500")}>Sistema</p>
                          <p className="font-mono tabular-nums font-semibold mt-0.5">{formatPrice(finalExpected)}</p>
                        </div>
                      </div>

                      {session.status === 'closed' && session.varianceReason && (
                        <p className="text-xs text-red-500 dark:text-red-400">Nota: {session.varianceReason}</p>
                      )}

                      {session.status === 'closed' && (
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setExcelTargetSessionId(session.id);
                              setActiveTab('manager_excel');
                            }}
                            className={cn(
                              "flex-1 min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer",
                              !hasSheet && canManageSheets
                                ? "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-600"
                                : isDark
                                  ? "border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10"
                                  : "border-emerald-600/30 text-emerald-800 hover:bg-emerald-50"
                            )}
                          >
                            {!hasSheet
                              ? (canManageSheets ? 'Rellenar Excel' : 'Ver Excel')
                              : (canManageSheets ? 'Editar Excel' : 'Ver Excel')}
                          </button>
                          <button
                            type="button"
                            onClick={() => appToast(`Imprimiendo Reporte Cierre Z para la caja ${session.id}...`, 'info')}
                            className={cn("min-h-[44px] px-4 rounded-xl transition-all text-xs uppercase font-bold flex items-center justify-center border", isDark ? "border-brand-gold/25 text-brand-gold hover:bg-brand-gold/10" : "border-brand-blue/25 text-brand-blue hover:bg-brand-blue/10")}
                          >
                            Rep. Z
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                {sortedSessions.length === 0 && (
                  <p className="py-6 text-center opacity-60 text-xs">No se han registrado cierres de caja en este local.</p>
                )}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-white/10 pb-2">
                      <th className="pb-3 text-gray-500 font-bold font-display">Fecha</th>
                      <th className="pb-3 text-gray-500 font-bold font-display">Apertura</th>
                      <th className="pb-3 text-gray-500 font-bold font-display">Cierre</th>
                      <th className="pb-3 text-gray-500 font-bold font-display text-right">Efectivo Sistema</th>
                      <th className="pb-3 text-gray-500 font-bold font-display text-right">Descuadre</th>
                      <th className="pb-3 text-gray-500 font-bold font-display text-right w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                    {sortedSessions.map((session) => {
                      const finalExpected = session.openingAmount + (session.reportedSalesCash || 0) - (session.totalExpenses || 0);
                      return (
                        <tr key={session.id} className="hover:bg-black/5 dark:hover:bg-white/5">
                          <td className="py-3.5 whitespace-nowrap pr-2">
                            <p className="font-bold">{new Date(session.openedAt).toLocaleDateString()}</p>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300">{session.status === 'open' ? 'En curso' : 'Cerrada por ' + session.closedByName}</p>
                          </td>
                          <td className="py-3.5 font-mono tabular-nums font-bold">{formatPrice(session.openingAmount)}</td>
                          <td className="py-3.5 font-mono tabular-nums">
                            {session.status === 'closed' ? formatPrice(session.closingAmount || 0) : <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold uppercase">Abierta</span>}
                          </td>
                          <td className="py-3.5 font-mono tabular-nums text-right">{formatPrice(finalExpected)}</td>
                          <td className="py-3.5 font-mono tabular-nums text-right font-bold">
                            {session.status === 'closed' && session.variance !== undefined ? (
                              <div className="flex flex-col items-end">
                                <span className={session.variance > 0 ? "text-green-500" : session.variance < 0 ? "text-red-500" : "opacity-60"}>
                                  {session.variance > 0 ? '+' : ''}{formatPrice(session.variance)}
                                </span>
                                {session.varianceReason && (
                                  <span className="text-[11px] text-red-400 max-w-[120px] truncate" title={session.varianceReason}>
                                    Nota: {session.varianceReason}
                                  </span>
                                )}
                              </div>
                            ) : '-'}
                          </td>
                          <td className="py-3.5 text-right pl-2 whitespace-nowrap">
                            {session.status === 'closed' && (
                              <div className="inline-flex items-center gap-1.5">
                                {(() => {
                                  const canManageSheets = Boolean(
                                    currentUserProfile && (
                                      hasRole(currentUserProfile, 'superadmin') ||
                                      hasRole(currentUserProfile, 'admin') ||
                                      hasRole(currentUserProfile, 'editor') ||
                                      (currentUserProfile.role as string) === 'manager' ||
                                      ((currentUserProfile.roles as string[]) || []).includes('manager')
                                    )
                                  );
                                  const hasSheet = Boolean(session.managerCloseSheet);
                                  return (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setExcelTargetSessionId(session.id);
                                        setActiveTab('manager_excel');
                                      }}
                                      className={cn(
                                        "px-2.5 py-1.5 rounded text-[11px] font-bold border transition-colors cursor-pointer",
                                        !hasSheet && canManageSheets
                                          ? "bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-600"
                                          : isDark
                                            ? "border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10"
                                            : "border-emerald-600/30 text-emerald-800 hover:bg-emerald-50"
                                      )}
                                      title="Abrir este turno en la planilla tipo Excel"
                                    >
                                      {!hasSheet
                                        ? (canManageSheets ? 'Rellenar Excel' : 'Ver Excel')
                                        : (canManageSheets ? 'Editar Excel' : 'Ver Excel')}
                                    </button>
                                  );
                                })()}
                                <button 
                                  onClick={() => appToast(`Imprimiendo Reporte Cierre Z para la caja ${session.id}...`, 'info')}
                                  className={cn("p-1.5 rounded transition-all text-[11px] uppercase font-bold flex items-center justify-center border", isDark ? "border-brand-gold/20 text-brand-gold hover:bg-brand-gold/10" : "border-brand-blue/20 text-brand-blue hover:bg-brand-blue/10")}
                                  title="Imprimir Reporte Z"
                                >
                                  Rep. Z
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {sortedSessions.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-6 text-center opacity-50 text-xs">No se han registrado cierres de caja en este local.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          </motion.div>
        </div>
        
        {/* Footer info lock badge */}
        <div className="p-4 bg-black/10 dark:bg-white/5 text-[10px] text-center shrink-0 tracking-wide font-mono uppercase opacity-65 flex items-center justify-center gap-1.5 border-t border-gray-200 dark:border-white/5">
           🔒 Base de datos cifrada y sincronizada para {currentUserProfile?.tenantId ? `Local ID: ${currentUserProfile.tenantId}` : 'SI360 Business Cloud'}
        </div>
      </div>
    </div>
  );
}
