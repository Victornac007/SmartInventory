import React, { useState, useMemo, useEffect } from 'react';
import {
  Table as TableIcon,
  Plus,
  Trash2,
  Download,
  Save,
  CheckCircle2,
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Columns,
  Rows,
  Calculator,
  Printer,
  History,
  RefreshCw,
  FileSpreadsheet,
  Edit3,
} from 'lucide-react';
import {
  CashSession,
  CashTransaction,
  Sale,
  StoreSettings,
  UserProfile,
  Order,
  CashCloseModalityConfig,
  CashCloseModalityEntry,
  ManagerCashCloseSheetData,
} from '../types';
import { cn } from '../lib/utils';

export const DEFAULT_CASH_CLOSE_MODALITIES: CashCloseModalityConfig[] = [
  {
    id: 'be_1',
    code: 'BE-01',
    label: 'Banco Estado (Máquina 1)',
    group: 'pos_bancario',
    systemMatchKeys: ['banco estado 1', 'banco estado m1', 'compraquí 1', 'compraqui 1', 'tarjeta', 'debito', 'débito', 'credito', 'crédito', 'redcompra'],
  },
  {
    id: 'be_2',
    code: 'BE-02',
    label: 'Banco Estado (Máquina 2)',
    group: 'pos_bancario',
    systemMatchKeys: ['banco estado 2', 'banco estado m2', 'compraquí 2', 'compraqui 2'],
  },
  {
    id: 'mercadopago',
    code: 'MP-01',
    label: 'Mercado Pago',
    group: 'pos_bancario',
    systemMatchKeys: ['mercado pago', 'mercadopago', 'mp'],
  },
  {
    id: 'amipass',
    code: 'AMI',
    label: 'Amipass',
    group: 'alimentacion',
    systemMatchKeys: ['amipass', 'amypass', 'ami pass'],
  },
  {
    id: 'pluxee',
    code: 'PLX',
    label: 'Pluxee (ex Sodexo)',
    group: 'alimentacion',
    systemMatchKeys: ['pluxee', 'sodexo'],
  },
  {
    id: 'edenred',
    code: 'EDN',
    label: 'Edenred (Ticket Restaurant)',
    group: 'alimentacion',
    systemMatchKeys: ['edenred', 'eden red', 'ticket restaurant', 'junaeb'],
  },
  {
    id: 'transferencia',
    code: 'TRF',
    label: 'Transferencia Bancaria',
    group: 'transferencia',
    systemMatchKeys: ['transferencia', 'transf'],
  },
  {
    id: 'efectivo',
    code: 'EFE',
    label: 'Efectivo en Caja',
    group: 'efectivo',
    systemMatchKeys: ['efectivo', 'cash'],
  },
];

const EXPENSE_INCOME_CATEGORIES = [
  'Insumos / Compras Cocina',
  'Pago a Proveedor',
  'Retiro Parcial Encargado',
  'Pago Repartidor / Delivery',
  'Aporte de Sencillo / Cambio',
  'Adelanto / Personal',
  'Gastos Varios Local',
];

interface ManagerCashCloseSheetProps {
  isDark: boolean;
  currentUserProfile: UserProfile | null;
  cashSessions: CashSession[];
  cashTransactions: CashTransaction[];
  sales: Sale[];
  orders: Order[];
  storeSettings: StoreSettings;
  updateStoreSettings?: (settings: Partial<StoreSettings>) => void;
  addCashSession: (session: CashSession) => Promise<void> | void;
  updateCashSession: (session: CashSession) => Promise<void> | void;
  addCashTransaction: (tx: CashTransaction) => Promise<void> | void;
  updateCashTransaction?: (tx: CashTransaction) => Promise<void> | void;
  deleteCashTransaction?: (id: string) => Promise<void> | void;
  formatPrice?: (val: number) => string;
}

export function ManagerCashCloseSheet({
  isDark,
  currentUserProfile,
  cashSessions,
  cashTransactions,
  sales,
  orders,
  storeSettings,
  updateStoreSettings,
  addCashSession,
  updateCashSession,
  addCashTransaction,
  updateCashTransaction,
  deleteCashTransaction,
  formatPrice: externalFormatPrice,
}: ManagerCashCloseSheetProps) {
  const formatPrice = useMemo(() => {
    if (externalFormatPrice) return externalFormatPrice;
    return (val: number) =>
      new Intl.NumberFormat('es-CL', {
        style: 'currency',
        currency: 'CLP',
        maximumFractionDigits: 0,
      }).format(val || 0);
  }, [externalFormatPrice]);

  // Layout orientation: 'rows' (vertical Excel table) or 'columns' (horizontal Excel matrix)
  const [gridOrientation, setGridOrientation] = useState<'rows' | 'columns'>(() => {
    const saved = localStorage.getItem('si360_cash_close_orientation');
    return saved === 'columns' ? 'columns' : 'rows';
  });

  const handleToggleOrientation = (mode: 'rows' | 'columns') => {
    setGridOrientation(mode);
    localStorage.setItem('si360_cash_close_orientation', mode);
  };

  // Active open session or selected historical session
  const activeSession = useMemo(
    () => cashSessions.find(s => s.status === 'open'),
    [cashSessions]
  );

  const closedSessions = useMemo(
    () =>
      cashSessions
        .filter(s => s.status === 'closed')
        .sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime()),
    [cashSessions]
  );

  const [selectedSessionId, setSelectedSessionId] = useState<string>('active');
  const [shiftLabel, setShiftLabel] = useState<string>('Turno Día / Cierre General');
  const [managerNotes, setManagerNotes] = useState<string>('');
  const [openingFundInput, setOpeningFundInput] = useState<number>(activeSession?.openingAmount || 0);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [isSavingSheet, setIsSavingSheet] = useState(false);

  // New modality modal/inline state
  const [showAddModality, setShowAddModality] = useState(false);
  const [newModalityLabel, setNewModalityLabel] = useState('');
  const [newModalityCode, setNewModalityCode] = useState('');
  const [newModalityGroup, setNewModalityGroup] = useState<CashCloseModalityConfig['group']>('pos_bancario');

  // Configured modalities from storeSettings or defaults
  const configuredModalities: CashCloseModalityConfig[] = useMemo(() => {
    if (storeSettings?.cashCloseModalities && storeSettings.cashCloseModalities.length > 0) {
      return storeSettings.cashCloseModalities;
    }
    return DEFAULT_CASH_CLOSE_MODALITIES;
  }, [storeSettings?.cashCloseModalities]);

  const inspectedSession = useMemo(() => {
    if (selectedSessionId === 'active') return activeSession || null;
    return cashSessions.find(s => s.id === selectedSessionId) || null;
  }, [selectedSessionId, activeSession, cashSessions]);

  const isViewingClosedHistory = Boolean(inspectedSession && inspectedSession.status === 'closed');

  // Filter sales belonging to the current turn (or today if no session is open)
  const relevantSales = useMemo(() => {
    if (inspectedSession) {
      const start = inspectedSession.openedAt;
      const end = inspectedSession.closedAt;
      return sales.filter(s => s.date >= start && (!end || s.date <= end));
    }
    const todayStr = new Date().toISOString().split('T')[0];
    const localTodayStr = new Date().toLocaleDateString('en-CA');
    return sales.filter(s => {
      const d = s.date.split('T')[0];
      return d === todayStr || d === localTodayStr;
    });
  }, [inspectedSession, sales]);

  // Filter cash transactions (retiros / ingresos) for the current turn (or today if no session open)
  const relevantTransactions = useMemo(() => {
    if (inspectedSession) {
      return cashTransactions
        .filter(t => t.sessionId === inspectedSession.id)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }
    const todayStr = new Date().toISOString().split('T')[0];
    return cashTransactions
      .filter(t => t.date.startsWith(todayStr) || t.sessionId === 'daily_sheet')
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [inspectedSession, cashTransactions]);

  // Calculate system POS totals per modality for automatic reference
  const systemTotalsByModality = useMemo(() => {
    const totals: Record<string, { amount: number; count: number }> = {};
    configuredModalities.forEach(m => {
      totals[m.id] = { amount: 0, count: 0 };
    });

    const matchModalityId = (rawMethod: string): string => {
      const norm = (rawMethod || 'Efectivo').trim().toLowerCase();
      if (norm === 'efectivo' || norm === 'cash') return 'efectivo';
      if (norm.includes('transferencia') || norm.includes('transf')) return 'transferencia';
      if (norm.includes('amipass') || norm.includes('amypass')) return 'amipass';
      if (norm.includes('pluxee') || norm.includes('sodexo')) return 'pluxee';
      if (norm.includes('edenred') || norm.includes('eden red') || norm.includes('junaeb')) return 'edenred';
      if (norm.includes('mercado pago') || norm.includes('mercadopago')) return 'mercadopago';
      if (norm.includes('banco estado 2') || norm.includes('m2') || norm.includes('maquina 2') || norm.includes('máquina 2')) return 'be_2';
      if (norm.includes('banco estado') || norm.includes('tarjeta') || norm.includes('debito') || norm.includes('débito') || norm.includes('credito') || norm.includes('crédito')) return 'be_1';

      // Check custom modalities
      for (const mod of configuredModalities) {
        if (mod.label.toLowerCase() === norm || mod.code.toLowerCase() === norm) {
          return mod.id;
        }
        if (mod.systemMatchKeys?.some(k => norm.includes(k.toLowerCase()))) {
          return mod.id;
        }
      }
      return 'be_1';
    };

    relevantSales.forEach(sale => {
      if (sale.payments && sale.payments.length > 0) {
        sale.payments.forEach(sp => {
          const targetId = matchModalityId(sp.method);
          if (!totals[targetId]) totals[targetId] = { amount: 0, count: 0 };
          totals[targetId].amount += sp.amount || 0;
          totals[targetId].count += 1;
        });
      } else {
        const targetId = matchModalityId(sale.paymentMethod || 'Efectivo');
        if (!totals[targetId]) totals[targetId] = { amount: 0, count: 0 };
        totals[targetId].amount += sale.totalAmount || 0;
        totals[targetId].count += 1;
      }
    });

    return totals;
  }, [relevantSales, configuredModalities]);

  // Spreadsheet rows state for modalities
  const [entries, setEntries] = useState<Record<string, CashCloseModalityEntry>>({});

  // 1. Initialize editable manager draft ONLY when inspected session or history mode changes
  useEffect(() => {
    if (inspectedSession) {
      setOpeningFundInput(inspectedSession.openingAmount || 0);
    }
    const savedSheet = inspectedSession?.managerCloseSheet;
    if (savedSheet) {
      setShiftLabel(savedSheet.shiftLabel || 'Turno Día / Cierre General');
      setManagerNotes(savedSheet.notes || '');
      const map: Record<string, CashCloseModalityEntry> = {};
      configuredModalities.forEach(mod => {
        const found = savedSheet.modalities?.find(m => m.modalityId === mod.id);
        const sys = systemTotalsByModality[mod.id] || { amount: 0, count: 0 };
        map[mod.id] = found
          ? { ...found, systemAmount: isViewingClosedHistory ? found.systemAmount : sys.amount }
          : {
              modalityId: mod.id,
              code: mod.code,
              label: mod.label,
              group: mod.group,
              voucherCount: sys.count,
              declaredAmount: 0,
              tipAmount: 0,
              systemAmount: sys.amount,
              batchOrNote: '',
            };
      });
      savedSheet.modalities?.forEach(m => {
        if (!map[m.modalityId]) {
          map[m.modalityId] = m;
        }
      });
      setEntries(map);
    } else {
      const fresh: Record<string, CashCloseModalityEntry> = {};
      configuredModalities.forEach(mod => {
        const sys = systemTotalsByModality[mod.id] || { amount: 0, count: 0 };
        fresh[mod.id] = {
          modalityId: mod.id,
          code: mod.code,
          label: mod.label,
          group: mod.group,
          voucherCount: sys.count,
          declaredAmount: 0,
          tipAmount: 0,
          systemAmount: sys.amount,
          batchOrNote: '',
        };
      });
      setEntries(fresh);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inspectedSession?.id, isViewingClosedHistory]);

  // 2. Sync live system totals without overwriting unsaved local manager edits
  useEffect(() => {
    if (isViewingClosedHistory) return;
    setEntries(prev => {
      const next: Record<string, CashCloseModalityEntry> = { ...prev };
      configuredModalities.forEach(mod => {
        const existing = prev[mod.id];
        const sys = systemTotalsByModality[mod.id] || { amount: 0, count: 0 };
        if (existing) {
          next[mod.id] = {
            ...existing,
            code: mod.code,
            label: mod.label,
            group: mod.group,
            systemAmount: sys.amount,
          };
        } else {
          next[mod.id] = {
            modalityId: mod.id,
            code: mod.code,
            label: mod.label,
            group: mod.group,
            voucherCount: sys.count,
            declaredAmount: 0,
            tipAmount: 0,
            systemAmount: sys.amount,
            batchOrNote: '',
          };
        }
      });
      return next;
    });
  }, [configuredModalities, systemTotalsByModality, isViewingClosedHistory]);

  const updateEntryField = (
    modalityId: string,
    field: keyof CashCloseModalityEntry,
    value: string | number
  ) => {
    if (isViewingClosedHistory) return;
    setEntries(prev => {
      const current = prev[modalityId];
      if (!current) return prev;
      return {
        ...prev,
        [modalityId]: {
          ...current,
          [field]: value,
        },
      };
    });
  };

  const handleCopySystemAmountsToDeclared = () => {
    if (isViewingClosedHistory) return;
    setEntries(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(id => {
        const sys = systemTotalsByModality[id] || { amount: 0, count: 0 };
        next[id] = {
          ...next[id],
          declaredAmount: sys.amount,
          voucherCount: sys.count || next[id].voucherCount,
        };
      });
      return next;
    });
    setStatusBanner({
      type: 'info',
      text: 'Se cargaron los montos del sistema POS como base en la planilla. Ahora puedes ajustar cada máquina.',
    });
  };

  const handleAddCustomModality = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModalityLabel.trim()) return;
    const id = `mod_${Date.now()}`;
    const code = newModalityCode.trim().toUpperCase() || `M-${configuredModalities.length + 1}`;
    const newMod: CashCloseModalityConfig = {
      id,
      code,
      label: newModalityLabel.trim(),
      group: newModalityGroup,
    };
    const updatedList = [...configuredModalities, newMod];
    updateStoreSettings?.({ cashCloseModalities: updatedList });
    setNewModalityLabel('');
    setNewModalityCode('');
    setShowAddModality(false);
  };

  const handleRemoveModality = (modId: string) => {
    if (configuredModalities.length <= 1) return;
    const updatedList = configuredModalities.filter(m => m.id !== modId);
    updateStoreSettings?.({ cashCloseModalities: updatedList });
  };

  // --- Cash Withdrawals (Retiros/Gastos) & Incomes (Ingresos) Excel Sub-table State ---
  const [newTxType, setNewTxType] = useState<'expense' | 'income'>('expense');
  const [newTxCategory, setNewTxCategory] = useState<string>(EXPENSE_INCOME_CATEGORIES[0]);
  const [newTxReason, setNewTxReason] = useState<string>('');
  const [newTxPaymentMethod, setNewTxPaymentMethod] = useState<string>('Efectivo');
  const [newTxAmount, setNewTxAmount] = useState<string>('');
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [editingTxDraft, setEditingTxDraft] = useState<{
    type: 'expense' | 'income';
    category: string;
    reason: string;
    amount: string;
    paymentMethod: string;
  } | null>(null);

  const handleAddMovementRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewingClosedHistory) return;
    const amountNum = Number(newTxAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setStatusBanner({ type: 'error', text: 'Ingresa un monto válido mayor a $0 para el movimiento de caja.' });
      return;
    }
    if (!newTxReason.trim()) {
      setStatusBanner({ type: 'error', text: 'Ingresa una breve descripción del retiro o ingreso de caja.' });
      return;
    }

    let targetSessionId = activeSession?.id || 'daily_sheet';
    // If no active session exists yet, automatically open one so transactions are properly bound
    if (!activeSession && currentUserProfile) {
      const newSessionId = `session_${Date.now()}`;
      targetSessionId = newSessionId;
      await addCashSession({
        id: newSessionId,
        openedAt: new Date().toISOString(),
        openedBy: currentUserProfile.id,
        openedByName: currentUserProfile.displayName || currentUserProfile.email,
        openingAmount: openingFundInput || 0,
        cashierConfirmed: true,
        status: 'open',
      });
    }

    await addCashTransaction({
      id: `tx_${Date.now()}`,
      sessionId: targetSessionId,
      type: newTxType,
      category: newTxCategory,
      amount: amountNum,
      reason: newTxReason.trim(),
      paymentMethod: newTxPaymentMethod,
      date: new Date().toISOString(),
      userId: currentUserProfile?.id || 'manager',
      userName: currentUserProfile?.displayName || currentUserProfile?.email || 'Encargado',
      sourceModule: 'manager_excel_close',
    });

    setNewTxAmount('');
    setNewTxReason('');
    setStatusBanner({
      type: 'success',
      text: `${newTxType === 'expense' ? 'Retiro / Gasto' : 'Ingreso de Caja'} registrado en la planilla.`,
    });
  };

  const handleSaveEditedTx = async (tx: CashTransaction) => {
    if (!editingTxDraft || !updateCashTransaction) return;
    const amountNum = Number(editingTxDraft.amount);
    if (isNaN(amountNum) || amountNum <= 0 || !editingTxDraft.reason.trim()) return;
    await updateCashTransaction({
      ...tx,
      type: editingTxDraft.type,
      category: editingTxDraft.category,
      reason: editingTxDraft.reason.trim(),
      amount: amountNum,
      paymentMethod: editingTxDraft.paymentMethod,
    });
    setEditingTxId(null);
    setEditingTxDraft(null);
  };

  // --- Spreadsheet Totals & Formulas ---
  const orderedEntryList: CashCloseModalityEntry[] = useMemo(() => {
    return configuredModalities.map(mod => {
      const e = entries[mod.id];
      const sys = systemTotalsByModality[mod.id] || { amount: 0, count: 0 };
      return (
        e || {
          modalityId: mod.id,
          code: mod.code,
          label: mod.label,
          group: mod.group,
          voucherCount: sys.count,
          declaredAmount: 0,
          tipAmount: 0,
          systemAmount: sys.amount,
          batchOrNote: '',
        }
      );
    });
  }, [configuredModalities, entries, systemTotalsByModality]);

  const summary = useMemo(() => {
    let totalDeclaredAll = 0;
    let totalSystemAll = 0;
    let totalTipsAll = 0;
    let totalVouchersAll = 0;
    let totalCashDeclared = 0;
    let totalCashSystem = 0;
    let totalPosMachines = 0;
    let totalBancoEstado = 0;
    let totalFoodCards = 0;
    let totalTransfers = 0;

    orderedEntryList.forEach(row => {
      const decl = Number(row.declaredAmount) || 0;
      const sys = Number(row.systemAmount) || 0;
      const tips = Number(row.tipAmount) || 0;
      const count = Number(row.voucherCount) || 0;

      totalDeclaredAll += decl;
      totalSystemAll += sys;
      totalTipsAll += tips;
      totalVouchersAll += count;

      if (row.group === 'efectivo' || row.modalityId === 'efectivo') {
        totalCashDeclared += decl;
        totalCashSystem += sys;
      } else if (row.group === 'pos_bancario') {
        totalPosMachines += decl;
        if (row.modalityId.startsWith('be_') || row.label.toLowerCase().includes('banco estado')) {
          totalBancoEstado += decl;
        }
      } else if (row.group === 'alimentacion') {
        totalFoodCards += decl;
      } else if (row.group === 'transferencia') {
        totalTransfers += decl;
      }
    });

    const totalExpenses = relevantTransactions
      .filter(t => t.type === 'expense')
      .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

    const totalCashExpenses = relevantTransactions
      .filter(t => t.type === 'expense' && (!t.paymentMethod || t.paymentMethod === 'Efectivo'))
      .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

    const totalIncomes = relevantTransactions
      .filter(t => t.type === 'income')
      .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

    const totalCashIncomes = relevantTransactions
      .filter(t => t.type === 'income' && (!t.paymentMethod || t.paymentMethod === 'Efectivo'))
      .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

    const openingAmount = inspectedSession ? inspectedSession.openingAmount : openingFundInput;
    const expectedCashInDrawer = openingAmount + totalCashSystem + totalCashIncomes - totalCashExpenses;
    const netCashToDeliver = openingAmount + totalCashDeclared + totalCashIncomes - totalCashExpenses;
    const cashVariance = totalCashDeclared - totalCashSystem;
    const totalVarianceAll = totalDeclaredAll - totalSystemAll;
    const netTurnRevenueAfterExpenses = totalDeclaredAll + totalIncomes - totalExpenses;

    return {
      openingAmount,
      totalDeclaredAll,
      totalSystemAll,
      totalTipsAll,
      totalVouchersAll,
      totalCashDeclared,
      totalCashSystem,
      totalPosMachines,
      totalBancoEstado,
      totalFoodCards,
      totalTransfers,
      totalExpenses,
      totalCashExpenses,
      totalIncomes,
      totalCashIncomes,
      expectedCashInDrawer,
      netCashToDeliver,
      cashVariance,
      totalVarianceAll,
      netTurnRevenueAfterExpenses,
    };
  }, [orderedEntryList, relevantTransactions, inspectedSession, openingFundInput]);

  const buildSheetPayload = (): ManagerCashCloseSheetData => ({
    updatedAt: new Date().toISOString(),
    managerName: currentUserProfile?.displayName || currentUserProfile?.email || 'Encargado',
    shiftLabel,
    notes: managerNotes,
    modalities: orderedEntryList,
    totalDeclaredAll: summary.totalDeclaredAll,
    totalSystemAll: summary.totalSystemAll,
    totalCashDeclared: summary.totalCashDeclared,
    totalPosMachines: summary.totalPosMachines,
    totalFoodCards: summary.totalFoodCards,
    totalTransfers: summary.totalTransfers,
    totalIncomes: summary.totalIncomes,
    totalExpenses: summary.totalExpenses,
    expectedCashInDrawer: summary.expectedCashInDrawer,
    cashVariance: summary.cashVariance,
  });

  // Save draft into active session without closing the drawer
  const handleSaveSheetDraft = async () => {
    if (isViewingClosedHistory) return;
    setIsSavingSheet(true);
    setStatusBanner(null);
    try {
      const payload = buildSheetPayload();
      if (activeSession) {
        await updateCashSession({
          ...activeSession,
          openingAmount: openingFundInput,
          managerCloseSheet: payload,
        });
      } else if (currentUserProfile) {
        await addCashSession({
          id: `session_${Date.now()}`,
          openedAt: new Date().toISOString(),
          openedBy: currentUserProfile.id,
          openedByName: currentUserProfile.displayName || currentUserProfile.email,
          openingAmount: openingFundInput,
          cashierConfirmed: true,
          managerCloseSheet: payload,
          status: 'open',
        });
      }
      setStatusBanner({
        type: 'success',
        text: 'Planilla de Cierre guardada en la nube. Puedes seguir editando cuando quieras.',
      });
    } catch (err: any) {
      setStatusBanner({
        type: 'error',
        text: err?.message || 'No se pudo guardar el borrador de la planilla.',
      });
    } finally {
      setIsSavingSheet(false);
    }
  };

  // Finalize and close the cash register turn with this Excel sheet
  const handleFinalizeAndCloseSession = async () => {
    if (isViewingClosedHistory) return;
    setStatusBanner(null);

    const openOrders = (orders || []).filter(o => o.status !== 'paid');
    if (openOrders.length > 0) {
      setStatusBanner({
        type: 'error',
        text: `No se puede cerrar el turno aún: hay ${openOrders.length} comanda(s) abierta(s) sin cobrar en Mesas o Mostrador.`,
      });
      return;
    }

    setIsSavingSheet(true);
    try {
      const payload = buildSheetPayload();
      const nowIso = new Date().toISOString();
      if (activeSession) {
        await updateCashSession({
          ...activeSession,
          openingAmount: openingFundInput,
          closedAt: nowIso,
          closedBy: currentUserProfile?.id || 'manager',
          closedByName: currentUserProfile?.displayName || currentUserProfile?.email || 'Encargado',
          closingAmount: summary.netCashToDeliver,
          reportedSalesCash: summary.totalCashDeclared,
          totalExpenses: summary.totalExpenses,
          totalIncomes: summary.totalIncomes,
          variance: summary.totalVarianceAll,
          varianceReason: managerNotes || undefined,
          managerCloseSheet: payload,
          status: 'closed',
        });
      } else if (currentUserProfile) {
        const newId = `session_${Date.now()}`;
        await addCashSession({
          id: newId,
          openedAt: nowIso,
          openedBy: currentUserProfile.id,
          openedByName: currentUserProfile.displayName || currentUserProfile.email,
          openingAmount: openingFundInput,
          closedAt: nowIso,
          closedBy: currentUserProfile.id,
          closedByName: currentUserProfile.displayName || currentUserProfile.email,
          closingAmount: summary.netCashToDeliver,
          reportedSalesCash: summary.totalCashDeclared,
          totalExpenses: summary.totalExpenses,
          totalIncomes: summary.totalIncomes,
          variance: summary.totalVarianceAll,
          varianceReason: managerNotes || undefined,
          managerCloseSheet: payload,
          status: 'closed',
        });
      }
      setStatusBanner({
        type: 'success',
        text: '¡Cierre de Caja del Encargado finalizado y archivado con éxito!',
      });
    } catch (err: any) {
      setStatusBanner({
        type: 'error',
        text: err?.message || 'Error al cerrar la caja.',
      });
    } finally {
      setIsSavingSheet(false);
    }
  };

  // Export Excel-compatible CSV (with UTF-8 BOM and semicolon separator for Spanish Excel)
  const handleExportExcelCSV = () => {
    const dateStr = inspectedSession
      ? new Date(inspectedSession.openedAt).toLocaleDateString('es-CL')
      : new Date().toLocaleDateString('es-CL');

    const lines: string[] = [];
    lines.push(`PLANILLA ESPECIAL DE CIERRE DE CAJA (ENCARGADO);${dateStr};${shiftLabel}`);
    lines.push(`Responsable;${currentUserProfile?.displayName || currentUserProfile?.email || 'Encargado'}`);
    lines.push('');
    lines.push('1. ARQUEO POR MODALIDAD Y MAQUINAS DE PAGO');
    lines.push('Codigo;Modalidad / Maquina;Cant. Vouchers;Monto Hecho / Declarado ($);Propinas ($);Sistema POS ($);Diferencia ($);Lote / Observacion');

    orderedEntryList.forEach(row => {
      const diff = (Number(row.declaredAmount) || 0) - (Number(row.systemAmount) || 0);
      lines.push(
        `${row.code};"${row.label.replace(/"/g, '""')}";${row.voucherCount || 0};${row.declaredAmount || 0};${row.tipAmount || 0};${row.systemAmount || 0};${diff};"${(row.batchOrNote || '').replace(/"/g, '""')}"`
      );
    });

    lines.push(
      `TOTAL;TOTAL GENERAL MODALIDADES;${summary.totalVouchersAll};${summary.totalDeclaredAll};${summary.totalTipsAll};${summary.totalSystemAll};${summary.totalVarianceAll};`
    );
    lines.push('');
    lines.push('2. SUBTOTALES POR GRUPO');
    lines.push(`Subtotal Banco Estado (Maquina 1 + Maquina 2);${summary.totalBancoEstado}`);
    lines.push(`Subtotal Todas las Maquinas POS (Banco Estado + Mercado Pago);${summary.totalPosMachines}`);
    lines.push(`Subtotal Tarjetas Alimentacion (Amipass + Pluxee + Edenred);${summary.totalFoodCards}`);
    lines.push(`Subtotal Transferencias;${summary.totalTransfers}`);
    lines.push(`Subtotal Efectivo Declarado;${summary.totalCashDeclared}`);
    lines.push('');
    lines.push('3. GASTOS DE RETIRO (-) E INGRESOS DE CAJA (+)');
    lines.push('#;Hora;Tipo;Categoria;Breve Descripcion;Medio;Monto ($);Responsable');

    relevantTransactions.forEach((tx, idx) => {
      const signed = tx.type === 'expense' ? -Math.abs(tx.amount) : Math.abs(tx.amount);
      lines.push(
        `${idx + 1};${new Date(tx.date).toLocaleTimeString('es-CL')};${tx.type === 'expense' ? 'RETIRO / GASTO (-)' : 'INGRESO / APORTE (+)'};"${(tx.category || 'General').replace(/"/g, '""')}";"${tx.reason.replace(/"/g, '""')}";${tx.paymentMethod || 'Efectivo'};${signed};"${tx.userName || 'Encargado'}"`
      );
    });

    lines.push(`;;TOTAL INGRESOS (+);;;;${summary.totalIncomes};`);
    lines.push(`;;TOTAL GASTOS / RETIROS (-);;;;-${summary.totalExpenses};`);
    lines.push('');
    lines.push('4. CUADRATURA FINAL DE CAJA');
    lines.push(`Fondo Inicial de Caja;${summary.openingAmount}`);
    lines.push(`Efectivo Neto en Cajon (Fondo + Efectivo + Ingresos - Retiros);${summary.netCashToDeliver}`);
    lines.push(`Total General Recaudado Bruto (Todas las Modalidades);${summary.totalDeclaredAll}`);
    lines.push(`Total Neto Turno (Recaudado + Ingresos - Retiros);${summary.netTurnRevenueAfterExpenses}`);
    if (managerNotes) {
      lines.push(`Observaciones del Encargado;"${managerNotes.replace(/"/g, '""')}"`);
    }

    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Planilla_Cierre_Caja_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const getGroupBadge = (group: CashCloseModalityConfig['group']) => {
    switch (group) {
      case 'pos_bancario':
        return { label: 'Máquina POS', cls: 'bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-500/30' };
      case 'alimentacion':
        return { label: 'Alimentación', cls: 'bg-purple-500/15 text-purple-600 dark:text-purple-300 border-purple-500/30' };
      case 'transferencia':
        return { label: 'Transferencia', cls: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30' };
      case 'efectivo':
        return { label: 'Efectivo', cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30' };
      default:
        return { label: 'Otro', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30' };
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Excel Toolbar Header */}
      <div
        className={cn(
          'p-5 rounded-3xl border shadow-sm flex flex-col gap-4',
          isDark ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
        )}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/20 shrink-0">
              <FileSpreadsheet size={24} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display font-bold text-xl">
                  Planilla Especial de Cierre de Caja — Encargado (Vista Excel)
                </h3>
                <span
                  className={cn(
                    'px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider border',
                    isViewingClosedHistory
                      ? 'bg-slate-500/20 text-slate-300 border-slate-400/30'
                      : 'bg-emerald-500/20 text-emerald-500 border-emerald-500/30'
                  )}
                >
                  {isViewingClosedHistory ? 'Turno Cerrado (Solo Lectura)' : 'Planilla Activa Editable'}
                </span>
              </div>
              <p className={cn('text-xs mt-1', isDark ? 'text-slate-300' : 'text-slate-600')}>
                Completa las celdas por máquina/modalidad (Banco Estado 1 y 2, Mercado Pago, Amipass, Pluxee, Edenred, Transferencia, Efectivo) y registra los retiros o ingresos con su descripción.
              </p>
            </div>
          </div>

          {/* Excel Action Bar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Orientation Switcher: Filas vs Columnas */}
            <div
              className={cn(
                'flex items-center p-1 rounded-xl border',
                isDark ? 'bg-slate-900 border-white/15' : 'bg-slate-100 border-slate-300'
              )}
            >
              <button
                type="button"
                onClick={() => handleToggleOrientation('rows')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer',
                  gridOrientation === 'rows'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : isDark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-700 hover:text-slate-950'
                )}
                title="Llenar modalidades hacia abajo por filas"
              >
                <Rows size={14} />
                <span>Vista por Filas</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleOrientation('columns')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer',
                  gridOrientation === 'columns'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : isDark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-700 hover:text-slate-950'
                )}
                title="Llenar modalidades hacia el lado por columnas"
              >
                <Columns size={14} />
                <span>Vista por Columnas</span>
              </button>
            </div>

            {!isViewingClosedHistory && (
              <button
                type="button"
                onClick={handleCopySystemAmountsToDeclared}
                className={cn(
                  'px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer',
                  isDark
                    ? 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                    : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                )}
                title="Traer los montos cobrados en el sistema POS a las celdas declaradas"
              >
                <RefreshCw size={14} />
                <span>Autocompletar con POS</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportExcelCSV}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
            >
              <Download size={14} />
              <span>Descargar Excel (.CSV)</span>
            </button>
          </div>
        </div>

        {/* Metadata Row: Turno Selector, Fondo Inicial, Encargado, Turno Label */}
        <div
          className={cn(
            'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t',
            isDark ? 'border-white/10' : 'border-slate-200'
          )}
        >
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider opacity-70 mb-1">
              Turno / Planilla a Visualizar
            </label>
            <select
              value={selectedSessionId}
              onChange={e => setSelectedSessionId(e.target.value)}
              className={cn(
                'w-full px-3 py-2 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500',
                isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
              )}
            >
              <option value="active">
                🟢 Turno Actual en Curso ({activeSession ? `Abierto ${new Date(activeSession.openedAt).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}` : 'Hoy'})
              </option>
              {closedSessions.slice(0, 20).map(s => (
                <option key={s.id} value={s.id}>
                  📁 Cerrado {new Date(s.openedAt).toLocaleDateString('es-CL')} ({s.closedByName || s.openedByName || 'Turno'}) — {formatPrice(s.managerCloseSheet?.totalDeclaredAll ?? s.closingAmount ?? 0)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider opacity-70 mb-1">
              Fondo Inicial en Caja ($)
            </label>
            <input
              type="number"
              disabled={isViewingClosedHistory}
              value={openingFundInput || ''}
              onChange={e => setOpeningFundInput(Number(e.target.value) || 0)}
              placeholder="0"
              className={cn(
                'w-full px-3 py-2 rounded-xl border text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500',
                isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
              )}
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider opacity-70 mb-1">
              Nombre / Etiqueta del Turno
            </label>
            <input
              type="text"
              disabled={isViewingClosedHistory}
              value={shiftLabel}
              onChange={e => setShiftLabel(e.target.value)}
              placeholder="Ej: Turno Tarde - Encargado Juan"
              className={cn(
                'w-full px-3 py-2 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500',
                isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
              )}
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider opacity-70 mb-1">
              Observación General Cierre
            </label>
            <input
              type="text"
              disabled={isViewingClosedHistory}
              value={managerNotes}
              onChange={e => setManagerNotes(e.target.value)}
              placeholder="Nota opcional del cierre..."
              className={cn(
                'w-full px-3 py-2 rounded-xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500',
                isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
              )}
            />
          </div>
        </div>
      </div>

      {/* Status Alert Banner */}
      {statusBanner && (
        <div
          className={cn(
            'p-4 rounded-2xl border text-xs font-bold flex items-center justify-between gap-3',
            statusBanner.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
              : statusBanner.type === 'error'
                ? 'bg-red-500/15 border-red-500/30 text-red-600 dark:text-red-300'
                : 'bg-sky-500/15 border-sky-500/30 text-sky-600 dark:text-sky-300'
          )}
        >
          <div className="flex items-center gap-2">
            {statusBanner.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{statusBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-[11px] underline opacity-80 hover:opacity-100 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* HOJA 1: PLANILLA EXCEL DE MODALIDADES Y MÁQUINAS DE PAGO              */}
      {/* ===================================================================== */}
      <div
        className={cn(
          'rounded-3xl border shadow-sm overflow-hidden',
          isDark ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-300 text-slate-900'
        )}
      >
        <div
          className={cn(
            'px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3',
            isDark ? 'bg-emerald-950/30 border-white/10' : 'bg-emerald-50/80 border-slate-300'
          )}
        >
          <div className="flex items-center gap-2.5">
            <span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-mono text-[11px] font-black">
              HOJA 1
            </span>
            <h4 className="font-bold text-sm uppercase tracking-wide">
              Arqueo de Dinero por Modalidad y Máquinas (Banco Estado 1 y 2, Mercado Pago, Convenios, Transferencia y Efectivo)
            </h4>
          </div>

          {!isViewingClosedHistory && (
            <button
              type="button"
              onClick={() => setShowAddModality(prev => !prev)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer',
                isDark
                  ? 'bg-white/10 border-white/15 hover:bg-white/15 text-white'
                  : 'bg-white border-slate-300 hover:bg-slate-100 text-slate-800'
              )}
            >
              <Plus size={13} />
              <span>Agregar Máquina / Modalidad</span>
            </button>
          )}
        </div>

        {/* Inline Form to Add a Custom Machine or Modality */}
        {showAddModality && !isViewingClosedHistory && (
          <form
            onSubmit={handleAddCustomModality}
            className={cn(
              'p-4 border-b flex flex-wrap items-end gap-3',
              isDark ? 'bg-slate-900/90 border-white/10' : 'bg-slate-50 border-slate-300'
            )}
          >
            <div>
              <label className="block text-[10px] font-bold uppercase opacity-70 mb-1">Código</label>
              <input
                type="text"
                value={newModalityCode}
                onChange={e => setNewModalityCode(e.target.value)}
                placeholder="Ej: BE-03"
                className={cn(
                  'w-24 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-bold',
                  isDark ? 'bg-slate-950 border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                )}
              />
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-[10px] font-bold uppercase opacity-70 mb-1">
                Nombre de Máquina o Modalidad
              </label>
              <input
                type="text"
                required
                value={newModalityLabel}
                onChange={e => setNewModalityLabel(e.target.value)}
                placeholder="Ej: Banco Estado (Máquina 3) / Getnet / Transbank..."
                className={cn(
                  'w-full px-3 py-1.5 rounded-lg border text-xs font-bold',
                  isDark ? 'bg-slate-950 border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                )}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase opacity-70 mb-1">Categoría</label>
              <select
                value={newModalityGroup}
                onChange={e => setNewModalityGroup(e.target.value as any)}
                className={cn(
                  'px-3 py-1.5 rounded-lg border text-xs font-bold',
                  isDark ? 'bg-slate-950 border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                )}
              >
                <option value="pos_bancario">Máquina POS / Tarjetas</option>
                <option value="alimentacion">Tarjeta Alimentación / Convenio</option>
                <option value="transferencia">Transferencia</option>
                <option value="efectivo">Efectivo</option>
                <option value="otro">Otro</option>
              </select>
            </div>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 cursor-pointer"
            >
              Guardar Columna
            </button>
          </form>
        )}

        {gridOrientation === 'rows' ? (
          /* =============================================================== */
          /* VISTA EXCEL POR FILAS (VERTICAL)                                */
          /* =============================================================== */
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                {/* Excel Letter Header Bar (A, B, C, D, E, F, G, H) */}
                <tr
                  className={cn(
                    'text-[10px] font-mono text-center select-none border-b',
                    isDark
                      ? 'bg-slate-900/90 text-slate-400 border-white/10'
                      : 'bg-slate-200/80 text-slate-600 border-slate-300'
                  )}
                >
                  <th className="w-9 py-1 border-r border-slate-300 dark:border-white/10">#</th>
                  <th className="w-20 py-1 border-r border-slate-300 dark:border-white/10">A</th>
                  <th className="min-w-[210px] py-1 border-r border-slate-300 dark:border-white/10">B</th>
                  <th className="w-28 py-1 border-r border-slate-300 dark:border-white/10">C</th>
                  <th className="w-40 py-1 border-r border-slate-300 dark:border-white/10">D</th>
                  <th className="w-32 py-1 border-r border-slate-300 dark:border-white/10">E</th>
                  <th className="w-36 py-1 border-r border-slate-300 dark:border-white/10">F</th>
                  <th className="w-36 py-1 border-r border-slate-300 dark:border-white/10">G</th>
                  <th className="min-w-[160px] py-1">H</th>
                </tr>
                <tr
                  className={cn(
                    'border-b text-left font-bold uppercase tracking-wider text-[11px]',
                    isDark ? 'bg-slate-800/80 border-white/15 text-slate-200' : 'bg-slate-100 border-slate-300 text-slate-800'
                  )}
                >
                  <th className="py-2.5 px-2 text-center border-r border-slate-300 dark:border-white/10 font-mono">
                    Fila
                  </th>
                  <th className="py-2.5 px-2.5 border-r border-slate-300 dark:border-white/10">Código</th>
                  <th className="py-2.5 px-3 border-r border-slate-300 dark:border-white/10">
                    Modalidad / Máquina
                  </th>
                  <th className="py-2.5 px-2.5 text-right border-r border-slate-300 dark:border-white/10">
                    N° Vouchers
                  </th>
                  <th
                    className={cn(
                      'py-2.5 px-3 text-right border-r border-slate-300 dark:border-white/10',
                      isDark ? 'bg-emerald-950/40 text-emerald-300' : 'bg-emerald-100/70 text-emerald-950'
                    )}
                  >
                    Dinero Hecho ($) ✎
                  </th>
                  <th className="py-2.5 px-2.5 text-right border-r border-slate-300 dark:border-white/10">
                    Propinas ($) ✎
                  </th>
                  <th className="py-2.5 px-3 text-right border-r border-slate-300 dark:border-white/10">
                    Sistema POS ($)
                  </th>
                  <th className="py-2.5 px-3 text-right border-r border-slate-300 dark:border-white/10">
                    Diferencia ($)
                  </th>
                  <th className="py-2.5 px-3">Lote / Observación ✎</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                {orderedEntryList.map((row, idx) => {
                  const diff = (Number(row.declaredAmount) || 0) - (Number(row.systemAmount) || 0);
                  const badge = getGroupBadge(row.group);
                  const isDefault = DEFAULT_CASH_CLOSE_MODALITIES.some(d => d.id === row.modalityId);

                  return (
                    <tr
                      key={row.modalityId}
                      className={cn(
                        'transition-colors',
                        isDark ? 'hover:bg-white/[0.04]' : 'hover:bg-emerald-50/40'
                      )}
                    >
                      {/* Row Number */}
                      <td
                        className={cn(
                          'py-2 px-2 text-center font-mono text-[11px] font-bold border-r select-none',
                          isDark
                            ? 'bg-slate-900/70 text-slate-400 border-white/10'
                            : 'bg-slate-100 text-slate-600 border-slate-300'
                        )}
                      >
                        {idx + 1}
                      </td>

                      {/* Col A: Code */}
                      <td className="py-2 px-2.5 font-mono font-bold border-r border-slate-200 dark:border-white/10">
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded text-[10px] border inline-block',
                            badge.cls
                          )}
                        >
                          {row.code}
                        </span>
                      </td>

                      {/* Col B: Modality Name */}
                      <td className="py-2 px-3 font-bold border-r border-slate-200 dark:border-white/10">
                        <div className="flex items-center justify-between gap-2">
                          <span>{row.label}</span>
                          {!isDefault && !isViewingClosedHistory && (
                            <button
                              type="button"
                              onClick={() => handleRemoveModality(row.modalityId)}
                              className="text-red-400 hover:text-red-500 p-1 rounded cursor-pointer"
                              title="Eliminar modalidad personalizada"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Col C: Voucher Count */}
                      <td className="p-0 border-r border-slate-200 dark:border-white/10">
                        <input
                          type="number"
                          min={0}
                          disabled={isViewingClosedHistory}
                          value={row.voucherCount === 0 ? '' : row.voucherCount}
                          onChange={e =>
                            updateEntryField(row.modalityId, 'voucherCount', parseInt(e.target.value, 10) || 0)
                          }
                          placeholder="0"
                          className={cn(
                            'w-full h-full px-2.5 py-2.5 text-right font-mono font-bold bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500',
                            isDark ? 'text-white' : 'text-slate-900'
                          )}
                        />
                      </td>

                      {/* Col D: Declared Amount ($) */}
                      <td
                        className={cn(
                          'p-0 border-r border-slate-200 dark:border-white/10',
                          isDark ? 'bg-emerald-950/20' : 'bg-emerald-50/40'
                        )}
                      >
                        <div className="relative flex items-center">
                          <span className="pl-2.5 text-[11px] font-mono opacity-50 select-none">$</span>
                          <input
                            type="number"
                            step="any"
                            min={0}
                            disabled={isViewingClosedHistory}
                            value={row.declaredAmount === 0 ? '' : row.declaredAmount}
                            onChange={e =>
                              updateEntryField(row.modalityId, 'declaredAmount', Number(e.target.value) || 0)
                            }
                            placeholder="0"
                            className={cn(
                              'w-full h-full pr-3 pl-1 py-2.5 text-right font-mono text-sm font-black bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500',
                              isDark ? 'text-emerald-300' : 'text-emerald-950'
                            )}
                          />
                        </div>
                      </td>

                      {/* Col E: Tips Amount ($) */}
                      <td className="p-0 border-r border-slate-200 dark:border-white/10">
                        <div className="relative flex items-center">
                          <span className="pl-2 text-[11px] font-mono opacity-40 select-none">$</span>
                          <input
                            type="number"
                            step="any"
                            min={0}
                            disabled={isViewingClosedHistory}
                            value={row.tipAmount === 0 ? '' : row.tipAmount}
                            onChange={e =>
                              updateEntryField(row.modalityId, 'tipAmount', Number(e.target.value) || 0)
                            }
                            placeholder="0"
                            className={cn(
                              'w-full h-full pr-2.5 pl-1 py-2.5 text-right font-mono font-semibold bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500',
                              isDark ? 'text-amber-300' : 'text-amber-800'
                            )}
                          />
                        </div>
                      </td>

                      {/* Col F: System POS Reference ($) */}
                      <td className="py-2 px-3 text-right font-mono font-semibold border-r border-slate-200 dark:border-white/10 opacity-85">
                        {formatPrice(row.systemAmount || 0)}
                      </td>

                      {/* Col G: Formula Difference (= D - F) */}
                      <td className="py-2 px-3 text-right font-mono font-black border-r border-slate-200 dark:border-white/10">
                        <span
                          className={cn(
                            diff === 0
                              ? 'text-slate-400'
                              : diff > 0
                                ? 'text-emerald-500'
                                : 'text-red-500'
                          )}
                        >
                          {diff > 0 ? '+' : ''}
                          {formatPrice(diff)}
                        </span>
                      </td>

                      {/* Col H: Batch / Note */}
                      <td className="p-0">
                        <input
                          type="text"
                          disabled={isViewingClosedHistory}
                          value={row.batchOrNote || ''}
                          onChange={e => updateEntryField(row.modalityId, 'batchOrNote', e.target.value)}
                          placeholder="N° lote / nota..."
                          className={cn(
                            'w-full h-full px-3 py-2.5 text-xs bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500',
                            isDark ? 'text-slate-200 placeholder:text-slate-600' : 'text-slate-800 placeholder:text-slate-400'
                          )}
                        />
                      </td>
                    </tr>
                  );
                })}

                {/* SUBTOTAL BANCO ESTADO (MÁQUINA 1 + MÁQUINA 2) */}
                <tr
                  className={cn(
                    'font-bold text-xs border-t-2',
                    isDark ? 'bg-blue-950/25 border-white/15 text-blue-200' : 'bg-blue-50/70 border-slate-300 text-blue-950'
                  )}
                >
                  <td className="py-2 px-2 text-center font-mono">∑</td>
                  <td className="py-2 px-2.5 font-mono">SUB-BE</td>
                  <td className="py-2 px-3" colSpan={2}>
                    Subtotal Banco Estado (Máquina 1 + Máquina 2)
                  </td>
                  <td className="py-2 px-3 text-right font-mono font-black">
                    {formatPrice(summary.totalBancoEstado)}
                  </td>
                  <td colSpan={4} className="py-2 px-3 text-[11px] opacity-80">
                    Suma automática de ambas máquinas de Banco Estado
                  </td>
                </tr>

                {/* SUBTOTAL TARJETAS ALIMENTACIÓN (AMIPASS + PLUXEE + EDENRED) */}
                <tr
                  className={cn(
                    'font-bold text-xs',
                    isDark ? 'bg-purple-950/25 text-purple-200' : 'bg-purple-50/70 text-purple-950'
                  )}
                >
                  <td className="py-2 px-2 text-center font-mono">∑</td>
                  <td className="py-2 px-2.5 font-mono">SUB-ALI</td>
                  <td className="py-2 px-3" colSpan={2}>
                    Subtotal Convenios Alimentación (Amipass + Pluxee + Edenred)
                  </td>
                  <td className="py-2 px-3 text-right font-mono font-black">
                    {formatPrice(summary.totalFoodCards)}
                  </td>
                  <td colSpan={4} className="py-2 px-3 text-[11px] opacity-80">
                    Suma automática de tarjetas de alimentación
                  </td>
                </tr>

                {/* TOTAL GENERAL FILA EXCEL */}
                <tr
                  className={cn(
                    'font-black text-sm border-t-2',
                    isDark
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-white'
                      : 'bg-emerald-100 border-emerald-500 text-slate-950'
                  )}
                >
                  <td className="py-3 px-2 text-center font-mono">∑</td>
                  <td className="py-3 px-2.5 font-mono">TOTAL</td>
                  <td className="py-3 px-3 uppercase">TOTAL GENERAL MODALIDADES</td>
                  <td className="py-3 px-2.5 text-right font-mono">{summary.totalVouchersAll}</td>
                  <td className="py-3 px-3 text-right font-mono text-base text-emerald-600 dark:text-emerald-300">
                    {formatPrice(summary.totalDeclaredAll)}
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono text-amber-600 dark:text-amber-300">
                    {formatPrice(summary.totalTipsAll)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono">{formatPrice(summary.totalSystemAll)}</td>
                  <td className="py-3 px-3 text-right font-mono">
                    <span
                      className={cn(
                        summary.totalVarianceAll === 0
                          ? 'opacity-70'
                          : summary.totalVarianceAll > 0
                            ? 'text-emerald-600 dark:text-emerald-300'
                            : 'text-red-600 dark:text-red-400'
                      )}
                    >
                      {summary.totalVarianceAll > 0 ? '+' : ''}
                      {formatPrice(summary.totalVarianceAll)}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-xs font-normal opacity-80">
                    Fórmula: Suma de todas las modalidades
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          /* =============================================================== */
          /* VISTA EXCEL POR COLUMNAS (HORIZONTAL MATRIX)                    */
          /* =============================================================== */
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr
                  className={cn(
                    'text-[10px] font-mono text-center select-none border-b',
                    isDark
                      ? 'bg-slate-900/90 text-slate-400 border-white/10'
                      : 'bg-slate-200/80 text-slate-600 border-slate-300'
                  )}
                >
                  <th className="w-48 py-1 border-r border-slate-300 dark:border-white/10">A (Concepto)</th>
                  {orderedEntryList.map((_, i) => (
                    <th key={i} className="min-w-[155px] py-1 border-r border-slate-300 dark:border-white/10">
                      {String.fromCharCode(66 + i)}
                    </th>
                  ))}
                  <th className="min-w-[160px] py-1">TOTAL</th>
                </tr>
                <tr
                  className={cn(
                    'border-b font-bold text-[11px]',
                    isDark ? 'bg-slate-800/80 border-white/15 text-slate-200' : 'bg-slate-100 border-slate-300 text-slate-800'
                  )}
                >
                  <th className="py-3 px-3 text-left border-r border-slate-300 dark:border-white/10 uppercase">
                    Fila / Modalidad →
                  </th>
                  {orderedEntryList.map(col => {
                    const badge = getGroupBadge(col.group);
                    return (
                      <th
                        key={col.modalityId}
                        className="py-2.5 px-2.5 text-center border-r border-slate-300 dark:border-white/10"
                      >
                        <span className={cn('px-1.5 py-0.5 rounded text-[9px] border block w-fit mx-auto mb-1', badge.cls)}>
                          {col.code}
                        </span>
                        <span className="block leading-tight">{col.label}</span>
                      </th>
                    );
                  })}
                  <th
                    className={cn(
                      'py-3 px-3 text-right uppercase',
                      isDark ? 'bg-emerald-950/50 text-emerald-300' : 'bg-emerald-100 text-emerald-950'
                    )}
                  >
                    TOTAL ACUMULADO
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-white/10">
                {/* Fila 1: Dinero Hecho ($) */}
                <tr className={isDark ? 'bg-emerald-950/20' : 'bg-emerald-50/50'}>
                  <td className="py-2.5 px-3 font-black border-r border-slate-300 dark:border-white/10">
                    1. Dinero Hecho ($) ✎
                  </td>
                  {orderedEntryList.map(col => (
                    <td key={col.modalityId} className="p-0 border-r border-slate-200 dark:border-white/10">
                      <input
                        type="number"
                        step="any"
                        min={0}
                        disabled={isViewingClosedHistory}
                        value={col.declaredAmount === 0 ? '' : col.declaredAmount}
                        onChange={e =>
                          updateEntryField(col.modalityId, 'declaredAmount', Number(e.target.value) || 0)
                        }
                        placeholder="0"
                        className={cn(
                          'w-full px-2.5 py-2.5 text-right font-mono text-sm font-black bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500',
                          isDark ? 'text-emerald-300' : 'text-emerald-950'
                        )}
                      />
                    </td>
                  ))}
                  <td className="py-2.5 px-3 text-right font-mono text-sm font-black text-emerald-600 dark:text-emerald-300">
                    {formatPrice(summary.totalDeclaredAll)}
                  </td>
                </tr>

                {/* Fila 2: Cantidad de Vouchers */}
                <tr>
                  <td className="py-2.5 px-3 font-bold border-r border-slate-300 dark:border-white/10">
                    2. N° Vouchers / Boletas ✎
                  </td>
                  {orderedEntryList.map(col => (
                    <td key={col.modalityId} className="p-0 border-r border-slate-200 dark:border-white/10">
                      <input
                        type="number"
                        min={0}
                        disabled={isViewingClosedHistory}
                        value={col.voucherCount === 0 ? '' : col.voucherCount}
                        onChange={e =>
                          updateEntryField(col.modalityId, 'voucherCount', parseInt(e.target.value, 10) || 0)
                        }
                        placeholder="0"
                        className="w-full px-2.5 py-2 text-right font-mono font-bold bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500"
                      />
                    </td>
                  ))}
                  <td className="py-2.5 px-3 text-right font-mono font-bold">{summary.totalVouchersAll}</td>
                </tr>

                {/* Fila 3: Propinas ($) */}
                <tr>
                  <td className="py-2.5 px-3 font-bold border-r border-slate-300 dark:border-white/10">
                    3. Propinas en Máquina ($) ✎
                  </td>
                  {orderedEntryList.map(col => (
                    <td key={col.modalityId} className="p-0 border-r border-slate-200 dark:border-white/10">
                      <input
                        type="number"
                        step="any"
                        min={0}
                        disabled={isViewingClosedHistory}
                        value={col.tipAmount === 0 ? '' : col.tipAmount}
                        onChange={e =>
                          updateEntryField(col.modalityId, 'tipAmount', Number(e.target.value) || 0)
                        }
                        placeholder="0"
                        className="w-full px-2.5 py-2 text-right font-mono font-semibold bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500"
                      />
                    </td>
                  ))}
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-500">
                    {formatPrice(summary.totalTipsAll)}
                  </td>
                </tr>

                {/* Fila 4: Sistema POS ($) */}
                <tr>
                  <td className="py-2.5 px-3 font-bold opacity-75 border-r border-slate-300 dark:border-white/10">
                    4. Registrado en POS ($)
                  </td>
                  {orderedEntryList.map(col => (
                    <td
                      key={col.modalityId}
                      className="py-2 px-2.5 text-right font-mono opacity-80 border-r border-slate-200 dark:border-white/10"
                    >
                      {formatPrice(col.systemAmount || 0)}
                    </td>
                  ))}
                  <td className="py-2.5 px-3 text-right font-mono font-bold">{formatPrice(summary.totalSystemAll)}</td>
                </tr>

                {/* Fila 5: Diferencia ($) */}
                <tr>
                  <td className="py-2.5 px-3 font-black border-r border-slate-300 dark:border-white/10">
                    5. Diferencia Cuadratura ($)
                  </td>
                  {orderedEntryList.map(col => {
                    const diff = (Number(col.declaredAmount) || 0) - (Number(col.systemAmount) || 0);
                    return (
                      <td
                        key={col.modalityId}
                        className={cn(
                          'py-2 px-2.5 text-right font-mono font-black border-r border-slate-200 dark:border-white/10',
                          diff === 0 ? 'text-slate-400' : diff > 0 ? 'text-emerald-500' : 'text-red-500'
                        )}
                      >
                        {diff > 0 ? '+' : ''}
                        {formatPrice(diff)}
                      </td>
                    );
                  })}
                  <td
                    className={cn(
                      'py-2.5 px-3 text-right font-mono font-black',
                      summary.totalVarianceAll === 0
                        ? 'text-slate-400'
                        : summary.totalVarianceAll > 0
                          ? 'text-emerald-500'
                          : 'text-red-500'
                    )}
                  >
                    {summary.totalVarianceAll > 0 ? '+' : ''}
                    {formatPrice(summary.totalVarianceAll)}
                  </td>
                </tr>

                {/* Fila 6: Lote / Observación */}
                <tr>
                  <td className="py-2.5 px-3 font-bold border-r border-slate-300 dark:border-white/10">
                    6. N° Lote / Observación ✎
                  </td>
                  {orderedEntryList.map(col => (
                    <td key={col.modalityId} className="p-0 border-r border-slate-200 dark:border-white/10">
                      <input
                        type="text"
                        disabled={isViewingClosedHistory}
                        value={col.batchOrNote || ''}
                        onChange={e => updateEntryField(col.modalityId, 'batchOrNote', e.target.value)}
                        placeholder="Lote / nota..."
                        className="w-full px-2.5 py-2 text-xs bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500"
                      />
                    </td>
                  ))}
                  <td className="py-2 px-3 text-[11px] opacity-60">—</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* HOJA 2: PLANILLA EXCEL DE GASTOS DE RETIRO (-) E INGRESOS DE CAJA (+) */}
      {/* ===================================================================== */}
      <div
        className={cn(
          'rounded-3xl border shadow-sm overflow-hidden',
          isDark ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-300 text-slate-900'
        )}
      >
        <div
          className={cn(
            'px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3',
            isDark ? 'bg-amber-950/30 border-white/10' : 'bg-amber-50/90 border-slate-300'
          )}
        >
          <div className="flex items-center gap-2.5">
            <span className="px-2 py-0.5 rounded bg-brand-gold text-brand-blue-dark font-mono text-[11px] font-black">
              HOJA 2
            </span>
            <div>
              <h4 className="font-bold text-sm uppercase tracking-wide">
                Gastos de Retiro (-) e Ingresos de Caja (+) con su Breve Descripción
              </h4>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono font-bold">
            <span className="text-emerald-500">
              (+) Ingresos: {formatPrice(summary.totalIncomes)}
            </span>
            <span className="text-red-500">
              (-) Gastos / Retiros: -{formatPrice(summary.totalExpenses)}
            </span>
          </div>
        </div>

        {/* Fast Presets Bar */}
        {!isViewingClosedHistory && (
          <div
            className={cn(
              'px-5 py-2.5 border-b flex flex-wrap items-center gap-1.5 text-[11px]',
              isDark ? 'bg-slate-900/60 border-white/10' : 'bg-slate-50 border-slate-200'
            )}
          >
            <span className="font-bold opacity-70 mr-1">Conceptos rápidos:</span>
            {[
              { type: 'expense' as const, cat: 'Insumos / Compras Cocina', desc: 'Compra de hielo / insumos urgentes' },
              { type: 'expense' as const, cat: 'Pago a Proveedor', desc: 'Pago proveedor en efectivo' },
              { type: 'expense' as const, cat: 'Pago Repartidor / Delivery', desc: 'Liquidación repartidor delivery' },
              { type: 'expense' as const, cat: 'Retiro Parcial Encargado', desc: 'Retiro parcial de efectivo por encargado' },
              { type: 'income' as const, cat: 'Aporte de Sencillo / Cambio', desc: 'Ingreso de sencillo / cambio a caja' },
            ].map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setNewTxType(p.type);
                  setNewTxCategory(p.cat);
                  setNewTxReason(p.desc);
                }}
                className={cn(
                  'px-2.5 py-1 rounded-lg border font-semibold transition-all cursor-pointer',
                  p.type === 'expense'
                    ? isDark
                      ? 'bg-red-950/40 border-red-500/30 text-red-200 hover:bg-red-900/50'
                      : 'bg-red-50 border-red-200 text-red-900 hover:bg-red-100'
                    : isDark
                      ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-200 hover:bg-emerald-900/50'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100'
                )}
              >
                {p.type === 'expense' ? '− ' : '+ '}
                {p.desc}
              </button>
            ))}
          </div>
        )}

        {/* Excel Table for Withdrawals & Incomes */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr
                className={cn(
                  'border-b text-left font-bold uppercase tracking-wider text-[11px]',
                  isDark ? 'bg-slate-800/80 border-white/15 text-slate-200' : 'bg-slate-100 border-slate-300 text-slate-800'
                )}
              >
                <th className="py-2.5 px-2.5 text-center border-r border-slate-300 dark:border-white/10 w-10">#</th>
                <th className="py-2.5 px-3 border-r border-slate-300 dark:border-white/10 w-24">Hora</th>
                <th className="py-2.5 px-3 border-r border-slate-300 dark:border-white/10 w-44">
                  Tipo Movimiento
                </th>
                <th className="py-2.5 px-3 border-r border-slate-300 dark:border-white/10 w-52">
                  Categoría
                </th>
                <th className="py-2.5 px-3 border-r border-slate-300 dark:border-white/10 min-w-[240px]">
                  Breve Descripción / Motivo
                </th>
                <th className="py-2.5 px-3 border-r border-slate-300 dark:border-white/10 w-36">
                  Medio
                </th>
                <th className="py-2.5 px-3 text-right border-r border-slate-300 dark:border-white/10 w-36">
                  Monto ($)
                </th>
                <th className="py-2.5 px-3 text-center w-28">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/10">
              {/* Inline New Row Input (Excel Entry Row) */}
              {!isViewingClosedHistory && (
                <tr className={isDark ? 'bg-brand-gold/10' : 'bg-amber-50/70'}>
                  <td className="py-2 px-2 text-center font-mono font-black text-brand-gold border-r border-slate-300 dark:border-white/10">
                    +
                  </td>
                  <td className="py-2 px-3 font-mono text-[11px] opacity-75 border-r border-slate-300 dark:border-white/10">
                    Ahora
                  </td>
                  <td className="p-1.5 border-r border-slate-300 dark:border-white/10">
                    <select
                      value={newTxType}
                      onChange={e => setNewTxType(e.target.value as 'expense' | 'income')}
                      className={cn(
                        'w-full px-2 py-1.5 rounded-lg border text-xs font-black',
                        newTxType === 'expense'
                          ? 'bg-red-500/15 border-red-500/40 text-red-600 dark:text-red-300'
                          : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-300'
                      )}
                    >
                      <option value="expense">(-) Gasto / Retiro</option>
                      <option value="income">(+) Ingreso / Aporte</option>
                    </select>
                  </td>
                  <td className="p-1.5 border-r border-slate-300 dark:border-white/10">
                    <select
                      value={newTxCategory}
                      onChange={e => setNewTxCategory(e.target.value)}
                      className={cn(
                        'w-full px-2 py-1.5 rounded-lg border text-xs font-semibold',
                        isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                      )}
                    >
                      {EXPENSE_INCOME_CATEGORIES.map(c => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-1.5 border-r border-slate-300 dark:border-white/10">
                    <input
                      type="text"
                      value={newTxReason}
                      onChange={e => setNewTxReason(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          handleAddMovementRow(e);
                        }
                      }}
                      placeholder="Escribe breve descripción (ej. Compra de hielo, Retiro encargado...)"
                      className={cn(
                        'w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-gold',
                        isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                      )}
                    />
                  </td>
                  <td className="p-1.5 border-r border-slate-300 dark:border-white/10">
                    <select
                      value={newTxPaymentMethod}
                      onChange={e => setNewTxPaymentMethod(e.target.value)}
                      className={cn(
                        'w-full px-2 py-1.5 rounded-lg border text-xs font-semibold',
                        isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                      )}
                    >
                      <option value="Efectivo">Efectivo Caja</option>
                      <option value="Transferencia">Transferencia</option>
                    </select>
                  </td>
                  <td className="p-1.5 border-r border-slate-300 dark:border-white/10">
                    <input
                      type="number"
                      step="any"
                      min={0}
                      value={newTxAmount}
                      onChange={e => setNewTxAmount(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          handleAddMovementRow(e);
                        }
                      }}
                      placeholder="$ Monto"
                      className={cn(
                        'w-full px-2.5 py-1.5 rounded-lg border text-right font-mono text-xs font-black focus:outline-none focus:ring-2 focus:ring-brand-gold',
                        isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                      )}
                    />
                  </td>
                  <td className="p-1.5 text-center">
                    <button
                      type="button"
                      onClick={handleAddMovementRow}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-brand-gold text-brand-blue-dark font-black text-xs hover:brightness-105 transition-all cursor-pointer flex items-center justify-center gap-1"
                    >
                      <Plus size={13} />
                      <span>Agregar</span>
                    </button>
                  </td>
                </tr>
              )}

              {relevantTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs opacity-60">
                    No hay gastos de retiro ni ingresos adicionales registrados en este turno. Usa la fila superior (+) para anotar movimientos.
                  </td>
                </tr>
              ) : (
                relevantTransactions.map((tx, idx) => {
                  const isEditing = editingTxId === tx.id && editingTxDraft;
                  return (
                    <tr
                      key={tx.id}
                      className={cn(
                        'transition-colors',
                        isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50'
                      )}
                    >
                      <td className="py-2.5 px-2.5 text-center font-mono font-bold border-r border-slate-200 dark:border-white/10">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] border-r border-slate-200 dark:border-white/10">
                        {new Date(tx.date).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 dark:border-white/10">
                        {isEditing ? (
                          <select
                            value={editingTxDraft.type}
                            onChange={e =>
                              setEditingTxDraft({ ...editingTxDraft, type: e.target.value as 'expense' | 'income' })
                            }
                            className="w-full px-2 py-1 rounded border text-xs font-bold bg-transparent"
                          >
                            <option value="expense">(-) Retiro / Gasto</option>
                            <option value="income">(+) Ingreso</option>
                          </select>
                        ) : (
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded text-[10px] font-black uppercase inline-flex items-center gap-1',
                              tx.type === 'expense'
                                ? 'bg-red-500/15 text-red-600 dark:text-red-300'
                                : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                            )}
                          >
                            {tx.type === 'expense' ? <ArrowDownLeft size={11} /> : <ArrowUpRight size={11} />}
                            {tx.type === 'expense' ? 'Retiro / Gasto (-)' : 'Ingreso (+)'}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 dark:border-white/10 font-medium">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editingTxDraft.category}
                            onChange={e => setEditingTxDraft({ ...editingTxDraft, category: e.target.value })}
                            className="w-full px-2 py-1 rounded border text-xs bg-transparent"
                          />
                        ) : (
                          tx.category || (tx.type === 'expense' ? 'Retiro de Caja' : 'Ingreso de Caja')
                        )}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 dark:border-white/10 font-bold">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editingTxDraft.reason}
                            onChange={e => setEditingTxDraft({ ...editingTxDraft, reason: e.target.value })}
                            className="w-full px-2 py-1 rounded border text-xs bg-transparent"
                          />
                        ) : (
                          tx.reason
                        )}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 dark:border-white/10">
                        {tx.paymentMethod || 'Efectivo'}
                      </td>
                      <td
                        className={cn(
                          'py-2.5 px-3 text-right font-mono font-black border-r border-slate-200 dark:border-white/10',
                          tx.type === 'expense' ? 'text-red-500' : 'text-emerald-500'
                        )}
                      >
                        {isEditing ? (
                          <input
                            type="number"
                            value={editingTxDraft.amount}
                            onChange={e => setEditingTxDraft({ ...editingTxDraft, amount: e.target.value })}
                            className="w-full px-2 py-1 rounded border text-right font-mono text-xs bg-transparent"
                          />
                        ) : (
                          <>
                            {tx.type === 'expense' ? '-' : '+'}
                            {formatPrice(tx.amount)}
                          </>
                        )}
                      </td>
                      <td className="py-2 px-3 text-center">
                        {!isViewingClosedHistory && (
                          <div className="flex items-center justify-center gap-1.5">
                            {isEditing ? (
                              <button
                                type="button"
                                onClick={() => handleSaveEditedTx(tx)}
                                className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                              >
                                Guardar
                              </button>
                            ) : (
                              updateCashTransaction && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingTxId(tx.id);
                                    setEditingTxDraft({
                                      type: tx.type,
                                      category: tx.category || 'General',
                                      reason: tx.reason,
                                      amount: String(tx.amount),
                                      paymentMethod: tx.paymentMethod || 'Efectivo',
                                    });
                                  }}
                                  className="p-1.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-slate-400 hover:text-brand-gold cursor-pointer"
                                  title="Editar fila"
                                >
                                  <Edit3 size={13} />
                                </button>
                              )
                            )}
                            {deleteCashTransaction && (
                              <button
                                type="button"
                                onClick={() => deleteCashTransaction(tx.id)}
                                className="p-1.5 rounded hover:bg-red-500/15 text-red-400 hover:text-red-500 cursor-pointer"
                                title="Eliminar fila"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* HOJA 3: RESUMEN CONSOLIDADO Y BOTONES DE CIERRE DEL ENCARGADO         */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card 1: Desglose de Efectivo Físico en Cajón */}
        <div
          className={cn(
            'p-5 rounded-3xl border space-y-3',
            isDark ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
          )}
        >
          <h4 className="font-bold text-xs uppercase tracking-wider text-emerald-500 flex items-center gap-2 border-b pb-2.5 border-slate-200 dark:border-white/10">
            <Calculator size={15} />
            1. Cuadratura de Efectivo en Cajón
          </h4>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="opacity-75">(+) Fondo Inicial Apertura:</span>
              <span className="font-mono font-bold">{formatPrice(summary.openingAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-75">(+) Ventas Efectivo Declaradas:</span>
              <span className="font-mono font-bold text-emerald-500">+{formatPrice(summary.totalCashDeclared)}</span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-75">(+) Ingresos / Aportes Efectivo:</span>
              <span className="font-mono font-bold text-emerald-500">+{formatPrice(summary.totalCashIncomes)}</span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-75">(-) Gastos / Retiros de Caja:</span>
              <span className="font-mono font-bold text-red-500">-{formatPrice(summary.totalCashExpenses)}</span>
            </div>
            <div className="pt-2.5 border-t border-dashed border-slate-300 dark:border-white/15 flex justify-between items-center font-black text-sm">
              <span>(=) Efectivo Neto en Sobre / Caja:</span>
              <span className="font-mono text-base text-brand-gold">{formatPrice(summary.netCashToDeliver)}</span>
            </div>
          </div>
        </div>

        {/* Card 2: Consolidado por Grupos de Modalidad */}
        <div
          className={cn(
            'p-5 rounded-3xl border space-y-3',
            isDark ? 'bg-[#0f172a] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
          )}
        >
          <h4 className="font-bold text-xs uppercase tracking-wider text-blue-400 flex items-center gap-2 border-b pb-2.5 border-slate-200 dark:border-white/10">
            <TableIcon size={15} />
            2. Resumen Máquinas y Convenios
          </h4>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="opacity-75">Banco Estado (Máquina 1 + 2):</span>
              <span className="font-mono font-bold">{formatPrice(summary.totalBancoEstado)}</span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-75">Total Máquinas POS (BE + Mercado Pago):</span>
              <span className="font-mono font-bold text-blue-400">{formatPrice(summary.totalPosMachines)}</span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-75">Convenios (Amipass + Pluxee + Edenred):</span>
              <span className="font-mono font-bold text-purple-400">{formatPrice(summary.totalFoodCards)}</span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-75">Transferencias Bancarias:</span>
              <span className="font-mono font-bold text-cyan-400">{formatPrice(summary.totalTransfers)}</span>
            </div>
            <div className="pt-2.5 border-t border-dashed border-slate-300 dark:border-white/15 flex justify-between items-center font-black text-sm">
              <span>Total Medios Electrónicos:</span>
              <span className="font-mono text-base">
                {formatPrice(summary.totalPosMachines + summary.totalFoodCards + summary.totalTransfers)}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Total General y Botones de Confirmación del Encargado */}
        <div
          className={cn(
            'p-5 rounded-3xl border flex flex-col justify-between space-y-4',
            isDark
              ? 'bg-gradient-to-br from-emerald-950/60 to-slate-900 border-emerald-500/30 text-white'
              : 'bg-emerald-50/80 border-emerald-300 text-slate-900 shadow-sm'
          )}
        >
          <div className="space-y-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500 block">
              3. Total General Consolidado del Turno
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-bold opacity-80">Total Bruto Modalidades:</span>
              <span className="text-2xl font-black font-mono text-emerald-500">
                {formatPrice(summary.totalDeclaredAll)}
              </span>
            </div>
            <div className="flex items-baseline justify-between text-xs">
              <span className="opacity-75">Total Neto (Descontando Retiros):</span>
              <span className="font-mono font-bold text-brand-gold">
                {formatPrice(summary.netTurnRevenueAfterExpenses)}
              </span>
            </div>
            <div className="flex items-baseline justify-between text-xs">
              <span className="opacity-75">Propinas Registradas en Máquinas:</span>
              <span className="font-mono font-bold">{formatPrice(summary.totalTipsAll)}</span>
            </div>
          </div>

          {!isViewingClosedHistory ? (
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                disabled={isSavingSheet}
                onClick={handleSaveSheetDraft}
                className={cn(
                  'flex-1 py-3 px-3 rounded-2xl border font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer',
                  isDark
                    ? 'bg-white/10 border-white/20 hover:bg-white/15 text-white'
                    : 'bg-white border-slate-300 hover:bg-slate-100 text-slate-900'
                )}
              >
                <Save size={15} />
                <span>Guardar Avance</span>
              </button>
              <button
                type="button"
                disabled={isSavingSheet}
                onClick={handleFinalizeAndCloseSession}
                className="flex-[1.4] py-3 px-4 rounded-2xl bg-brand-gold hover:bg-yellow-500 text-brand-blue-dark font-black text-xs flex items-center justify-center gap-1.5 shadow-lg shadow-brand-gold/25 transition-all cursor-pointer"
              >
                <CheckCircle2 size={16} />
                <span>Confirmar y Cerrar Caja</span>
              </button>
            </div>
          ) : (
            <div className="p-3 rounded-2xl bg-black/20 border border-white/10 text-xs flex items-center justify-between">
              <span>
                Cerrado por <strong>{inspectedSession?.closedByName || 'Encargado'}</strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedSessionId('active')}
                className="text-brand-gold font-bold underline cursor-pointer"
              >
                Volver al Turno Actual
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
