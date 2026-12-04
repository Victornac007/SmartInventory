import { CashSession, Sale } from '../types';

export type FinanceDataSourceMode = 'synced' | 'excel_only' | 'pos_only';

export interface DailyChartPoint {
  dateKey: string;
  date: string; // DD/MM
  fullDateLabel: string;
  Total: number;
  VentasPOS: number;
  PlanillaExcel: number | null;
  Delta: number;
  source: 'excel' | 'mixed' | 'pos' | 'none';
  sheetCount: number;
  sessionId?: string;
}

export interface PaymentDistributionItem {
  key: string;
  label: string;
  amount: number;
  percentage: number;
  color: string;
}

export interface SyncedFinanceMetrics {
  totalBruto: number;
  totalIVA: number;
  totalNeto: number;
  posTotalBruto: number;
  excelTotalBruto: number;
  excelAdjustmentDelta: number;
  excelDaysCount: number;
  posOnlyDaysCount: number;
  syncedSheetsCount: number;
  chart14Days: DailyChartPoint[];
  hasExcelAdjustmentsIn14Days: boolean;
  paymentDistribution: PaymentDistributionItem[];
  projections: {
    dailyAverage: number;
    weeklyAverage: number;
    biweeklyAverage: number;
    monthlyAverage: number;
    daysCount: number;
  };
  today: {
    totalBruto: number;
    posTotalBruto: number;
    excelTotalBruto: number | null;
    salesCount: number;
    isSyncedWithExcel: boolean;
    breakdownByMethod: Record<string, number>;
  };
  tips: {
    totalTips: number;
    totalTipsEfectivo: number;
    totalTipsTarjeta: number;
    excelTipsDaysCount: number;
  };
}

/**
 * Converts an ISO timestamp (or YYYY-MM-DD string) into a local YYYY-MM-DD key
 * so late-night sales and manager cash close sheets always align to the same local business day.
 */
export function toLocalDateKey(dateStr?: string | null): string {
  if (!dateStr) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) {
    return dateStr.split('T')[0] || '';
  }
  return parsed.toLocaleDateString('en-CA'); // YYYY-MM-DD in local timezone
}

/**
 * Checks whether a session's managerCloseSheet contains real declared figures
 * (as opposed to a freshly initialized empty past-date placeholder with 0 declared while POS sales exist).
 */
function hasActiveExcelSheet(session: CashSession, dayHasPosSales: boolean): boolean {
  const sheet = session.managerCloseSheet;
  if (!sheet) return false;
  const declared = Number(sheet.totalDeclaredAll) || 0;
  if (declared > 0) return true;
  const hasAnyModalityEntry = (sheet.modalities || []).some(
    m => (Number(m.declaredAmount) || 0) > 0 || (Number(m.tipAmount) || 0) > 0
  );
  if (hasAnyModalityEntry) return true;
  // If a manager explicitly edited a real session (not a fresh empty past-date stub) or there are no POS sales, honor 0
  if (!dayHasPosSales) return true;
  if (session.id.startsWith('session_past_') && !sheet.notes?.trim()) {
    return false;
  }
  return Boolean(sheet.lastEditedAt && sheet.lastEditedAt !== sheet.updatedAt) || Boolean(sheet.notes?.trim());
}

function getSessionExcelTips(session: CashSession): { total: number; cash: number; nonCash: number } {
  const modalities = session.managerCloseSheet?.modalities || [];
  let cash = 0;
  let nonCash = 0;
  modalities.forEach(m => {
    const tip = Number(m.tipAmount) || 0;
    if (tip <= 0) return;
    if (m.group === 'efectivo' || m.modalityId === 'efectivo') {
      cash += tip;
    } else {
      nonCash += tip;
    }
  });
  return { total: cash + nonCash, cash, nonCash };
}

function formatDayShort(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}`;
}

function formatDayLong(dateKey: string): string {
  const parsed = new Date(`${dateKey}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return parsed.toLocaleDateString('es-CL', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
}

function splitTax(bruto: number, taxPercentage: number): { neto: number; iva: number } {
  if (!bruto || bruto <= 0) return { neto: 0, iva: 0 };
  if (!taxPercentage || taxPercentage <= 0) return { neto: bruto, iva: 0 };
  const neto = bruto / (1 + taxPercentage / 100);
  const iva = bruto - neto;
  return { neto, iva };
}

interface DayBucket {
  dateKey: string;
  sales: Sale[];
  sessions: CashSession[];
}

function getSessionDateKey(session: CashSession): string {
  const pastMatch = /^session_past_(\d{4})(\d{2})(\d{2})_/.exec(session.id || '');
  if (pastMatch) {
    return `${pastMatch[1]}-${pastMatch[2]}-${pastMatch[3]}`;
  }
  return toLocalDateKey(session.openedAt);
}

type PaymentBucketKey = 'efectivo' | 'pos_bancario' | 'alimentacion' | 'transferencia' | 'otro';

const PAYMENT_BUCKET_META: Record<PaymentBucketKey, { label: string; color: string }> = {
  efectivo: { label: 'Efectivo', color: '#10B981' },
  pos_bancario: { label: 'Tarjetas / POS', color: '#3B82F6' },
  alimentacion: { label: 'Alimentación', color: '#8B5CF6' },
  transferencia: { label: 'Transferencia', color: '#06B6D4' },
  otro: { label: 'Otros Medios', color: '#F59E0B' },
};

function classifyPaymentMethod(rawMethod?: string): PaymentBucketKey {
  const norm = (rawMethod || 'efectivo').trim().toLowerCase();
  if (norm === 'efectivo' || norm === 'cash') return 'efectivo';
  if (norm.includes('transferencia') || norm.includes('transf')) return 'transferencia';
  if (
    norm.includes('amipass') ||
    norm.includes('amypass') ||
    norm.includes('pluxee') ||
    norm.includes('sodexo') ||
    norm.includes('edenred') ||
    norm.includes('junaeb')
  ) {
    return 'alimentacion';
  }
  if (
    norm.includes('tarjeta') ||
    norm.includes('debito') ||
    norm.includes('débito') ||
    norm.includes('credito') ||
    norm.includes('crédito') ||
    norm.includes('banco estado') ||
    norm.includes('compraqui') ||
    norm.includes('compraquí') ||
    norm.includes('mercado pago') ||
    norm.includes('mercadopago') ||
    norm.includes('redcompra')
  ) {
    return 'pos_bancario';
  }
  return 'otro';
}

function addSaleToPaymentBuckets(sale: Sale, target: Record<PaymentBucketKey, number>) {
  if (sale.payments && sale.payments.length > 0) {
    sale.payments.forEach(sp => {
      const k = classifyPaymentMethod(sp.method);
      target[k] += Number(sp.amount) || 0;
    });
  } else {
    const k = classifyPaymentMethod(sale.paymentMethod);
    target[k] += Number(sale.totalAmount) || 0;
  }
}

/**
 * Reconciles POS sales and Manager Excel Cash Close Sheets per local calendar day.
 * Any edit or backfill made in ManagerCashCloseSheet immediately updates KPIs,
 * the 14-day Gross Revenue trend chart, projections, today's summary, and tips.
 */
export function computeSyncedFinanceMetrics(
  sales: Sale[],
  cashSessions: CashSession[],
  taxPercentage: number,
  sourceMode: FinanceDataSourceMode = 'synced'
): SyncedFinanceMetrics {
  const buckets = new Map<string, DayBucket>();

  const ensureBucket = (dateKey: string): DayBucket => {
    let b = buckets.get(dateKey);
    if (!b) {
      b = { dateKey, sales: [], sessions: [] };
      buckets.set(dateKey, b);
    }
    return b;
  };

  sales.forEach(sale => {
    const key = toLocalDateKey(sale.date);
    if (!key) return;
    ensureBucket(key).sales.push(sale);
  });

  cashSessions.forEach(session => {
    const key = getSessionDateKey(session);
    if (!key) return;
    ensureBucket(key).sessions.push(session);
  });

  const todayKey = new Date().toLocaleDateString('en-CA');

  let totalBruto = 0;
  let totalIVA = 0;
  let totalNeto = 0;
  let posTotalBruto = 0;
  let excelTotalBruto = 0;
  let excelDaysCount = 0;
  let posOnlyDaysCount = 0;
  let syncedSheetsCount = 0;

  let totalTips = 0;
  let totalTipsEfectivo = 0;
  let totalTipsTarjeta = 0;
  let excelTipsDaysCount = 0;

  const paymentTotals: Record<PaymentBucketKey, number> = {
    efectivo: 0,
    pos_bancario: 0,
    alimentacion: 0,
    transferencia: 0,
    otro: 0,
  };

  const dailyResolved = new Map<
    string,
    {
      bruto: number;
      posBruto: number;
      excelBruto: number | null;
      source: 'excel' | 'mixed' | 'pos' | 'none';
      sheetCount: number;
      sessionId?: string;
    }
  >();

  let todayResolvedBruto = 0;
  let todayPosBruto = 0;
  let todayExcelBruto: number | null = null;
  let todaySalesCount = 0;
  let todayIsSyncedWithExcel = false;
  const todayBreakdown: Record<string, number> = {};

  buckets.forEach((bucket, dateKey) => {
    const dayPosBruto = bucket.sales.reduce((sum, s) => sum + (Number(s.totalAmount) || 0), 0);
    const dayPosIVA = bucket.sales.reduce((sum, s) => sum + (Number(s.taxAmount) || 0), 0);
    const dayPosNeto = dayPosBruto - dayPosIVA;

    const dayHasPos = dayPosBruto > 0;
    const activeExcelSessions = bucket.sessions.filter(s => hasActiveExcelSheet(s, dayHasPos));
    const sessionsWithoutSheet = bucket.sessions.filter(s => !hasActiveExcelSheet(s, dayHasPos));

    const dayExcelBrutoRaw = activeExcelSessions.reduce(
      (sum, s) => sum + (Number(s.managerCloseSheet?.totalDeclaredAll) || 0),
      0
    );
    const hasExcel = activeExcelSessions.length > 0;

    // If a day has multiple shifts where one shift has an Excel sheet and another shift does NOT,
    // add only the POS sales that fall outside the covered Excel shifts' time ranges to avoid double counting.
    let uncoveredPosBruto = 0;
    let uncoveredPosIVA = 0;
    if (hasExcel && sessionsWithoutSheet.length > 0 && bucket.sales.length > 0) {
      const hasBackfillFullDay = activeExcelSessions.some(s => s.id.startsWith('session_past_'));
      if (!hasBackfillFullDay) {
        bucket.sales.forEach(sale => {
          const coveredByExcelShift = activeExcelSessions.some(
            s => sale.date >= s.openedAt && (!s.closedAt || sale.date <= s.closedAt)
          );
          if (!coveredByExcelShift) {
            uncoveredPosBruto += Number(sale.totalAmount) || 0;
            uncoveredPosIVA += Number(sale.taxAmount) || 0;
          }
        });
      }
    }

    const syncedBruto = hasExcel ? dayExcelBrutoRaw + uncoveredPosBruto : dayPosBruto;
    let syncedIVA = dayPosIVA;
    let syncedNeto = dayPosNeto;

    if (hasExcel) {
      if (Math.abs(dayExcelBrutoRaw - dayPosBruto) < 1 && uncoveredPosBruto === 0 && dayPosBruto > 0) {
        syncedIVA = dayPosIVA;
        syncedNeto = dayPosNeto;
      } else {
        const excelTax = splitTax(dayExcelBrutoRaw, taxPercentage);
        const uncoveredNeto = uncoveredPosBruto - uncoveredPosIVA;
        syncedIVA = excelTax.iva + uncoveredPosIVA;
        syncedNeto = excelTax.neto + uncoveredNeto;
      }
    }

    const excelOnlyTax = splitTax(dayExcelBrutoRaw, taxPercentage);

    let chosenBruto = 0;
    let chosenIVA = 0;
    let chosenNeto = 0;
    let daySource: 'excel' | 'mixed' | 'pos' | 'none' = 'none';

    if (sourceMode === 'synced') {
      chosenBruto = syncedBruto;
      chosenIVA = syncedIVA;
      chosenNeto = syncedNeto;
      if (hasExcel && uncoveredPosBruto > 0) daySource = 'mixed';
      else if (hasExcel) daySource = 'excel';
      else if (dayPosBruto > 0) daySource = 'pos';
    } else if (sourceMode === 'excel_only') {
      chosenBruto = hasExcel ? dayExcelBrutoRaw : 0;
      chosenIVA = hasExcel ? excelOnlyTax.iva : 0;
      chosenNeto = hasExcel ? excelOnlyTax.neto : 0;
      daySource = hasExcel ? 'excel' : 'none';
    } else {
      // pos_only
      chosenBruto = dayPosBruto;
      chosenIVA = dayPosIVA;
      chosenNeto = dayPosNeto;
      daySource = dayPosBruto > 0 ? 'pos' : 'none';
    }

    totalBruto += chosenBruto;
    totalIVA += chosenIVA;
    totalNeto += chosenNeto;
    posTotalBruto += dayPosBruto;
    if (hasExcel) {
      excelTotalBruto += dayExcelBrutoRaw;
      excelDaysCount += 1;
      syncedSheetsCount += activeExcelSessions.length;
    } else if (dayPosBruto > 0) {
      posOnlyDaysCount += 1;
    }

    // Payment method distribution reconciliation
    const addExcelModalitiesToBuckets = () => {
      activeExcelSessions.forEach(s => {
        (s.managerCloseSheet?.modalities || []).forEach(mod => {
          const amt = Number(mod.declaredAmount) || 0;
          if (amt <= 0) return;
          const k: PaymentBucketKey =
            mod.group === 'efectivo' || mod.modalityId === 'efectivo'
              ? 'efectivo'
              : mod.group === 'pos_bancario'
                ? 'pos_bancario'
                : mod.group === 'alimentacion'
                  ? 'alimentacion'
                  : mod.group === 'transferencia'
                    ? 'transferencia'
                    : 'otro';
          paymentTotals[k] += amt;
        });
      });
    };

    if (sourceMode === 'excel_only') {
      if (hasExcel) addExcelModalitiesToBuckets();
    } else if (sourceMode === 'pos_only') {
      bucket.sales.forEach(sale => addSaleToPaymentBuckets(sale, paymentTotals));
    } else {
      // synced
      if (hasExcel) {
        addExcelModalitiesToBuckets();
        if (uncoveredPosBruto > 0) {
          bucket.sales.forEach(sale => {
            const covered = activeExcelSessions.some(
              s => sale.date >= s.openedAt && (!s.closedAt || sale.date <= s.closedAt)
            );
            if (!covered) addSaleToPaymentBuckets(sale, paymentTotals);
          });
        }
      } else {
        bucket.sales.forEach(sale => addSaleToPaymentBuckets(sale, paymentTotals));
      }
    }

    // Tips reconciliation per day
    const dayPosTipsTotal = bucket.sales.reduce((sum, s) => sum + (Number(s.tipAmount) || 0), 0);
    const dayPosTipsCash = bucket.sales
      .filter(s => (s.paymentMethod || '').toLowerCase() === 'efectivo')
      .reduce((sum, s) => sum + (Number(s.tipAmount) || 0), 0);
    const dayPosTipsCard = dayPosTipsTotal - dayPosTipsCash;

    let dayExcelTipsTotal = 0;
    let dayExcelTipsCash = 0;
    let dayExcelTipsCard = 0;
    activeExcelSessions.forEach(s => {
      const t = getSessionExcelTips(s);
      dayExcelTipsTotal += t.total;
      dayExcelTipsCash += t.cash;
      dayExcelTipsCard += t.nonCash;
    });

    if (sourceMode === 'excel_only') {
      totalTips += dayExcelTipsTotal;
      totalTipsEfectivo += dayExcelTipsCash;
      totalTipsTarjeta += dayExcelTipsCard;
      if (dayExcelTipsTotal > 0) excelTipsDaysCount += 1;
    } else if (sourceMode === 'pos_only') {
      totalTips += dayPosTipsTotal;
      totalTipsEfectivo += dayPosTipsCash;
      totalTipsTarjeta += dayPosTipsCard;
    } else {
      // synced: if Excel sheet recorded tips for this day, use Excel tips; otherwise use POS tips
      if (dayExcelTipsTotal > 0) {
        totalTips += dayExcelTipsTotal;
        totalTipsEfectivo += dayExcelTipsCash;
        totalTipsTarjeta += dayExcelTipsCard;
        excelTipsDaysCount += 1;
      } else {
        totalTips += dayPosTipsTotal;
        totalTipsEfectivo += dayPosTipsCash;
        totalTipsTarjeta += dayPosTipsCard;
      }
    }

    // Sort day sessions latest-first to pick primary sessionId for quick jump
    const sortedDaySessions = [...bucket.sessions].sort(
      (a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime()
    );

    dailyResolved.set(dateKey, {
      bruto: chosenBruto,
      posBruto: dayPosBruto,
      excelBruto: hasExcel ? dayExcelBrutoRaw : null,
      source: daySource,
      sheetCount: activeExcelSessions.length,
      sessionId: sortedDaySessions[0]?.id,
    });

    // Today's live / synced monitoring panel
    if (dateKey === todayKey) {
      todayPosBruto = dayPosBruto;
      todaySalesCount = bucket.sales.length;
      if (hasExcel && dayExcelBrutoRaw > 0) {
        todayExcelBruto = dayExcelBrutoRaw;
        todayResolvedBruto = dayExcelBrutoRaw + uncoveredPosBruto;
        todayIsSyncedWithExcel = true;
        activeExcelSessions.forEach(s => {
          (s.managerCloseSheet?.modalities || []).forEach(mod => {
            const amt = Number(mod.declaredAmount) || 0;
            if (amt > 0) {
              todayBreakdown[mod.label] = (todayBreakdown[mod.label] || 0) + amt;
            }
          });
        });
        if (uncoveredPosBruto > 0) {
          bucket.sales.forEach(sale => {
            const covered = activeExcelSessions.some(
              s => sale.date >= s.openedAt && (!s.closedAt || sale.date <= s.closedAt)
            );
            if (!covered) {
              const method = sale.paymentMethod || 'Efectivo';
              todayBreakdown[method] = (todayBreakdown[method] || 0) + (Number(sale.totalAmount) || 0);
            }
          });
        }
      } else {
        todayResolvedBruto = dayPosBruto;
        bucket.sales.forEach(sale => {
          const method = sale.paymentMethod || 'Efectivo';
          todayBreakdown[method] = (todayBreakdown[method] || 0) + (Number(sale.totalAmount) || 0);
        });
      }
    }
  });

  // Build continuous 14-day window ending today
  const continuous14Keys: string[] = [];
  const todayMidday = new Date(`${todayKey}T12:00:00`);
  for (let offset = 13; offset >= 0; offset--) {
    const d = new Date(todayMidday);
    d.setDate(todayMidday.getDate() - offset);
    continuous14Keys.push(d.toLocaleDateString('en-CA'));
  }

  const hasDataInLast14CalendarDays = continuous14Keys.some(k => {
    const entry = dailyResolved.get(k);
    return entry && (entry.bruto > 0 || entry.posBruto > 0 || entry.excelBruto !== null);
  });

  let target14Keys = continuous14Keys;
  if (!hasDataInLast14CalendarDays && dailyResolved.size > 0) {
    // Fallback to latest 14 active dates if all historical data is older than 14 days
    target14Keys = Array.from(dailyResolved.keys())
      .filter(k => {
        const entry = dailyResolved.get(k);
        return entry && (entry.bruto > 0 || entry.posBruto > 0);
      })
      .sort()
      .slice(-14);
  }

  const chart14Days: DailyChartPoint[] = target14Keys.map(dateKey => {
    const entry = dailyResolved.get(dateKey);
    const total = entry?.bruto ?? 0;
    const pos = entry?.posBruto ?? 0;
    const excel = entry?.excelBruto ?? null;
    return {
      dateKey,
      date: formatDayShort(dateKey),
      fullDateLabel: formatDayLong(dateKey),
      Total: Math.round(total),
      VentasPOS: Math.round(pos),
      PlanillaExcel: excel !== null ? Math.round(excel) : null,
      Delta: Math.round(total - pos),
      source: entry?.source ?? 'none',
      sheetCount: entry?.sheetCount ?? 0,
      sessionId: entry?.sessionId,
    };
  });

  const hasExcelAdjustmentsIn14Days = chart14Days.some(
    pt => pt.PlanillaExcel !== null && Math.abs(pt.Delta) > 0
  );

  // Projections based on active revenue days (> 0)
  const activeRevenueDays = Array.from(dailyResolved.values()).filter(d => d.bruto > 0);
  const daysCount = activeRevenueDays.length;
  const dailyAverage = daysCount > 0 ? totalBruto / daysCount : 0;

  const paymentGrandTotal = (Object.values(paymentTotals) as number[]).reduce((a, b) => a + b, 0);
  const paymentDistribution: PaymentDistributionItem[] = (Object.keys(PAYMENT_BUCKET_META) as PaymentBucketKey[])
    .map(key => ({
      key,
      label: PAYMENT_BUCKET_META[key].label,
      amount: Math.round(paymentTotals[key]),
      percentage: paymentGrandTotal > 0 ? (paymentTotals[key] / paymentGrandTotal) * 100 : 0,
      color: PAYMENT_BUCKET_META[key].color,
    }))
    .filter(item => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  return {
    totalBruto,
    totalIVA,
    totalNeto,
    posTotalBruto,
    excelTotalBruto,
    excelAdjustmentDelta: totalBruto - posTotalBruto,
    excelDaysCount,
    posOnlyDaysCount,
    syncedSheetsCount,
    chart14Days,
    hasExcelAdjustmentsIn14Days,
    paymentDistribution,
    projections: {
      dailyAverage,
      weeklyAverage: dailyAverage * 7,
      biweeklyAverage: dailyAverage * 15,
      monthlyAverage: dailyAverage * 30,
      daysCount,
    },
    today: {
      totalBruto: todayResolvedBruto,
      posTotalBruto: todayPosBruto,
      excelTotalBruto: todayExcelBruto,
      salesCount: todaySalesCount,
      isSyncedWithExcel: todayIsSyncedWithExcel,
      breakdownByMethod: todayBreakdown,
    },
    tips: {
      totalTips,
      totalTipsEfectivo,
      totalTipsTarjeta,
      excelTipsDaysCount,
    },
  };
}
