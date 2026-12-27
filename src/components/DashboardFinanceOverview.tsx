import React, { useMemo, useState } from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { ArrowUpRight, FileSpreadsheet } from 'lucide-react';
import { CashSession, OperatingExpense, Product, Sale, StoreSettings } from '../types';
import { cn } from '../lib/utils';
import {
  computeSyncedFinanceMetrics,
  DailyChartPoint,
  FinanceDataSourceMode,
} from '../lib/financeSync';

interface DashboardFinanceOverviewProps {
  isDark: boolean;
  sales: Sale[];
  cashSessions: CashSession[];
  products: Product[];
  operatingExpenses: OperatingExpense[];
  storeSettings: StoreSettings;
  formatPrice: (val: number) => string;
  onOpenFinances: () => void;
}

export function DashboardFinanceOverview({
  isDark,
  sales,
  cashSessions,
  products,
  operatingExpenses,
  storeSettings,
  formatPrice,
  onOpenFinances,
}: DashboardFinanceOverviewProps) {
  const [sourceMode, setSourceMode] = useState<FinanceDataSourceMode>('synced');
  const taxPercentage = storeSettings.taxPercentage || 0;

  const metrics = useMemo(
    () => computeSyncedFinanceMetrics(sales, cashSessions, taxPercentage, sourceMode),
    [sales, cashSessions, taxPercentage, sourceMode]
  );

  // COGS & OPEX summary aligned with FinanceView
  const profitBreakdown = useMemo(() => {
    const productCostMap = new Map<string, number>();
    products.forEach(p => {
      productCostMap.set(p.id, Number(p.cost) || 0);
    });

    let totalCogs = 0;
    sales.forEach(sale => {
      (sale.items || []).forEach(item => {
        const unitCost = productCostMap.get(item.productId) || 0;
        totalCogs += unitCost * (Number(item.quantity) || 0);
      });
    });

    const totalOpex = operatingExpenses.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);
    const netRevenue = metrics.totalNeto;
    const netProfit = netRevenue - totalCogs - totalOpex;

    const bars = [
      { name: 'Ingreso Neto', value: Math.round(netRevenue), color: '#10B981' },
      { name: 'Costo Ventas', value: Math.round(totalCogs), color: '#EF4444' },
      { name: 'Gastos OPEX', value: Math.round(totalOpex), color: '#F59E0B' },
      {
        name: 'Utilidad Neta',
        value: Math.round(netProfit),
        color: netProfit >= 0 ? '#3B82F6' : '#DC2626',
      },
    ];

    return {
      totalCogs,
      totalOpex,
      netProfit,
      bars,
    };
  }, [products, sales, operatingExpenses, metrics.totalNeto]);

  const projectionBars = useMemo(
    () => [
      { period: 'Diario', amount: Math.round(metrics.projections.dailyAverage), color: '#FBBF24' },
      { period: '7 días', amount: Math.round(metrics.projections.weeklyAverage), color: '#10B981' },
      { period: '15 días', amount: Math.round(metrics.projections.biweeklyAverage), color: '#3B82F6' },
      { period: '30 días', amount: Math.round(metrics.projections.monthlyAverage), color: '#8B5CF6' },
    ],
    [metrics.projections]
  );

  const surfaceClass = isDark
    ? 'bg-brand-blue-dark/50 border-white/10 apple-card'
    : 'bg-white border-gray-200 apple-card';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';
  const bodyText = isDark ? 'text-slate-200' : 'text-slate-800';
  const dividerColor = isDark ? 'border-white/10' : 'border-slate-200';
  const axisStroke = isDark ? 'rgba(255,255,255,0.65)' : 'rgba(15,23,42,0.65)';
  const gridStroke = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';

  return (
    <section className="space-y-6" aria-label="Resumen y gráficos de finanzas generales">
      {/* Section Header + Source Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl tracking-tight">Finanzas Generales</h2>
          <p className={cn('text-xs mt-1 tabular-nums', mutedText)}>
            {metrics.excelDaysCount} {metrics.excelDaysCount === 1 ? 'día' : 'días'} con Planilla Excel
            <span className="mx-1.5" aria-hidden="true">·</span>
            {metrics.posOnlyDaysCount} {metrics.posOnlyDaysCount === 1 ? 'día' : 'días'} solo POS
            {sourceMode === 'synced' && Math.abs(metrics.excelAdjustmentDelta) >= 1 && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span
                  className={cn(
                    'font-mono font-semibold',
                    metrics.excelAdjustmentDelta >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  )}
                >
                  Ajuste Excel: {metrics.excelAdjustmentDelta > 0 ? '+' : ''}
                  {formatPrice(metrics.excelAdjustmentDelta)}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={cn(
              'flex items-center gap-1 p-1 rounded-xl border',
              isDark ? 'bg-black/25 border-white/10' : 'bg-slate-100 border-slate-200'
            )}
          >
            <button
              type="button"
              onClick={() => setSourceMode('synced')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                sourceMode === 'synced'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : isDark
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Sincronizado
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('excel_only')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                sourceMode === 'excel_only'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : isDark
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Planillas Excel
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('pos_only')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                sourceMode === 'pos_only'
                  ? 'bg-brand-gold text-brand-blue-dark shadow-sm'
                  : isDark
                    ? 'text-slate-300 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              )}
            >
              Solo POS
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenFinances}
            className={cn(
              'px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer',
              isDark
                ? 'bg-white/5 hover:bg-white/10 text-slate-100 border-white/15'
                : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200'
            )}
          >
            <FileSpreadsheet size={14} className="text-emerald-600 dark:text-emerald-400" />
            <span>Abrir Finanzas</span>
            <ArrowUpRight size={14} />
          </button>
        </div>
      </div>

      {/* Unified 4-Metric Financial Strip (single-elevation, hairline dividers) */}
      <div
        className={cn(
          'rounded-2xl border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x',
          surfaceClass,
          dividerColor
        )}
      >
        <div className="p-5">
          <span className={cn('text-xs font-medium block', mutedText)}>Ingresos Brutos</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
            {formatPrice(metrics.totalBruto)}
          </p>
          <span className={cn('text-xs block mt-1 tabular-nums', mutedText)}>
            IVA retenido: {formatPrice(metrics.totalIVA)}
          </span>
        </div>

        <div className="p-5">
          <span className={cn('text-xs font-medium block', mutedText)}>Ingreso Neto (Sin IVA)</span>
          <p className="text-2xl font-bold font-mono tabular-nums text-brand-gold mt-1">
            {formatPrice(metrics.totalNeto)}
          </p>
          <span className={cn('text-xs block mt-1 tabular-nums', mutedText)}>
            Propinas acumuladas: {formatPrice(metrics.tips.totalTips)}
          </span>
        </div>

        <div className="p-5">
          <span className={cn('text-xs font-medium block', mutedText)}>Recaudado Hoy</span>
          <p className={cn('text-2xl font-bold font-mono tabular-nums mt-1', bodyText)}>
            {formatPrice(metrics.today.totalBruto)}
          </p>
          <span className={cn('text-xs block mt-1 tabular-nums', mutedText)}>
            {metrics.today.isSyncedWithExcel
              ? `Sincronizado Excel · POS: ${formatPrice(metrics.today.posTotalBruto)}`
              : `${metrics.today.salesCount} ${metrics.today.salesCount === 1 ? 'venta' : 'ventas'} hoy`}
          </span>
        </div>

        <div className="p-5">
          <span className={cn('text-xs font-medium block', mutedText)}>Utilidad Neta Estimada</span>
          <p
            className={cn(
              'text-2xl font-bold font-mono tabular-nums mt-1',
              profitBreakdown.netProfit >= 0
                ? 'text-blue-700 dark:text-blue-400'
                : 'text-red-600 dark:text-red-400'
            )}
          >
            {profitBreakdown.netProfit >= 0 ? '+' : ''}
            {formatPrice(profitBreakdown.netProfit)}
          </p>
          <span className={cn('text-xs block mt-1 tabular-nums', mutedText)}>
            COGS + OPEX: -{formatPrice(profitBreakdown.totalCogs + profitBreakdown.totalOpex)}
          </span>
        </div>
      </div>

      {/* Primary Finance Charts Row: 14-Day Revenue Trend + Payment Method Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 14-Day Gross Revenue Trend */}
        <div className={cn('lg:col-span-2 p-5 md:p-6 rounded-2xl border', surfaceClass)}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="font-display font-bold text-base">
                Tendencia de Ingresos Brutos (Últimos 14 días)
              </h3>
              <p className={cn('text-xs mt-0.5', mutedText)}>
                Puntos verdes indican días conciliados con Planilla Excel del encargado
              </p>
            </div>
            <span className={cn('text-xs font-mono tabular-nums', mutedText)}>
              Prom. diario: {formatPrice(metrics.projections.dailyAverage)}
            </span>
          </div>

          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metrics.chart14Days}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis
                  dataKey="date"
                  stroke={axisStroke}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke={axisStroke}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={val => formatPrice(val)}
                  width={82}
                />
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
                      <div
                        className={cn(
                          'p-3 rounded-xl border text-xs shadow-lg min-w-[200px]',
                          isDark
                            ? 'bg-slate-900 border-slate-700 text-slate-100'
                            : 'bg-white border-slate-200 text-slate-900'
                        )}
                      >
                        <p className="font-bold capitalize mb-1.5">
                          {pt.fullDateLabel} ({pt.date})
                        </p>
                        <div className="space-y-1 font-mono tabular-nums">
                          <div className="flex justify-between gap-4">
                            <span className={mutedText}>Ingresos Brutos:</span>
                            <span className="font-bold text-amber-500">{formatPrice(pt.Total)}</span>
                          </div>
                          <div className="flex justify-between gap-4 font-sans">
                            <span className={mutedText}>Fuente:</span>
                            <span
                              className={cn(
                                'font-semibold',
                                pt.PlanillaExcel !== null
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : bodyText
                              )}
                            >
                              {sourceLabel}
                            </span>
                          </div>
                          {pt.PlanillaExcel !== null && sourceMode === 'synced' && (
                            <>
                              <div
                                className={cn(
                                  'flex justify-between gap-4 pt-1 border-t',
                                  dividerColor
                                )}
                              >
                                <span className={mutedText}>Ventas POS:</span>
                                <span>{formatPrice(pt.VentasPOS)}</span>
                              </div>
                              {Math.abs(pt.Delta) > 0 && (
                                <div className="flex justify-between gap-4">
                                  <span className={mutedText}>Ajuste Excel:</span>
                                  <span
                                    className={
                                      pt.Delta >= 0
                                        ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                                        : 'text-red-500 font-bold'
                                    }
                                  >
                                    {pt.Delta > 0 ? '+' : ''}
                                    {formatPrice(pt.Delta)}
                                  </span>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  }}
                />
                {sourceMode === 'synced' && metrics.hasExcelAdjustmentsIn14Days && (
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                )}
                <Line
                  type="monotone"
                  dataKey="Total"
                  name={
                    sourceMode === 'synced'
                      ? 'Ingresos Brutos (Sincronizado)'
                      : sourceMode === 'excel_only'
                        ? 'Planillas Excel'
                        : 'Ventas POS'
                  }
                  stroke="#FBBF24"
                  strokeWidth={3}
                  dot={(dotProps: any) => {
                    const { cx, cy, payload, index } = dotProps;
                    if (cx == null || cy == null || !payload) return <g key={`empty-${index}`} />;
                    if (payload.PlanillaExcel !== null) {
                      return (
                        <circle
                          key={`dash-excel-${index}`}
                          cx={cx}
                          cy={cy}
                          r={4.5}
                          fill="#10B981"
                          stroke={isDark ? '#0F172A' : '#FFFFFF'}
                          strokeWidth={1.5}
                        />
                      );
                    }
                    if (payload.Total > 0) {
                      return (
                        <circle
                          key={`dash-pos-${index}`}
                          cx={cx}
                          cy={cy}
                          r={3}
                          fill="#FBBF24"
                          stroke={isDark ? '#0F172A' : '#FFFFFF'}
                          strokeWidth={1}
                        />
                      );
                    }
                    return <g key={`dash-zero-${index}`} />;
                  }}
                  activeDot={{ r: 6 }}
                />
                {sourceMode === 'synced' && metrics.hasExcelAdjustmentsIn14Days && (
                  <Line
                    type="monotone"
                    dataKey="VentasPOS"
                    name="Referencia POS"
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

        {/* Payment Method / Modality Distribution */}
        <div className={cn('p-5 md:p-6 rounded-2xl border flex flex-col', surfaceClass)}>
          <div className="mb-4">
            <h3 className="font-display font-bold text-base">Distribución por Modalidad</h3>
            <p className={cn('text-xs mt-0.5', mutedText)}>
              Participación de ingresos por medio de pago
            </p>
          </div>

          {metrics.paymentDistribution.length === 0 ? (
            <div className={cn('flex-1 flex flex-col items-center justify-center text-center py-8 text-xs', mutedText)}>
              <p>Aún no hay ingresos registrados en esta vista.</p>
              <button
                type="button"
                onClick={onOpenFinances}
                className="mt-3 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-500 transition-colors cursor-pointer"
              >
                Ir a Planilla de Cierre
              </button>
            </div>
          ) : (
            <>
              <div className="h-[175px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={metrics.paymentDistribution}
                      dataKey="amount"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={72}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {metrics.paymentDistribution.map(entry => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => formatPrice(value)}
                      contentStyle={{
                        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                        borderColor: isDark ? '#334155' : '#E2E8F0',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: isDark ? '#F8FAFC' : '#0F172A',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className={cn('mt-3 pt-3 border-t space-y-2', dividerColor)}>
                {metrics.paymentDistribution.map(item => (
                  <div key={item.key} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className={cn('truncate font-medium', bodyText)}>{item.label}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
                      <span className={mutedText}>{item.percentage.toFixed(0)}%</span>
                      <span className="font-semibold">{formatPrice(item.amount)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Secondary Finance Charts Row: Profitability Balance + Revenue Projections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profitability Balance Chart */}
        <div className={cn('p-5 md:p-6 rounded-2xl border', surfaceClass)}>
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display font-bold text-base">Balance Financiero General</h3>
              <p className={cn('text-xs mt-0.5', mutedText)}>
                Comparativa entre ingreso neto, costo de ventas (COGS), OPEX y utilidad
              </p>
            </div>
          </div>

          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={profitBreakdown.bars} margin={{ top: 8, right: 8, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis
                  dataKey="name"
                  stroke={axisStroke}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke={axisStroke}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={val => formatPrice(val)}
                  width={82}
                />
                <Tooltip
                  formatter={(value: number) => formatPrice(value)}
                  contentStyle={{
                    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                    borderColor: isDark ? '#334155' : '#E2E8F0',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: isDark ? '#F8FAFC' : '#0F172A',
                  }}
                />
                <Bar dataKey="value" name="Monto" radius={[6, 6, 0, 0]} maxBarSize={54}>
                  {profitBreakdown.bars.map(entry => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue Projections Chart */}
        <div className={cn('p-5 md:p-6 rounded-2xl border', surfaceClass)}>
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display font-bold text-base">Proyección de Ingresos</h3>
              <p className={cn('text-xs mt-0.5 tabular-nums', mutedText)}>
                Estimación basada en {metrics.projections.daysCount}{' '}
                {metrics.projections.daysCount === 1 ? 'día' : 'días'} con ingresos registrados
              </p>
            </div>
          </div>

          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projectionBars} margin={{ top: 8, right: 8, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis
                  dataKey="period"
                  stroke={axisStroke}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke={axisStroke}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={val => formatPrice(val)}
                  width={82}
                />
                <Tooltip
                  formatter={(value: number) => formatPrice(value)}
                  contentStyle={{
                    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                    borderColor: isDark ? '#334155' : '#E2E8F0',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: isDark ? '#F8FAFC' : '#0F172A',
                  }}
                />
                <Bar dataKey="amount" name="Estimación" radius={[6, 6, 0, 0]} maxBarSize={54}>
                  {projectionBars.map(entry => (
                    <Cell key={entry.period} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}
