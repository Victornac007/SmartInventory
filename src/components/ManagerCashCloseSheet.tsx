import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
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
  RefreshCw,
  FileSpreadsheet,
  Edit3,
  Lock,
  Unlock,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CalendarPlus,
  Layers,
  ExternalLink,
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
import { hasRole } from '../lib/permissions';

export const DEFAULT_CASH_CLOSE_MODALITIES: CashCloseModalityConfig[] = [
  {
    id: 'be_1',
    code: 'BE-01',
    label: 'Banco Estado (Máquina 1)',
    group: 'pos_bancario',
    systemMatchKeys: [
      'banco estado 1',
      'banco estado m1',
      'compraquí 1',
      'compraqui 1',
      'tarjeta',
      'debito',
      'débito',
      'credito',
      'crédito',
      'redcompra',
    ],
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

function getExcelColLetter(index: number): string {
  let letter = '';
  let n = index;
  while (n >= 0) {
    letter = String.fromCharCode((n % 26) + 65) + letter;
    n = Math.floor(n / 26) - 1;
  }
  return letter;
}

function matchModalityIdHelper(rawMethod: string, configuredModalities: CashCloseModalityConfig[]): string {
  const norm = (rawMethod || 'Efectivo').trim().toLowerCase();
  if (norm === 'efectivo' || norm === 'cash') return 'efectivo';
  if (norm.includes('transferencia') || norm.includes('transf')) return 'transferencia';
  if (norm.includes('amipass') || norm.includes('amypass')) return 'amipass';
  if (norm.includes('pluxee') || norm.includes('sodexo')) return 'pluxee';
  if (norm.includes('edenred') || norm.includes('eden red') || norm.includes('junaeb')) return 'edenred';
  if (norm.includes('mercado pago') || norm.includes('mercadopago')) return 'mercadopago';
  if (
    norm.includes('banco estado 2') ||
    norm.includes('m2') ||
    norm.includes('maquina 2') ||
    norm.includes('máquina 2')
  ) {
    return 'be_2';
  }
  if (
    norm.includes('banco estado') ||
    norm.includes('tarjeta') ||
    norm.includes('debito') ||
    norm.includes('débito') ||
    norm.includes('credito') ||
    norm.includes('crédito')
  ) {
    return 'be_1';
  }

  for (const mod of configuredModalities) {
    if (mod.label.toLowerCase() === norm || mod.code.toLowerCase() === norm) {
      return mod.id;
    }
    if (mod.systemMatchKeys?.some(k => norm.includes(k.toLowerCase()))) {
      return mod.id;
    }
  }
  return 'be_1';
}

function computeSystemTotalsForSales(
  salesList: Sale[],
  configuredModalities: CashCloseModalityConfig[]
): Record<string, { amount: number; count: number }> {
  const totals: Record<string, { amount: number; count: number }> = {};
  configuredModalities.forEach(m => {
    totals[m.id] = { amount: 0, count: 0 };
  });

  salesList.forEach(sale => {
    if (sale.payments && sale.payments.length > 0) {
      sale.payments.forEach(sp => {
        const targetId = matchModalityIdHelper(sp.method, configuredModalities);
        if (!totals[targetId]) totals[targetId] = { amount: 0, count: 0 };
        totals[targetId].amount += sp.amount || 0;
        totals[targetId].count += 1;
      });
    } else {
      const targetId = matchModalityIdHelper(sale.paymentMethod || 'Efectivo', configuredModalities);
      if (!totals[targetId]) totals[targetId] = { amount: 0, count: 0 };
      totals[targetId].amount += sale.totalAmount || 0;
      totals[targetId].count += 1;
    }
  });

  return totals;
}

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
  initialSessionId?: string | null;
}

type ViewMode = 'rows' | 'columns' | 'multi_day';
type SheetTab = 'all' | 'modalities' | 'movements';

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
  initialSessionId,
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

  // Encargado / Manager privilege check (mirrors Firestore isAdminOrManager())
  const isManager = useMemo(() => {
    if (!currentUserProfile) return false;
    return (
      hasRole(currentUserProfile, 'superadmin') ||
      hasRole(currentUserProfile, 'admin') ||
      hasRole(currentUserProfile, 'editor') ||
      (currentUserProfile.role as string) === 'manager' ||
      ((currentUserProfile.roles as string[]) || []).includes('manager')
    );
  }, [currentUserProfile]);

  // Layout mode: 'rows', 'columns', or 'multi_day' (Excel workbook across previous days)
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const saved = localStorage.getItem('si360_cash_close_orientation');
    if (saved === 'columns' || saved === 'multi_day') return saved;
    return 'rows';
  });

  const [activeSheetTab, setActiveSheetTab] = useState<SheetTab>('all');

  const handleChangeViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem('si360_cash_close_orientation', mode);
  };

  // Active cell indicator for Excel Formula Bar (e.g., "D2", "=SUMA(D2:D9)")
  const [activeCell, setActiveCell] = useState<{
    ref: string;
    label: string;
    formula: string;
  }>({
    ref: 'D2',
    label: 'Planilla de Cierre de Caja',
    formula: 'Selecciona cualquier celda editable para ingresar montos con Enter o flechas ↑↓',
  });

  // Active open session and sorted historical closed sessions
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

  // Previous closed turns that don't have a completed Excel close sheet yet
  const pendingHistoricalSessions = useMemo(
    () => closedSessions.filter(s => !s.managerCloseSheet),
    [closedSessions]
  );

  // Ordered navigation list: ['active', ...all closedSessionIds]
  const sessionNavOrder = useMemo(
    () => ['active', ...closedSessions.map(s => s.id)],
    [closedSessions]
  );

  const [selectedSessionId, setSelectedSessionId] = useState<string>(initialSessionId || 'active');
  const [shiftLabel, setShiftLabel] = useState<string>('Turno Día / Cierre General');
  const [managerNotes, setManagerNotes] = useState<string>('');
  const [openingFundInput, setOpeningFundInput] = useState<number>(activeSession?.openingAmount || 0);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [isSavingSheet, setIsSavingSheet] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Sync external jump target (e.g., clicking "Rellenar planilla" from Historial de Turnos)
  useEffect(() => {
    if (initialSessionId) {
      setSelectedSessionId(initialSessionId);
      setViewMode(prev => (prev === 'multi_day' ? 'rows' : prev));
    }
  }, [initialSessionId]);

  // Backfill past-date form (Encargados only)
  const [showBackfillForm, setShowBackfillForm] = useState(false);
  const [backfillDate, setBackfillDate] = useState<string>(() => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday.toLocaleDateString('en-CA');
  });
  const [backfillLabel, setBackfillLabel] = useState<string>('Cierre Diario (Regularización)');

  // New modality inline form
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
  // Previous closed days can ONLY be edited by managers/encargados
  const canEditCurrentSheet = !isViewingClosedHistory || isManager;

  // Day navigation helpers
  const currentNavIdx = sessionNavOrder.indexOf(selectedSessionId);
  const canGoOlder = currentNavIdx >= 0 && currentNavIdx < sessionNavOrder.length - 1;
  const canGoNewer = currentNavIdx > 0;

  const handleStepSession = (direction: 'older' | 'newer') => {
    if (direction === 'older' && canGoOlder) {
      setSelectedSessionId(sessionNavOrder[currentNavIdx + 1]);
    } else if (direction === 'newer' && canGoNewer) {
      setSelectedSessionId(sessionNavOrder[currentNavIdx - 1]);
    }
  };

  // Filter sales belonging to the inspected turn (or today if no open session)
  const relevantSales = useMemo(() => {
    if (inspectedSession) {
      const start = inspectedSession.openedAt;
      const end = inspectedSession.closedAt;
      const inRange = sales.filter(s => s.date >= start && (!end || s.date <= end));
      if (inRange.length > 0 || inspectedSession.status === 'open') return inRange;
      // Fallback for backfilled past-day sessions: match local calendar date
      const sessionDateKey = inspectedSession.openedAt.split('T')[0];
      return sales.filter(s => s.date.startsWith(sessionDateKey));
    }
    const todayStr = new Date().toISOString().split('T')[0];
    const localTodayStr = new Date().toLocaleDateString('en-CA');
    return sales.filter(s => {
      const d = s.date.split('T')[0];
      return d === todayStr || d === localTodayStr;
    });
  }, [inspectedSession, sales]);

  // Filter cash transactions (retiros / ingresos) for the inspected turn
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

  // Calculate system POS totals per modality
  const systemTotalsByModality = useMemo(
    () => computeSystemTotalsForSales(relevantSales, configuredModalities),
    [relevantSales, configuredModalities]
  );

  // Spreadsheet rows state for modalities
  const [entries, setEntries] = useState<Record<string, CashCloseModalityEntry>>({});

  // Initialize editable sheet draft when switching sessions
  useEffect(() => {
    setHasUnsavedChanges(false);
    setEditingTxId(null);
    setEditingTxDraft(null);
    if (inspectedSession) {
      setOpeningFundInput(inspectedSession.openingAmount || 0);
    } else {
      setOpeningFundInput(0);
    }
    const savedSheet = inspectedSession?.managerCloseSheet;
    if (savedSheet) {
      setShiftLabel(savedSheet.shiftLabel || 'Turno Día / Cierre General');
      setManagerNotes(savedSheet.notes || inspectedSession?.varianceReason || '');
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
      setShiftLabel(
        inspectedSession
          ? `Cierre ${new Date(inspectedSession.openedAt).toLocaleDateString('es-CL')}`
          : 'Turno Día / Cierre General'
      );
      setManagerNotes(inspectedSession?.varianceReason || '');
      const fresh: Record<string, CashCloseModalityEntry> = {};
      configuredModalities.forEach(mod => {
        const sys = systemTotalsByModality[mod.id] || { amount: 0, count: 0 };
        // If legacy closed session has reportedSalesCash but no managerCloseSheet yet, prefill cash
        const fallbackCash =
          mod.id === 'efectivo' && inspectedSession?.reportedSalesCash
            ? inspectedSession.reportedSalesCash
            : 0;
        fresh[mod.id] = {
          modalityId: mod.id,
          code: mod.code,
          label: mod.label,
          group: mod.group,
          voucherCount: sys.count,
          declaredAmount: fallbackCash,
          tipAmount: 0,
          systemAmount: sys.amount,
          batchOrNote: '',
        };
      });
      setEntries(fresh);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inspectedSession?.id, isViewingClosedHistory]);

  // Sync live system totals on open turn without overwriting unsaved edits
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
    if (!canEditCurrentSheet) return;
    setHasUnsavedChanges(true);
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

  // Excel keyboard navigation: Enter / ArrowDown / ArrowUp move cleanly across grid cells
  const handleExcelCellKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>, gridId: string, rowIdx: number, colIdx: number) => {
      if (e.key === 'Escape') {
        e.currentTarget.blur();
        return;
      }
      let nextRow = rowIdx;
      let nextCol = colIdx;
      if (e.key === 'Enter' || e.key === 'ArrowDown') {
        e.preventDefault();
        nextRow = rowIdx + 1;
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        nextRow = rowIdx - 1;
      } else {
        return;
      }

      const selector = `input[data-excel-grid="${gridId}"][data-excel-row="${nextRow}"][data-excel-col="${nextCol}"]`;
      const target = document.querySelector<HTMLInputElement>(selector);
      if (target && !target.disabled) {
        target.focus();
        target.select();
      }
    },
    []
  );

  const handleCopySystemAmountsToDeclared = () => {
    if (!canEditCurrentSheet) return;
    setHasUnsavedChanges(true);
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
      text: 'Montos del sistema POS cargados como base en las celdas declaradas.',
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

  // --- Backfill a Missing Past Date (Encargados Only) ---
  const handleCreateBackfillDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isManager || !currentUserProfile || !backfillDate) return;

    const existingForDate = closedSessions.find(s => s.openedAt.startsWith(backfillDate));
    if (existingForDate) {
      setSelectedSessionId(existingForDate.id);
      setShowBackfillForm(false);
      setStatusBanner({
        type: 'info',
        text: `Ya existía un cierre para el ${new Date(backfillDate + 'T12:00:00').toLocaleDateString('es-CL')}. Se abrió para edición.`,
      });
      return;
    }

    setIsSavingSheet(true);
    try {
      const openedAt = `${backfillDate}T09:00:00.000Z`;
      const closedAt = `${backfillDate}T23:59:00.000Z`;
      const daySales = sales.filter(s => s.date.startsWith(backfillDate));
      const daySys = computeSystemTotalsForSales(daySales, configuredModalities);
      const initialModalities: CashCloseModalityEntry[] = configuredModalities.map(mod => ({
        modalityId: mod.id,
        code: mod.code,
        label: mod.label,
        group: mod.group,
        voucherCount: daySys[mod.id]?.count || 0,
        declaredAmount: 0,
        tipAmount: 0,
        systemAmount: daySys[mod.id]?.amount || 0,
        batchOrNote: '',
      }));
      const totalSystemAll = initialModalities.reduce((acc, m) => acc + m.systemAmount, 0);
      const newId = `session_past_${backfillDate.replace(/-/g, '')}_${Date.now()}`;
      const managerDisplay = currentUserProfile.displayName || currentUserProfile.email || 'Encargado';

      await addCashSession({
        id: newId,
        openedAt,
        openedBy: currentUserProfile.id,
        openedByName: managerDisplay,
        openingAmount: 0,
        closedAt,
        closedBy: currentUserProfile.id,
        closedByName: managerDisplay,
        closingAmount: 0,
        reportedSalesCash: 0,
        totalExpenses: 0,
        totalIncomes: 0,
        variance: -totalSystemAll,
        managerCloseSheet: {
          updatedAt: new Date().toISOString(),
          managerName: managerDisplay,
          lastEditedAt: new Date().toISOString(),
          lastEditedByName: managerDisplay,
          shiftLabel: backfillLabel.trim() || `Cierre ${backfillDate}`,
          notes: '',
          modalities: initialModalities,
          totalDeclaredAll: 0,
          totalSystemAll,
          totalCashDeclared: 0,
          totalPosMachines: 0,
          totalFoodCards: 0,
          totalTransfers: 0,
          totalIncomes: 0,
          totalExpenses: 0,
          expectedCashInDrawer: daySys['efectivo']?.amount || 0,
          cashVariance: -(daySys['efectivo']?.amount || 0),
        },
        status: 'closed',
      });

      setSelectedSessionId(newId);
      setShowBackfillForm(false);
      setStatusBanner({
        type: 'success',
        text: `Planilla del ${new Date(backfillDate + 'T12:00:00').toLocaleDateString('es-CL')} creada. Completa las celdas y presiona "Guardar Cambios del Día".`,
      });
    } catch (err: any) {
      setStatusBanner({
        type: 'error',
        text: err?.message || 'No se pudo crear la planilla para la fecha seleccionada.',
      });
    } finally {
      setIsSavingSheet(false);
    }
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
    if (!canEditCurrentSheet) return;
    const amountNum = Number(newTxAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setStatusBanner({ type: 'error', text: 'Ingresa un monto válido mayor a $0 para el movimiento de caja.' });
      return;
    }
    if (!newTxReason.trim()) {
      setStatusBanner({ type: 'error', text: 'Ingresa una breve descripción del retiro o ingreso de caja.' });
      return;
    }

    let targetSessionId = inspectedSession?.id || activeSession?.id || 'daily_sheet';
    let txDateIso = new Date().toISOString();

    if (isViewingClosedHistory && inspectedSession) {
      // Anchor the transaction to the historical session & its date
      targetSessionId = inspectedSession.id;
      txDateIso = inspectedSession.closedAt || inspectedSession.openedAt;
    } else if (!activeSession && currentUserProfile) {
      const newSessionId = `session_${Date.now()}`;
      targetSessionId = newSessionId;
      await addCashSession({
        id: newSessionId,
        openedAt: txDateIso,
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
      date: txDateIso,
      userId: currentUserProfile?.id || 'manager',
      userName: currentUserProfile?.displayName || currentUserProfile?.email || 'Encargado',
      sourceModule: 'manager_excel_close',
    });

    setNewTxAmount('');
    setNewTxReason('');
    if (isViewingClosedHistory) setHasUnsavedChanges(true);
    setStatusBanner({
      type: 'success',
      text: isViewingClosedHistory
        ? `${newTxType === 'expense' ? 'Retiro' : 'Ingreso'} agregado al día histórico. Presiona "Guardar Cambios del Día" para actualizar el resumen del cierre.`
        : `${newTxType === 'expense' ? 'Retiro / Gasto' : 'Ingreso de Caja'} registrado en la planilla.`,
    });
  };

  const handleSaveEditedTx = async (tx: CashTransaction) => {
    if (!canEditCurrentSheet || !editingTxDraft || !updateCashTransaction) return;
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
    if (isViewingClosedHistory) setHasUnsavedChanges(true);
  };

  const handleDeleteTx = async (txId: string) => {
    if (!canEditCurrentSheet || !deleteCashTransaction) return;
    await deleteCashTransaction(txId);
    if (isViewingClosedHistory) setHasUnsavedChanges(true);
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

    const openingAmount = openingFundInput;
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
  }, [orderedEntryList, relevantTransactions, openingFundInput]);

  const buildSheetPayload = (preserveOriginalManager = false): ManagerCashCloseSheetData => {
    const editorName = currentUserProfile?.displayName || currentUserProfile?.email || 'Encargado';
    const nowIso = new Date().toISOString();
    return {
      updatedAt: nowIso,
      managerName:
        preserveOriginalManager && inspectedSession?.managerCloseSheet?.managerName
          ? inspectedSession.managerCloseSheet.managerName
          : editorName,
      lastEditedAt: preserveOriginalManager ? nowIso : undefined,
      lastEditedByName: preserveOriginalManager ? editorName : undefined,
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
    };
  };

  // Save draft into active session OR save historical edits (Managers only)
  const handleSaveSheetDraft = async (advanceToNextPending = false) => {
    if (!canEditCurrentSheet) return;
    setIsSavingSheet(true);
    setStatusBanner(null);
    try {
      if (isViewingClosedHistory && inspectedSession) {
        if (!isManager) {
          throw new Error('Solo los encargados pueden editar planillas de días anteriores.');
        }
        const nextPending = advanceToNextPending
          ? pendingHistoricalSessions.find(s => s.id !== inspectedSession.id)
          : undefined;
        const payload = buildSheetPayload(true);
        await updateCashSession({
          ...inspectedSession,
          openingAmount: openingFundInput,
          closingAmount: summary.netCashToDeliver,
          reportedSalesCash: summary.totalCashDeclared,
          totalExpenses: summary.totalExpenses,
          totalIncomes: summary.totalIncomes,
          variance: summary.totalVarianceAll,
          varianceReason: managerNotes || undefined,
          managerCloseSheet: payload,
          status: 'closed',
        });
        setHasUnsavedChanges(false);
        if (nextPending) {
          setSelectedSessionId(nextPending.id);
          setStatusBanner({
            type: 'success',
            text: `Turno del ${new Date(inspectedSession.openedAt).toLocaleDateString('es-CL')} guardado. Abriendo siguiente turno pendiente (${new Date(nextPending.openedAt).toLocaleDateString('es-CL')}).`,
          });
        } else {
          setStatusBanner({
            type: 'success',
            text: `Cambios guardados en el turno del ${new Date(inspectedSession.openedAt).toLocaleDateString('es-CL')}.`,
          });
        }
        return;
      }

      const payload = buildSheetPayload(false);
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
      setHasUnsavedChanges(false);
      setStatusBanner({
        type: 'success',
        text: 'Avance de la planilla guardado en la nube.',
      });
    } catch (err: any) {
      setStatusBanner({
        type: 'error',
        text: err?.message || 'No se pudo guardar la planilla.',
      });
    } finally {
      setIsSavingSheet(false);
    }
  };

  // Finalize and close the active cash register turn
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
      const payload = buildSheetPayload(false);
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
      setHasUnsavedChanges(false);
      setStatusBanner({
        type: 'success',
        text: 'Cierre de caja finalizado y archivado con éxito.',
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

  // =========================================================================
  // MULTI-DAY EXCEL WORKBOOK STATE (Edit Previous Turns Directly in One Grid)
  // =========================================================================
  const [multiDayFilter, setMultiDayFilter] = useState<'all' | 'pending' | 'completed'>('all');

  const allMultiDaySessions = useMemo(() => {
    const list: CashSession[] = [];
    if (activeSession) list.push(activeSession);
    closedSessions.forEach(s => list.push(s));
    return list;
  }, [activeSession, closedSessions]);

  const multiDaySessions = useMemo(() => {
    if (multiDayFilter === 'pending') {
      return allMultiDaySessions.filter(s => s.status === 'closed' && !s.managerCloseSheet);
    }
    if (multiDayFilter === 'completed') {
      return allMultiDaySessions.filter(s => Boolean(s.managerCloseSheet));
    }
    return allMultiDaySessions;
  }, [allMultiDaySessions, multiDayFilter]);

  // Draft map: sessionId -> { modalityId -> declaredAmount }
  const [multiDayDrafts, setMultiDayDrafts] = useState<Record<string, Record<string, number>>>({});
  const [savingMultiDayId, setSavingMultiDayId] = useState<string | null>(null);

  const getMultiDayValue = (session: CashSession, modalityId: string): number => {
    if (multiDayDrafts[session.id] && multiDayDrafts[session.id][modalityId] !== undefined) {
      return multiDayDrafts[session.id][modalityId];
    }
    const found = session.managerCloseSheet?.modalities?.find(m => m.modalityId === modalityId);
    if (found) return Number(found.declaredAmount) || 0;
    if (modalityId === 'efectivo' && session.reportedSalesCash) {
      return Number(session.reportedSalesCash) || 0;
    }
    return 0;
  };

  const handleMultiDayCellChange = (session: CashSession, modalityId: string, rawValue: number) => {
    const canEditRow = session.status === 'open' || isManager;
    if (!canEditRow) return;
    setMultiDayDrafts(prev => ({
      ...prev,
      [session.id]: {
        ...(prev[session.id] || {}),
        [modalityId]: rawValue,
      },
    }));
  };

  // Prefill a historical shift's row with its POS sales breakdown so the manager can adjust and save rapidly
  const buildPosPrefillForSession = (session: CashSession): Record<string, number> => {
    const start = session.openedAt;
    const end = session.closedAt;
    let sessionSales = sales.filter(s => s.date >= start && (!end || s.date <= end));
    if (sessionSales.length === 0 && session.status === 'closed') {
      const dateKey = session.openedAt.split('T')[0];
      sessionSales = sales.filter(s => s.date.startsWith(dateKey));
    }
    const sysMap = computeSystemTotalsForSales(sessionSales, configuredModalities);
    const rowValues: Record<string, number> = {};
    configuredModalities.forEach(mod => {
      const sysAmount = sysMap[mod.id]?.amount || 0;
      rowValues[mod.id] =
        sysAmount > 0
          ? sysAmount
          : mod.id === 'efectivo' && session.reportedSalesCash
            ? Number(session.reportedSalesCash) || 0
            : 0;
    });
    return rowValues;
  };

  const handlePrefillPosSingleRow = (session: CashSession) => {
    if (session.status === 'closed' && !isManager) return;
    const prefilled = buildPosPrefillForSession(session);
    setMultiDayDrafts(prev => ({
      ...prev,
      [session.id]: prefilled,
    }));
    setStatusBanner({
      type: 'info',
      text: `Montos POS cargados en la fila del ${new Date(session.openedAt).toLocaleDateString('es-CL')}. Ajusta las máquinas y presiona Guardar.`,
    });
  };

  const handlePrefillAllPendingMultiDay = () => {
    if (!isManager) return;
    const targets = multiDaySessions.filter(s => s.status === 'closed' && !s.managerCloseSheet);
    if (targets.length === 0) return;
    setMultiDayDrafts(prev => {
      const next = { ...prev };
      targets.forEach(s => {
        next[s.id] = buildPosPrefillForSession(s);
      });
      return next;
    });
    setStatusBanner({
      type: 'info',
      text: `Se precargaron los montos del sistema POS en ${targets.length} turno(s) pendiente(s). Revisa cada celda y presiona "Guardar ${targets.length} turno(s)".`,
    });
  };

  const saveMultiDaySessionRow = async (session: CashSession) => {
    const rowDraft = multiDayDrafts[session.id];
    if (!rowDraft) return;
    if (session.status === 'closed' && !isManager) return;

    setSavingMultiDayId(session.id);
    try {
      const start = session.openedAt;
      const end = session.closedAt;
      const sessionSales = sales.filter(s => s.date >= start && (!end || s.date <= end));
      const sysMap = computeSystemTotalsForSales(sessionSales, configuredModalities);
      const sessionTxs = cashTransactions.filter(t => t.sessionId === session.id);

      const totalExpenses = sessionTxs
        .filter(t => t.type === 'expense')
        .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
      const totalCashExpenses = sessionTxs
        .filter(t => t.type === 'expense' && (!t.paymentMethod || t.paymentMethod === 'Efectivo'))
        .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
      const totalIncomes = sessionTxs
        .filter(t => t.type === 'income')
        .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
      const totalCashIncomes = sessionTxs
        .filter(t => t.type === 'income' && (!t.paymentMethod || t.paymentMethod === 'Efectivo'))
        .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

      const updatedModalities: CashCloseModalityEntry[] = configuredModalities.map(mod => {
        const prevEntry = session.managerCloseSheet?.modalities?.find(m => m.modalityId === mod.id);
        const sys = sysMap[mod.id] || { amount: 0, count: 0 };
        const declared =
          rowDraft[mod.id] !== undefined
            ? rowDraft[mod.id]
            : prevEntry
              ? Number(prevEntry.declaredAmount) || 0
              : mod.id === 'efectivo' && session.reportedSalesCash
                ? Number(session.reportedSalesCash) || 0
                : 0;
        return {
          modalityId: mod.id,
          code: mod.code,
          label: mod.label,
          group: mod.group,
          voucherCount: prevEntry?.voucherCount ?? sys.count,
          declaredAmount: declared,
          tipAmount: prevEntry?.tipAmount ?? 0,
          systemAmount: prevEntry?.systemAmount ?? sys.amount,
          batchOrNote: prevEntry?.batchOrNote ?? '',
        };
      });

      let totalDeclaredAll = 0;
      let totalSystemAll = 0;
      let totalCashDeclared = 0;
      let totalCashSystem = 0;
      let totalPosMachines = 0;
      let totalFoodCards = 0;
      let totalTransfers = 0;

      updatedModalities.forEach(m => {
        totalDeclaredAll += m.declaredAmount;
        totalSystemAll += m.systemAmount;
        if (m.group === 'efectivo' || m.modalityId === 'efectivo') {
          totalCashDeclared += m.declaredAmount;
          totalCashSystem += m.systemAmount;
        } else if (m.group === 'pos_bancario') {
          totalPosMachines += m.declaredAmount;
        } else if (m.group === 'alimentacion') {
          totalFoodCards += m.declaredAmount;
        } else if (m.group === 'transferencia') {
          totalTransfers += m.declaredAmount;
        }
      });

      const opening = session.openingAmount || 0;
      const expectedCashInDrawer = opening + totalCashSystem + totalCashIncomes - totalCashExpenses;
      const netCashToDeliver = opening + totalCashDeclared + totalCashIncomes - totalCashExpenses;
      const cashVariance = totalCashDeclared - totalCashSystem;
      const totalVarianceAll = totalDeclaredAll - totalSystemAll;
      const editorName = currentUserProfile?.displayName || currentUserProfile?.email || 'Encargado';
      const nowIso = new Date().toISOString();

      await updateCashSession({
        ...session,
        closingAmount: session.status === 'closed' ? netCashToDeliver : session.closingAmount,
        reportedSalesCash: totalCashDeclared,
        totalExpenses,
        totalIncomes,
        variance: totalVarianceAll,
        managerCloseSheet: {
          updatedAt: nowIso,
          managerName: session.managerCloseSheet?.managerName || editorName,
          lastEditedAt: nowIso,
          lastEditedByName: editorName,
          shiftLabel:
            session.managerCloseSheet?.shiftLabel ||
            `Cierre ${new Date(session.openedAt).toLocaleDateString('es-CL')}`,
          notes: session.managerCloseSheet?.notes || session.varianceReason || '',
          modalities: updatedModalities,
          totalDeclaredAll,
          totalSystemAll,
          totalCashDeclared,
          totalPosMachines,
          totalFoodCards,
          totalTransfers,
          totalIncomes,
          totalExpenses,
          expectedCashInDrawer,
          cashVariance,
        },
      });

      setMultiDayDrafts(prev => {
        const copy = { ...prev };
        delete copy[session.id];
        return copy;
      });
      setStatusBanner({
        type: 'success',
        text: `Fila del ${new Date(session.openedAt).toLocaleDateString('es-CL')} actualizada correctamente.`,
      });
    } catch (err: any) {
      setStatusBanner({
        type: 'error',
        text: err?.message || 'Error al guardar la fila editada.',
      });
    } finally {
      setSavingMultiDayId(null);
    }
  };

  const dirtyMultiDayCount = Object.keys(multiDayDrafts).length;

  const handleSaveAllMultiDay = async () => {
    const ids = Object.keys(multiDayDrafts);
    for (const id of ids) {
      const target = allMultiDaySessions.find(s => s.id === id);
      if (target) {
        await saveMultiDaySessionRow(target);
      }
    }
  };

  // Export Excel-compatible CSV (active sheet OR full multi-day ledger)
  const handleExportExcelCSV = () => {
    const lines: string[] = [];

    if (viewMode === 'multi_day') {
      lines.push('LIBRO EXCEL MULTI-DIAS DE CIERRES DE CAJA');
      const headers = [
        'Fecha',
        'Estado',
        'Turno / Etiqueta',
        ...configuredModalities.map(m => `${m.code} - ${m.label}`),
        'Ingresos (+)',
        'Retiros / Gastos (-)',
        'Total Modalidades ($)',
        'Total Neto Turno ($)',
        'Responsable / Ultima Edicion',
      ];
      lines.push(headers.map(h => `"${h.replace(/"/g, '""')}"`).join(';'));

      const colSums: Record<string, number> = {};
      configuredModalities.forEach(m => (colSums[m.id] = 0));
      let grandIncomes = 0;
      let grandExpenses = 0;
      let grandDeclared = 0;
      let grandNet = 0;

      multiDaySessions.forEach(s => {
        const vals = configuredModalities.map(m => {
          const v = getMultiDayValue(s, m.id);
          colSums[m.id] += v;
          return v;
        });
        const rowDeclared = vals.reduce((a, b) => a + b, 0);
        const sTxs = cashTransactions.filter(t => t.sessionId === s.id);
        const inc = sTxs.filter(t => t.type === 'income').reduce((a, t) => a + (Number(t.amount) || 0), 0);
        const exp = sTxs.filter(t => t.type === 'expense').reduce((a, t) => a + (Number(t.amount) || 0), 0);
        const net = rowDeclared + inc - exp;

        grandIncomes += inc;
        grandExpenses += exp;
        grandDeclared += rowDeclared;
        grandNet += net;

        const who = s.managerCloseSheet?.lastEditedByName || s.closedByName || s.openedByName || 'Encargado';
        lines.push(
          [
            new Date(s.openedAt).toLocaleDateString('es-CL'),
            s.status === 'open' ? 'Abierto' : 'Cerrado',
            `"${(s.managerCloseSheet?.shiftLabel || 'Turno').replace(/"/g, '""')}"`,
            ...vals,
            inc,
            -exp,
            rowDeclared,
            net,
            `"${who.replace(/"/g, '""')}"`,
          ].join(';')
        );
      });

      lines.push(
        [
          'TOTAL PERIODO',
          '',
          '',
          ...configuredModalities.map(m => colSums[m.id]),
          grandIncomes,
          -grandExpenses,
          grandDeclared,
          grandNet,
          '',
        ].join(';')
      );

      const csvContent = '\uFEFF' + lines.join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Libro_Cierres_Caja_MultiDias_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }

    const dateStr = inspectedSession
      ? new Date(inspectedSession.openedAt).toLocaleDateString('es-CL')
      : new Date().toLocaleDateString('es-CL');

    lines.push(`PLANILLA ESPECIAL DE CIERRE DE CAJA (ENCARGADO);${dateStr};${shiftLabel}`);
    lines.push(`Responsable;${currentUserProfile?.displayName || currentUserProfile?.email || 'Encargado'}`);
    lines.push('');
    lines.push('1. ARQUEO POR MODALIDAD Y MAQUINAS DE PAGO');
    lines.push(
      'Codigo;Modalidad / Maquina;Cant. Vouchers;Monto Hecho / Declarado ($);Propinas ($);Sistema POS ($);Diferencia ($);Lote / Observacion'
    );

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
    link.setAttribute('download', `Planilla_Cierre_Caja_${dateStr.replace(/\//g, '-')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Multi-day totals for the bottom ∑ row
  const multiDayColumnTotals = useMemo(() => {
    const sums: Record<string, number> = {};
    configuredModalities.forEach(m => (sums[m.id] = 0));
    let totalIncomes = 0;
    let totalExpenses = 0;
    let totalDeclared = 0;
    let totalNet = 0;

    multiDaySessions.forEach(s => {
      let rowDecl = 0;
      configuredModalities.forEach(m => {
        const v = getMultiDayValue(s, m.id);
        sums[m.id] += v;
        rowDecl += v;
      });
      const sTxs = cashTransactions.filter(t => t.sessionId === s.id);
      const inc = sTxs.filter(t => t.type === 'income').reduce((a, t) => a + (Number(t.amount) || 0), 0);
      const exp = sTxs.filter(t => t.type === 'expense').reduce((a, t) => a + (Number(t.amount) || 0), 0);
      totalIncomes += inc;
      totalExpenses += exp;
      totalDeclared += rowDecl;
      totalNet += rowDecl + inc - exp;
    });

    return { sums, totalIncomes, totalExpenses, totalDeclared, totalNet };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [multiDaySessions, configuredModalities, multiDayDrafts, cashTransactions]);

  // Subtle semantic Excel grid tokens
  const borderColor = isDark ? 'border-slate-700/80' : 'border-slate-300';
  const headerCellBg = isDark ? 'bg-slate-800/95 text-slate-300' : 'bg-[#f1f5f9] text-slate-600';
  const rowHeaderBg = isDark ? 'bg-slate-900 text-slate-400' : 'bg-[#f8fafc] text-slate-500';
  const surfaceBg = isDark ? 'bg-[#0b1220] text-slate-100' : 'bg-white text-slate-900';

  const inspectedDateLabel = inspectedSession
    ? new Date(inspectedSession.openedAt).toLocaleDateString('es-CL', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('es-CL', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

  return (
    <div className="space-y-4">
      {/* =================================================================== */}
      {/* EXCEL WORKBOOK RIBBON & DAY NAVIGATOR                               */}
      {/* =================================================================== */}
      <div className={cn('rounded-xl border overflow-hidden', surfaceBg, borderColor)}>
        {/* Top Workbook Bar */}
        <div
          className={cn(
            'px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3',
            isDark ? 'bg-emerald-950/40 border-slate-700/80' : 'bg-[#107c41] text-white border-emerald-700'
          )}
        >
          <div className="flex items-center gap-3 min-w-0">
            <FileSpreadsheet size={20} className="shrink-0 text-emerald-200" />
            <div className="min-w-0">
              <h3 className="font-display font-bold text-sm sm:text-base leading-tight truncate">
                Planilla de Cierre de Caja — Libro Excel
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] opacity-90 mt-0.5">
                <span>{viewMode === 'multi_day' ? `Histórico (${multiDaySessions.length} días)` : inspectedDateLabel}</span>
                <span aria-hidden="true">·</span>
                {isViewingClosedHistory && viewMode !== 'multi_day' ? (
                  isManager ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-200">
                      <Unlock size={11} />
                      Día anterior editable (Encargado)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-200">
                      <Lock size={11} />
                      Solo lectura (solo encargados editan días anteriores)
                    </span>
                  )
                ) : (
                  <span>{isManager ? 'Permiso Encargado (edición completa)' : 'Turno actual editable'}</span>
                )}
                {inspectedSession?.managerCloseSheet?.lastEditedByName && viewMode !== 'multi_day' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      Editado por {inspectedSession.managerCloseSheet.lastEditedByName}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Segmented Excel View Switcher & Primary Export */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              className={cn(
                'flex items-center p-0.5 rounded-lg border text-xs',
                isDark ? 'bg-slate-900/90 border-slate-700' : 'bg-black/15 border-white/20'
              )}
            >
              {(
                [
                  { id: 'rows', label: 'Filas', icon: Rows },
                  { id: 'columns', label: 'Columnas', icon: Columns },
                  { id: 'multi_day', label: 'Libro Multi-Días', icon: Layers },
                ] as const
              ).map(mode => {
                const Icon = mode.icon;
                const isActive = viewMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => handleChangeViewMode(mode.id)}
                    className={cn(
                      'relative px-2.5 py-1.5 rounded-md font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                      isActive
                        ? isDark
                          ? 'text-white'
                          : 'text-emerald-900'
                        : 'text-white/85 hover:text-white'
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="cash-sheet-active-view"
                        aria-hidden="true"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className={cn(
                          'absolute inset-0 rounded-md',
                          isDark ? 'bg-emerald-600' : 'bg-white shadow-xs'
                        )}
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1.5">
                      <Icon size={13} />
                      <span>{mode.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {viewMode !== 'multi_day' && canEditCurrentSheet && (
              <button
                type="button"
                onClick={handleCopySystemAmountsToDeclared}
                className={cn(
                  'px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                  isDark
                    ? 'bg-slate-800 border-slate-600 text-slate-100 hover:bg-slate-700'
                    : 'bg-white/15 border-white/25 text-white hover:bg-white/25'
                )}
                title="Cargar montos del POS en la columna Dinero Hecho"
              >
                <RefreshCw size={13} />
                <span>Traer POS</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportExcelCSV}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                isDark
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-white text-emerald-900 hover:bg-emerald-50 shadow-xs'
              )}
            >
              <Download size={13} />
              <span>Exportar Excel</span>
            </button>
          </div>
        </div>

        {/* Day Selector & Past-Day Manager Controls Bar */}
        <div
          className={cn(
            'px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-3 text-xs',
            isDark ? 'bg-slate-900/80 border-slate-700/80' : 'bg-slate-50 border-slate-200'
          )}
        >
          <div className="flex flex-wrap items-center gap-2">
            {viewMode !== 'multi_day' ? (
              <>
                <div className="flex items-center">
                  <button
                    type="button"
                    disabled={!canGoOlder}
                    onClick={() => handleStepSession('older')}
                    title="Ir al cierre anterior"
                    className={cn(
                      'p-1.5 rounded-l-md border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed',
                      isDark
                        ? 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-200'
                        : 'bg-white border-slate-300 hover:bg-slate-100 text-slate-700'
                    )}
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <select
                    value={selectedSessionId}
                    onChange={e => setSelectedSessionId(e.target.value)}
                    aria-label="Seleccionar día o turno"
                    className={cn(
                      'px-2.5 py-1.5 border-y text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600 min-w-[230px] max-w-[340px]',
                      isDark
                        ? 'bg-slate-950 border-slate-700 text-slate-100'
                        : 'bg-white border-slate-300 text-slate-900'
                    )}
                  >
                    <option value="active">
                      Turno Actual ({activeSession ? `Abierto ${new Date(activeSession.openedAt).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}` : 'Hoy'})
                    </option>
                    {closedSessions.map(s => {
                      const d = new Date(s.openedAt);
                      const timeOpen = d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
                      const timeClose = s.closedAt
                        ? new Date(s.closedAt).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })
                        : '';
                      const statusTag = s.managerCloseSheet ? 'Completa' : 'Pendiente';
                      return (
                        <option key={s.id} value={s.id}>
                          [{statusTag}] {d.toLocaleDateString('es-CL')} ({timeOpen}{timeClose ? `–${timeClose}` : ''}) — {s.managerCloseSheet?.shiftLabel || s.closedByName || s.openedByName || 'Turno'} ({formatPrice(s.managerCloseSheet?.totalDeclaredAll ?? s.closingAmount ?? 0)})
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    disabled={!canGoNewer}
                    onClick={() => handleStepSession('newer')}
                    title="Ir al cierre más reciente"
                    className={cn(
                      'p-1.5 rounded-r-md border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed',
                      isDark
                        ? 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-200'
                        : 'bg-white border-slate-300 hover:bg-slate-100 text-slate-700'
                    )}
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>

                {isViewingClosedHistory && (
                  <button
                    type="button"
                    onClick={() => setSelectedSessionId('active')}
                    className={cn(
                      'px-2.5 py-1.5 rounded-md border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                      isDark
                        ? 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-950/60'
                        : 'border-emerald-600/40 text-emerald-800 hover:bg-emerald-50'
                    )}
                  >
                    Ir a Hoy
                  </button>
                )}
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div
                  className={cn(
                    'flex items-center p-0.5 rounded-md border',
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setMultiDayFilter('all')}
                    className={cn(
                      'px-2.5 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                      multiDayFilter === 'all'
                        ? 'bg-emerald-600 text-white'
                        : isDark
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-700 hover:text-slate-950'
                    )}
                  >
                    Todos ({allMultiDaySessions.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setMultiDayFilter('pending')}
                    className={cn(
                      'px-2.5 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                      multiDayFilter === 'pending'
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : isDark
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-700 hover:text-slate-950'
                    )}
                  >
                    Pendientes ({pendingHistoricalSessions.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setMultiDayFilter('completed')}
                    className={cn(
                      'px-2.5 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                      multiDayFilter === 'completed'
                        ? 'bg-emerald-600 text-white'
                        : isDark
                          ? 'text-slate-300 hover:text-white'
                          : 'text-slate-700 hover:text-slate-950'
                    )}
                  >
                    Completados ({allMultiDaySessions.filter(s => Boolean(s.managerCloseSheet)).length})
                  </button>
                </div>

                {isManager && pendingHistoricalSessions.length > 0 && (
                  <button
                    type="button"
                    onClick={handlePrefillAllPendingMultiDay}
                    className={cn(
                      'px-2.5 py-1.5 rounded-md border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                      isDark
                        ? 'bg-slate-800 border-slate-600 text-slate-100 hover:bg-slate-700'
                        : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                    )}
                    title="Precarga las ventas POS en todos los turnos pendientes visibles para ajustar y guardar"
                  >
                    <RefreshCw size={12} />
                    <span>Precargar POS en pendientes</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right side of day bar: Backfill date (Managers only) + Quick Save */}
          <div className="flex flex-wrap items-center gap-2">
            {isManager && (
              <button
                type="button"
                onClick={() => setShowBackfillForm(prev => !prev)}
                className={cn(
                  'px-2.5 py-1.5 rounded-md border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                  isDark
                    ? 'bg-slate-800 border-slate-600 text-slate-100 hover:bg-slate-700'
                    : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                )}
              >
                <CalendarPlus size={13} />
                <span>Registrar fecha faltante</span>
              </button>
            )}

            {viewMode === 'multi_day' && isManager && dirtyMultiDayCount > 0 && (
              <button
                type="button"
                disabled={savingMultiDayId !== null}
                onClick={handleSaveAllMultiDay}
                className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Save size={13} />
                <span>Guardar {dirtyMultiDayCount} turno(s) editado(s)</span>
              </button>
            )}

            {viewMode !== 'multi_day' && isViewingClosedHistory && isManager && (
              <>
                <button
                  type="button"
                  disabled={isSavingSheet}
                  onClick={() => handleSaveSheetDraft(false)}
                  className={cn(
                    'px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                    hasUnsavedChanges
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  )}
                >
                  <Save size={13} />
                  <span>{isSavingSheet ? 'Guardando...' : 'Guardar Turno'}</span>
                </button>
                {pendingHistoricalSessions.some(s => s.id !== inspectedSession?.id) && (
                  <button
                    type="button"
                    disabled={isSavingSheet}
                    onClick={() => handleSaveSheetDraft(true)}
                    className="px-3 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Guardar y Siguiente Pendiente</span>
                    <ChevronRight size={13} />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Pending Previous Turns Backfill Banner (Managers Only) */}
        {isManager && pendingHistoricalSessions.length > 0 && (
          <div
            className={cn(
              'px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs',
              isDark ? 'bg-amber-950/25 border-slate-700/80 text-amber-200' : 'bg-amber-50/90 border-amber-200 text-amber-950'
            )}
          >
            <div className="flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0 text-amber-500" />
              <span>
                Tienes <strong>{pendingHistoricalSessions.length} turno(s) anterior(es)</strong> cerrados antes de esta planilla que aún están pendientes de rellenar.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedSessionId(pendingHistoricalSessions[0].id);
                  if (viewMode === 'multi_day') handleChangeViewMode('rows');
                }}
                className={cn(
                  'px-2.5 py-1 rounded border text-xs font-bold transition-colors whitespace-nowrap cursor-pointer',
                  isDark
                    ? 'bg-slate-900 border-amber-500/40 text-amber-200 hover:bg-slate-800'
                    : 'bg-white border-amber-400 text-amber-950 hover:bg-amber-100'
                )}
              >
                Rellenar uno por uno
              </button>
              <button
                type="button"
                onClick={() => {
                  setMultiDayFilter('pending');
                  handleChangeViewMode('multi_day');
                }}
                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
              >
                Ver pendientes en Libro Multi-Días
              </button>
            </div>
          </div>
        )}

        {/* Manager-only Backfill Past Date Form */}
        {showBackfillForm && isManager && (
          <form
            onSubmit={handleCreateBackfillDate}
            className={cn(
              'px-4 py-3 border-b flex flex-wrap items-end gap-3 text-xs',
              isDark ? 'bg-slate-900 border-slate-700/80' : 'bg-emerald-50/60 border-slate-200'
            )}
          >
            <div>
              <label className="block text-[11px] font-semibold opacity-80 mb-1">Fecha anterior a registrar</label>
              <input
                type="date"
                required
                max={new Date().toLocaleDateString('en-CA')}
                value={backfillDate}
                onChange={e => setBackfillDate(e.target.value)}
                className={cn(
                  'px-2.5 py-1.5 rounded-md border font-mono text-xs',
                  isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                )}
              />
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="block text-[11px] font-semibold opacity-80 mb-1">Etiqueta del turno</label>
              <input
                type="text"
                value={backfillLabel}
                onChange={e => setBackfillLabel(e.target.value)}
                placeholder="Ej: Cierre Diario / Turno Noche"
                className={cn(
                  'w-full px-2.5 py-1.5 rounded-md border text-xs',
                  isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                )}
              />
            </div>
            <button
              type="submit"
              disabled={isSavingSheet}
              className="px-3.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer whitespace-nowrap shrink-0"
            >
              Crear y abrir planilla
            </button>
            <button
              type="button"
              onClick={() => setShowBackfillForm(false)}
              className="px-2.5 py-1.5 rounded-md border border-slate-400/40 text-xs font-medium cursor-pointer"
            >
              Cancelar
            </button>
          </form>
        )}

        {/* Excel Formula Bar (fx) */}
        <div
          className={cn(
            'flex items-center border-b text-xs font-mono',
            isDark ? 'bg-slate-950 border-slate-700/80' : 'bg-white border-slate-300'
          )}
        >
          <div
            className={cn(
              'w-16 sm:w-20 px-2.5 py-1.5 text-center font-bold border-r select-none shrink-0',
              headerCellBg,
              borderColor
            )}
          >
            {activeCell.ref}
          </div>
          <div
            className={cn(
              'px-2.5 py-1.5 italic font-serif font-bold border-r select-none shrink-0',
              isDark ? 'text-emerald-400 border-slate-700/80' : 'text-emerald-700 border-slate-300'
            )}
          >
            fx
          </div>
          <div className="px-3 py-1.5 truncate flex-1 font-sans text-xs flex items-center gap-2">
            <span className="font-semibold opacity-90 shrink-0">{activeCell.label}:</span>
            <span className="font-mono opacity-75 truncate">{activeCell.formula}</span>
          </div>
        </div>

        {/* Single-Day Metadata Strip (Fondo Inicial, Turno, Nota) */}
        {viewMode !== 'multi_day' && (
          <div
            className={cn(
              'grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x border-b text-xs',
              isDark ? 'divide-slate-700/80 border-slate-700/80 bg-slate-900/40' : 'divide-slate-300 border-slate-300 bg-slate-50/70'
            )}
          >
            <div className="flex items-center px-3 py-1.5 gap-2">
              <span className="text-[11px] font-semibold opacity-70 whitespace-nowrap">Fondo inicial ($):</span>
              <input
                type="number"
                inputMode="decimal"
                disabled={!canEditCurrentSheet}
                value={openingFundInput || ''}
                onFocus={() =>
                  setActiveCell({
                    ref: 'B0',
                    label: 'Fondo Inicial en Caja',
                    formula: `${formatPrice(openingFundInput)}`,
                  })
                }
                onChange={e => {
                  setOpeningFundInput(Number(e.target.value) || 0);
                  setHasUnsavedChanges(true);
                }}
                placeholder="0"
                className={cn(
                  'flex-1 min-w-0 px-2 py-1 rounded border font-mono tabular-nums font-bold text-right text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:opacity-60',
                  isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                )}
              />
            </div>

            <div className="flex items-center px-3 py-1.5 gap-2">
              <span className="text-[11px] font-semibold opacity-70 whitespace-nowrap">Turno:</span>
              <input
                type="text"
                disabled={!canEditCurrentSheet}
                value={shiftLabel}
                onFocus={() =>
                  setActiveCell({
                    ref: 'C0',
                    label: 'Etiqueta de Turno',
                    formula: shiftLabel || 'Sin etiqueta',
                  })
                }
                onChange={e => {
                  setShiftLabel(e.target.value);
                  setHasUnsavedChanges(true);
                }}
                placeholder="Turno Día / Noche"
                className={cn(
                  'flex-1 min-w-0 px-2 py-1 rounded border font-medium text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:opacity-60',
                  isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                )}
              />
            </div>

            <div className="flex items-center px-3 py-1.5 gap-2">
              <span className="text-[11px] font-semibold opacity-70 whitespace-nowrap">Observación:</span>
              <input
                type="text"
                disabled={!canEditCurrentSheet}
                value={managerNotes}
                onFocus={() =>
                  setActiveCell({
                    ref: 'H0',
                    label: 'Observación General',
                    formula: managerNotes || 'Sin observación',
                  })
                }
                onChange={e => {
                  setManagerNotes(e.target.value);
                  setHasUnsavedChanges(true);
                }}
                placeholder="Nota del cierre..."
                className={cn(
                  'flex-1 min-w-0 px-2 py-1 rounded border text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:opacity-60',
                  isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                )}
              />
            </div>
          </div>
        )}

        {/* Read-only Lock Notice for Non-Managers Viewing Past Days */}
        {viewMode !== 'multi_day' && isViewingClosedHistory && !isManager && (
          <div
            className={cn(
              'px-4 py-2 border-b text-xs font-medium flex items-center justify-between gap-3',
              isDark ? 'bg-amber-950/30 border-slate-700 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900'
            )}
          >
            <div className="flex items-center gap-2">
              <Lock size={14} className="shrink-0" />
              <span>
                Esta planilla corresponde a un día anterior cerrado. Solo los encargados pueden modificar cierres de días anteriores.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedSessionId('active')}
              className="underline font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Volver al turno actual
            </button>
          </div>
        )}

        {/* Status Alert Banner */}
        {statusBanner && (
          <div
            className={cn(
              'px-4 py-2.5 border-b text-xs font-semibold flex items-center justify-between gap-3',
              statusBanner.type === 'success'
                ? isDark
                  ? 'bg-emerald-950/40 border-emerald-800 text-emerald-200'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : statusBanner.type === 'error'
                  ? isDark
                    ? 'bg-red-950/40 border-red-800 text-red-200'
                    : 'bg-red-50 border-red-200 text-red-900'
                  : isDark
                    ? 'bg-sky-950/40 border-sky-800 text-sky-200'
                    : 'bg-sky-50 border-sky-200 text-sky-900'
            )}
          >
            <div className="flex items-center gap-2">
              {statusBanner.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
              <span>{statusBanner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-[11px] underline opacity-80 hover:opacity-100 cursor-pointer shrink-0"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* ================================================================= */}
        {/* MAIN VIEWPORT: MULTI-DAY EXCEL LEDGER OR SINGLE-DAY SHEETS        */}
        {/* ================================================================= */}
        <motion.div
          key={viewMode}
          initial={{ opacity: 0, y: 10, scale: 0.995 }}
          animate={{ opacity: 1, y: 0, scale: 1, transitionEnd: { transform: 'none' } }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
        {viewMode === 'multi_day' ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                {/* Excel Letter Row */}
                <tr className={cn('text-[10px] font-mono text-center select-none border-b', headerCellBg, borderColor)}>
                  <th className={cn('w-9 py-1 border-r', borderColor)}></th>
                  <th className={cn('min-w-[115px] py-1 border-r', borderColor)}>A</th>
                  <th className={cn('min-w-[130px] py-1 border-r', borderColor)}>B</th>
                  {configuredModalities.map((m, idx) => (
                    <th key={m.id} className={cn('min-w-[120px] py-1 border-r', borderColor)}>
                      {getExcelColLetter(idx + 2)}
                    </th>
                  ))}
                  <th className={cn('min-w-[100px] py-1 border-r', borderColor)}>
                    {getExcelColLetter(configuredModalities.length + 2)}
                  </th>
                  <th className={cn('min-w-[100px] py-1 border-r', borderColor)}>
                    {getExcelColLetter(configuredModalities.length + 3)}
                  </th>
                  <th className={cn('min-w-[120px] py-1 border-r', borderColor)}>
                    {getExcelColLetter(configuredModalities.length + 4)}
                  </th>
                  <th className="min-w-[130px] py-1">Acción</th>
                </tr>
                {/* Column Titles */}
                <tr className={cn('border-b font-bold text-[11px]', headerCellBg, borderColor)}>
                  <th className={cn('py-2 px-2 text-center border-r font-mono', borderColor)}>#</th>
                  <th className={cn('py-2 px-2.5 text-left border-r sticky left-0 z-10', headerCellBg, borderColor)}>
                    Fecha
                  </th>
                  <th className={cn('py-2 px-2.5 text-left border-r', borderColor)}>Turno</th>
                  {configuredModalities.map(m => (
                    <th key={m.id} className={cn('py-2 px-2 text-right border-r whitespace-nowrap', borderColor)}>
                      <span className="block font-mono text-[10px] opacity-65">{m.code}</span>
                      <span className="block truncate max-w-[135px] ml-auto" title={m.label}>
                        {m.label}
                      </span>
                    </th>
                  ))}
                  <th className={cn('py-2 px-2.5 text-right border-r text-emerald-600 dark:text-emerald-400', borderColor)}>
                    Ingresos (+)
                  </th>
                  <th className={cn('py-2 px-2.5 text-right border-r text-red-600 dark:text-red-400', borderColor)}>
                    Retiros (−)
                  </th>
                  <th
                    className={cn(
                      'py-2 px-2.5 text-right border-r',
                      isDark ? 'bg-emerald-950/50 text-emerald-300' : 'bg-emerald-100/80 text-emerald-950',
                      borderColor
                    )}
                  >
                    Total Día ($)
                  </th>
                  <th className="py-2 px-2.5 text-center">Guardar / Abrir</th>
                </tr>
              </thead>
              <tbody className={cn('divide-y', isDark ? 'divide-slate-800' : 'divide-slate-200')}>
                {multiDaySessions.length === 0 ? (
                  <tr>
                    <td colSpan={configuredModalities.length + 7} className="py-10 text-center text-xs opacity-65">
                      No hay cierres registrados todavía. Abre un turno o usa &ldquo;Registrar día anterior&rdquo; para cargar días previos.
                    </td>
                  </tr>
                ) : (
                  multiDaySessions.map((session, rowIdx) => {
                    const isOpen = session.status === 'open';
                    const canEditRow = isOpen || isManager;
                    const isDirty = Boolean(multiDayDrafts[session.id]);
                    const sTxs = cashTransactions.filter(t => t.sessionId === session.id);
                    const rowIncomes = sTxs
                      .filter(t => t.type === 'income')
                      .reduce((a, t) => a + (Number(t.amount) || 0), 0);
                    const rowExpenses = sTxs
                      .filter(t => t.type === 'expense')
                      .reduce((a, t) => a + (Number(t.amount) || 0), 0);
                    const rowTotal = configuredModalities.reduce(
                      (acc, m) => acc + getMultiDayValue(session, m.id),
                      0
                    );
                    const dateLabel = new Date(session.openedAt).toLocaleDateString('es-CL', {
                      day: '2-digit',
                      month: '2-digit',
                      year: '2-digit',
                    });

                    return (
                      <tr
                        key={session.id}
                        className={cn(
                          'transition-colors',
                          isDirty
                            ? isDark
                              ? 'bg-amber-950/25'
                              : 'bg-amber-50/70'
                            : isDark
                              ? 'hover:bg-slate-800/40'
                              : 'hover:bg-emerald-50/30'
                        )}
                      >
                        <td className={cn('py-1.5 px-2 text-center font-mono text-[11px] border-r select-none', rowHeaderBg, borderColor)}>
                          {rowIdx + 2}
                        </td>
                        <td
                          className={cn(
                            'py-1.5 px-2.5 font-mono tabular-nums font-semibold border-r sticky left-0 z-10 whitespace-nowrap',
                            isDark ? 'bg-[#0b1220]' : 'bg-white',
                            borderColor
                          )}
                        >
                          <div className="flex items-center gap-1.5">
                            {!canEditRow && <Lock size={11} className="opacity-50 shrink-0" />}
                            <span>{dateLabel}</span>
                            <span
                              className={cn(
                                'text-[10px] font-sans',
                                isOpen
                                  ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                                  : !session.managerCloseSheet
                                    ? 'text-amber-600 dark:text-amber-400 font-bold'
                                    : 'opacity-60'
                              )}
                            >
                              {isOpen ? 'Hoy' : !session.managerCloseSheet ? 'Pendiente' : 'Completa'}
                            </span>
                          </div>
                        </td>
                        <td className={cn('py-1.5 px-2.5 border-r truncate max-w-[150px]', borderColor)} title={session.managerCloseSheet?.shiftLabel || session.closedByName || 'Turno'}>
                          {session.managerCloseSheet?.shiftLabel || `${new Date(session.openedAt).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })} · ${session.closedByName || session.openedByName || 'Turno'}`}
                        </td>
                        {configuredModalities.map((mod, colIdx) => {
                          const val = getMultiDayValue(session, mod.id);
                          const cellRef = `${getExcelColLetter(colIdx + 2)}${rowIdx + 2}`;
                          return (
                            <td key={mod.id} className={cn('p-0 border-r', borderColor)}>
                              <input
                                type="number"
                                inputMode="decimal"
                                step="any"
                                min={0}
                                disabled={!canEditRow}
                                data-excel-grid="multi_day"
                                data-excel-row={rowIdx}
                                data-excel-col={colIdx}
                                value={val === 0 ? '' : val}
                                placeholder="0"
                                onFocus={() =>
                                  setActiveCell({
                                    ref: cellRef,
                                    label: `${dateLabel} · ${mod.label}`,
                                    formula: canEditRow
                                      ? `${formatPrice(val)} (Enter/↓ siguiente turno)`
                                      : `${formatPrice(val)} — Bloqueado (solo encargados)`,
                                  })
                                }
                                onKeyDown={e => handleExcelCellKeyDown(e, 'multi_day', rowIdx, colIdx)}
                                onChange={e => handleMultiDayCellChange(session, mod.id, Number(e.target.value) || 0)}
                                className={cn(
                                  'w-full h-9 px-2 text-right font-mono tabular-nums text-xs font-semibold bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600 disabled:opacity-65 disabled:cursor-not-allowed',
                                  isDark ? 'text-slate-100' : 'text-slate-900'
                                )}
                              />
                            </td>
                          );
                        })}
                        <td className={cn('py-1.5 px-2.5 text-right font-mono tabular-nums border-r text-emerald-600 dark:text-emerald-400', borderColor)}>
                          {rowIncomes > 0 ? `+${formatPrice(rowIncomes)}` : '—'}
                        </td>
                        <td className={cn('py-1.5 px-2.5 text-right font-mono tabular-nums border-r text-red-600 dark:text-red-400', borderColor)}>
                          {rowExpenses > 0 ? `-${formatPrice(rowExpenses)}` : '—'}
                        </td>
                        <td
                          className={cn(
                            'py-1.5 px-2.5 text-right font-mono tabular-nums font-bold border-r',
                            isDark ? 'bg-emerald-950/25 text-emerald-300' : 'bg-emerald-50/70 text-emerald-950',
                            borderColor
                          )}
                        >
                          {formatPrice(rowTotal)}
                        </td>
                        <td className="py-1 px-2 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {isDirty && canEditRow && (
                              <button
                                type="button"
                                disabled={savingMultiDayId === session.id}
                                onClick={() => saveMultiDaySessionRow(session)}
                                className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                                title="Guardar cambios de este turno"
                              >
                                <Save size={11} />
                                <span>Guardar</span>
                              </button>
                            )}
                            {!isDirty && !session.managerCloseSheet && canEditRow && (
                              <button
                                type="button"
                                onClick={() => handlePrefillPosSingleRow(session)}
                                className={cn(
                                  'px-2 py-1 rounded border text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1',
                                  isDark
                                    ? 'border-amber-500/40 text-amber-300 hover:bg-amber-950/40'
                                    : 'border-amber-400 text-amber-900 hover:bg-amber-50'
                                )}
                                title="Precargar ventas POS de este turno"
                              >
                                <RefreshCw size={10} />
                                <span>POS</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSessionId(isOpen ? 'active' : session.id);
                                handleChangeViewMode('rows');
                              }}
                              className={cn(
                                'px-2 py-1 rounded border text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1',
                                isDark
                                  ? 'border-slate-700 hover:bg-slate-800 text-slate-200'
                                  : 'border-slate-300 hover:bg-slate-100 text-slate-700'
                              )}
                              title="Abrir detalle completo (Modalidades + Retiros/Ingresos)"
                            >
                              <ExternalLink size={11} />
                              <span>Detalle</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}

                {/* Period Summary Row (Excel ∑ Row) */}
                {multiDaySessions.length > 0 && (
                  <tr
                    className={cn(
                      'font-bold text-xs border-t-2',
                      isDark ? 'bg-emerald-950/50 border-emerald-600/50 text-white' : 'bg-emerald-100/90 border-emerald-600 text-slate-950'
                    )}
                  >
                    <td className={cn('py-2.5 px-2 text-center font-mono border-r', borderColor)}>∑</td>
                    <td className={cn('py-2.5 px-2.5 border-r sticky left-0 z-10', isDark ? 'bg-emerald-950' : 'bg-emerald-100', borderColor)} colSpan={2}>
                      TOTAL PERÍODO ({multiDaySessions.length} días)
                    </td>
                    {configuredModalities.map(mod => (
                      <td key={mod.id} className={cn('py-2.5 px-2 text-right font-mono tabular-nums border-r', borderColor)}>
                        {formatPrice(multiDayColumnTotals.sums[mod.id] || 0)}
                      </td>
                    ))}
                    <td className={cn('py-2.5 px-2.5 text-right font-mono tabular-nums border-r text-emerald-700 dark:text-emerald-300', borderColor)}>
                      +{formatPrice(multiDayColumnTotals.totalIncomes)}
                    </td>
                    <td className={cn('py-2.5 px-2.5 text-right font-mono tabular-nums border-r text-red-700 dark:text-red-300', borderColor)}>
                      -{formatPrice(multiDayColumnTotals.totalExpenses)}
                    </td>
                    <td className={cn('py-2.5 px-2.5 text-right font-mono tabular-nums text-sm border-r', borderColor)}>
                      {formatPrice(multiDayColumnTotals.totalDeclared)}
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono text-[10px] opacity-80">
                      =SUMA(C2:{getExcelColLetter(configuredModalities.length + 1)}{multiDaySessions.length + 1})
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* =============================================================== */
          /* SINGLE-DAY EXCEL SHEETS (HOJA 1 MODALIDADES + HOJA 2 RETIROS)   */
          /* =============================================================== */
          <div>
            {/* HOJA 1: MODALIDADES Y MÁQUINAS */}
            {(activeSheetTab === 'all' || activeSheetTab === 'modalities') && (
              <div>
                <div
                  className={cn(
                    'px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs',
                    isDark ? 'bg-slate-900/90 border-slate-700/80' : 'bg-slate-100/90 border-slate-300'
                  )}
                >
                  <div className="flex items-center gap-2 font-bold">
                    <span className="font-mono text-emerald-600 dark:text-emerald-400">Hoja 1</span>
                    <span aria-hidden="true" className="opacity-40">/</span>
                    <span>Arqueo por Modalidad y Máquinas</span>
                  </div>
                  {canEditCurrentSheet && (
                    <button
                      type="button"
                      onClick={() => setShowAddModality(prev => !prev)}
                      className={cn(
                        'px-2.5 py-1 rounded border text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer',
                        isDark
                          ? 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      )}
                    >
                      <Plus size={12} />
                      <span>Agregar Máquina / Modalidad</span>
                    </button>
                  )}
                </div>

                {/* Inline Add Custom Modality Form */}
                {showAddModality && canEditCurrentSheet && (
                  <form
                    onSubmit={handleAddCustomModality}
                    className={cn(
                      'px-4 py-3 border-b flex flex-wrap items-end gap-3 text-xs',
                      isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'
                    )}
                  >
                    <div>
                      <label className="block text-[11px] font-semibold opacity-75 mb-1">Código</label>
                      <input
                        type="text"
                        value={newModalityCode}
                        onChange={e => setNewModalityCode(e.target.value)}
                        placeholder="Ej: BE-03"
                        className={cn(
                          'w-24 px-2.5 py-1.5 rounded border font-mono text-xs',
                          isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                        )}
                      />
                    </div>
                    <div className="flex-1 min-w-[200px]">
                      <label className="block text-[11px] font-semibold opacity-75 mb-1">Nombre de Máquina o Modalidad</label>
                      <input
                        type="text"
                        required
                        value={newModalityLabel}
                        onChange={e => setNewModalityLabel(e.target.value)}
                        placeholder="Ej: Banco Estado (Máquina 3) / Getnet / Transbank"
                        className={cn(
                          'w-full px-2.5 py-1.5 rounded border text-xs',
                          isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                        )}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold opacity-75 mb-1">Grupo</label>
                      <select
                        value={newModalityGroup}
                        onChange={e => setNewModalityGroup(e.target.value as CashCloseModalityConfig['group'])}
                        className={cn(
                          'px-2.5 py-1.5 rounded border text-xs',
                          isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                        )}
                      >
                        <option value="pos_bancario">Máquina POS / Tarjetas</option>
                        <option value="alimentacion">Tarjeta Alimentación</option>
                        <option value="transferencia">Transferencia</option>
                        <option value="efectivo">Efectivo</option>
                        <option value="otro">Otro</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer"
                    >
                      Guardar
                    </button>
                  </form>
                )}

                {viewMode === 'rows' ? (
                  /* VERTICAL EXCEL TABLE (mobile cards + desktop spreadsheet) */
                  <>
                    {/* Mobile cards editor */}
                    <div className="md:hidden p-3 space-y-2.5">
                      {orderedEntryList.map((row) => {
                        const diff = (Number(row.declaredAmount) || 0) - (Number(row.systemAmount) || 0);
                        const isDefault = DEFAULT_CASH_CLOSE_MODALITIES.some(d => d.id === row.modalityId);
                        return (
                          <div
                            key={row.modalityId}
                            className={cn(
                              'p-3.5 rounded-2xl border space-y-3',
                              isDark ? 'bg-slate-900/70 border-slate-700/80' : 'bg-slate-50 border-slate-200'
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-bold text-sm truncate">{row.label}</p>
                                <p className={cn('text-[11px] font-mono opacity-70', isDark ? 'text-slate-300' : 'text-slate-600')}>
                                  {row.code}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span
                                  className={cn(
                                    'font-mono tabular-nums text-xs font-bold',
                                    diff === 0
                                      ? 'opacity-60'
                                      : diff > 0
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-red-600 dark:text-red-400'
                                  )}
                                >
                                  Dif: {diff > 0 ? '+' : ''}{formatPrice(diff)}
                                </span>
                                {!isDefault && canEditCurrentSheet && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveModality(row.modalityId)}
                                    className="min-h-[36px] min-w-[36px] flex items-center justify-center text-red-500 hover:bg-red-500/10 rounded-lg cursor-pointer"
                                    title="Eliminar modalidad personalizada"
                                    aria-label="Eliminar modalidad"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5 text-xs">
                              <label className="space-y-1">
                                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">Dinero Hecho ($)</span>
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  step="any"
                                  min={0}
                                  disabled={!canEditCurrentSheet}
                                  value={row.declaredAmount === 0 ? '' : row.declaredAmount}
                                  onChange={e => updateEntryField(row.modalityId, 'declaredAmount', Number(e.target.value) || 0)}
                                  placeholder="0"
                                  className={cn(
                                    'w-full min-h-[42px] px-3 rounded-xl border text-right font-mono tabular-nums font-bold focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:opacity-65',
                                    isDark ? 'bg-slate-950 border-slate-700 text-emerald-300' : 'bg-white border-emerald-300 text-emerald-950'
                                  )}
                                />
                              </label>
                              <label className="space-y-1">
                                <span className="text-[11px] font-semibold opacity-75">N° Vouchers</span>
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  min={0}
                                  disabled={!canEditCurrentSheet}
                                  value={row.voucherCount === 0 ? '' : row.voucherCount}
                                  onChange={e => updateEntryField(row.modalityId, 'voucherCount', parseInt(e.target.value, 10) || 0)}
                                  placeholder="0"
                                  className={cn(
                                    'w-full min-h-[42px] px-3 rounded-xl border text-right font-mono tabular-nums font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:opacity-65',
                                    isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                                  )}
                                />
                              </label>
                              <label className="space-y-1">
                                <span className="text-[11px] font-semibold opacity-75">Propinas ($)</span>
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  step="any"
                                  min={0}
                                  disabled={!canEditCurrentSheet}
                                  value={row.tipAmount === 0 ? '' : row.tipAmount}
                                  onChange={e => updateEntryField(row.modalityId, 'tipAmount', Number(e.target.value) || 0)}
                                  placeholder="0"
                                  className={cn(
                                    'w-full min-h-[42px] px-3 rounded-xl border text-right font-mono tabular-nums font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:opacity-65',
                                    isDark ? 'bg-slate-950 border-slate-700 text-amber-300' : 'bg-white border-slate-300 text-amber-900'
                                  )}
                                />
                              </label>
                              <div className="space-y-1">
                                <span className="text-[11px] font-semibold opacity-75 block">Sistema POS ($)</span>
                                <div
                                  className={cn(
                                    'w-full min-h-[42px] px-3 rounded-xl border flex items-center justify-end font-mono tabular-nums font-semibold opacity-85',
                                    isDark ? 'bg-slate-950/60 border-slate-700/70 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'
                                  )}
                                >
                                  {formatPrice(row.systemAmount || 0)}
                                </div>
                              </div>
                            </div>

                            <input
                              type="text"
                              disabled={!canEditCurrentSheet}
                              value={row.batchOrNote || ''}
                              onChange={e => updateEntryField(row.modalityId, 'batchOrNote', e.target.value)}
                              placeholder="N° lote / nota..."
                              className={cn(
                                'w-full min-h-[40px] px-3 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:opacity-65',
                                isDark ? 'bg-slate-950 border-slate-700 text-slate-200 placeholder:text-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                              )}
                            />
                          </div>
                        );
                      })}

                      {/* Mobile Total Summary Card */}
                      <div
                        className={cn(
                          'p-4 rounded-2xl border grid grid-cols-2 gap-3 text-xs',
                          isDark ? 'bg-emerald-950/35 border-emerald-700/50' : 'bg-emerald-50 border-emerald-200'
                        )}
                      >
                        <div>
                          <p className="text-[11px] font-semibold opacity-75">Total Hecho</p>
                          <p className="font-mono tabular-nums text-base font-bold text-emerald-700 dark:text-emerald-300">
                            {formatPrice(summary.totalDeclaredAll)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] font-semibold opacity-75">Diferencia</p>
                          <p
                            className={cn(
                              'font-mono tabular-nums text-base font-bold',
                              summary.totalVarianceAll === 0
                                ? 'opacity-70'
                                : summary.totalVarianceAll > 0
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : 'text-red-700 dark:text-red-400'
                            )}
                          >
                            {summary.totalVarianceAll > 0 ? '+' : ''}
                            {formatPrice(summary.totalVarianceAll)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] opacity-70">Vouchers: <strong className="font-mono">{summary.totalVouchersAll}</strong></p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] opacity-70">Propinas: <strong className="font-mono text-amber-700 dark:text-amber-300">{formatPrice(summary.totalTipsAll)}</strong></p>
                        </div>
                      </div>
                    </div>

                    {/* Desktop Excel table */}
                    <div className="hidden md:block overflow-x-auto">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className={cn('text-[10px] font-mono text-center select-none border-b', headerCellBg, borderColor)}>
                          <th className={cn('w-9 py-1 border-r', borderColor)}></th>
                          <th className={cn('w-20 py-1 border-r', borderColor)}>A</th>
                          <th className={cn('min-w-[210px] py-1 border-r', borderColor)}>B</th>
                          <th className={cn('w-24 py-1 border-r', borderColor)}>C</th>
                          <th className={cn('w-40 py-1 border-r', borderColor)}>D</th>
                          <th className={cn('w-32 py-1 border-r', borderColor)}>E</th>
                          <th className={cn('w-32 py-1 border-r', borderColor)}>F</th>
                          <th className={cn('w-32 py-1 border-r', borderColor)}>G</th>
                          <th className="min-w-[170px] py-1">H</th>
                        </tr>
                        <tr className={cn('border-b text-left font-bold text-[11px]', headerCellBg, borderColor)}>
                          <th className={cn('py-2 px-2 text-center border-r font-mono', borderColor)}>1</th>
                          <th className={cn('py-2 px-2.5 border-r', borderColor)}>Código</th>
                          <th className={cn('py-2 px-3 border-r', borderColor)}>Modalidad / Máquina</th>
                          <th className={cn('py-2 px-2.5 text-right border-r', borderColor)}>Vouchers</th>
                          <th
                            className={cn(
                              'py-2 px-3 text-right border-r',
                              isDark ? 'bg-emerald-950/50 text-emerald-300' : 'bg-emerald-100/80 text-emerald-950',
                              borderColor
                            )}
                          >
                            Dinero Hecho ($)
                          </th>
                          <th className={cn('py-2 px-2.5 text-right border-r', borderColor)}>Propinas ($)</th>
                          <th className={cn('py-2 px-3 text-right border-r', borderColor)}>Sistema POS ($)</th>
                          <th className={cn('py-2 px-3 text-right border-r', borderColor)}>Diferencia ($)</th>
                          <th className="py-2 px-3">Lote / Observación</th>
                        </tr>
                      </thead>
                      <tbody className={cn('divide-y', isDark ? 'divide-slate-800' : 'divide-slate-200')}>
                        {orderedEntryList.map((row, idx) => {
                          const excelRow = idx + 2;
                          const diff = (Number(row.declaredAmount) || 0) - (Number(row.systemAmount) || 0);
                          const isDefault = DEFAULT_CASH_CLOSE_MODALITIES.some(d => d.id === row.modalityId);

                          return (
                            <tr
                              key={row.modalityId}
                              className={cn(
                                'transition-colors',
                                isDark ? 'hover:bg-slate-800/40' : 'hover:bg-emerald-50/35'
                              )}
                            >
                              <td className={cn('py-1.5 px-2 text-center font-mono text-[11px] border-r select-none', rowHeaderBg, borderColor)}>
                                {excelRow}
                              </td>
                              <td className={cn('py-1.5 px-2.5 font-mono text-[11px] font-semibold border-r opacity-80', borderColor)}>
                                {row.code}
                              </td>
                              <td className={cn('py-1.5 px-3 font-semibold border-r', borderColor)}>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="truncate">{row.label}</span>
                                  {!isDefault && canEditCurrentSheet && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveModality(row.modalityId)}
                                      className="text-red-500 hover:text-red-400 p-1 rounded cursor-pointer shrink-0"
                                      title="Eliminar modalidad personalizada"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  )}
                                </div>
                              </td>

                              {/* Col C: Vouchers */}
                              <td className={cn('p-0 border-r', borderColor)}>
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  min={0}
                                  disabled={!canEditCurrentSheet}
                                  data-excel-grid="sheet1_rows"
                                  data-excel-row={idx}
                                  data-excel-col={0}
                                  value={row.voucherCount === 0 ? '' : row.voucherCount}
                                  onFocus={() =>
                                    setActiveCell({
                                      ref: `C${excelRow}`,
                                      label: `${row.label} · N° Vouchers`,
                                      formula: `${row.voucherCount || 0}`,
                                    })
                                  }
                                  onKeyDown={e => handleExcelCellKeyDown(e, 'sheet1_rows', idx, 0)}
                                  onChange={e =>
                                    updateEntryField(row.modalityId, 'voucherCount', parseInt(e.target.value, 10) || 0)
                                  }
                                  placeholder="0"
                                  className={cn(
                                    'w-full h-9 px-2.5 text-right font-mono tabular-nums font-semibold bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600 disabled:opacity-65',
                                    isDark ? 'text-slate-100' : 'text-slate-900'
                                  )}
                                />
                              </td>

                              {/* Col D: Declared Amount ($) */}
                              <td
                                className={cn(
                                  'p-0 border-r',
                                  isDark ? 'bg-emerald-950/20' : 'bg-emerald-50/45',
                                  borderColor
                                )}
                              >
                                <div className="relative flex items-center">
                                  <span className="pl-2.5 text-[11px] font-mono opacity-45 select-none">$</span>
                                  <input
                                    type="number"
                                    inputMode="decimal"
                                    step="any"
                                    min={0}
                                    disabled={!canEditCurrentSheet}
                                    data-excel-grid="sheet1_rows"
                                    data-excel-row={idx}
                                    data-excel-col={1}
                                    value={row.declaredAmount === 0 ? '' : row.declaredAmount}
                                    onFocus={() =>
                                      setActiveCell({
                                        ref: `D${excelRow}`,
                                        label: `${row.label} · Dinero Hecho`,
                                        formula: `${formatPrice(row.declaredAmount || 0)}`,
                                      })
                                    }
                                    onKeyDown={e => handleExcelCellKeyDown(e, 'sheet1_rows', idx, 1)}
                                    onChange={e =>
                                      updateEntryField(row.modalityId, 'declaredAmount', Number(e.target.value) || 0)
                                    }
                                    placeholder="0"
                                    className={cn(
                                      'w-full h-9 pr-3 pl-1 text-right font-mono tabular-nums text-sm font-bold bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600 disabled:opacity-65',
                                      isDark ? 'text-emerald-300' : 'text-emerald-950'
                                    )}
                                  />
                                </div>
                              </td>

                              {/* Col E: Tips ($) */}
                              <td className={cn('p-0 border-r', borderColor)}>
                                <div className="relative flex items-center">
                                  <span className="pl-2 text-[11px] font-mono opacity-40 select-none">$</span>
                                  <input
                                    type="number"
                                    inputMode="decimal"
                                    step="any"
                                    min={0}
                                    disabled={!canEditCurrentSheet}
                                    data-excel-grid="sheet1_rows"
                                    data-excel-row={idx}
                                    data-excel-col={2}
                                    value={row.tipAmount === 0 ? '' : row.tipAmount}
                                    onFocus={() =>
                                      setActiveCell({
                                        ref: `E${excelRow}`,
                                        label: `${row.label} · Propinas`,
                                        formula: `${formatPrice(row.tipAmount || 0)}`,
                                      })
                                    }
                                    onKeyDown={e => handleExcelCellKeyDown(e, 'sheet1_rows', idx, 2)}
                                    onChange={e =>
                                      updateEntryField(row.modalityId, 'tipAmount', Number(e.target.value) || 0)
                                    }
                                    placeholder="0"
                                    className={cn(
                                      'w-full h-9 pr-2.5 pl-1 text-right font-mono tabular-nums font-semibold bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600 disabled:opacity-65',
                                      isDark ? 'text-amber-300' : 'text-amber-800'
                                    )}
                                  />
                                </div>
                              </td>

                              {/* Col F: System POS ($) */}
                              <td
                                onClick={() =>
                                  setActiveCell({
                                    ref: `F${excelRow}`,
                                    label: `${row.label} · Referencia POS`,
                                    formula: `=POS_VENTAS("${row.code}") -> ${formatPrice(row.systemAmount || 0)}`,
                                  })
                                }
                                className={cn('py-1.5 px-3 text-right font-mono tabular-nums border-r opacity-85 cursor-default', borderColor)}
                              >
                                {formatPrice(row.systemAmount || 0)}
                              </td>

                              {/* Col G: Difference (=D-F) */}
                              <td
                                onClick={() =>
                                  setActiveCell({
                                    ref: `G${excelRow}`,
                                    label: `${row.label} · Diferencia`,
                                    formula: `=D${excelRow}-F${excelRow} (${diff > 0 ? '+' : ''}${formatPrice(diff)})`,
                                  })
                                }
                                className={cn('py-1.5 px-3 text-right font-mono tabular-nums font-bold border-r cursor-default', borderColor)}
                              >
                                <span
                                  className={cn(
                                    diff === 0
                                      ? 'opacity-50'
                                      : diff > 0
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-red-600 dark:text-red-400'
                                  )}
                                >
                                  {diff > 0 ? '+' : ''}
                                  {formatPrice(diff)}
                                </span>
                              </td>

                              {/* Col H: Note / Batch */}
                              <td className="p-0">
                                <input
                                  type="text"
                                  disabled={!canEditCurrentSheet}
                                  data-excel-grid="sheet1_rows"
                                  data-excel-row={idx}
                                  data-excel-col={3}
                                  value={row.batchOrNote || ''}
                                  onFocus={() =>
                                    setActiveCell({
                                      ref: `H${excelRow}`,
                                      label: `${row.label} · Lote / Nota`,
                                      formula: row.batchOrNote || 'Vacío',
                                    })
                                  }
                                  onKeyDown={e => handleExcelCellKeyDown(e, 'sheet1_rows', idx, 3)}
                                  onChange={e => updateEntryField(row.modalityId, 'batchOrNote', e.target.value)}
                                  placeholder="N° lote / nota..."
                                  className={cn(
                                    'w-full h-9 px-3 text-xs bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600 disabled:opacity-65',
                                    isDark ? 'text-slate-200 placeholder:text-slate-600' : 'text-slate-800 placeholder:text-slate-400'
                                  )}
                                />
                              </td>
                            </tr>
                          );
                        })}

                        {/* Subtotal Banco Estado */}
                        <tr className={cn('font-semibold text-xs border-t', isDark ? 'bg-slate-900/70 text-blue-200 border-slate-700' : 'bg-slate-50 text-slate-800 border-slate-300')}>
                          <td className={cn('py-2 px-2 text-center font-mono border-r', borderColor)}>∑</td>
                          <td className={cn('py-2 px-2.5 font-mono text-[11px] border-r opacity-75', borderColor)}>SUB-BE</td>
                          <td className={cn('py-2 px-3 border-r', borderColor)} colSpan={2}>
                            Subtotal Banco Estado (Máquina 1 + Máquina 2)
                          </td>
                          <td className={cn('py-2 px-3 text-right font-mono tabular-nums font-bold border-r', borderColor)}>
                            {formatPrice(summary.totalBancoEstado)}
                          </td>
                          <td colSpan={4} className="py-2 px-3 text-[11px] font-mono opacity-65">
                            =D2+D3
                          </td>
                        </tr>

                        {/* Subtotal Tarjetas Alimentación */}
                        <tr className={cn('font-semibold text-xs', isDark ? 'bg-slate-900/50 text-purple-200' : 'bg-slate-50/70 text-slate-800')}>
                          <td className={cn('py-2 px-2 text-center font-mono border-r', borderColor)}>∑</td>
                          <td className={cn('py-2 px-2.5 font-mono text-[11px] border-r opacity-75', borderColor)}>SUB-ALI</td>
                          <td className={cn('py-2 px-3 border-r', borderColor)} colSpan={2}>
                            Subtotal Alimentación (Amipass + Pluxee + Edenred)
                          </td>
                          <td className={cn('py-2 px-3 text-right font-mono tabular-nums font-bold border-r', borderColor)}>
                            {formatPrice(summary.totalFoodCards)}
                          </td>
                          <td colSpan={4} className="py-2 px-3 text-[11px] font-mono opacity-65">
                            =SUMA(Amipass, Pluxee, Edenred)
                          </td>
                        </tr>

                        {/* Grand Total Excel Row */}
                        <tr
                          onClick={() =>
                            setActiveCell({
                              ref: `D${orderedEntryList.length + 4}`,
                              label: 'Total General Modalidades',
                              formula: `=SUMA(D2:D${orderedEntryList.length + 1}) -> ${formatPrice(summary.totalDeclaredAll)}`,
                            })
                          }
                          className={cn(
                            'font-bold text-xs border-t-2 cursor-default',
                            isDark
                              ? 'bg-emerald-950/55 border-emerald-600/60 text-white'
                              : 'bg-emerald-100 border-emerald-600 text-slate-950'
                          )}
                        >
                          <td className={cn('py-2.5 px-2 text-center font-mono border-r', borderColor)}>∑</td>
                          <td className={cn('py-2.5 px-2.5 font-mono border-r', borderColor)}>TOTAL</td>
                          <td className={cn('py-2.5 px-3 border-r', borderColor)}>Total General Modalidades</td>
                          <td className={cn('py-2.5 px-2.5 text-right font-mono tabular-nums border-r', borderColor)}>
                            {summary.totalVouchersAll}
                          </td>
                          <td className={cn('py-2.5 px-3 text-right font-mono tabular-nums text-sm border-r text-emerald-700 dark:text-emerald-300', borderColor)}>
                            {formatPrice(summary.totalDeclaredAll)}
                          </td>
                          <td className={cn('py-2.5 px-2.5 text-right font-mono tabular-nums border-r text-amber-700 dark:text-amber-300', borderColor)}>
                            {formatPrice(summary.totalTipsAll)}
                          </td>
                          <td className={cn('py-2.5 px-3 text-right font-mono tabular-nums border-r', borderColor)}>
                            {formatPrice(summary.totalSystemAll)}
                          </td>
                          <td className={cn('py-2.5 px-3 text-right font-mono tabular-nums border-r', borderColor)}>
                            <span
                              className={cn(
                                summary.totalVarianceAll === 0
                                  ? 'opacity-70'
                                  : summary.totalVarianceAll > 0
                                    ? 'text-emerald-700 dark:text-emerald-300'
                                    : 'text-red-700 dark:text-red-400'
                              )}
                            >
                              {summary.totalVarianceAll > 0 ? '+' : ''}
                              {formatPrice(summary.totalVarianceAll)}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] opacity-75">
                            =SUMA(D2:D{orderedEntryList.length + 1})
                          </td>
                        </tr>
                      </tbody>
                    </table>
                    </div>
                  </>
                ) : (
                  /* HORIZONTAL EXCEL MATRIX (BY COLUMNS) */
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className={cn('text-[10px] font-mono text-center select-none border-b', headerCellBg, borderColor)}>
                          <th className={cn('w-48 py-1 border-r', borderColor)}>A</th>
                          {orderedEntryList.map((_, i) => (
                            <th key={i} className={cn('min-w-[140px] py-1 border-r', borderColor)}>
                              {getExcelColLetter(i + 1)}
                            </th>
                          ))}
                          <th className="min-w-[140px] py-1">TOTAL</th>
                        </tr>
                        <tr className={cn('border-b font-bold text-[11px]', headerCellBg, borderColor)}>
                          <th className={cn('py-2.5 px-3 text-left border-r sticky left-0 z-10', headerCellBg, borderColor)}>
                            Concepto / Modalidad
                          </th>
                          {orderedEntryList.map(col => (
                            <th key={col.modalityId} className={cn('py-2 px-2.5 text-right border-r', borderColor)}>
                              <span className="block font-mono text-[10px] opacity-65">{col.code}</span>
                              <span className="block leading-tight">{col.label}</span>
                            </th>
                          ))}
                          <th
                            className={cn(
                              'py-2.5 px-3 text-right',
                              isDark ? 'bg-emerald-950/50 text-emerald-300' : 'bg-emerald-100/80 text-emerald-950'
                            )}
                          >
                            Total Acumulado
                          </th>
                        </tr>
                      </thead>
                      <tbody className={cn('divide-y', isDark ? 'divide-slate-800' : 'divide-slate-200')}>
                        {/* Row 2: Dinero Hecho ($) */}
                        <tr className={isDark ? 'bg-emerald-950/20' : 'bg-emerald-50/45'}>
                          <td className={cn('py-2 px-3 font-bold border-r sticky left-0 z-10', isDark ? 'bg-[#0d1f1c]' : 'bg-emerald-50', borderColor)}>
                            2. Dinero Hecho ($)
                          </td>
                          {orderedEntryList.map((col, colIdx) => (
                            <td key={col.modalityId} className={cn('p-0 border-r', borderColor)}>
                              <input
                                type="number"
                                inputMode="decimal"
                                step="any"
                                min={0}
                                disabled={!canEditCurrentSheet}
                                data-excel-grid="sheet1_cols"
                                data-excel-row={0}
                                data-excel-col={colIdx}
                                value={col.declaredAmount === 0 ? '' : col.declaredAmount}
                                onFocus={() =>
                                  setActiveCell({
                                    ref: `${getExcelColLetter(colIdx + 1)}2`,
                                    label: `${col.label} · Dinero Hecho`,
                                    formula: formatPrice(col.declaredAmount || 0),
                                  })
                                }
                                onKeyDown={e => handleExcelCellKeyDown(e, 'sheet1_cols', 0, colIdx)}
                                onChange={e =>
                                  updateEntryField(col.modalityId, 'declaredAmount', Number(e.target.value) || 0)
                                }
                                placeholder="0"
                                className={cn(
                                  'w-full h-9 px-2.5 text-right font-mono tabular-nums text-sm font-bold bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600 disabled:opacity-65',
                                  isDark ? 'text-emerald-300' : 'text-emerald-950'
                                )}
                              />
                            </td>
                          ))}
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-sm font-bold text-emerald-700 dark:text-emerald-300">
                            {formatPrice(summary.totalDeclaredAll)}
                          </td>
                        </tr>

                        {/* Row 3: Vouchers */}
                        <tr>
                          <td className={cn('py-2 px-3 font-semibold border-r sticky left-0 z-10', isDark ? 'bg-[#0b1220]' : 'bg-white', borderColor)}>
                            3. N° Vouchers
                          </td>
                          {orderedEntryList.map((col, colIdx) => (
                            <td key={col.modalityId} className={cn('p-0 border-r', borderColor)}>
                              <input
                                type="number"
                                inputMode="numeric"
                                min={0}
                                disabled={!canEditCurrentSheet}
                                data-excel-grid="sheet1_cols"
                                data-excel-row={1}
                                data-excel-col={colIdx}
                                value={col.voucherCount === 0 ? '' : col.voucherCount}
                                onFocus={() =>
                                  setActiveCell({
                                    ref: `${getExcelColLetter(colIdx + 1)}3`,
                                    label: `${col.label} · Vouchers`,
                                    formula: `${col.voucherCount || 0}`,
                                  })
                                }
                                onKeyDown={e => handleExcelCellKeyDown(e, 'sheet1_cols', 1, colIdx)}
                                onChange={e =>
                                  updateEntryField(col.modalityId, 'voucherCount', parseInt(e.target.value, 10) || 0)
                                }
                                placeholder="0"
                                className="w-full h-9 px-2.5 text-right font-mono tabular-nums font-semibold bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600 disabled:opacity-65"
                              />
                            </td>
                          ))}
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-bold">{summary.totalVouchersAll}</td>
                        </tr>

                        {/* Row 4: Tips */}
                        <tr>
                          <td className={cn('py-2 px-3 font-semibold border-r sticky left-0 z-10', isDark ? 'bg-[#0b1220]' : 'bg-white', borderColor)}>
                            4. Propinas ($)
                          </td>
                          {orderedEntryList.map((col, colIdx) => (
                            <td key={col.modalityId} className={cn('p-0 border-r', borderColor)}>
                              <input
                                type="number"
                                inputMode="decimal"
                                step="any"
                                min={0}
                                disabled={!canEditCurrentSheet}
                                data-excel-grid="sheet1_cols"
                                data-excel-row={2}
                                data-excel-col={colIdx}
                                value={col.tipAmount === 0 ? '' : col.tipAmount}
                                onFocus={() =>
                                  setActiveCell({
                                    ref: `${getExcelColLetter(colIdx + 1)}4`,
                                    label: `${col.label} · Propinas`,
                                    formula: formatPrice(col.tipAmount || 0),
                                  })
                                }
                                onKeyDown={e => handleExcelCellKeyDown(e, 'sheet1_cols', 2, colIdx)}
                                onChange={e =>
                                  updateEntryField(col.modalityId, 'tipAmount', Number(e.target.value) || 0)
                                }
                                placeholder="0"
                                className="w-full h-9 px-2.5 text-right font-mono tabular-nums font-semibold bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600 disabled:opacity-65"
                              />
                            </td>
                          ))}
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-amber-600 dark:text-amber-300">
                            {formatPrice(summary.totalTipsAll)}
                          </td>
                        </tr>

                        {/* Row 5: System POS */}
                        <tr>
                          <td className={cn('py-2 px-3 font-semibold opacity-75 border-r sticky left-0 z-10', isDark ? 'bg-[#0b1220]' : 'bg-white', borderColor)}>
                            5. Sistema POS ($)
                          </td>
                          {orderedEntryList.map(col => (
                            <td key={col.modalityId} className={cn('py-2 px-2.5 text-right font-mono tabular-nums opacity-80 border-r', borderColor)}>
                              {formatPrice(col.systemAmount || 0)}
                            </td>
                          ))}
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-bold">{formatPrice(summary.totalSystemAll)}</td>
                        </tr>

                        {/* Row 6: Difference */}
                        <tr>
                          <td className={cn('py-2 px-3 font-bold border-r sticky left-0 z-10', isDark ? 'bg-[#0b1220]' : 'bg-white', borderColor)}>
                            6. Diferencia ($)
                          </td>
                          {orderedEntryList.map(col => {
                            const diff = (Number(col.declaredAmount) || 0) - (Number(col.systemAmount) || 0);
                            return (
                              <td
                                key={col.modalityId}
                                className={cn(
                                  'py-2 px-2.5 text-right font-mono tabular-nums font-bold border-r',
                                  diff === 0
                                    ? 'opacity-50'
                                    : diff > 0
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-red-600 dark:text-red-400',
                                  borderColor
                                )}
                              >
                                {diff > 0 ? '+' : ''}
                                {formatPrice(diff)}
                              </td>
                            );
                          })}
                          <td
                            className={cn(
                              'py-2 px-3 text-right font-mono tabular-nums font-bold',
                              summary.totalVarianceAll === 0
                                ? 'opacity-50'
                                : summary.totalVarianceAll > 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-red-600 dark:text-red-400'
                            )}
                          >
                            {summary.totalVarianceAll > 0 ? '+' : ''}
                            {formatPrice(summary.totalVarianceAll)}
                          </td>
                        </tr>

                        {/* Row 7: Batch / Note */}
                        <tr>
                          <td className={cn('py-2 px-3 font-semibold border-r sticky left-0 z-10', isDark ? 'bg-[#0b1220]' : 'bg-white', borderColor)}>
                            7. Lote / Nota
                          </td>
                          {orderedEntryList.map((col, colIdx) => (
                            <td key={col.modalityId} className={cn('p-0 border-r', borderColor)}>
                              <input
                                type="text"
                                disabled={!canEditCurrentSheet}
                                data-excel-grid="sheet1_cols"
                                data-excel-row={3}
                                data-excel-col={colIdx}
                                value={col.batchOrNote || ''}
                                onKeyDown={e => handleExcelCellKeyDown(e, 'sheet1_cols', 3, colIdx)}
                                onChange={e => updateEntryField(col.modalityId, 'batchOrNote', e.target.value)}
                                placeholder="Lote / nota..."
                                className="w-full h-9 px-2.5 text-xs bg-transparent focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600 disabled:opacity-65"
                              />
                            </td>
                          ))}
                          <td className="py-2 px-3 text-[11px] opacity-50">—</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* HOJA 2: GASTOS DE RETIRO (-) E INGRESOS DE CAJA (+) */}
            {(activeSheetTab === 'all' || activeSheetTab === 'movements') && (
              <div className={cn(activeSheetTab === 'all' && 'border-t-2', borderColor)}>
                <div
                  className={cn(
                    'px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs',
                    isDark ? 'bg-slate-900/90 border-slate-700/80' : 'bg-slate-100/90 border-slate-300'
                  )}
                >
                  <div className="flex items-center gap-2 font-bold">
                    <span className="font-mono text-amber-600 dark:text-amber-400">Hoja 2</span>
                    <span aria-hidden="true" className="opacity-40">/</span>
                    <span>Gastos de Retiro (−) e Ingresos de Caja (+)</span>
                  </div>
                  <div className="flex items-center gap-4 font-mono tabular-nums font-bold">
                    <span className="text-emerald-600 dark:text-emerald-400">
                      Ingresos: +{formatPrice(summary.totalIncomes)}
                    </span>
                    <span className="text-red-600 dark:text-red-400">
                      Retiros: −{formatPrice(summary.totalExpenses)}
                    </span>
                  </div>
                </div>

                {/* Fast Concept Presets */}
                {canEditCurrentSheet && (
                  <div
                    className={cn(
                      'px-4 py-2 border-b flex flex-wrap items-center gap-1.5 text-[11px]',
                      isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'
                    )}
                  >
                    <span className="font-semibold opacity-70 mr-1">Conceptos rápidos:</span>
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
                          'px-2 py-1 rounded border font-medium transition-colors cursor-pointer',
                          p.type === 'expense'
                            ? isDark
                              ? 'bg-red-950/30 border-red-800/50 text-red-200 hover:bg-red-900/40'
                              : 'bg-white border-red-200 text-red-900 hover:bg-red-50'
                            : isDark
                              ? 'bg-emerald-950/30 border-emerald-800/50 text-emerald-200 hover:bg-emerald-900/40'
                              : 'bg-white border-emerald-200 text-emerald-900 hover:bg-emerald-50'
                        )}
                      >
                        {p.type === 'expense' ? '− ' : '+ '}
                        {p.desc}
                      </button>
                    ))}
                  </div>
                )}

                {/* Mobile movements editor & cards */}
                <div className="md:hidden p-3 space-y-3">
                  {canEditCurrentSheet && (
                    <div
                      className={cn(
                        'p-3.5 rounded-2xl border space-y-2.5',
                        isDark ? 'bg-amber-950/20 border-amber-500/30' : 'bg-amber-50/60 border-amber-200'
                      )}
                    >
                      <p className="text-xs font-bold text-amber-700 dark:text-amber-300">Agregar movimiento</p>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={newTxType}
                          onChange={e => setNewTxType(e.target.value as 'expense' | 'income')}
                          className={cn(
                            'min-h-[42px] px-2.5 rounded-xl border text-xs font-bold',
                            newTxType === 'expense'
                              ? 'bg-red-500/10 border-red-500/40 text-red-600 dark:text-red-300'
                              : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                          )}
                        >
                          <option value="expense">(−) Gasto / Retiro</option>
                          <option value="income">(+) Ingreso</option>
                        </select>
                        <select
                          value={newTxPaymentMethod}
                          onChange={e => setNewTxPaymentMethod(e.target.value)}
                          className={cn(
                            'min-h-[42px] px-2.5 rounded-xl border text-xs',
                            isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                          )}
                        >
                          <option value="Efectivo">Efectivo Caja</option>
                          <option value="Transferencia">Transferencia</option>
                        </select>
                      </div>
                      <select
                        value={newTxCategory}
                        onChange={e => setNewTxCategory(e.target.value)}
                        className={cn(
                          'w-full min-h-[42px] px-2.5 rounded-xl border text-xs',
                          isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                        )}
                      >
                        {EXPENSE_INCOME_CATEGORIES.map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={newTxReason}
                        onChange={e => setNewTxReason(e.target.value)}
                        placeholder="Breve descripción..."
                        className={cn(
                          'w-full min-h-[42px] px-3 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600',
                          isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                        )}
                      />
                      <div className="flex gap-2">
                        <input
                          type="number"
                          inputMode="decimal"
                          step="any"
                          min={0}
                          value={newTxAmount}
                          onChange={e => setNewTxAmount(e.target.value)}
                          placeholder="Monto ($)"
                          className={cn(
                            'flex-1 min-h-[42px] px-3 rounded-xl border text-right font-mono tabular-nums text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-600',
                            isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                          )}
                        />
                        <button
                          type="button"
                          onClick={handleAddMovementRow}
                          className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <Plus size={14} />
                          <span>Agregar</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {relevantTransactions.length === 0 ? (
                    <p className="py-5 text-center text-xs opacity-60">
                      No hay retiros ni ingresos adicionales registrados en este día.
                    </p>
                  ) : (
                    relevantTransactions.map(tx => {
                      const isEditing = editingTxId === tx.id && editingTxDraft;
                      return (
                        <div
                          key={tx.id}
                          className={cn(
                            'p-3.5 rounded-2xl border space-y-2',
                            isDark ? 'bg-slate-900/70 border-slate-700/80' : 'bg-slate-50 border-slate-200'
                          )}
                        >
                          {isEditing ? (
                            <div className="space-y-2">
                              <select
                                value={editingTxDraft.type}
                                onChange={e => setEditingTxDraft({ ...editingTxDraft, type: e.target.value as 'expense' | 'income' })}
                                className={cn('w-full min-h-[40px] px-2.5 rounded-xl border text-xs', isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900')}
                              >
                                <option value="expense">(−) Retiro / Gasto</option>
                                <option value="income">(+) Ingreso</option>
                              </select>
                              <input
                                type="text"
                                value={editingTxDraft.category}
                                onChange={e => setEditingTxDraft({ ...editingTxDraft, category: e.target.value })}
                                className={cn('w-full min-h-[40px] px-2.5 rounded-xl border text-xs', isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900')}
                              />
                              <input
                                type="text"
                                value={editingTxDraft.reason}
                                onChange={e => setEditingTxDraft({ ...editingTxDraft, reason: e.target.value })}
                                className={cn('w-full min-h-[40px] px-2.5 rounded-xl border text-xs', isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900')}
                              />
                              <input
                                type="number"
                                inputMode="decimal"
                                value={editingTxDraft.amount}
                                onChange={e => setEditingTxDraft({ ...editingTxDraft, amount: e.target.value })}
                                className={cn('w-full min-h-[40px] px-2.5 rounded-xl border text-right font-mono text-xs font-bold', isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900')}
                              />
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleSaveEditedTx(tx)}
                                  className="flex-1 min-h-[40px] rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                                >
                                  Guardar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingTxId(null)}
                                  className={cn('flex-1 min-h-[40px] rounded-xl border text-xs font-bold cursor-pointer', isDark ? 'border-slate-700 text-slate-300' : 'border-slate-300 text-slate-700')}
                                >
                                  Cancelar
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="font-semibold text-sm break-words">{tx.reason}</p>
                                  <p className={cn('text-xs mt-0.5', isDark ? 'text-slate-400' : 'text-slate-600')}>
                                    {new Date(tx.date).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })} · {tx.category || (tx.type === 'expense' ? 'Retiro de Caja' : 'Ingreso de Caja')} · {tx.paymentMethod || 'Efectivo'}
                                  </p>
                                </div>
                                <span
                                  className={cn(
                                    'font-mono tabular-nums font-bold text-sm shrink-0',
                                    tx.type === 'expense' ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
                                  )}
                                >
                                  {tx.type === 'expense' ? '−' : '+'}{formatPrice(tx.amount)}
                                </span>
                              </div>
                              {canEditCurrentSheet && (
                                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-700/70">
                                  {updateCashTransaction && (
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
                                      className={cn('min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer', isDark ? 'border-slate-700 text-slate-200' : 'border-slate-300 text-slate-700')}
                                    >
                                      <Edit3 size={13} /> Editar
                                    </button>
                                  )}
                                  {deleteCashTransaction && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteTx(tx.id)}
                                      className="min-h-[38px] px-3 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <Trash2 size={13} /> Eliminar
                                    </button>
                                  )}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Desktop table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className={cn('border-b text-left font-bold text-[11px]', headerCellBg, borderColor)}>
                        <th className={cn('py-2 px-2 text-center border-r w-9 font-mono', borderColor)}>#</th>
                        <th className={cn('py-2 px-2.5 border-r w-20', borderColor)}>Hora</th>
                        <th className={cn('py-2 px-2.5 border-r w-40', borderColor)}>Tipo</th>
                        <th className={cn('py-2 px-2.5 border-r w-48', borderColor)}>Categoría</th>
                        <th className={cn('py-2 px-2.5 border-r min-w-[220px]', borderColor)}>Breve Descripción</th>
                        <th className={cn('py-2 px-2.5 border-r w-32', borderColor)}>Medio</th>
                        <th className={cn('py-2 px-2.5 text-right border-r w-32', borderColor)}>Monto ($)</th>
                        <th className="py-2 px-2.5 text-center w-24">Acción</th>
                      </tr>
                    </thead>
                    <tbody className={cn('divide-y', isDark ? 'divide-slate-800' : 'divide-slate-200')}>
                      {/* Inline Entry Row */}
                      {canEditCurrentSheet && (
                        <tr className={isDark ? 'bg-amber-950/20' : 'bg-amber-50/50'}>
                          <td className={cn('py-1.5 px-2 text-center font-mono font-bold text-amber-600 dark:text-amber-400 border-r', borderColor)}>
                            +
                          </td>
                          <td className={cn('py-1.5 px-2.5 font-mono text-[11px] opacity-70 border-r', borderColor)}>
                            {isViewingClosedHistory ? 'Hist.' : 'Ahora'}
                          </td>
                          <td className={cn('p-1 border-r', borderColor)}>
                            <select
                              value={newTxType}
                              onChange={e => setNewTxType(e.target.value as 'expense' | 'income')}
                              className={cn(
                                'w-full px-2 py-1.5 rounded border text-xs font-bold',
                                newTxType === 'expense'
                                  ? 'bg-red-500/10 border-red-500/40 text-red-600 dark:text-red-300'
                                  : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                              )}
                            >
                              <option value="expense">(−) Gasto / Retiro</option>
                              <option value="income">(+) Ingreso / Aporte</option>
                            </select>
                          </td>
                          <td className={cn('p-1 border-r', borderColor)}>
                            <select
                              value={newTxCategory}
                              onChange={e => setNewTxCategory(e.target.value)}
                              className={cn(
                                'w-full px-2 py-1.5 rounded border text-xs',
                                isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                              )}
                            >
                              {EXPENSE_INCOME_CATEGORIES.map(c => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className={cn('p-1 border-r', borderColor)}>
                            <input
                              type="text"
                              value={newTxReason}
                              onChange={e => setNewTxReason(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') handleAddMovementRow(e);
                              }}
                              placeholder="Breve descripción (ej. Compra de hielo, Retiro encargado...)"
                              className={cn(
                                'w-full px-2 py-1.5 rounded border text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600',
                                isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                              )}
                            />
                          </td>
                          <td className={cn('p-1 border-r', borderColor)}>
                            <select
                              value={newTxPaymentMethod}
                              onChange={e => setNewTxPaymentMethod(e.target.value)}
                              className={cn(
                                'w-full px-2 py-1.5 rounded border text-xs',
                                isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                              )}
                            >
                              <option value="Efectivo">Efectivo Caja</option>
                              <option value="Transferencia">Transferencia</option>
                            </select>
                          </td>
                          <td className={cn('p-1 border-r', borderColor)}>
                            <input
                              type="number"
                              inputMode="decimal"
                              step="any"
                              min={0}
                              value={newTxAmount}
                              onChange={e => setNewTxAmount(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') handleAddMovementRow(e);
                              }}
                              placeholder="0"
                              className={cn(
                                'w-full px-2 py-1.5 rounded border text-right font-mono tabular-nums text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-600',
                                isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                              )}
                            />
                          </td>
                          <td className="p-1 text-center">
                            <button
                              type="button"
                              onClick={handleAddMovementRow}
                              className="w-full py-1.5 px-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1"
                            >
                              <Plus size={12} />
                              <span>Agregar</span>
                            </button>
                          </td>
                        </tr>
                      )}

                      {relevantTransactions.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-6 text-center text-xs opacity-60">
                            No hay retiros ni ingresos adicionales registrados en este día.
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
                                isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'
                              )}
                            >
                              <td className={cn('py-2 px-2 text-center font-mono text-[11px] border-r', rowHeaderBg, borderColor)}>
                                {idx + 1}
                              </td>
                              <td className={cn('py-2 px-2.5 font-mono text-[11px] border-r opacity-80', borderColor)}>
                                {new Date(tx.date).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}
                              </td>
                              <td className={cn('py-2 px-2.5 border-r', borderColor)}>
                                {isEditing ? (
                                  <select
                                    value={editingTxDraft.type}
                                    onChange={e =>
                                      setEditingTxDraft({ ...editingTxDraft, type: e.target.value as 'expense' | 'income' })
                                    }
                                    className="w-full px-1.5 py-1 rounded border text-xs bg-transparent"
                                  >
                                    <option value="expense">(−) Retiro / Gasto</option>
                                    <option value="income">(+) Ingreso</option>
                                  </select>
                                ) : (
                                  <span
                                    className={cn(
                                      'inline-flex items-center gap-1 font-semibold text-xs',
                                      tx.type === 'expense'
                                        ? 'text-red-600 dark:text-red-400'
                                        : 'text-emerald-600 dark:text-emerald-400'
                                    )}
                                  >
                                    {tx.type === 'expense' ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}
                                    {tx.type === 'expense' ? 'Retiro / Gasto' : 'Ingreso'}
                                  </span>
                                )}
                              </td>
                              <td className={cn('py-2 px-2.5 border-r', borderColor)}>
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editingTxDraft.category}
                                    onChange={e => setEditingTxDraft({ ...editingTxDraft, category: e.target.value })}
                                    className="w-full px-1.5 py-1 rounded border text-xs bg-transparent"
                                  />
                                ) : (
                                  tx.category || (tx.type === 'expense' ? 'Retiro de Caja' : 'Ingreso de Caja')
                                )}
                              </td>
                              <td className={cn('py-2 px-2.5 border-r font-semibold', borderColor)}>
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editingTxDraft.reason}
                                    onChange={e => setEditingTxDraft({ ...editingTxDraft, reason: e.target.value })}
                                    className="w-full px-1.5 py-1 rounded border text-xs bg-transparent"
                                  />
                                ) : (
                                  tx.reason
                                )}
                              </td>
                              <td className={cn('py-2 px-2.5 border-r opacity-85', borderColor)}>
                                {tx.paymentMethod || 'Efectivo'}
                              </td>
                              <td
                                className={cn(
                                  'py-2 px-2.5 text-right font-mono tabular-nums font-bold border-r',
                                  tx.type === 'expense'
                                    ? 'text-red-600 dark:text-red-400'
                                    : 'text-emerald-600 dark:text-emerald-400',
                                  borderColor
                                )}
                              >
                                {isEditing ? (
                                  <input
                                    type="number"
                                    inputMode="decimal"
                                    value={editingTxDraft.amount}
                                    onChange={e => setEditingTxDraft({ ...editingTxDraft, amount: e.target.value })}
                                    className="w-full px-1.5 py-1 rounded border text-right font-mono text-xs bg-transparent"
                                  />
                                ) : (
                                  <>
                                    {tx.type === 'expense' ? '−' : '+'}
                                    {formatPrice(tx.amount)}
                                  </>
                                )}
                              </td>
                              <td className="py-1.5 px-2 text-center">
                                {canEditCurrentSheet ? (
                                  <div className="inline-flex items-center gap-1">
                                    {isEditing ? (
                                      <button
                                        type="button"
                                        onClick={() => handleSaveEditedTx(tx)}
                                        className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                                      >
                                        OK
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
                                          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 opacity-75 hover:opacity-100 cursor-pointer"
                                          title="Editar fila"
                                        >
                                          <Edit3 size={13} />
                                        </button>
                                      )
                                    )}
                                    {deleteCashTransaction && (
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteTx(tx.id)}
                                        className="p-1 rounded hover:bg-red-500/15 text-red-500 cursor-pointer"
                                        title="Eliminar fila"
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <Lock size={12} className="inline opacity-40" />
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
            )}
          </div>
        )}
        </motion.div>

        {/* Bottom Excel Workbook Sheet Tabs Bar */}
        <div
          className={cn(
            'px-3 py-1.5 border-t flex flex-wrap items-center justify-between gap-2 text-xs',
            isDark ? 'bg-slate-900 border-slate-700/80' : 'bg-[#f1f5f9] border-slate-300'
          )}
        >
          <div className="flex items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => {
                if (viewMode === 'multi_day') handleChangeViewMode('rows');
                setActiveSheetTab('all');
              }}
              className={cn(
                'px-3 py-1 rounded-t-md text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                viewMode !== 'multi_day' && activeSheetTab === 'all'
                  ? isDark
                    ? 'bg-slate-800 text-emerald-400 border-emerald-500'
                    : 'bg-white text-emerald-800 border-emerald-600'
                  : 'border-transparent opacity-70 hover:opacity-100'
              )}
            >
              Planilla Completa
            </button>
            <button
              type="button"
              onClick={() => {
                if (viewMode === 'multi_day') handleChangeViewMode('rows');
                setActiveSheetTab('modalities');
              }}
              className={cn(
                'px-3 py-1 rounded-t-md text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                viewMode !== 'multi_day' && activeSheetTab === 'modalities'
                  ? isDark
                    ? 'bg-slate-800 text-emerald-400 border-emerald-500'
                    : 'bg-white text-emerald-800 border-emerald-600'
                  : 'border-transparent opacity-70 hover:opacity-100'
              )}
            >
              Hoja 1 · Modalidades
            </button>
            <button
              type="button"
              onClick={() => {
                if (viewMode === 'multi_day') handleChangeViewMode('rows');
                setActiveSheetTab('movements');
              }}
              className={cn(
                'px-3 py-1 rounded-t-md text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                viewMode !== 'multi_day' && activeSheetTab === 'movements'
                  ? isDark
                    ? 'bg-slate-800 text-emerald-400 border-emerald-500'
                    : 'bg-white text-emerald-800 border-emerald-600'
                  : 'border-transparent opacity-70 hover:opacity-100'
              )}
            >
              Hoja 2 · Retiros e Ingresos ({relevantTransactions.length})
            </button>
            <button
              type="button"
              onClick={() => handleChangeViewMode('multi_day')}
              className={cn(
                'px-3 py-1 rounded-t-md text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                viewMode === 'multi_day'
                  ? isDark
                    ? 'bg-slate-800 text-emerald-400 border-emerald-500'
                    : 'bg-white text-emerald-800 border-emerald-600'
                  : 'border-transparent opacity-70 hover:opacity-100'
              )}
            >
              Libro Multi-Días ({multiDaySessions.length})
            </button>
          </div>

          <div className="text-[11px] font-mono tabular-nums opacity-75 hidden sm:flex items-center gap-3">
            <span>Suma: {formatPrice(viewMode === 'multi_day' ? multiDayColumnTotals.totalDeclared : summary.totalDeclaredAll)}</span>
            <span aria-hidden="true">·</span>
            <span>Enter / ↑ ↓ para navegar celdas</span>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* RECONCILIATION SUMMARY & SAVE / CLOSE BAR (SINGLE-DAY MODE)         */}
      {/* =================================================================== */}
      {viewMode !== 'multi_day' && (
        <div
          className={cn(
            'rounded-xl border grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x',
            surfaceBg,
            borderColor,
            isDark ? 'divide-slate-700/80' : 'divide-slate-300'
          )}
        >
          {/* 1. Cuadratura de Efectivo en Cajón */}
          <div className="p-4 space-y-2 text-xs">
            <div className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 pb-1.5 border-b border-slate-200 dark:border-slate-800">
              <Calculator size={14} />
              <span>1. Cuadratura de Efectivo en Cajón</span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-75">(+) Fondo inicial apertura</span>
              <span className="font-mono tabular-nums font-semibold">{formatPrice(summary.openingAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-75">(+) Ventas efectivo declaradas</span>
              <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                +{formatPrice(summary.totalCashDeclared)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-75">(+) Ingresos / aportes efectivo</span>
              <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                +{formatPrice(summary.totalCashIncomes)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-75">(−) Gastos / retiros de caja</span>
              <span className="font-mono tabular-nums font-semibold text-red-600 dark:text-red-400">
                −{formatPrice(summary.totalCashExpenses)}
              </span>
            </div>
            <div className="pt-2 border-t border-dashed border-slate-300 dark:border-slate-700 flex justify-between items-center font-bold text-sm">
              <span>Efectivo neto en sobre</span>
              <span className="font-mono tabular-nums text-brand-gold">{formatPrice(summary.netCashToDeliver)}</span>
            </div>
          </div>

          {/* 2. Resumen Máquinas y Convenios */}
          <div className="p-4 space-y-2 text-xs">
            <div className="font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1.5 pb-1.5 border-b border-slate-200 dark:border-slate-800">
              <TableIcon size={14} />
              <span>2. Resumen Máquinas y Convenios</span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-75">Banco Estado (Máquina 1 + 2)</span>
              <span className="font-mono tabular-nums font-semibold">{formatPrice(summary.totalBancoEstado)}</span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-75">Total máquinas POS</span>
              <span className="font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                {formatPrice(summary.totalPosMachines)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-75">Alimentación (Amipass + Pluxee + Edenred)</span>
              <span className="font-mono tabular-nums font-semibold text-purple-600 dark:text-purple-400">
                {formatPrice(summary.totalFoodCards)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="opacity-75">Transferencias bancarias</span>
              <span className="font-mono tabular-nums font-semibold text-cyan-600 dark:text-cyan-400">
                {formatPrice(summary.totalTransfers)}
              </span>
            </div>
            <div className="pt-2 border-t border-dashed border-slate-300 dark:border-slate-700 flex justify-between items-center font-bold text-sm">
              <span>Total medios electrónicos</span>
              <span className="font-mono tabular-nums">
                {formatPrice(summary.totalPosMachines + summary.totalFoodCards + summary.totalTransfers)}
              </span>
            </div>
          </div>

          {/* 3. Total Consolidado y Acciones */}
          <div className={cn('p-4 flex flex-col justify-between gap-3', isDark ? 'bg-emerald-950/25' : 'bg-emerald-50/50')}>
            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-emerald-700 dark:text-emerald-400 pb-1.5 border-b border-emerald-500/20">
                3. Consolidado del Turno
              </div>
              <div className="flex items-baseline justify-between">
                <span className="font-semibold opacity-80">Total bruto modalidades</span>
                <span className="text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                  {formatPrice(summary.totalDeclaredAll)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-75">Total neto (descontando retiros)</span>
                <span className="font-mono tabular-nums font-bold text-brand-gold">
                  {formatPrice(summary.netTurnRevenueAfterExpenses)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-75">Propinas registradas</span>
                <span className="font-mono tabular-nums font-semibold">{formatPrice(summary.totalTipsAll)}</span>
              </div>
            </div>

            {!isViewingClosedHistory ? (
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  disabled={isSavingSheet}
                  onClick={() => handleSaveSheetDraft(false)}
                  className={cn(
                    'flex-1 py-2.5 px-3 rounded-lg border font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
                    isDark
                      ? 'bg-slate-800 border-slate-600 hover:bg-slate-700 text-white'
                      : 'bg-white border-slate-300 hover:bg-slate-50 text-slate-900'
                  )}
                >
                  <Save size={14} />
                  <span>Guardar Avance</span>
                </button>
                <button
                  type="button"
                  disabled={isSavingSheet}
                  onClick={handleFinalizeAndCloseSession}
                  className="flex-[1.3] py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <CheckCircle2 size={15} />
                  <span>Confirmar y Cerrar Caja</span>
                </button>
              </div>
            ) : isManager ? (
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  disabled={isSavingSheet}
                  onClick={() => handleSaveSheetDraft(false)}
                  className="flex-1 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Save size={14} />
                  <span>{isSavingSheet ? 'Guardando...' : 'Guardar Cambios del Turno'}</span>
                </button>
                {pendingHistoricalSessions.some(s => s.id !== inspectedSession?.id) ? (
                  <button
                    type="button"
                    disabled={isSavingSheet}
                    onClick={() => handleSaveSheetDraft(true)}
                    className="py-2.5 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Guardar y Siguiente</span>
                    <ChevronRight size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedSessionId('active')}
                    className={cn(
                      'py-2.5 px-3 rounded-lg border font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap',
                      isDark
                        ? 'bg-slate-800 border-slate-600 hover:bg-slate-700 text-slate-200'
                        : 'bg-white border-slate-300 hover:bg-slate-50 text-slate-800'
                    )}
                  >
                    Ir al Turno Actual
                  </button>
                )}
              </div>
            ) : (
              <div className="p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 opacity-80">
                  <Lock size={13} />
                  Cerrado por <strong>{inspectedSession?.closedByName || 'Encargado'}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSessionId('active')}
                  className="text-emerald-600 dark:text-emerald-400 font-bold underline cursor-pointer whitespace-nowrap"
                >
                  Volver a Hoy
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
