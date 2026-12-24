import React, { useState, useMemo, useEffect } from 'react';
import { appConfirm } from './AppFeedbackProvider';
import {
  Briefcase,
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  Building2,
  MessageCircle,
  Copy,
  Check,
  Wallet,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Ticket,
  Receipt,
  ArrowDownLeft,
  ArrowUpRight,
  UserCheck
} from 'lucide-react';
import {
  AgreementTransaction,
  AgreementType,
  CashSession,
  CashTransaction,
  CompanyAgreement,
  Product,
  Sale,
  UserProfile,
  VoucherExcessPolicy
} from '../types';
import { cn } from '../lib/utils';

const formatPrice = (val: number) =>
  new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0
  }).format(val);

const toLocalDateKey = (isoOrDate: string | Date) => {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getWeekRange = (anchorDateKey: string) => {
  const [y, m, d] = anchorDateKey.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  const dayOfWeek = date.getDay(); // 0 = Sun, 1 = Mon...
  const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(date);
  monday.setDate(date.getDate() + diffToMon);
  const days: { key: string; label: string; shortDay: string; dateObj: Date }[] = [];
  const shortNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    days.push({
      key: toLocalDateKey(cur),
      label: cur.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit' }),
      shortDay: shortNames[i],
      dateObj: cur
    });
  }
  return {
    startKey: days[0].key,
    endKey: days[6].key,
    days
  };
};

const shiftDateKey = (dateKey: string, deltaDays: number) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  date.setDate(date.getDate() + deltaDays);
  return toLocalDateKey(date);
};

const getMonthRange = (anchorDateKey: string) => {
  const [y, m] = anchorDateKey.split('-').map(Number);
  const year = y || new Date().getFullYear();
  const monthIndex = (m || 1) - 1;
  const firstDay = new Date(year, monthIndex, 1);
  const lastDay = new Date(year, monthIndex + 1, 0);
  const monthLabel = firstDay.toLocaleDateString('es-CL', { month: 'long', year: 'numeric' });
  const shortMonthLabel = firstDay.toLocaleDateString('es-CL', { month: 'short', year: 'numeric' });
  return {
    startKey: toLocalDateKey(firstDay),
    endKey: toLocalDateKey(lastDay),
    monthLabel: monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1),
    shortMonthLabel: shortMonthLabel.charAt(0).toUpperCase() + shortMonthLabel.slice(1),
    daysInMonth: lastDay.getDate()
  };
};

const shiftMonthDateKey = (dateKey: string, deltaMonths: number) => {
  const [y, m] = dateKey.split('-').map(Number);
  const date = new Date(y || new Date().getFullYear(), (m || 1) - 1 + deltaMonths, 1);
  return toLocalDateKey(date);
};

interface AgreementsViewProps {
  sales: Sale[];
  agreements: CompanyAgreement[];
  agreementTransactions: AgreementTransaction[];
  products: Product[];
  currentUserProfile: UserProfile | null;
  currentSession?: CashSession;
  onAddAgreement: (agreement: CompanyAgreement) => Promise<void> | void;
  onUpdateAgreement: (agreement: CompanyAgreement) => Promise<void> | void;
  onDeleteAgreement: (id: string) => Promise<void> | void;
  onAddTransaction: (tx: AgreementTransaction) => Promise<void> | void;
  onDeleteTransaction: (id: string) => Promise<void> | void;
  onAddCashTransaction?: (tx: CashTransaction) => Promise<void> | void;
  storeName?: string;
  isDark?: boolean;
}

type DirectoryFilter = 'all' | 'current_account' | 'voucher' | 'with_balance';
type PeriodMode = 'day' | 'week' | 'month' | 'all';
type LedgerTypeFilter = 'all' | 'charge' | 'payment';

export default function AgreementsView({
  sales,
  agreements,
  agreementTransactions,
  products,
  currentUserProfile,
  currentSession,
  onAddAgreement,
  onUpdateAgreement,
  onDeleteAgreement,
  onAddTransaction,
  onDeleteTransaction,
  onAddCashTransaction,
  storeName = 'Nuestro Local',
  isDark = false
}: AgreementsViewProps) {
  const todayKey = useMemo(() => toLocalDateKey(new Date()), []);
  const [search, setSearch] = useState('');
  const [directoryFilter, setDirectoryFilter] = useState<DirectoryFilter>('all');
  const [selectedAgreementId, setSelectedAgreementId] = useState<string | null>(null);

  const [periodMode, setPeriodMode] = useState<PeriodMode>('week');
  const [anchorDateKey, setAnchorDateKey] = useState<string>(todayKey);
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<LedgerTypeFilter>('all');

  // Modals
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [editingAgreement, setEditingAgreement] = useState<CompanyAgreement | null>(null);
  const [modalAgreementType, setModalAgreementType] = useState<AgreementType>('current_account');
  const [modalExcessPolicy, setModalExcessPolicy] = useState<VoucherExcessPolicy>('customer_pays');

  const [showChargeModal, setShowChargeModal] = useState(false);
  const [chargeEmployeeName, setChargeEmployeeName] = useState('');
  const [chargeNotes, setChargeNotes] = useState('');
  const [chargeDate, setChargeDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [chargeAmount, setChargeAmount] = useState<string>('');
  const [chargeVoucherCount, setChargeVoucherCount] = useState<number>(1);
  const [chargeExcessToCompany, setChargeExcessToCompany] = useState<boolean>(false);
  const [chargeItemSearch, setChargeItemSearch] = useState('');
  const [chargePickedItems, setChargePickedItems] = useState<{ productId: string; name: string; quantity: number; price: number }[]>([]);

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [payAmount, setPayAmount] = useState<string>('');
  const [payMethod, setPayMethod] = useState<string>('Transferencia');
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [payNotes, setPayNotes] = useState('');
  const [payRecordInFinances, setPayRecordInFinances] = useState(true);

  const [showMessageModal, setShowMessageModal] = useState(false);
  const [msgScope, setMsgScope] = useState<'day' | 'week' | 'month'>('week');
  const [msgIncludeItems, setMsgIncludeItems] = useState(true);
  const [msgIncludePayments, setMsgIncludePayments] = useState(true);
  const [msgIncludeTotalBalance, setMsgIncludeTotalBalance] = useState(true);
  const [msgText, setMsgText] = useState('');
  const [copiedMsg, setCopiedMsg] = useState(false);

  // Merge modern AgreementTransactions with legacy Sales that have companyAgreementId (and no matching saleId in agreementTransactions)
  const normalizedLedgerByAgreement = useMemo(() => {
    const map: Record<string, AgreementTransaction[]> = {};
    agreements.forEach(a => {
      map[a.id] = [];
    });

    const trackedSaleIds = new Set<string>();
    agreementTransactions.forEach(tx => {
      if (tx.saleId) trackedSaleIds.add(tx.saleId);
      if (!map[tx.agreementId]) map[tx.agreementId] = [];
      map[tx.agreementId].push(tx);
    });

    // Backward compatibility: include older POS sales referencing companyAgreementId
    sales.forEach(s => {
      if (s.companyAgreementId && !trackedSaleIds.has(s.id) && map[s.companyAgreementId]) {
        const agreementSplitAmount =
          s.payments && s.payments.length > 0
            ? s.payments
                .filter(p => p.companyAgreementId === s.companyAgreementId)
                .reduce((sum, p) => sum + (p.amount || 0), 0)
            : s.totalAmount;

        map[s.companyAgreementId].push({
          id: `legacy_${s.id}`,
          agreementId: s.companyAgreementId,
          date: s.date,
          type: 'charge',
          source: 'pos',
          saleId: s.id,
          ticketNumber: s.ticketNumber,
          items: s.items?.map(i => ({
            productId: i.productId,
            name: i.name,
            quantity: i.quantity,
            price: i.price
          })),
          grossAmount: s.totalAmount,
          netAgreementAmount: agreementSplitAmount,
          notes: `Ticket POS #${s.ticketNumber}`,
          createdByName: s.userName || 'Sistema'
        });
      }
    });

    Object.keys(map).forEach(agId => {
      map[agId].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    });

    return map;
  }, [agreements, agreementTransactions, sales]);

  const weekInfo = useMemo(() => getWeekRange(anchorDateKey), [anchorDateKey]);
  const currentWeekInfo = useMemo(() => getWeekRange(todayKey), [todayKey]);
  const monthInfo = useMemo(() => getMonthRange(anchorDateKey), [anchorDateKey]);
  const currentMonthInfo = useMemo(() => getMonthRange(todayKey), [todayKey]);

  const agreementSummaries = useMemo(() => {
    const summaries: Record<
      string,
      {
        totalCharged: number;
        totalPaid: number;
        balance: number;
        todayCharged: number;
        todayCount: number;
        weekCharged: number;
        weekVouchers: number;
        monthCharged: number;
        monthVouchers: number;
        monthCount: number;
        totalVouchers: number;
      }
    > = {};

    agreements.forEach(a => {
      const txs = normalizedLedgerByAgreement[a.id] || [];
      let totalCharged = 0;
      let totalPaid = 0;
      let todayCharged = 0;
      let todayCount = 0;
      let weekCharged = 0;
      let weekVouchers = 0;
      let monthCharged = 0;
      let monthVouchers = 0;
      let monthCount = 0;
      let totalVouchers = 0;

      txs.forEach(tx => {
        const dKey = toLocalDateKey(tx.date);
        if (tx.type === 'charge') {
          totalCharged += tx.netAgreementAmount;
          totalVouchers += tx.voucherCount || 0;
          if (dKey === todayKey) {
            todayCharged += tx.netAgreementAmount;
            todayCount += 1;
          }
          if (dKey >= currentWeekInfo.startKey && dKey <= currentWeekInfo.endKey) {
            weekCharged += tx.netAgreementAmount;
            weekVouchers += tx.voucherCount || 0;
          }
          if (dKey >= currentMonthInfo.startKey && dKey <= currentMonthInfo.endKey) {
            monthCharged += tx.netAgreementAmount;
            monthVouchers += tx.voucherCount || 0;
            monthCount += 1;
          }
        } else if (tx.type === 'payment') {
          totalPaid += tx.netAgreementAmount;
        }
      });

      summaries[a.id] = {
        totalCharged,
        totalPaid,
        balance: totalCharged - totalPaid,
        todayCharged,
        todayCount,
        weekCharged,
        weekVouchers,
        monthCharged,
        monthVouchers,
        monthCount,
        totalVouchers
      };
    });

    return summaries;
  }, [agreements, normalizedLedgerByAgreement, todayKey, currentWeekInfo, currentMonthInfo]);

  const filteredAgreements = useMemo(() => {
    return agreements
      .filter(a => {
        const matchesSearch =
          a.name.toLowerCase().includes(search.toLowerCase()) ||
          (a.contactName || '').toLowerCase().includes(search.toLowerCase()) ||
          (a.contactPhone || '').includes(search);
        if (!matchesSearch) return false;

        const agType: AgreementType = a.agreementType || 'current_account';
        const summary = agreementSummaries[a.id];

        if (directoryFilter === 'current_account') return agType === 'current_account';
        if (directoryFilter === 'voucher') return agType === 'voucher';
        if (directoryFilter === 'with_balance') return (summary?.balance || 0) > 0;
        return true;
      })
      .sort((a, b) => {
        if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }, [agreements, search, directoryFilter, agreementSummaries]);

  // Auto-select first agreement if none selected
  useEffect(() => {
    if (!selectedAgreementId && filteredAgreements.length > 0) {
      const first = filteredAgreements[0];
      setSelectedAgreementId(first.id);
      if (first.billingCycle === 'monthly') {
        setPeriodMode('month');
      } else if (first.billingCycle === 'daily') {
        setPeriodMode('day');
      } else {
        setPeriodMode('week');
      }
    }
  }, [filteredAgreements, selectedAgreementId]);

  const selectedAgreement = useMemo(
    () => agreements.find(a => a.id === selectedAgreementId) || null,
    [agreements, selectedAgreementId]
  );

  const selectedSummary = selectedAgreement ? agreementSummaries[selectedAgreement.id] : null;
  const selectedAllTxs = selectedAgreement ? normalizedLedgerByAgreement[selectedAgreement.id] || [] : [];

  const periodTransactions = useMemo(() => {
    return selectedAllTxs.filter(tx => {
      if (ledgerTypeFilter !== 'all' && tx.type !== ledgerTypeFilter) return false;
      const dKey = toLocalDateKey(tx.date);
      if (periodMode === 'day') return dKey === anchorDateKey;
      if (periodMode === 'week') return dKey >= weekInfo.startKey && dKey <= weekInfo.endKey;
      if (periodMode === 'month') return dKey >= monthInfo.startKey && dKey <= monthInfo.endKey;
      return true;
    });
  }, [selectedAllTxs, periodMode, anchorDateKey, weekInfo, monthInfo, ledgerTypeFilter]);

  const periodTotals = useMemo(() => {
    let charges = 0;
    let payments = 0;
    let vouchers = 0;
    let gross = 0;
    periodTransactions.forEach(tx => {
      if (tx.type === 'charge') {
        charges += tx.netAgreementAmount;
        vouchers += tx.voucherCount || 0;
        gross += tx.grossAmount || tx.netAgreementAmount;
      } else {
        payments += tx.netAgreementAmount;
      }
    });
    return { charges, payments, vouchers, gross };
  }, [periodTransactions]);

  const weekDailyBreakdown = useMemo(() => {
    return weekInfo.days.map(day => {
      const dayTxs = selectedAllTxs.filter(tx => toLocalDateKey(tx.date) === day.key);
      const dayCharges = dayTxs
        .filter(t => t.type === 'charge')
        .reduce((s, t) => s + t.netAgreementAmount, 0);
      const dayCount = dayTxs.filter(t => t.type === 'charge').length;
      const dayVouchers = dayTxs
        .filter(t => t.type === 'charge')
        .reduce((s, t) => s + (t.voucherCount || 0), 0);
      return {
        ...day,
        charges: dayCharges,
        count: dayCount,
        vouchers: dayVouchers
      };
    });
  }, [weekInfo, selectedAllTxs]);

  // Build formatted WhatsApp / Copy message dynamically when modal opens or options change
  const buildFormattedMessage = (
    ag: CompanyAgreement,
    scope: 'day' | 'week' | 'month',
    includeItems: boolean,
    includePayments: boolean,
    includeTotalBalance: boolean
  ) => {
    const txs = normalizedLedgerByAgreement[ag.id] || [];
    const summary = agreementSummaries[ag.id];
    const inPeriod = txs.filter(t => {
      const dKey = toLocalDateKey(t.date);
      if (scope === 'day') return dKey === anchorDateKey;
      if (scope === 'week') return dKey >= weekInfo.startKey && dKey <= weekInfo.endKey;
      return dKey >= monthInfo.startKey && dKey <= monthInfo.endKey;
    });
    const charges = inPeriod.filter(t => t.type === 'charge').slice().reverse();
    const payments = inPeriod.filter(t => t.type === 'payment').slice().reverse();

    const periodChargeTotal = charges.reduce((s, t) => s + t.netAgreementAmount, 0);
    const periodPaymentTotal = payments.reduce((s, t) => s + t.netAgreementAmount, 0);
    const periodVouchers = charges.reduce((s, t) => s + (t.voucherCount || 0), 0);

    const periodLabel =
      scope === 'day'
        ? new Date(anchorDateKey + 'T12:00:00').toLocaleDateString('es-CL', {
            weekday: 'long',
            day: '2-digit',
            month: 'long'
          })
        : scope === 'week'
        ? `semana del ${weekInfo.days[0].label} al ${weekInfo.days[6].label}`
        : `mes de ${monthInfo.monthLabel}`;

    const lines: string[] = [];
    const contact = ag.contactName ? ` ${ag.contactName}` : '';
    lines.push(`Hola${contact}, te enviamos desde *${storeName}* el detalle de convenio de *${ag.name}* correspondiente a ${periodLabel}:`);
    lines.push('');

    if (scope === 'week') {
      lines.push('*Resumen por día (Semanal):*');
      let hasAnyDay = false;
      weekInfo.days.forEach(day => {
        const dayCharges = charges.filter(c => toLocalDateKey(c.date) === day.key);
        if (dayCharges.length === 0) return;
        hasAnyDay = true;
        const daySum = dayCharges.reduce((s, c) => s + c.netAgreementAmount, 0);
        const dayVouch = dayCharges.reduce((s, c) => s + (c.voucherCount || 0), 0);
        const voucherNote =
          ag.agreementType === 'voucher' && dayVouch > 0 ? ` (${dayVouch} ${dayVouch === 1 ? 'vale' : 'vales'})` : '';
        lines.push(`• ${day.shortDay} ${day.label}: ${dayCharges.length} ${dayCharges.length === 1 ? 'consumo' : 'consumos'}${voucherNote} — ${formatPrice(daySum)}`);
        if (includeItems) {
          dayCharges.forEach(c => {
            const who = c.employeeName ? `${c.employeeName}: ` : '';
            const itemsSummary =
              c.items && c.items.length > 0
                ? c.items.map(i => `${i.quantity}x ${i.name}`).join(', ')
                : c.notes || 'Consumo';
            lines.push(`   - ${who}${itemsSummary} (${formatPrice(c.netAgreementAmount)})`);
          });
        }
      });
      if (!hasAnyDay) {
        lines.push('• Sin consumos registrados en esta semana.');
      }
    } else if (scope === 'month') {
      lines.push(`*Resumen mensual (${monthInfo.monthLabel}):*`);
      if (charges.length === 0) {
        lines.push('• Sin consumos registrados en este mes.');
      } else {
        const groupedByDate: Record<string, AgreementTransaction[]> = {};
        charges.forEach(c => {
          const dKey = toLocalDateKey(c.date);
          if (!groupedByDate[dKey]) groupedByDate[dKey] = [];
          groupedByDate[dKey].push(c);
        });
        Object.keys(groupedByDate)
          .sort()
          .forEach(dKey => {
            const dayCharges = groupedByDate[dKey];
            const dateObj = new Date(dKey + 'T12:00:00');
            const dateLabel = dateObj.toLocaleDateString('es-CL', { weekday: 'short', day: '2-digit', month: '2-digit' });
            const daySum = dayCharges.reduce((s, c) => s + c.netAgreementAmount, 0);
            const dayVouch = dayCharges.reduce((s, c) => s + (c.voucherCount || 0), 0);
            const voucherNote =
              ag.agreementType === 'voucher' && dayVouch > 0 ? ` (${dayVouch} ${dayVouch === 1 ? 'vale' : 'vales'})` : '';
            lines.push(`• ${dateLabel}: ${dayCharges.length} ${dayCharges.length === 1 ? 'consumo' : 'consumos'}${voucherNote} — ${formatPrice(daySum)}`);
            if (includeItems) {
              dayCharges.forEach(c => {
                const who = c.employeeName ? `${c.employeeName}: ` : '';
                const itemsSummary =
                  c.items && c.items.length > 0
                    ? c.items.map(i => `${i.quantity}x ${i.name}`).join(', ')
                    : c.notes || 'Consumo';
                lines.push(`   - ${who}${itemsSummary} (${formatPrice(c.netAgreementAmount)})`);
              });
            }
          });
      }
    } else {
      lines.push('*Detalle del día:*');
      if (charges.length === 0) {
        lines.push('• Sin consumos registrados en esta fecha.');
      } else {
        charges.forEach(c => {
          const timeStr = new Date(c.date).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
          const who = c.employeeName ? `${c.employeeName} · ` : '';
          const itemsSummary =
            includeItems && c.items && c.items.length > 0
              ? c.items.map(i => `${i.quantity}x ${i.name}`).join(', ')
              : c.notes || 'Consumo';
          const voucherStr =
            ag.agreementType === 'voucher' && c.voucherCount
              ? ` [${c.voucherCount} ${c.voucherCount === 1 ? 'vale' : 'vales'}]`
              : '';
          lines.push(`• ${timeStr} | ${who}${itemsSummary}${voucherStr} — ${formatPrice(c.netAgreementAmount)}`);
        });
      }
    }

    lines.push('');
    lines.push(`*Total consumido en el período:* ${formatPrice(periodChargeTotal)}`);
    if (ag.agreementType === 'voucher' && periodVouchers > 0) {
      lines.push(`*Vales registrados en el período:* ${periodVouchers}`);
    }

    if (includePayments && payments.length > 0) {
      lines.push(`*Abonos recibidos en el período:* -${formatPrice(periodPaymentTotal)}`);
      payments.forEach(p => {
        const dStr = new Date(p.date).toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit' });
        lines.push(`   - ${dStr} (${p.paymentMethod || 'Pago'}): ${formatPrice(p.netAgreementAmount)}`);
      });
    }

    if (includeTotalBalance && summary) {
      lines.push(`*Saldo pendiente total acumulado:* ${formatPrice(Math.max(0, summary.balance))}`);
    }

    if (ag.customMessageHeader?.trim()) {
      lines.push('');
      lines.push(ag.customMessageHeader.trim());
    }

    lines.push('');
    lines.push('Quedamos atentos ante cualquier duda. ¡Muchas gracias!');
    return lines.join('\n');
  };

  useEffect(() => {
    if (showMessageModal && selectedAgreement) {
      setMsgText(
        buildFormattedMessage(
          selectedAgreement,
          msgScope,
          msgIncludeItems,
          msgIncludePayments,
          msgIncludeTotalBalance
        )
      );
      setCopiedMsg(false);
    }
  }, [showMessageModal, msgScope, msgIncludeItems, msgIncludePayments, msgIncludeTotalBalance, selectedAgreementId]);

  const openCompanyModal = (agreement?: CompanyAgreement) => {
    if (agreement) {
      setEditingAgreement(agreement);
      setModalAgreementType(agreement.agreementType || 'current_account');
      setModalExcessPolicy(agreement.voucherExcessPolicy || 'customer_pays');
    } else {
      setEditingAgreement(null);
      setModalAgreementType('current_account');
      setModalExcessPolicy('customer_pays');
    }
    setShowCompanyModal(true);
  };

  const handleSaveCompany = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const voucherVal = Number(formData.get('voucherValue')) || 0;

    const data: CompanyAgreement = {
      id: editingAgreement?.id || `ag_${Date.now()}`,
      name: (formData.get('name') as string).trim(),
      agreementType: modalAgreementType,
      voucherValue: modalAgreementType === 'voucher' ? voucherVal : undefined,
      voucherExcessPolicy: modalAgreementType === 'voucher' ? modalExcessPolicy : undefined,
      billingCycle: (formData.get('billingCycle') as 'daily' | 'weekly' | 'monthly') || 'weekly',
      contactName: (formData.get('contactName') as string)?.trim() || undefined,
      contactEmail: (formData.get('contactEmail') as string)?.trim() || undefined,
      contactPhone: (formData.get('contactPhone') as string)?.trim() || undefined,
      customMessageHeader: (formData.get('customMessageHeader') as string)?.trim() || undefined,
      isActive: formData.get('isActive') === 'on',
      createdAt: editingAgreement?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (editingAgreement) {
      await onUpdateAgreement(data);
    } else {
      await onAddAgreement(data);
      setSelectedAgreementId(data.id);
    }
    if (data.billingCycle === 'monthly') {
      setPeriodMode('month');
    } else if (data.billingCycle === 'daily') {
      setPeriodMode('day');
    } else {
      setPeriodMode('week');
    }
    setShowCompanyModal(false);
    setEditingAgreement(null);
  };

  // Manual Charge modal calculations
  const pickedItemsTotal = useMemo(
    () => chargePickedItems.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [chargePickedItems]
  );

  const effectiveChargeGross = chargePickedItems.length > 0 ? pickedItemsTotal : Number(chargeAmount) || 0;

  const voucherCalc = useMemo(() => {
    if (!selectedAgreement || selectedAgreement.agreementType !== 'voucher') {
      return { covered: effectiveChargeGross, excess: 0, netToAgreement: effectiveChargeGross };
    }
    const unitVal = selectedAgreement.voucherValue || 0;
    const totalVoucherCap = unitVal * Math.max(0, chargeVoucherCount);
    const covered = Math.min(effectiveChargeGross, totalVoucherCap);
    const excess = Math.max(0, effectiveChargeGross - totalVoucherCap);
    const netToAgreement = chargeExcessToCompany ? effectiveChargeGross : covered;
    return { covered, excess, netToAgreement };
  }, [selectedAgreement, effectiveChargeGross, chargeVoucherCount, chargeExcessToCompany]);

  const openChargeModal = () => {
    if (!selectedAgreement) return;
    setChargeEmployeeName('');
    setChargeNotes('');
    setChargeDate(new Date().toISOString().slice(0, 16));
    setChargeAmount('');
    setChargeVoucherCount(1);
    setChargeExcessToCompany(selectedAgreement.voucherExcessPolicy === 'company_absorbs');
    setChargeItemSearch('');
    setChargePickedItems([]);
    setShowChargeModal(true);
  };

  const handleSaveManualCharge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgreement || effectiveChargeGross <= 0) return;

    const isVoucher = selectedAgreement.agreementType === 'voucher';
    const tx: AgreementTransaction = {
      id: `agtx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      agreementId: selectedAgreement.id,
      date: new Date(chargeDate).toISOString(),
      type: 'charge',
      source: 'manual',
      employeeName: chargeEmployeeName.trim() || undefined,
      notes:
        chargeNotes.trim() ||
        (chargePickedItems.length > 0
          ? chargePickedItems.map(i => `${i.quantity}x ${i.name}`).join(', ')
          : 'Consumo registrado manualmente'),
      items: chargePickedItems.length > 0 ? chargePickedItems : undefined,
      grossAmount: effectiveChargeGross,
      voucherCount: isVoucher ? chargeVoucherCount : undefined,
      voucherValue: isVoucher ? selectedAgreement.voucherValue || 0 : undefined,
      voucherCoveredAmount: isVoucher ? voucherCalc.covered : undefined,
      excessPaidByCustomer: isVoucher && !chargeExcessToCompany ? voucherCalc.excess : 0,
      netAgreementAmount: voucherCalc.netToAgreement,
      createdBy: currentUserProfile?.id,
      createdByName: currentUserProfile?.displayName || currentUserProfile?.email || 'Encargado'
    };

    await onAddTransaction(tx);
    setShowChargeModal(false);
  };

  const openPaymentModal = () => {
    if (!selectedAgreement || !selectedSummary) return;
    const defaultAmt = Math.max(0, selectedSummary.balance);
    setPayAmount(defaultAmt > 0 ? String(defaultAmt) : '');
    setPayMethod(selectedAgreement.agreementType === 'voucher' ? 'Canje de Vales' : 'Transferencia');
    setPayDate(new Date().toISOString().slice(0, 16));
    setPayNotes('');
    setPayRecordInFinances(true);
    setShowPaymentModal(true);
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgreement) return;
    const amt = Number(payAmount) || 0;
    if (amt <= 0) return;

    const isoDate = new Date(payDate).toISOString();
    const tx: AgreementTransaction = {
      id: `agpay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      agreementId: selectedAgreement.id,
      date: isoDate,
      type: 'payment',
      source: 'manual',
      notes: payNotes.trim() || `Abono convenio (${payMethod})`,
      grossAmount: amt,
      netAgreementAmount: amt,
      paymentMethod: payMethod,
      recordedInFinances: payRecordInFinances,
      createdBy: currentUserProfile?.id,
      createdByName: currentUserProfile?.displayName || currentUserProfile?.email || 'Encargado'
    };

    await onAddTransaction(tx);

    if (payRecordInFinances && onAddCashTransaction) {
      await onAddCashTransaction({
        id: `trans_ag_${Date.now()}`,
        sessionId: payMethod === 'Efectivo' && currentSession ? currentSession.id : 'finance_agreements',
        type: 'income',
        amount: amt,
        reason: `Abono Convenio ${selectedAgreement.name}${payNotes.trim() ? ` - ${payNotes.trim()}` : ''}`,
        date: isoDate,
        userId: currentUserProfile?.id || 'system',
        userName: currentUserProfile?.displayName || currentUserProfile?.email || 'Sistema',
        paymentMethod: payMethod,
        sourceModule: 'agreements'
      });
    }

    setShowPaymentModal(false);
  };

  const filteredMenuProducts = useMemo(() => {
    const q = chargeItemSearch.trim().toLowerCase();
    return products
      .filter(p => (p.price || 0) > 0 && (!q || p.name.toLowerCase().includes(q)))
      .slice(0, 12);
  }, [products, chargeItemSearch]);

  const cleanPhoneForWa = (phone?: string) => (phone || '').replace(/[^\d]/g, '');
  const whatsappUrl =
    selectedAgreement && cleanPhoneForWa(selectedAgreement.contactPhone)
      ? `https://wa.me/${cleanPhoneForWa(selectedAgreement.contactPhone)}?text=${encodeURIComponent(msgText)}`
      : `https://wa.me/?text=${encodeURIComponent(msgText)}`;

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(msgText);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2500);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = msgText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2500);
    }
  };

  return (
    <div className={cn('p-4 md:p-6 h-full flex flex-col gap-5', isDark ? 'text-slate-100' : 'text-slate-900')}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold tracking-tight flex items-center gap-2.5">
            <Briefcase className="text-brand-gold shrink-0" size={24} />
            Empresas en Convenio
          </h2>
          <p className={cn('text-sm mt-0.5', isDark ? 'text-slate-300' : 'text-slate-600')}>
            Control diario, semanal y mensual de cuentas corrientes, intercambio de vales y cobranza por WhatsApp.
          </p>
        </div>
        <button
          onClick={() => openCompanyModal()}
          className="bg-brand-gold text-brand-blue-dark px-4 py-2.5 rounded-xl flex items-center gap-2 font-bold text-sm hover:brightness-105 active:scale-[0.98] transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus size={18} />
          Nueva Empresa
        </button>
      </div>

      {/* Master-Detail Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0">
        {/* Left: Directory */}
        <div
          className={cn(
            'lg:col-span-4 rounded-2xl border flex flex-col min-h-[420px] max-h-[calc(100vh-200px)]',
            isDark ? 'bg-slate-900/70 border-white/10' : 'bg-white border-slate-200'
          )}
        >
          <div className={cn('p-3.5 border-b space-y-3', isDark ? 'border-white/10' : 'border-slate-200')}>
            <div className="relative">
              <Search
                className={cn('absolute left-3 top-1/2 -translate-y-1/2', isDark ? 'text-slate-400' : 'text-slate-500')}
                size={16}
              />
              <input
                type="text"
                placeholder="Buscar empresa o representante..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className={cn(
                  'w-full pl-9 pr-3 py-2 text-sm rounded-xl border focus:outline-none transition-colors',
                  isDark
                    ? 'bg-slate-950/60 border-white/15 text-white placeholder-slate-400 focus:border-brand-gold'
                    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-500 focus:border-brand-blue'
                )}
              />
            </div>

            {/* Segmented filter tabs */}
            <div className={cn('grid grid-cols-4 gap-1 p-1 rounded-xl', isDark ? 'bg-slate-950/70' : 'bg-slate-100')}>
              {(
                [
                  { id: 'all', label: 'Todas' },
                  { id: 'current_account', label: 'Cta. Cte.' },
                  { id: 'voucher', label: 'Vales' },
                  { id: 'with_balance', label: 'Con Saldo' }
                ] as { id: DirectoryFilter; label: string }[]
              ).map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDirectoryFilter(tab.id)}
                  className={cn(
                    'py-1.5 px-1.5 text-[11px] font-bold rounded-lg transition-colors whitespace-nowrap truncate cursor-pointer',
                    directoryFilter === tab.id
                      ? isDark
                        ? 'bg-brand-gold text-brand-blue-dark shadow-sm'
                        : 'bg-white text-slate-900 shadow-sm'
                      : isDark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
            {filteredAgreements.length === 0 ? (
              <div className="text-center py-10 px-4 space-y-2">
                <Building2 size={32} className="mx-auto opacity-30" />
                <p className={cn('text-sm font-medium', isDark ? 'text-slate-300' : 'text-slate-600')}>
                  No hay empresas en esta vista.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200/60 dark:divide-white/5">
                {filteredAgreements.map(agreement => {
                  const sum = agreementSummaries[agreement.id];
                  const isSelected = selectedAgreementId === agreement.id;
                  const isVoucher = agreement.agreementType === 'voucher';
                  const balance = sum?.balance || 0;

                  return (
                    <div
                      key={agreement.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedAgreementId(agreement.id);
                        if (agreement.billingCycle === 'monthly') {
                          setPeriodMode('month');
                        } else if (agreement.billingCycle === 'daily') {
                          setPeriodMode('day');
                        } else {
                          setPeriodMode('week');
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.target !== e.currentTarget) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedAgreementId(agreement.id);
                          if (agreement.billingCycle === 'monthly') {
                            setPeriodMode('month');
                          } else if (agreement.billingCycle === 'daily') {
                            setPeriodMode('day');
                          } else {
                            setPeriodMode('week');
                          }
                        }
                      }}
                      className={cn(
                        'w-full flex items-center justify-between gap-3 p-3 rounded-xl transition-colors text-left cursor-pointer my-0.5',
                        isSelected
                          ? isDark
                            ? 'bg-brand-gold/15 ring-1 ring-brand-gold/40'
                            : 'bg-amber-50/90 ring-1 ring-brand-gold/50'
                          : isDark
                          ? 'hover:bg-white/5'
                          : 'hover:bg-slate-50'
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className={cn('font-bold text-sm truncate', isDark ? 'text-white' : 'text-slate-900')}>
                            {agreement.name}
                          </span>
                          {!agreement.isActive && (
                            <span className="text-[10px] font-semibold text-red-500">· Inactiva</span>
                          )}
                        </div>
                        <div className={cn('text-xs mt-0.5 flex items-center gap-1.5 truncate', isDark ? 'text-slate-400' : 'text-slate-600')}>
                          <span>
                            {isVoucher
                              ? `Vales ${formatPrice(agreement.voucherValue || 0)}`
                              : 'Cuenta Corriente'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {agreement.billingCycle === 'daily'
                              ? 'Diario'
                              : agreement.billingCycle === 'monthly'
                              ? 'Mensual'
                              : 'Semanal'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <div
                            className={cn(
                              'font-mono tabular-nums text-sm font-bold',
                              balance > 0
                                ? isDark
                                  ? 'text-amber-300'
                                  : 'text-amber-700'
                                : isDark
                                ? 'text-emerald-400'
                                : 'text-emerald-700'
                            )}
                          >
                            {formatPrice(Math.max(0, balance))}
                          </div>
                          <div className={cn('text-[10px]', isDark ? 'text-slate-400' : 'text-slate-500')}>
                            {balance > 0 ? 'por cobrar' : 'al día'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            openCompanyModal(agreement);
                          }}
                          title="Editar empresa"
                          className={cn(
                            'p-1.5 rounded-lg transition-colors cursor-pointer',
                            isDark
                              ? 'text-slate-400 hover:text-white hover:bg-white/10'
                              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/70'
                          )}
                        >
                          <Edit2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Detail & Daily/Weekly Ledger */}
        <div
          className={cn(
            'lg:col-span-8 rounded-2xl border flex flex-col min-h-[420px] max-h-[calc(100vh-200px)]',
            isDark ? 'bg-slate-900/70 border-white/10' : 'bg-white border-slate-200'
          )}
        >
          {selectedAgreement && selectedSummary ? (
            <>
              {/* Company Top Bar */}
              <div className={cn('p-5 border-b space-y-4', isDark ? 'border-white/10' : 'border-slate-200')}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="text-xl font-display font-bold truncate">{selectedAgreement.name}</h3>
                      <button
                        type="button"
                        onClick={() => openCompanyModal(selectedAgreement)}
                        className={cn(
                          'text-xs font-semibold underline-offset-2 hover:underline cursor-pointer',
                          isDark ? 'text-brand-gold' : 'text-amber-700'
                        )}
                      >
                        Configurar
                      </button>
                    </div>
                    <div
                      className={cn(
                        'text-xs mt-1 flex flex-wrap items-center gap-x-2 gap-y-1',
                        isDark ? 'text-slate-300' : 'text-slate-600'
                      )}
                    >
                      <span className="font-semibold">
                        {selectedAgreement.agreementType === 'voucher'
                          ? `Modalidad Vales (${formatPrice(selectedAgreement.voucherValue || 0)} c/u)`
                          : 'Modalidad Cuenta Corriente'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Rep: {selectedAgreement.contactName || 'Sin asignar'}</span>
                      {selectedAgreement.contactPhone && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{selectedAgreement.contactPhone}</span>
                        </>
                      )}
                      {selectedAgreement.contactEmail && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{selectedAgreement.contactEmail}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Primary Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={openChargeModal}
                      className={cn(
                        'px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer',
                        isDark
                          ? 'bg-white/5 border-white/15 text-white hover:bg-white/10'
                          : 'bg-slate-50 border-slate-300 text-slate-900 hover:bg-slate-100'
                      )}
                    >
                      <Plus size={15} />
                      Registrar Consumo
                    </button>

                    <button
                      type="button"
                      onClick={openPaymentModal}
                      className={cn(
                        'px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer',
                        isDark
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                          : 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                      )}
                    >
                      <Wallet size={15} />
                      Registrar Abono
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (periodMode === 'day' || periodMode === 'week' || periodMode === 'month') {
                          setMsgScope(periodMode);
                        } else if (selectedAgreement.billingCycle === 'monthly') {
                          setMsgScope('month');
                        } else if (selectedAgreement.billingCycle === 'daily') {
                          setMsgScope('day');
                        } else {
                          setMsgScope('week');
                        }
                        setShowMessageModal(true);
                      }}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-brand-gold text-brand-blue-dark hover:brightness-105 flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer"
                    >
                      <MessageCircle size={15} />
                      Enviar Resumen
                    </button>
                  </div>
                </div>

                {/* 4 KPI Strip (Hoy, Semana, Mes, Saldo Total) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                  <div
                    className={cn(
                      'p-3.5 rounded-xl border',
                      isDark ? 'bg-slate-950/50 border-white/10' : 'bg-slate-50 border-slate-200'
                    )}
                  >
                    <div className={cn('text-xs font-medium', isDark ? 'text-slate-400' : 'text-slate-600')}>
                      Consumo Hoy
                    </div>
                    <div className="text-xl font-bold font-mono tabular-nums mt-1">
                      {formatPrice(selectedSummary.todayCharged)}
                    </div>
                    <div className={cn('text-xs mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
                      {selectedSummary.todayCount} {selectedSummary.todayCount === 1 ? 'orden' : 'órdenes'}
                    </div>
                  </div>

                  <div
                    className={cn(
                      'p-3.5 rounded-xl border',
                      isDark ? 'bg-slate-950/50 border-white/10' : 'bg-slate-50 border-slate-200'
                    )}
                  >
                    <div className={cn('text-xs font-medium', isDark ? 'text-slate-400' : 'text-slate-600')}>
                      Consumo Semana Actual
                    </div>
                    <div className="text-xl font-bold font-mono tabular-nums mt-1">
                      {formatPrice(selectedSummary.weekCharged)}
                    </div>
                    <div className={cn('text-xs mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
                      {selectedAgreement.agreementType === 'voucher'
                        ? `${selectedSummary.weekVouchers} vales esta semana`
                        : `Lun ${currentWeekInfo.days[0].label} – Dom ${currentWeekInfo.days[6].label}`}
                    </div>
                  </div>

                  <div
                    className={cn(
                      'p-3.5 rounded-xl border',
                      isDark ? 'bg-slate-950/50 border-white/10' : 'bg-slate-50 border-slate-200'
                    )}
                  >
                    <div className={cn('text-xs font-medium', isDark ? 'text-slate-400' : 'text-slate-600')}>
                      Consumo Mes Actual
                    </div>
                    <div className="text-xl font-bold font-mono tabular-nums mt-1">
                      {formatPrice(selectedSummary.monthCharged)}
                    </div>
                    <div className={cn('text-xs mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
                      {selectedAgreement.agreementType === 'voucher'
                        ? `${selectedSummary.monthVouchers} vales en ${currentMonthInfo.shortMonthLabel}`
                        : `${selectedSummary.monthCount} ${selectedSummary.monthCount === 1 ? 'orden' : 'órdenes'} · ${currentMonthInfo.shortMonthLabel}`}
                    </div>
                  </div>

                  <div
                    className={cn(
                      'p-3.5 rounded-xl border',
                      selectedSummary.balance > 0
                        ? isDark
                          ? 'bg-amber-500/10 border-amber-500/30'
                          : 'bg-amber-50 border-amber-200'
                        : isDark
                        ? 'bg-emerald-500/10 border-emerald-500/30'
                        : 'bg-emerald-50 border-emerald-200'
                    )}
                  >
                    <div
                      className={cn(
                        'text-xs font-semibold',
                        selectedSummary.balance > 0
                          ? isDark
                            ? 'text-amber-300'
                            : 'text-amber-800'
                          : isDark
                          ? 'text-emerald-300'
                          : 'text-emerald-800'
                      )}
                    >
                      Saldo Pendiente Total
                    </div>
                    <div
                      className={cn(
                        'text-xl font-bold font-mono tabular-nums mt-1',
                        selectedSummary.balance > 0
                          ? isDark
                            ? 'text-amber-200'
                            : 'text-amber-900'
                          : isDark
                          ? 'text-emerald-200'
                          : 'text-emerald-900'
                      )}
                    >
                      {formatPrice(Math.max(0, selectedSummary.balance))}
                    </div>
                    <div className={cn('text-xs mt-0.5 font-mono tabular-nums', isDark ? 'text-slate-300' : 'text-slate-600')}>
                      Abonado: {formatPrice(selectedSummary.totalPaid)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Period Navigation & Filters */}
              <div
                className={cn(
                  'px-5 py-3 border-b flex flex-wrap items-center justify-between gap-3',
                  isDark ? 'border-white/10 bg-slate-950/30' : 'border-slate-200 bg-slate-50/70'
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {/* Period Mode Segmented Control */}
                  <div className={cn('flex items-center gap-1 p-1 rounded-xl', isDark ? 'bg-slate-950' : 'bg-slate-200/80')}>
                    {(
                      [
                        { id: 'day', label: 'Día' },
                        { id: 'week', label: 'Semana' },
                        { id: 'month', label: 'Mes' },
                        { id: 'all', label: 'Todo' }
                      ] as { id: PeriodMode; label: string }[]
                    ).map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPeriodMode(p.id)}
                        className={cn(
                          'px-3 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer',
                          periodMode === p.id
                            ? isDark
                              ? 'bg-brand-gold text-brand-blue-dark'
                              : 'bg-white text-slate-900 shadow-sm'
                            : isDark
                            ? 'text-slate-300 hover:text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        )}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  {/* Date / Week / Month Stepper */}
                  {periodMode !== 'all' && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setAnchorDateKey(prev =>
                            periodMode === 'month'
                              ? shiftMonthDateKey(prev, -1)
                              : shiftDateKey(prev, periodMode === 'day' ? -1 : -7)
                          )
                        }
                        className={cn(
                          'p-1.5 rounded-lg border transition-colors cursor-pointer',
                          isDark ? 'border-white/15 hover:bg-white/10' : 'border-slate-300 bg-white hover:bg-slate-100'
                        )}
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <span className="text-xs font-bold px-2 font-mono tabular-nums">
                        {periodMode === 'day'
                          ? anchorDateKey === todayKey
                            ? `Hoy · ${new Date(anchorDateKey + 'T12:00:00').toLocaleDateString('es-CL', { day: '2-digit', month: 'short' })}`
                            : new Date(anchorDateKey + 'T12:00:00').toLocaleDateString('es-CL', {
                                weekday: 'short',
                                day: '2-digit',
                                month: 'short'
                              })
                          : periodMode === 'week'
                          ? `${weekInfo.days[0].label} – ${weekInfo.days[6].label}`
                          : monthInfo.monthLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setAnchorDateKey(prev =>
                            periodMode === 'month'
                              ? shiftMonthDateKey(prev, 1)
                              : shiftDateKey(prev, periodMode === 'day' ? 1 : 7)
                          )
                        }
                        className={cn(
                          'p-1.5 rounded-lg border transition-colors cursor-pointer',
                          isDark ? 'border-white/15 hover:bg-white/10' : 'border-slate-300 bg-white hover:bg-slate-100'
                        )}
                      >
                        <ChevronRight size={14} />
                      </button>
                      {anchorDateKey !== todayKey && (
                        <button
                          type="button"
                          onClick={() => setAnchorDateKey(todayKey)}
                          className={cn(
                            'text-xs font-bold px-2 py-1 rounded-lg cursor-pointer',
                            isDark ? 'text-brand-gold hover:bg-white/5' : 'text-amber-700 hover:bg-amber-50'
                          )}
                        >
                          Hoy
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Type Filter */}
                <div className="flex items-center gap-2">
                  <div className={cn('flex items-center gap-1 p-1 rounded-xl', isDark ? 'bg-slate-950' : 'bg-slate-200/80')}>
                    {(
                      [
                        { id: 'all', label: 'Todos' },
                        { id: 'charge', label: 'Consumos' },
                        { id: 'payment', label: 'Abonos' }
                      ] as { id: LedgerTypeFilter; label: string }[]
                    ).map(t => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setLedgerTypeFilter(t.id)}
                        className={cn(
                          'px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer',
                          ledgerTypeFilter === t.id
                            ? isDark
                              ? 'bg-white/15 text-white'
                              : 'bg-white text-slate-900 shadow-sm'
                            : isDark
                            ? 'text-slate-400 hover:text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        )}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Weekly 7-Day Interactive Breakdown Strip */}
              {periodMode === 'week' && (
                <div className={cn('px-5 py-3 border-b', isDark ? 'border-white/10' : 'border-slate-200')}>
                  <div className="grid grid-cols-7 gap-1.5">
                    {weekDailyBreakdown.map(day => {
                      const isToday = day.key === todayKey;
                      return (
                        <button
                          key={day.key}
                          type="button"
                          onClick={() => {
                            setAnchorDateKey(day.key);
                            setPeriodMode('day');
                          }}
                          title={`Ver detalle del ${day.shortDay} ${day.label}`}
                          className={cn(
                            'p-2 rounded-xl border text-left transition-colors cursor-pointer',
                            day.charges > 0
                              ? isDark
                                ? 'bg-white/5 border-white/15 hover:border-brand-gold/50'
                                : 'bg-slate-50 border-slate-200 hover:border-brand-gold'
                              : isDark
                              ? 'bg-transparent border-white/5 opacity-60 hover:opacity-100'
                              : 'bg-transparent border-slate-100 opacity-70 hover:opacity-100',
                            isToday && 'ring-1 ring-brand-gold/60'
                          )}
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold">{day.shortDay}</span>
                            <span className={cn('font-mono tabular-nums', isDark ? 'text-slate-400' : 'text-slate-500')}>
                              {day.label}
                            </span>
                          </div>
                          <div className="font-mono tabular-nums font-bold text-xs mt-1 truncate">
                            {day.charges > 0 ? formatPrice(day.charges) : '—'}
                          </div>
                          <div className={cn('text-[10px] truncate', isDark ? 'text-slate-400' : 'text-slate-500')}>
                            {day.count > 0 ? `${day.count} ${day.count === 1 ? 'ped.' : 'peds.'}` : 'Sin mov.'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Transactions Table */}
              <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
                {periodTransactions.length === 0 ? (
                  <div className="text-center py-12 space-y-3">
                    <Receipt size={40} className="mx-auto opacity-30" />
                    <div>
                      <p className="font-bold text-sm">
                        No hay movimientos en este {periodMode === 'day' ? 'día' : periodMode === 'week' ? 'rango semanal' : periodMode === 'month' ? 'mes' : 'historial'}.
                      </p>
                      <p className={cn('text-xs mt-1', isDark ? 'text-slate-400' : 'text-slate-500')}>
                        Puedes asignar comandas desde Mesas/Mostrador/POS o registrar un consumo manual aquí mismo.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openChargeModal}
                      className="px-4 py-2 rounded-xl bg-brand-gold text-brand-blue-dark text-xs font-bold hover:brightness-105 transition-all cursor-pointer"
                    >
                      + Registrar Primer Consumo
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Mobile cards */}
                    <div className="grid grid-cols-1 gap-3 md:hidden">
                      {periodTransactions.map(tx => {
                        const isPayment = tx.type === 'payment';
                        const isLegacy = tx.id.startsWith('legacy_');
                        const d = new Date(tx.date);
                        const originLabel =
                          tx.source === 'table'
                            ? tx.tableName || 'Mesa'
                            : tx.source === 'mostrador'
                            ? tx.tableName || 'Mostrador'
                            : tx.source === 'pos'
                            ? `POS${tx.ticketNumber ? ` #${tx.ticketNumber}` : ''}`
                            : 'Manual';

                        return (
                          <div
                            key={tx.id}
                            className={cn(
                              'p-4 rounded-2xl border space-y-2.5',
                              isDark ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-slate-200'
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2 min-w-0">
                                {isPayment ? (
                                  <ArrowDownLeft size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                                ) : (
                                  <ArrowUpRight size={16} className="text-amber-500 mt-0.5 shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <p className="font-semibold text-sm leading-snug break-words">
                                    {tx.employeeName ? (
                                      <>
                                        <span>{tx.employeeName}</span>
                                        {tx.notes && (
                                          <span className={cn('font-normal', isDark ? 'text-slate-300' : 'text-slate-600')}>
                                            {' '}· {tx.notes}
                                          </span>
                                        )}
                                      </>
                                    ) : (
                                      tx.notes || (isPayment ? 'Abono a cuenta' : 'Consumo')
                                    )}
                                  </p>
                                  <p className={cn('text-xs font-mono tabular-nums mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
                                    {d.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit' })} · {d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })} · {isPayment ? `Abono · ${tx.paymentMethod || 'Pago'}` : originLabel}
                                  </p>
                                </div>
                              </div>
                              <p
                                className={cn(
                                  'font-mono tabular-nums font-bold text-sm shrink-0',
                                  isPayment
                                    ? isDark ? 'text-emerald-400' : 'text-emerald-700'
                                    : isDark ? 'text-amber-300' : 'text-amber-800'
                                )}
                              >
                                {isPayment ? '-' : '+'}{formatPrice(tx.netAgreementAmount)}
                              </p>
                            </div>

                            {tx.items && tx.items.length > 0 && (
                              <p className={cn('text-xs leading-relaxed', isDark ? 'text-slate-400' : 'text-slate-600')}>
                                {tx.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                              </p>
                            )}
                            {(tx.excessPaidByCustomer || 0) > 0 && (
                              <p className={cn('text-[11px]', isDark ? 'text-sky-300' : 'text-sky-700')}>
                                Diferencia pagada por comensal: {formatPrice(tx.excessPaidByCustomer || 0)}
                              </p>
                            )}

                            <div className={cn('flex items-center justify-between gap-2 pt-2 border-t text-xs', isDark ? 'border-white/10' : 'border-slate-200')}>
                              <div className="flex items-center gap-3 font-mono tabular-nums">
                                {!isPayment && (
                                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>
                                    Total: <strong className={isDark ? 'text-white' : 'text-slate-900'}>{formatPrice(tx.grossAmount)}</strong>
                                  </span>
                                )}
                                {selectedAgreement.agreementType === 'voucher' && !isPayment && (tx.voucherCount || 0) > 0 && (
                                  <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>
                                    Vales: <strong className={isDark ? 'text-white' : 'text-slate-900'}>{tx.voucherCount}</strong> ({formatPrice(tx.voucherCoveredAmount || 0)})
                                  </span>
                                )}
                              </div>
                              {!isLegacy && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const confirmed = await appConfirm({
                                      title: 'Eliminar registro',
                                      message: '¿Eliminar este registro del historial del convenio?',
                                      confirmLabel: 'Eliminar',
                                      variant: 'danger',
                                    });
                                    if (confirmed) {
                                      onDeleteTransaction(tx.id);
                                    }
                                  }}
                                  aria-label="Eliminar movimiento"
                                  className={cn(
                                    'min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl transition-colors cursor-pointer shrink-0',
                                    isDark
                                      ? 'text-slate-400 hover:text-red-400 hover:bg-red-500/10'
                                      : 'text-slate-500 hover:text-red-600 hover:bg-red-50'
                                  )}
                                >
                                  <Trash2 size={15} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Desktop table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr
                            className={cn(
                              'border-b text-[11px] font-bold uppercase tracking-wider',
                              isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'
                            )}
                          >
                            <th className="py-2.5 pr-3">Fecha / Hora</th>
                            <th className="py-2.5 px-3">Detalle / Origen</th>
                            {selectedAgreement.agreementType === 'voucher' && <th className="py-2.5 px-3 text-right">Vales</th>}
                            <th className="py-2.5 px-3 text-right">Consumo Total</th>
                            <th className="py-2.5 pl-3 text-right">Cargo / Abono</th>
                            <th className="py-2.5 pl-2 w-8"></th>
                          </tr>
                        </thead>
                        <tbody className={cn('divide-y text-sm', isDark ? 'divide-white/5' : 'divide-slate-100')}>
                          {periodTransactions.map(tx => {
                            const isPayment = tx.type === 'payment';
                            const isLegacy = tx.id.startsWith('legacy_');
                            const d = new Date(tx.date);
                            const originLabel =
                              tx.source === 'table'
                                ? tx.tableName || 'Mesa'
                                : tx.source === 'mostrador'
                                ? tx.tableName || 'Mostrador'
                                : tx.source === 'pos'
                                ? `POS${tx.ticketNumber ? ` #${tx.ticketNumber}` : ''}`
                                : 'Manual';

                            return (
                              <tr
                                key={tx.id}
                                className={cn('transition-colors', isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50/80')}
                              >
                                <td className="py-3 pr-3 whitespace-nowrap align-top">
                                  <div className="font-mono tabular-nums text-xs font-semibold">
                                    {d.toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit' })} ·{' '}
                                    {d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}
                                  </div>
                                  <div className={cn('text-[11px] mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
                                    {isPayment ? `Abono · ${tx.paymentMethod || 'Pago'}` : originLabel}
                                  </div>
                                </td>

                                <td className="py-3 px-3 align-top">
                                  <div className="flex items-start gap-2">
                                    {isPayment ? (
                                      <ArrowDownLeft size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                                    ) : (
                                      <ArrowUpRight size={16} className="text-amber-500 mt-0.5 shrink-0" />
                                    )}
                                    <div className="min-w-0">
                                      <div className="font-semibold text-sm leading-snug">
                                        {tx.employeeName ? (
                                          <>
                                            <span>{tx.employeeName}</span>
                                            {tx.notes && (
                                              <span className={cn('font-normal', isDark ? 'text-slate-300' : 'text-slate-600')}>
                                                {' '}
                                                · {tx.notes}
                                              </span>
                                            )}
                                          </>
                                        ) : (
                                          tx.notes || (isPayment ? 'Abono a cuenta' : 'Consumo')
                                        )}
                                      </div>
                                      {tx.items && tx.items.length > 0 && (
                                        <div className={cn('text-xs mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
                                          {tx.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                                        </div>
                                      )}
                                      {(tx.excessPaidByCustomer || 0) > 0 && (
                                        <div className={cn('text-[11px] mt-0.5', isDark ? 'text-sky-300' : 'text-sky-700')}>
                                          Diferencia pagada por comensal: {formatPrice(tx.excessPaidByCustomer || 0)}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </td>

                                {selectedAgreement.agreementType === 'voucher' && (
                                  <td className="py-3 px-3 text-right font-mono tabular-nums text-xs align-top whitespace-nowrap">
                                    {!isPayment && (tx.voucherCount || 0) > 0 ? (
                                      <div>
                                        <span className="font-bold">{tx.voucherCount}</span>
                                        <span className={cn('block text-[11px]', isDark ? 'text-slate-400' : 'text-slate-500')}>
                                          {formatPrice(tx.voucherCoveredAmount || 0)}
                                        </span>
                                      </div>
                                    ) : (
                                      '—'
                                    )}
                                  </td>
                                )}

                                <td className="py-3 px-3 text-right font-mono tabular-nums text-xs align-top whitespace-nowrap">
                                  {!isPayment ? formatPrice(tx.grossAmount) : '—'}
                                </td>

                                <td
                                  className={cn(
                                    'py-3 pl-3 text-right font-mono tabular-nums font-bold align-top whitespace-nowrap',
                                    isPayment
                                      ? isDark
                                        ? 'text-emerald-400'
                                        : 'text-emerald-700'
                                      : isDark
                                      ? 'text-amber-300'
                                      : 'text-amber-800'
                                  )}
                                >
                                  {isPayment ? '-' : '+'}
                                  {formatPrice(tx.netAgreementAmount)}
                                </td>

                                <td className="py-3 pl-2 align-top text-right">
                                  {!isLegacy && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const confirmed = await appConfirm({
                                          title: 'Eliminar registro',
                                          message: '¿Eliminar este registro del historial del convenio?',
                                          confirmLabel: 'Eliminar',
                                          variant: 'danger',
                                        });
                                        if (confirmed) {
                                          onDeleteTransaction(tx.id);
                                        }
                                      }}
                                      title="Eliminar movimiento"
                                      className={cn(
                                        'p-1 rounded-lg transition-colors cursor-pointer',
                                        isDark
                                          ? 'text-slate-500 hover:text-red-400 hover:bg-red-500/10'
                                          : 'text-slate-400 hover:text-red-600 hover:bg-red-50'
                                      )}
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>

              {/* Period Footer Summary */}
              <div
                className={cn(
                  'px-5 py-3 border-t flex flex-wrap items-center justify-between gap-4 text-xs',
                  isDark ? 'border-white/10 bg-slate-950/40 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-700'
                )}
              >
                <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                  <span>
                    Cargos del período: <strong className={isDark ? 'text-white' : 'text-slate-900'}>{formatPrice(periodTotals.charges)}</strong>
                  </span>
                  <span>
                    Abonos del período: <strong className="text-emerald-600 dark:text-emerald-400">-{formatPrice(periodTotals.payments)}</strong>
                  </span>
                  {selectedAgreement.agreementType === 'voucher' && (
                    <span>
                      Vales: <strong className={isDark ? 'text-white' : 'text-slate-900'}>{periodTotals.vouchers}</strong>
                    </span>
                  )}
                </div>
                <span className="font-mono tabular-nums">
                  Movimientos mostrados: <strong>{periodTransactions.length}</strong>
                </span>
              </div>
            </>
          ) : (
            <div className={cn('flex-1 flex flex-col items-center justify-center p-8 text-center', isDark ? 'text-slate-400' : 'text-slate-500')}>
              <Briefcase size={44} className="opacity-30 mb-3" />
              <p className="font-semibold text-sm">Selecciona o crea una empresa para gestionar su cuenta diaria y semanal.</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal 1: Create / Edit Company Agreement */}
      {showCompanyModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div
            className={cn(
              'rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl border',
              isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-white border-slate-200 text-slate-900'
            )}
          >
            <div className={cn('p-5 border-b flex justify-between items-center', isDark ? 'border-white/10' : 'border-slate-200')}>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Briefcase size={20} className="text-brand-gold" />
                {editingAgreement ? 'Configurar Empresa' : 'Nueva Empresa en Convenio'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCompanyModal(false)}
                className={cn('p-1.5 rounded-lg', isDark ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-100 text-slate-600')}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCompany} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Nombre de la Empresa *</label>
                <input
                  name="name"
                  required
                  defaultValue={editingAgreement?.name}
                  className={cn(
                    'w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none',
                    isDark ? 'bg-slate-950 border-white/15 text-white focus:border-brand-gold' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-brand-blue'
                  )}
                  placeholder="Ej. Constructora Norte S.A."
                />
              </div>

              {/* Modality selector */}
              <div>
                <label className="block text-xs font-semibold mb-1.5">Tipo de Convenio *</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalAgreementType('current_account')}
                    className={cn(
                      'p-3 rounded-xl border text-left transition-all cursor-pointer',
                      modalAgreementType === 'current_account'
                        ? 'border-brand-gold bg-brand-gold/15 ring-1 ring-brand-gold'
                        : isDark
                        ? 'border-white/15 bg-white/5 hover:bg-white/10'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    )}
                  >
                    <div className="font-bold text-sm flex items-center gap-1.5">
                      <Receipt size={15} className="text-brand-gold" />
                      Cuenta Corriente
                    </div>
                    <div className={cn('text-xs mt-1', isDark ? 'text-slate-300' : 'text-slate-600')}>
                      Consumo directo sin vales, cobranza diaria, semanal o mensual.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalAgreementType('voucher')}
                    className={cn(
                      'p-3 rounded-xl border text-left transition-all cursor-pointer',
                      modalAgreementType === 'voucher'
                        ? 'border-brand-gold bg-brand-gold/15 ring-1 ring-brand-gold'
                        : isDark
                        ? 'border-white/15 bg-white/5 hover:bg-white/10'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    )}
                  >
                    <div className="font-bold text-sm flex items-center gap-1.5">
                      <Ticket size={15} className="text-brand-gold" />
                      Intercambio de Vales
                    </div>
                    <div className={cn('text-xs mt-1', isDark ? 'text-slate-300' : 'text-slate-600')}>
                      Vales de valor fijo; si excede, cobra o carga diferencia.
                    </div>
                  </button>
                </div>
              </div>

              {modalAgreementType === 'voucher' && (
                <div className={cn('p-3.5 rounded-xl border space-y-3', isDark ? 'bg-slate-950/60 border-white/10' : 'bg-slate-50 border-slate-200')}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Valor Fijo por Vale ($) *</label>
                      <input
                        name="voucherValue"
                        type="number"
                        min={1}
                        required
                        defaultValue={editingAgreement?.voucherValue || 5000}
                        className={cn(
                          'w-full px-3 py-2 rounded-lg border text-sm font-mono tabular-nums focus:outline-none',
                          isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                        )}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Si el consumo excede el vale</label>
                      <select
                        value={modalExcessPolicy}
                        onChange={e => setModalExcessPolicy(e.target.value as VoucherExcessPolicy)}
                        className={cn(
                          'w-full px-3 py-2 rounded-lg border text-sm focus:outline-none',
                          isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                        )}
                      >
                        <option value="customer_pays">Diferencia la paga el cliente</option>
                        <option value="company_absorbs">Diferencia se carga a la empresa</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Representante / Encargado</label>
                  <input
                    name="contactName"
                    defaultValue={editingAgreement?.contactName}
                    className={cn(
                      'w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none',
                      isDark ? 'bg-slate-950 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    )}
                    placeholder="Nombre del contacto"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">WhatsApp / Teléfono</label>
                  <input
                    name="contactPhone"
                    defaultValue={editingAgreement?.contactPhone}
                    className={cn(
                      'w-full px-3 py-2.5 rounded-xl border text-sm font-mono focus:outline-none',
                      isDark ? 'bg-slate-950 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    )}
                    placeholder="+56912345678"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Email de Contacto</label>
                  <input
                    name="contactEmail"
                    type="email"
                    defaultValue={editingAgreement?.contactEmail}
                    className={cn(
                      'w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none',
                      isDark ? 'bg-slate-950 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    )}
                    placeholder="finanzas@empresa.cl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Frecuencia de Cobro</label>
                  <select
                    name="billingCycle"
                    defaultValue={editingAgreement?.billingCycle || 'weekly'}
                    className={cn(
                      'w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none',
                      isDark ? 'bg-slate-950 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    )}
                  >
                    <option value="daily">Diaria</option>
                    <option value="weekly">Semanal</option>
                    <option value="monthly">Mensual</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Nota fija para mensajes WhatsApp (ej. datos de transferencia)</label>
                <textarea
                  name="customMessageHeader"
                  rows={2}
                  defaultValue={editingAgreement?.customMessageHeader}
                  className={cn(
                    'w-full px-3 py-2 rounded-xl border text-sm focus:outline-none',
                    isDark ? 'bg-slate-950 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                  )}
                  placeholder="Ej. Transferir a Cuenta Corriente Banco Estado #..."
                />
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  name="isActive"
                  defaultChecked={editingAgreement ? editingAgreement.isActive : true}
                  className="w-4 h-4 rounded accent-brand-gold"
                />
                <span className="text-sm font-semibold">Empresa activa para nuevas órdenes</span>
              </label>

              <div className={cn('pt-4 flex justify-end gap-2.5 border-t', isDark ? 'border-white/10' : 'border-slate-200')}>
                {editingAgreement && (
                  <button
                    type="button"
                    onClick={async () => {
                      const confirmed = await appConfirm({
                        title: 'Eliminar empresa',
                        message: '¿Eliminar esta empresa? Se conservará el historial de ventas previo.',
                        confirmLabel: 'Eliminar',
                        variant: 'danger',
                      });
                      if (confirmed) {
                        onDeleteAgreement(editingAgreement.id);
                        setShowCompanyModal(false);
                        if (selectedAgreementId === editingAgreement.id) setSelectedAgreementId(null);
                      }
                    }}
                    className="px-4 py-2 text-sm font-bold text-red-500 hover:bg-red-500/10 rounded-xl mr-auto cursor-pointer"
                  >
                    Eliminar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowCompanyModal(false)}
                  className={cn('px-4 py-2 text-sm font-bold rounded-xl cursor-pointer', isDark ? 'text-slate-300 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100')}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-bold bg-brand-gold text-brand-blue-dark rounded-xl hover:brightness-105 cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Manual Consumption / Order Entry inside Agreements */}
      {showChargeModal && selectedAgreement && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div
            className={cn(
              'rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl border',
              isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-white border-slate-200 text-slate-900'
            )}
          >
            <div className={cn('p-5 border-b flex justify-between items-center', isDark ? 'border-white/10' : 'border-slate-200')}>
              <div>
                <h3 className="text-lg font-bold">Registrar Consumo · {selectedAgreement.name}</h3>
                <p className={cn('text-xs mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
                  Agrega una orden o consumo directo a la cuenta de esta empresa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowChargeModal(false)}
                className={cn('p-1.5 rounded-lg', isDark ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-100 text-slate-600')}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveManualCharge} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Colaborador / Comensal</label>
                  <input
                    type="text"
                    value={chargeEmployeeName}
                    onChange={e => setChargeEmployeeName(e.target.value)}
                    placeholder="Ej. Carlos Soto"
                    className={cn(
                      'w-full px-3 py-2 rounded-xl border text-sm focus:outline-none',
                      isDark ? 'bg-slate-950 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    )}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Fecha y Hora</label>
                  <input
                    type="datetime-local"
                    value={chargeDate}
                    onChange={e => setChargeDate(e.target.value)}
                    className={cn(
                      'w-full px-3 py-2 rounded-xl border text-sm font-mono focus:outline-none',
                      isDark ? 'bg-slate-950 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    )}
                  />
                </div>
              </div>

              {/* Optional Menu Product Picker */}
              <div className={cn('p-3 rounded-xl border space-y-2.5', isDark ? 'bg-slate-950/60 border-white/10' : 'bg-slate-50 border-slate-200')}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">Agregar productos de la carta (opcional)</span>
                  {chargePickedItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setChargePickedItems([])}
                      className="text-xs text-red-500 font-semibold hover:underline cursor-pointer"
                    >
                      Limpiar ítems
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={chargeItemSearch}
                  onChange={e => setChargeItemSearch(e.target.value)}
                  placeholder="Buscar producto para agregar..."
                  className={cn(
                    'w-full px-3 py-1.5 rounded-lg border text-xs focus:outline-none',
                    isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                  )}
                />
                {chargeItemSearch.trim() && (
                  <div className="max-h-32 overflow-y-auto divide-y divide-slate-200/50 dark:divide-white/5">
                    {filteredMenuProducts.map(prod => (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => {
                          setChargePickedItems(prev => {
                            const existing = prev.find(i => i.productId === prod.id);
                            if (existing) {
                              return prev.map(i => (i.productId === prod.id ? { ...i, quantity: i.quantity + 1 } : i));
                            }
                            return [...prev, { productId: prod.id, name: prod.name, quantity: 1, price: prod.price || 0 }];
                          });
                        }}
                        className={cn(
                          'w-full py-1.5 px-2 flex justify-between items-center text-xs text-left cursor-pointer rounded',
                          isDark ? 'hover:bg-white/10' : 'hover:bg-slate-200/60'
                        )}
                      >
                        <span className="truncate font-medium">{prod.name}</span>
                        <span className="font-mono tabular-nums font-bold ml-2">{formatPrice(prod.price || 0)}</span>
                      </button>
                    ))}
                  </div>
                )}

                {chargePickedItems.length > 0 && (
                  <div className="space-y-1 pt-1 border-t border-slate-200 dark:border-white/10">
                    {chargePickedItems.map(item => (
                      <div key={item.productId} className="flex items-center justify-between text-xs">
                        <span className="truncate">
                          {item.quantity}x {item.name}
                        </span>
                        <div className="flex items-center gap-2 font-mono tabular-nums">
                          <span>{formatPrice(item.price * item.quantity)}</span>
                          <button
                            type="button"
                            onClick={() => setChargePickedItems(prev => prev.filter(i => i.productId !== item.productId))}
                            className="text-red-500 hover:underline cursor-pointer"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {chargePickedItems.length === 0 && (
                <div>
                  <label className="block text-xs font-semibold mb-1">Monto Total del Consumo ($) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={chargeAmount}
                    onChange={e => setChargeAmount(e.target.value)}
                    placeholder="Ej. 6500"
                    className={cn(
                      'w-full px-3 py-2.5 rounded-xl border text-base font-mono tabular-nums font-bold focus:outline-none',
                      isDark ? 'bg-slate-950 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    )}
                  />
                </div>
              )}

              {selectedAgreement.agreementType === 'voucher' && (
                <div className={cn('p-3.5 rounded-xl border space-y-2.5', isDark ? 'bg-amber-500/10 border-amber-500/25' : 'bg-amber-50 border-amber-200')}>
                  <div className="flex items-center justify-between gap-3">
                    <label className="text-xs font-bold">
                      Cantidad de Vales ({formatPrice(selectedAgreement.voucherValue || 0)} c/u)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={chargeVoucherCount}
                      onChange={e => setChargeVoucherCount(Math.max(0, Number(e.target.value) || 0))}
                      className={cn(
                        'w-20 px-2.5 py-1 rounded-lg border text-sm text-center font-mono font-bold',
                        isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                      )}
                    />
                  </div>
                  <div className="text-xs space-y-1 font-mono tabular-nums">
                    <div className="flex justify-between">
                      <span>Cubierto por vales:</span>
                      <strong>{formatPrice(voucherCalc.covered)}</strong>
                    </div>
                    {voucherCalc.excess > 0 && (
                      <div className="flex justify-between text-amber-700 dark:text-amber-300">
                        <span>Diferencia excedente:</span>
                        <strong>{formatPrice(voucherCalc.excess)}</strong>
                      </div>
                    )}
                  </div>
                  {voucherCalc.excess > 0 && (
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={chargeExcessToCompany}
                        onChange={e => setChargeExcessToCompany(e.target.checked)}
                        className="rounded accent-brand-gold"
                      />
                      Cargar diferencia también a la empresa (si no, la paga el comensal)
                    </label>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1">Detalle / Nota (opcional)</label>
                <input
                  type="text"
                  value={chargeNotes}
                  onChange={e => setChargeNotes(e.target.value)}
                  placeholder="Ej. Almuerzo ejecutivo + bebida"
                  className={cn(
                    'w-full px-3 py-2 rounded-xl border text-sm focus:outline-none',
                    isDark ? 'bg-slate-950 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                  )}
                />
              </div>

              <div className={cn('pt-4 flex justify-end gap-2.5 border-t', isDark ? 'border-white/10' : 'border-slate-200')}>
                <button
                  type="button"
                  onClick={() => setShowChargeModal(false)}
                  className={cn('px-4 py-2 text-sm font-bold rounded-xl cursor-pointer', isDark ? 'text-slate-300 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100')}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={effectiveChargeGross <= 0}
                  className="px-5 py-2 text-sm font-bold bg-brand-gold text-brand-blue-dark rounded-xl hover:brightness-105 disabled:opacity-40 cursor-pointer"
                >
                  Guardar Consumo ({formatPrice(voucherCalc.netToAgreement)})
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Register Partial or Full Settlement / Abono */}
      {showPaymentModal && selectedAgreement && selectedSummary && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div
            className={cn(
              'rounded-2xl w-full max-w-md shadow-2xl border overflow-hidden',
              isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-white border-slate-200 text-slate-900'
            )}
          >
            <div className={cn('p-5 border-b flex justify-between items-center', isDark ? 'border-white/10' : 'border-slate-200')}>
              <div>
                <h3 className="text-lg font-bold">Registrar Abono / Pago</h3>
                <p className={cn('text-xs mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
                  {selectedAgreement.name} · Saldo pendiente:{' '}
                  <strong className="font-mono tabular-nums">{formatPrice(Math.max(0, selectedSummary.balance))}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className={cn('p-1.5 rounded-lg', isDark ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-100 text-slate-600')}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSavePayment} className="p-5 space-y-4">
              {/* Quick Fill Buttons */}
              <div className="flex flex-wrap gap-2">
                {selectedSummary.balance > 0 && (
                  <button
                    type="button"
                    onClick={() => setPayAmount(String(selectedSummary.balance))}
                    className={cn(
                      'px-2.5 py-1 rounded-lg border text-xs font-bold font-mono tabular-nums cursor-pointer',
                      isDark ? 'border-white/15 bg-white/5 hover:bg-white/10' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'
                    )}
                  >
                    Saldo Total ({formatPrice(selectedSummary.balance)})
                  </button>
                )}
                {selectedSummary.monthCharged > 0 && (
                  <button
                    type="button"
                    onClick={() => setPayAmount(String(selectedSummary.monthCharged))}
                    className={cn(
                      'px-2.5 py-1 rounded-lg border text-xs font-bold font-mono tabular-nums cursor-pointer',
                      isDark ? 'border-white/15 bg-white/5 hover:bg-white/10' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'
                    )}
                  >
                    Mes ({formatPrice(selectedSummary.monthCharged)})
                  </button>
                )}
                {selectedSummary.weekCharged > 0 && (
                  <button
                    type="button"
                    onClick={() => setPayAmount(String(selectedSummary.weekCharged))}
                    className={cn(
                      'px-2.5 py-1 rounded-lg border text-xs font-bold font-mono tabular-nums cursor-pointer',
                      isDark ? 'border-white/15 bg-white/5 hover:bg-white/10' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'
                    )}
                  >
                    Semana ({formatPrice(selectedSummary.weekCharged)})
                  </button>
                )}
                {selectedSummary.todayCharged > 0 && (
                  <button
                    type="button"
                    onClick={() => setPayAmount(String(selectedSummary.todayCharged))}
                    className={cn(
                      'px-2.5 py-1 rounded-lg border text-xs font-bold font-mono tabular-nums cursor-pointer',
                      isDark ? 'border-white/15 bg-white/5 hover:bg-white/10' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'
                    )}
                  >
                    Hoy ({formatPrice(selectedSummary.todayCharged)})
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Monto del Abono ($) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={payAmount}
                  onChange={e => setPayAmount(e.target.value)}
                  placeholder="0"
                  className={cn(
                    'w-full px-3 py-2.5 rounded-xl border text-lg font-mono tabular-nums font-bold focus:outline-none',
                    isDark ? 'bg-slate-950 border-white/15 text-white focus:border-brand-gold' : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-brand-blue'
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Método de Pago</label>
                  <select
                    value={payMethod}
                    onChange={e => setPayMethod(e.target.value)}
                    className={cn(
                      'w-full px-3 py-2.5 rounded-xl border text-sm focus:outline-none',
                      isDark ? 'bg-slate-950 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    )}
                  >
                    <option value="Transferencia">Transferencia</option>
                    <option value="Efectivo">Efectivo</option>
                    <option value="Tarjeta">Tarjeta</option>
                    <option value="Canje de Vales">Canje de Vales</option>
                    <option value="Depósito">Depósito</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Fecha y Hora</label>
                  <input
                    type="datetime-local"
                    value={payDate}
                    onChange={e => setPayDate(e.target.value)}
                    className={cn(
                      'w-full px-3 py-2.5 rounded-xl border text-xs font-mono focus:outline-none',
                      isDark ? 'bg-slate-950 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                    )}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Referencia / Comprobante (opcional)</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={e => setPayNotes(e.target.value)}
                  placeholder="Ej. Transferencia semana 10–16 Nov"
                  className={cn(
                    'w-full px-3 py-2 rounded-xl border text-sm focus:outline-none',
                    isDark ? 'bg-slate-950 border-white/15 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                  )}
                />
              </div>

              <label
                className={cn(
                  'flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer text-xs',
                  isDark ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                )}
              >
                <input
                  type="checkbox"
                  checked={payRecordInFinances}
                  onChange={e => setPayRecordInFinances(e.target.checked)}
                  className="mt-0.5 rounded accent-emerald-600"
                />
                <span>
                  <strong>Reflejar ingreso en Finanzas y Caja</strong>
                  <span className="block opacity-80 mt-0.5">
                    {payMethod === 'Efectivo'
                      ? currentSession
                        ? 'Sumará al efectivo esperado del turno de caja abierto y al flujo financiero.'
                        : 'Se registrará en el historial de ingresos financieros.'
                      : 'Se registrará como ingreso bancario/transferencia en Finanzas sin alterar el efectivo físico de caja.'}
                  </span>
                </span>
              </label>

              <div className={cn('pt-3 flex justify-end gap-2.5 border-t', isDark ? 'border-white/10' : 'border-slate-200')}>
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(false)}
                  className={cn('px-4 py-2 text-sm font-bold rounded-xl cursor-pointer', isDark ? 'text-slate-300 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100')}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!Number(payAmount)}
                  className="px-5 py-2 text-sm font-bold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
                >
                  Confirmar Abono
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 4: WhatsApp & Copy Summary Generator */}
      {showMessageModal && selectedAgreement && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div
            className={cn(
              'rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl border overflow-hidden',
              isDark ? 'bg-slate-900 border-white/15 text-white' : 'bg-white border-slate-200 text-slate-900'
            )}
          >
            <div className={cn('p-5 border-b flex justify-between items-center', isDark ? 'border-white/10' : 'border-slate-200')}>
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <MessageCircle size={20} className="text-emerald-500" />
                  Enviar Resumen al Representante
                </h3>
                <p className={cn('text-xs mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
                  {selectedAgreement.name}
                  {selectedAgreement.contactName ? ` · ${selectedAgreement.contactName}` : ''}
                  {selectedAgreement.contactPhone ? ` · ${selectedAgreement.contactPhone}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMessageModal(false)}
                className={cn('p-1.5 rounded-lg', isDark ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-100 text-slate-600')}
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              {/* Scope & Options */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className={cn('flex items-center gap-1 p-1 rounded-xl', isDark ? 'bg-slate-950' : 'bg-slate-100')}>
                  <button
                    type="button"
                    onClick={() => setMsgScope('day')}
                    className={cn(
                      'px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors',
                      msgScope === 'day'
                        ? isDark
                          ? 'bg-brand-gold text-brand-blue-dark'
                          : 'bg-white text-slate-900 shadow-sm'
                        : isDark
                        ? 'text-slate-300'
                        : 'text-slate-600'
                    )}
                  >
                    Detalle del Día
                  </button>
                  <button
                    type="button"
                    onClick={() => setMsgScope('week')}
                    className={cn(
                      'px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors',
                      msgScope === 'week'
                        ? isDark
                          ? 'bg-brand-gold text-brand-blue-dark'
                          : 'bg-white text-slate-900 shadow-sm'
                        : isDark
                        ? 'text-slate-300'
                        : 'text-slate-600'
                    )}
                  >
                    Detalle de la Semana
                  </button>
                  <button
                    type="button"
                    onClick={() => setMsgScope('month')}
                    className={cn(
                      'px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors',
                      msgScope === 'month'
                        ? isDark
                          ? 'bg-brand-gold text-brand-blue-dark'
                          : 'bg-white text-slate-900 shadow-sm'
                        : isDark
                        ? 'text-slate-300'
                        : 'text-slate-600'
                    )}
                  >
                    Detalle del Mes
                  </button>
                </div>

                <div className="flex flex-wrap gap-3 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={msgIncludeItems}
                      onChange={e => setMsgIncludeItems(e.target.checked)}
                      className="rounded accent-brand-gold"
                    />
                    Productos/comensal
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={msgIncludePayments}
                      onChange={e => setMsgIncludePayments(e.target.checked)}
                      className="rounded accent-brand-gold"
                    />
                    Abonos
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={msgIncludeTotalBalance}
                      onChange={e => setMsgIncludeTotalBalance(e.target.checked)}
                      className="rounded accent-brand-gold"
                    />
                    Saldo acumulado
                  </label>
                </div>
              </div>

              {/* Editable Preview */}
              <div>
                <label className={cn('block text-xs font-semibold mb-1.5', isDark ? 'text-slate-300' : 'text-slate-600')}>
                  Mensaje predeterminado (puedes editarlo antes de enviar)
                </label>
                <textarea
                  rows={11}
                  value={msgText}
                  onChange={e => setMsgText(e.target.value)}
                  className={cn(
                    'w-full p-3.5 rounded-xl border text-xs leading-relaxed font-sans focus:outline-none',
                    isDark
                      ? 'bg-slate-950 border-white/15 text-slate-100 focus:border-brand-gold'
                      : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-brand-blue'
                  )}
                />
              </div>

              {!cleanPhoneForWa(selectedAgreement.contactPhone) && (
                <p className="text-xs text-amber-600 dark:text-amber-300 font-medium">
                  Esta empresa no tiene un teléfono registrado aún. Puedes copiar el mensaje o agregar el WhatsApp en Configuración de la empresa.
                </p>
              )}
            </div>

            <div className={cn('p-5 border-t flex flex-wrap justify-end gap-2.5', isDark ? 'border-white/10' : 'border-slate-200')}>
              <button
                type="button"
                onClick={() => setShowMessageModal(false)}
                className={cn('px-4 py-2.5 text-sm font-bold rounded-xl cursor-pointer mr-auto', isDark ? 'text-slate-300 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100')}
              >
                Cerrar
              </button>

              <button
                type="button"
                onClick={handleCopyMessage}
                className={cn(
                  'px-4 py-2.5 text-sm font-bold rounded-xl border flex items-center gap-2 transition-colors cursor-pointer',
                  copiedMsg
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : isDark
                    ? 'bg-white/5 border-white/15 text-white hover:bg-white/10'
                    : 'bg-slate-100 border-slate-300 text-slate-900 hover:bg-slate-200'
                )}
              >
                {copiedMsg ? <Check size={16} /> : <Copy size={16} />}
                {copiedMsg ? '¡Copiado!' : 'Copiar Mensaje'}
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 text-sm font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-2 transition-colors"
              >
                <MessageCircle size={16} />
                Enviar por WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
