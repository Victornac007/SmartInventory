import React, { useState, useEffect, useMemo } from 'react';
import { Table as TableType, Order, UserProfile, OrderItem } from '../types';
import { 
  Activity, Clock, Utensils, Coffee, ShoppingBag, 
  CheckCircle2, AlertTriangle, Play, HelpCircle, Eye, RefreshCw
} from 'lucide-react';
import { cn } from '../lib/utils';

interface MonitorViewProps {
  tables: TableType[];
  orders: Order[];
  users: UserProfile[];
  isDark: boolean;
  onTableClick: (table: TableType, order?: Order) => void;
}

export function MonitorView({
  tables,
  orders,
  users,
  isDark,
  onTableClick
}: MonitorViewProps) {
  // Update elapsed minute badges every 30s (UI only renders whole minutes)
  const [, setTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTick(t => t + 1);
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const tablesById = useMemo(() => new Map(tables.map(t => [t.id, t])), [tables]);
  const usersById = useMemo(() => new Map(users.map(u => [u.id, u])), [users]);

  const getTableName = (id: string) => {
    const tbl = tablesById.get(id);
    if (!tbl) return 'Mesa ?';
    return tbl;
  };

  const getWaiterName = (uid: string) => {
    const userPrf = usersById.get(uid);
    return userPrf ? (userPrf.displayName || userPrf.email || 'Mesero') : 'Mesero';
  };

  // Helper to calculate elapsed minutes
  const getElapsedMinutes = (createdAtStr: string) => {
    try {
      const created = new Date(createdAtStr);
      if (isNaN(created.getTime())) return 0;
      const diffMs = Date.now() - created.getTime();
      return Math.floor(diffMs / 60000);
    } catch {
      return 0;
    }
  };

  // Organize orders by status (memoized para máxima velocidad)
  const pendingOrders = useMemo(() => orders.filter(o => o.status === 'pending'), [orders]);
  const preparingOrders = useMemo(() => orders.filter(o => o.status === 'preparing'), [orders]);
  const deliveredOrders = useMemo(() => orders.filter(o => o.status === 'delivered'), [orders]);
  
  const paidOrdersToday = useMemo(() => {
    const todayDate = new Date().toDateString();
    return orders
      .filter(o => {
        if (o.status !== 'paid') return false;
        try {
          return new Date(o.createdAt).toDateString() === todayDate;
        } catch {
          return false;
        }
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 20); // Limitar a las 20 más recientes para que la interfaz se mantenga ágil
  }, [orders]);

  const totalActiveCount = pendingOrders.length + preparingOrders.length + deliveredOrders.length;

  return (
    <div className="space-y-6">
      {/* Real-time statistics widgets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className={cn(
          "p-4 rounded-3xl border flex items-center gap-4 shadow-sm",
          isDark ? "bg-zinc-900 border-white/10" : "bg-white border-slate-200"
        )}>
          <div className="p-3 rounded-2xl bg-blue-500/15 text-blue-700 dark:text-blue-400 shrink-0">
            <Activity size={24} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">Total Activos</p>
            <h3 className="font-display font-black text-2xl text-gray-900 dark:text-white mt-0.5">
              {totalActiveCount}
            </h3>
          </div>
        </div>

        {/* Metric 2 */}
        <div className={cn(
          "p-4 rounded-3xl border flex items-center gap-4 shadow-sm",
          isDark ? "bg-zinc-900 border-white/10" : "bg-white border-slate-200"
        )}>
          <div className="p-3 rounded-2xl bg-orange-500/15 text-orange-700 dark:text-orange-400 shrink-0">
            <Clock size={24} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">En Espera (Comandas)</p>
            <h3 className="font-display font-black text-2xl text-gray-900 dark:text-white mt-0.5">
              {pendingOrders.length}
            </h3>
          </div>
        </div>

        {/* Metric 3 */}
        <div className={cn(
          "p-4 rounded-3xl border flex items-center gap-4 shadow-sm",
          isDark ? "bg-zinc-900 border-white/10" : "bg-white border-slate-200"
        )}>
          <div className="p-3 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300 shrink-0">
            <Play size={24} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">En Preparación</p>
            <h3 className="font-display font-black text-2xl text-gray-900 dark:text-white mt-0.5">
              {preparingOrders.length}
            </h3>
          </div>
        </div>

        {/* Metric 4 */}
        <div className={cn(
          "p-4 rounded-3xl border flex items-center gap-4 shadow-sm",
          isDark ? "bg-zinc-900 border-white/10" : "bg-white border-slate-200"
        )}>
          <div className="p-3 rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 shrink-0">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">Entregados hoy</p>
            <h3 className="font-display font-black text-2xl text-gray-900 dark:text-white mt-0.5">
              {deliveredOrders.length + paidOrdersToday.length}
            </h3>
          </div>
        </div>
      </div>

      {/* Real-time Tracking Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Column 1: Comandados (Pending) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h4 className="font-display font-black text-sm uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-orange-500 animate-ping" />
              Comandados ({pendingOrders.length})
            </h4>
          </div>

          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
            {pendingOrders.length > 0 ? (
              pendingOrders.map(order => {
                const tbl = getTableName(order.tableId);
                const tableName = typeof tbl === 'string' ? tbl : tbl.name;
                const isTakeaway = typeof tbl === 'string' ? false : !!tbl.isTakeaway;
                const elapsed = getElapsedMinutes(order.createdAt);
                
                return (
                  <div
                    key={order.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Abrir pedido pendiente de ${tableName}`}
                    onClick={() => onTableClick(typeof tbl === 'string' ? { id: order.tableId, name: tableName, isTakeaway: false, x: 0, y: 0 } : tbl, order)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onTableClick(typeof tbl === 'string' ? { id: order.tableId, name: tableName, isTakeaway: false, x: 0, y: 0 } : tbl, order);
                      }
                    }}
                    className={cn(
                      "p-4 border rounded-2xl cursor-pointer hover:shadow-md transition-all space-y-3",
                      isDark ? "bg-zinc-900 border-white/10 hover:bg-zinc-800" : "bg-white border-slate-200 hover:bg-gray-50"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {isTakeaway ? (
                          <span className="p-1 px-2 rounded-xl bg-orange-500/15 text-orange-700 dark:text-orange-400 text-[11px] uppercase font-black flex items-center gap-1">
                            <Coffee size={12} aria-hidden="true" /> Mostrador
                          </span>
                        ) : (
                          <span className="p-1 px-2 rounded-xl bg-blue-500/15 text-blue-700 dark:text-blue-400 text-[11px] uppercase font-black flex items-center gap-1">
                            <Utensils size={12} aria-hidden="true" /> Mesa
                          </span>
                        )}
                        <h5 className="font-display font-bold text-sm text-gray-900 dark:text-white">{tableName}</h5>
                      </div>
                      <span className={cn(
                        "text-[11px] font-mono px-2 py-0.5 rounded-full font-bold flex items-center gap-1",
                        elapsed >= 20 
                          ? "bg-red-500/15 text-red-700 dark:text-red-400 border border-red-500/20 animate-pulse" 
                          : elapsed >= 10 
                            ? "bg-amber-500/15 text-amber-800 dark:text-amber-300" 
                            : "bg-slate-500/15 text-slate-700 dark:text-slate-300"
                      )}>
                        <Clock size={10} /> {elapsed} min
                      </span>
                    </div>

                    {/* Order items lists */}
                    <ul className="text-xs space-y-1 text-gray-700 dark:text-gray-200 border-t border-b border-gray-100 dark:border-white/10 py-2">
                      {order.items.map((item, idx) => (
                        <li key={idx} className="flex justify-between font-medium">
                          <span>{item.quantity}x {item.name}</span>
                          <span className="font-mono text-slate-600 dark:text-slate-300">${(item.price * item.quantity).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-300">
                      <span>Atendido por: <strong className="font-bold">{getWaiterName(order.waiterId)}</strong></span>
                      <span className="font-mono font-black text-xs text-gray-900 dark:text-white">
                        ${order.items.reduce((sum, i) => sum + (i.price * i.quantity), 0).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center text-slate-600 dark:text-slate-300 border border-dashed rounded-2xl border-slate-300 dark:border-white/15 text-xs">
                No hay comandas entrantes.
              </div>
            )}
          </div>
        </div>

        {/* Column 2: En Cocina / Preparación (Preparing) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h4 className="font-display font-black text-sm uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
              En Preparación ({preparingOrders.length})
            </h4>
          </div>

          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
            {preparingOrders.length > 0 ? (
              preparingOrders.map(order => {
                const tbl = getTableName(order.tableId);
                const tableName = typeof tbl === 'string' ? tbl : tbl.name;
                const isTakeaway = typeof tbl === 'string' ? false : !!tbl.isTakeaway;
                const elapsed = getElapsedMinutes(order.createdAt);

                return (
                  <div
                    key={order.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Abrir pedido en preparación de ${tableName}`}
                    onClick={() => onTableClick(typeof tbl === 'string' ? { id: order.tableId, name: tableName, isTakeaway: false, x: 0, y: 0 } : tbl, order)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onTableClick(typeof tbl === 'string' ? { id: order.tableId, name: tableName, isTakeaway: false, x: 0, y: 0 } : tbl, order);
                      }
                    }}
                    className={cn(
                      "p-4 border rounded-2xl cursor-pointer hover:shadow-md transition-all space-y-3",
                      isDark ? "bg-zinc-900 border-white/10 hover:bg-zinc-800" : "bg-white border-slate-200 hover:bg-gray-50"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {isTakeaway ? (
                          <span className="p-1 px-2 rounded-xl bg-orange-500/15 text-orange-700 dark:text-orange-400 text-[11px] uppercase font-black flex items-center gap-1">
                            <Coffee size={12} aria-hidden="true" /> Mostrador
                          </span>
                        ) : (
                          <span className="p-1 px-2 rounded-xl bg-blue-500/15 text-blue-700 dark:text-blue-400 text-[11px] uppercase font-black flex items-center gap-1">
                            <Utensils size={12} aria-hidden="true" /> Mesa
                          </span>
                        )}
                        <h5 className="font-display font-bold text-sm text-gray-900 dark:text-white">{tableName}</h5>
                      </div>
                      <span className={cn(
                        "text-[11px] font-mono px-2 py-0.5 rounded-full font-bold flex items-center gap-1",
                        elapsed >= 25 
                          ? "bg-red-500/15 text-red-700 dark:text-red-400 border border-red-500/20 animate-pulse" 
                          : elapsed >= 15 
                            ? "bg-amber-500/15 text-amber-800 dark:text-amber-300" 
                            : "bg-slate-500/15 text-slate-700 dark:text-slate-300"
                      )}>
                        <Clock size={10} /> {elapsed} min
                      </span>
                    </div>

                    {/* Order items lists */}
                    <ul className="text-xs space-y-1 text-gray-700 dark:text-gray-200 border-t border-b border-gray-100 dark:border-white/10 py-2">
                      {order.items.map((item, idx) => (
                        <li key={idx} className="flex justify-between font-medium">
                          <span>{item.quantity}x {item.name}</span>
                          <span className="font-mono text-slate-600 dark:text-slate-300">${(item.price * item.quantity).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-300">
                      <span>Atendido por: <strong className="font-bold">{getWaiterName(order.waiterId)}</strong></span>
                      <span className="font-mono font-black text-xs text-gray-900 dark:text-white">
                        ${order.items.reduce((sum, i) => sum + (i.price * i.quantity), 0).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center text-slate-600 dark:text-slate-300 border border-dashed rounded-2xl border-slate-300 dark:border-white/15 text-xs">
                No hay pedidos en preparación en la cocina.
              </div>
            )}
          </div>
        </div>

        {/* Column 3: Entregados / Por Cobrar (Delivered) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h4 className="font-display font-black text-sm uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Por Cobrar / Servidos ({deliveredOrders.length})
            </h4>
          </div>

          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
            {deliveredOrders.length > 0 ? (
              deliveredOrders.map(order => {
                const tbl = getTableName(order.tableId);
                const tableName = typeof tbl === 'string' ? tbl : tbl.name;
                const isTakeaway = typeof tbl === 'string' ? false : !!tbl.isTakeaway;
                const elapsed = getElapsedMinutes(order.createdAt);

                return (
                  <div
                    key={order.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Abrir pedido servido de ${tableName}`}
                    onClick={() => onTableClick(typeof tbl === 'string' ? { id: order.tableId, name: tableName, isTakeaway: false, x: 0, y: 0 } : tbl, order)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onTableClick(typeof tbl === 'string' ? { id: order.tableId, name: tableName, isTakeaway: false, x: 0, y: 0 } : tbl, order);
                      }
                    }}
                    className={cn(
                      "p-4 border rounded-2xl cursor-pointer hover:shadow-md transition-all space-y-3",
                      isDark ? "bg-zinc-900 border-white/10 hover:bg-zinc-800" : "bg-white border-slate-200 hover:bg-gray-50"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {isTakeaway ? (
                          <span className="p-1 px-2 rounded-xl bg-orange-500/15 text-orange-700 dark:text-orange-400 text-[11px] uppercase font-black flex items-center gap-1">
                            <Coffee size={12} aria-hidden="true" /> Mostrador
                          </span>
                        ) : (
                          <span className="p-1 px-2 rounded-xl bg-blue-500/15 text-blue-700 dark:text-blue-400 text-[11px] uppercase font-black flex items-center gap-1">
                            <Utensils size={12} aria-hidden="true" /> Mesa
                          </span>
                        )}
                        <h5 className="font-display font-bold text-sm text-gray-900 dark:text-white">{tableName}</h5>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                        <Clock size={10} /> {elapsed} m
                      </span>
                    </div>

                    {/* Order items lists */}
                    <ul className="text-xs space-y-1 text-gray-700 dark:text-gray-200 border-t border-b border-gray-100 dark:border-white/10 py-2">
                      {order.items.map((item, idx) => (
                        <li key={idx} className="flex justify-between font-medium">
                          <span>{item.quantity}x {item.name}</span>
                          <span className="font-mono text-slate-600 dark:text-slate-300">${(item.price * item.quantity).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-300">
                      <span>Atendido por: <strong className="font-bold">{getWaiterName(order.waiterId)}</strong></span>
                      <span className="font-mono font-black text-xs text-gray-900 dark:text-white">
                        ${order.items.reduce((sum, i) => sum + (i.price * i.quantity), 0).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center text-slate-600 dark:text-slate-300 border border-dashed rounded-2xl border-slate-300 dark:border-white/15 text-xs">
                No hay pedidos por cobrar entregados.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Real-time paid orders history bottom banner */}
      <div className={cn(
        "p-6 rounded-3xl border shadow-sm space-y-4",
        isDark ? "bg-zinc-900 border-white/10" : "bg-white border-slate-200"
      )}>
        <h4 className="font-display font-black text-sm uppercase tracking-wider text-gray-900 dark:text-white flex items-center gap-2">
          <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400" />
          Historial de Pedidos Pagados (Hoy)
        </h4>

        {paidOrdersToday.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {paidOrdersToday.map(order => {
              const tbl = getTableName(order.tableId);
              const tableName = typeof tbl === 'string' ? tbl : tbl.name;
              const isTakeaway = typeof tbl === 'string' ? false : !!tbl.isTakeaway;
              const totalAmount = order.items.reduce((sum, i) => sum + (i.price * i.quantity), 0);
              const timeStr = new Date(order.updatedAt || order.createdAt).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });

              return (
                <div 
                  key={order.id}
                  className={cn(
                    "p-3 rounded-2xl border text-xs flex flex-col justify-between space-y-2",
                    isDark ? "bg-white/[0.03] border-white/10" : "bg-gray-50 border-gray-200"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900 dark:text-gray-100 truncate pr-1">
                      {tableName}
                    </span>
                    <span className="text-[10px] text-slate-600 dark:text-slate-300 font-mono">
                      {timeStr}
                    </span>
                  </div>

                  <div className="text-slate-600 dark:text-slate-300 text-[11px] truncate">
                    {order.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                  </div>

                  <div className="flex items-center justify-between border-t border-gray-200 dark:border-white/10 pt-1.5 mt-1">
                    <span className="text-[9px] text-orange-700 dark:text-orange-400 font-black uppercase tracking-wider">PAGADO</span>
                    <span className="font-bold font-mono text-gray-900 dark:text-white">${totalAmount.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-8 text-center text-slate-600 dark:text-slate-300 text-xs">
            Aún no se registran comandas pagadas en el turno de hoy.
          </div>
        )}
      </div>
    </div>
  );
}
