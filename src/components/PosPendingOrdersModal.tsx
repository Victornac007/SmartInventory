import React, { useMemo, useState } from 'react';
import { X, Clock, Utensils, ShoppingBag, Truck, CreditCard, ArrowRightCircle, ClipboardList } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Order, Table } from '../types';
import { formatElapsedSince } from '../lib/posCartHelpers';
import { cn } from '../lib/utils';
import { EmptyState } from './EmptyState';
import { useModalAccessibility } from '../hooks/useModalAccessibility';
import { useGenieMotion } from '../lib/genieMotion';

export interface PosPendingOrdersModalProps {
  isOpen: boolean;
  isDark: boolean;
  orders: Order[];
  tables: Table[];
  activeOrderId?: string | null;
  onClose: () => void;
  onLoadOrder: (order: Order, table?: Table) => void;
  onChargeOrder: (order: Order, table?: Table) => void;
}

export function PosPendingOrdersModal({
  isOpen,
  isDark,
  orders,
  tables,
  activeOrderId,
  onClose,
  onLoadOrder,
  onChargeOrder,
}: PosPendingOrdersModalProps) {
  const [filter, setFilter] = useState<'all' | 'counter' | 'tables'>('all');
  useModalAccessibility(isOpen, onClose);
  const genie = useGenieMotion(isOpen);

  const tableMap = useMemo(() => {
    const map = new Map<string, Table>();
    tables.forEach(t => map.set(t.id, t));
    return map;
  }, [tables]);

  const openOrders = useMemo(() => {
    return orders
      .filter(o => o.status !== 'paid' && o.items && o.items.length > 0)
      .filter(o => {
        const table = tableMap.get(o.tableId);
        const isTakeaway = Boolean(table?.isTakeaway || o.serviceMode === 'counter' || o.serviceMode === 'pickup' || o.serviceMode === 'delivery');
        if (filter === 'counter') return isTakeaway;
        if (filter === 'tables') return !isTakeaway;
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [orders, tableMap, filter]);

  const decimals = typeof window !== 'undefined' ? ((window as any).appCurrencyDecimals ?? 0) : 0;
  const fmt = (n: number) =>
    n.toLocaleString('es-CL', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  const getOrderTotal = (order: Order) =>
    order.items.reduce((sum, item) => {
      const mods = item.modifiers?.reduce((s, m) => s + (m.priceModifier || 0), 0) || 0;
      return sum + (item.price + mods) * item.quantity;
    }, 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pos-pending-orders-title"
        >
          <motion.div
            initial={genie.backdropInitial}
            animate={genie.backdropAnimate}
            exit={genie.backdropExit}
            onClick={onClose}
            aria-hidden="true"
            className="absolute inset-0 bg-brand-blue-dark/80 backdrop-blur-sm"
          />
          <motion.div
            {...genie.panelProps}
            initial={genie.panelInitial}
            animate={genie.panelAnimate}
            exit={genie.panelExit}
            className={cn(
              'relative w-full max-w-2xl max-h-[88vh] rounded-3xl shadow-2xl border flex flex-col overflow-hidden',
              isDark ? 'bg-brand-blue border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
            )}
          >
            {/* Header */}
            <div className={cn('shrink-0 px-5 py-4 border-b flex items-center justify-between gap-3', isDark ? 'border-white/10 bg-brand-blue-dark/40' : 'border-slate-100 bg-slate-50')}>
              <div className="min-w-0">
                <h3 id="pos-pending-orders-title" className="font-display font-bold text-lg flex items-center gap-2">
                  <ClipboardList size={19} className="text-brand-gold" />
                  Órdenes por cobrar
                </h3>
                <p className={cn('text-xs mt-0.5', isDark ? 'text-slate-300' : 'text-slate-600')}>
                  Carga cualquier pedido abierto para agregar productos, reenviar cambios o cobrarlo.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className={cn('p-2 rounded-full transition-colors cursor-pointer shrink-0', isDark ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-200 text-slate-600')}
              >
                <X size={20} />
              </button>
            </div>

            {/* Filter tabs */}
            <div className={cn('shrink-0 px-5 py-3 border-b flex gap-2', isDark ? 'border-white/10' : 'border-slate-100')}>
              {([
                { id: 'all', label: 'Todos' },
                { id: 'counter', label: 'Caja / Mostrador' },
                { id: 'tables', label: 'Mesas' },
              ] as const).map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer',
                    filter === tab.id
                      ? 'bg-brand-gold text-brand-blue-dark'
                      : isDark
                        ? 'bg-white/5 text-slate-300 hover:bg-white/10'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Orders list */}
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4 sm:p-5 space-y-3">
              {openOrders.length === 0 ? (
                <EmptyState
                  compact
                  isDark={isDark}
                  icon={<ClipboardList size={22} />}
                  title="Sin órdenes pendientes"
                  description="Cuando envíes una comanda a preparación desde Caja o Mesas aparecerá aquí lista para cobrar."
                />
              ) : (
                openOrders.map(order => {
                  const table = tableMap.get(order.tableId);
                  const total = getOrderTotal(order);
                  const isLoaded = activeOrderId === order.id;
                  const mode = order.serviceMode || table?.serviceMode;
                  const ModeIcon = mode === 'delivery' ? Truck : mode === 'pickup' ? ShoppingBag : Utensils;
                  const modeLabel = mode === 'delivery' ? 'Delivery' : mode === 'pickup' ? 'Retiro' : table?.isTakeaway ? 'Caja/Mostrador' : 'Mesa';
                  const statusLabel = order.status === 'preparing' ? 'En preparación' : order.status === 'delivered' ? 'Lista / Entregada' : 'Enviada';

                  return (
                    <div
                      key={order.id}
                      className={cn(
                        'p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3',
                        isLoaded
                          ? 'border-brand-gold bg-brand-gold/10'
                          : isDark
                            ? 'bg-white/[0.04] border-white/10 hover:border-white/25'
                            : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      )}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm truncate">
                            {table
                              ? (table.isTakeaway
                                  ? (order.customerName || table.name)
                                  : (order.customerName ? `${table.name} · ${order.customerName}` : table.name))
                              : (order.customerName || `Orden #${order.orderNumber || order.id.slice(-4)}`)}
                          </span>
                          {order.orderNumber && (
                            <span className={cn('text-[11px] font-mono font-bold tabular-nums px-2 py-0.5 rounded-full', isDark ? 'bg-white/10 text-slate-200' : 'bg-white border border-slate-200 text-slate-700')}>
                              #{order.orderNumber}
                            </span>
                          )}
                          <span className={cn('inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full', isDark ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-amber-800')}>
                            <ModeIcon size={11} /> {modeLabel}
                          </span>
                          <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full', order.status === 'delivered' ? (isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-800') : (isDark ? 'bg-sky-500/20 text-sky-300' : 'bg-sky-100 text-sky-800'))}>
                            {statusLabel}
                          </span>
                        </div>
                        <p className={cn('text-xs line-clamp-2', isDark ? 'text-slate-300' : 'text-slate-600')}>
                          {order.items.map(it => {
                            const hasMods = it.modifiers && it.modifiers.length > 0;
                            const hasNote = Boolean(it.notes);
                            return `${it.quantity}x ${it.name}${hasMods ? ` (${it.modifiers!.map(m => m.optionName).join(', ')})` : ''}${hasNote ? ` [${it.notes}]` : ''}`;
                          }).join(' · ')}
                        </p>
                        <div className={cn('flex items-center gap-3 text-[11px] font-mono', isDark ? 'text-slate-400' : 'text-slate-500')}>
                          <span className="inline-flex items-center gap-1"><Clock size={11} /> {formatElapsedSince(order.createdAt)}</span>
                          <span>{order.items.reduce((s, i) => s + i.quantity, 0)} unid.</span>
                          {isLoaded && <span className="text-brand-gold font-sans font-bold">Cargada en carrito</span>}
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <p className="font-black text-lg font-mono tabular-nums text-brand-gold">${fmt(total)}</p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onLoadOrder(order, table)}
                            className={cn(
                              'px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap',
                              isDark ? 'border-white/15 hover:bg-white/10 text-white' : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-800'
                            )}
                          >
                            <ArrowRightCircle size={14} /> Cargar
                          </button>
                          <button
                            type="button"
                            onClick={() => onChargeOrder(order, table)}
                            className="px-3 py-2 rounded-xl text-xs font-bold bg-brand-gold text-brand-blue-dark hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shadow-sm"
                          >
                            <CreditCard size={14} /> Cobrar
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
