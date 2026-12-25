import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion } from 'motion/react';
import { Order, Table as TableType, Product, Tenant, StoreSettings, KitchenArea } from '../types';
import { Clock, CheckCircle, Filter, BellRing, Settings, LayoutGrid, LayoutPanelLeft, ListPlus, AlignJustify, Search, Layers } from 'lucide-react';
import { cn } from '../lib/utils';
import { useModalAccessibility } from '../hooks/useModalAccessibility';

interface KitchenViewProps {
  orders: Order[];
  tables: TableType[];
  isDark: boolean;
  onUpdateOrderStatus: (orderId: string, status: Order['status']) => void;
  currentTenant?: Tenant | null;
  onUpdateTenant?: (id: string, updates: Partial<Tenant>) => void;
  isAdmin?: boolean;
  storeSettings?: StoreSettings;
}

export function KitchenView({ orders, tables, isDark, onUpdateOrderStatus, currentTenant, onUpdateTenant, isAdmin, storeSettings }: KitchenViewProps) {
  const [now, setNow] = useState(Date.now());
  const [selectedArea, setSelectedArea] = useState<Product['routingArea'] | 'all'>('all');

  const kitchenAreas = useMemo(() => {
    return storeSettings?.kitchenAreas && storeSettings.kitchenAreas.length > 0
      ? storeSettings.kitchenAreas
      : [
          { id: 'general', name: 'General' },
          { id: 'kitchen', name: 'Cuerpo de Cocina' },
          { id: 'bar', name: 'Bar / Bebidas' },
          { id: 'sushi', name: 'Barra de Sushi' },
          { id: 'grill', name: 'Parrilla' },
          { id: 'caja', name: 'Caja' }
        ];
  }, [storeSettings?.kitchenAreas]);

  const prevPendingCount = useRef(orders.filter(o => o.status === 'pending').length);
  const [isAlerting, setIsAlerting] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  useModalAccessibility(isConfigOpen, () => setIsConfigOpen(false));
  const [tempWarningMinutes, setTempWarningMinutes] = useState(15);
  const [viewMode, setViewMode] = useState<'normal' | 'compact' | 'summary'>('normal');
  
  const warningMinutesLimit = currentTenant?.kdsWarningMinutes || 15;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const currentPending = orders.filter(o => o.status === 'pending');
    let alertTimer: ReturnType<typeof setTimeout> | undefined;
    
    if (currentPending.length > prevPendingCount.current) {
      const hasNew = currentPending.some(o => (Date.now() - new Date(o.createdAt).getTime()) < 15000);
      if (hasNew) {
        setIsAlerting(true);
        // Local Web Audio chime (100% offline-ready, no external MP3 dependency)
        try {
          const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            const nowSec = ctx.currentTime;
            [880, 1174.66].forEach((freq, i) => {
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(freq, nowSec + i * 0.12);
              gain.gain.setValueAtTime(0.18, nowSec + i * 0.12);
              gain.gain.exponentialRampToValueAtTime(0.001, nowSec + i * 0.12 + 0.25);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start(nowSec + i * 0.12);
              osc.stop(nowSec + i * 0.12 + 0.26);
            });
            setTimeout(() => ctx.close().catch(() => {}), 700);
          }
        } catch (e) {
          console.warn('KDS chime error:', e);
        }
        
        alertTimer = setTimeout(() => setIsAlerting(false), 4000);
      }
    }
    prevPendingCount.current = currentPending.length;
    return () => {
      if (alertTimer) clearTimeout(alertTimer);
    };
  }, [orders]);

  const activeOrdersRaw = useMemo(() => {
    if (!orders || orders.length === 0) return [];
    return orders
      .filter(o => o.status === 'pending' || o.status === 'preparing')
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [orders]);

  const activeOrders = useMemo(() => {
    return activeOrdersRaw.map(order => {
      if (selectedArea === 'all') return order;
      const matchingItems = order.items.filter(i => (i.routingArea || 'general') === selectedArea || i.routingArea2 === selectedArea);
      if (matchingItems.length === 0) return null;
      return { ...order, items: matchingItems };
    }).filter(Boolean) as Order[];
  }, [activeOrdersRaw, selectedArea]);

  const groupedItems = useMemo(() => {
    const map = new Map<string, {
      quantity: number;
      name: string;
      modifiers: string[];
      notes: string[];
      oldestTime: string;
    }>();

    activeOrders.forEach(order => {
      order.items.forEach(item => {
        const modKey = (item.modifiers || []).map(m => m.optionName).sort().join('|');
        const key = `${item.productId}-${modKey}`;
        
        const existing = map.get(key);
        if (existing) {
          existing.quantity += item.quantity;
          if (item.notes && !existing.notes.includes(item.notes)) existing.notes.push(item.notes);
          if (new Date(order.createdAt).getTime() < new Date(existing.oldestTime).getTime()) {
             existing.oldestTime = order.createdAt;
          }
        } else {
          map.set(key, {
            quantity: item.quantity,
            name: item.name,
            modifiers: (item.modifiers || []).map(m => m.optionName),
            notes: item.notes ? [item.notes] : [],
            oldestTime: order.createdAt
          });
        }
      });
    });

    return Array.from(map.values()).sort((a,b) => b.quantity - a.quantity);
  }, [activeOrders]);

  const tablesById = useMemo(() => new Map(tables.map(t => [t.id, t])), [tables]);
  const getTableName = (id: string) => tablesById.get(id)?.name || 'Mesa ?';

  const formatElapsed = (isoStr: string) => {
    const min = Math.floor((now - new Date(isoStr).getTime()) / 60000);
    return `${min} min`;
  };

  return (
    <div className={cn(
      "animate-in fade-in flex flex-col h-full p-6 transition-colors duration-500",
      isAlerting 
        ? "bg-red-500/20" 
        : isDark ? "bg-black text-white" : "bg-[#f8f9fa] text-gray-900"
    )}>
      <div className="flex flex-col xl:flex-row justify-between items-center mb-8 gap-4">
        <h2 className={cn("font-display font-black text-2xl uppercase tracking-widest flex items-center gap-3", isDark ? "text-brand-gold" : "text-gray-900")}>
          {isAlerting ? <BellRing className={cn(isDark ? "text-brand-gold" : "text-brand-blue-dark")} aria-hidden="true" /> : <CheckCircle aria-hidden="true" />} 
          Monitor de Preparación
        </h2>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className={cn("flex items-center p-1 rounded-xl shadow-sm border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
            {(
              [
                { id: 'normal', label: 'Normal', icon: LayoutGrid, summary: false },
                { id: 'compact', label: 'Compacta', icon: AlignJustify, summary: false },
                { id: 'summary', label: 'Resumen', icon: Layers, summary: true },
              ] as const
            ).map(mode => {
              const Icon = mode.icon;
              const isActive = viewMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setViewMode(mode.id)}
                  className={cn(
                    "relative px-4 py-2 text-sm font-bold rounded-lg flex items-center gap-2 transition-colors cursor-pointer",
                    isActive
                      ? (mode.summary ? (isDark ? "text-on-accent" : "text-white") : (isDark ? "text-white" : "text-brand-blue-dark"))
                      : (isDark ? "text-slate-300 hover:text-white hover:bg-white/10" : "text-slate-700 hover:text-slate-950 hover:bg-slate-100")
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="kitchen-active-view"
                      aria-hidden="true"
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      className={cn(
                        "absolute inset-0 rounded-lg shadow-sm",
                        mode.summary
                          ? (isDark ? "bg-brand-gold" : "bg-brand-blue-dark shadow-md")
                          : (isDark ? "bg-white/15" : "bg-gray-100")
                      )}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2">
                    <Icon size={16} /> {mode.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className={cn("h-8 w-px mx-1", isDark ? "bg-white/10" : "bg-gray-300")} />

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setTempWarningMinutes(warningMinutesLimit);
                setIsConfigOpen(true);
              }}
              aria-label="Configuración de KDS"
              className={cn("min-h-[44px] min-w-[44px] p-2 rounded-xl flex-shrink-0 border transition-colors flex items-center justify-center hover:bg-brand-gold/10 hover:text-brand-gold hover:border-brand-gold cursor-pointer", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}
              title="Configuración de KDS"
            >
              <Settings size={18} />
            </button>
          )}
          <div className="relative flex items-center">
            <Filter size={18} className={cn("absolute left-3 pointer-events-none", isDark ? "text-slate-300" : "text-slate-600")} aria-hidden="true" />
            <select 
              aria-label="Filtrar comandas por área de preparación"
              value={selectedArea || 'all'} 
              onChange={(e) => setSelectedArea(e.target.value as Product['routingArea'] | 'all')}
              className={cn("pl-10 pr-4 py-2 min-h-[44px] rounded-xl border appearance-none focus:outline-none focus:ring-2 font-bold focus:ring-brand-gold/50 cursor-pointer", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}
            >
              <option value="all">Todas las Áreas</option>
              {kitchenAreas.map(ka => (
                <option key={ka.id} value={ka.id}>{ka.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
      
      <motion.div
        key={`${viewMode}-${selectedArea || 'all'}`}
        initial={{ opacity: 0, y: 12, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1, transitionEnd: { transform: 'none' } }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className={cn(
          "flex-1 overflow-y-auto custom-scrollbar pr-2 pb-6 grid gap-6 items-start",
          viewMode === 'summary' 
            ? "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
            : (viewMode === 'compact' ? "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6" : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4")
        )}
      >
        {viewMode === 'summary' ? (
          groupedItems.map((group, idx) => {
            const minElapsed = Math.floor((now - new Date(group.oldestTime).getTime()) / 60000);
            const isOverdue = minElapsed >= warningMinutesLimit;
            return (
              <div key={idx} className={cn(
                "rounded-2xl p-5 shadow-xl border flex flex-col items-center justify-center text-center gap-2",
                isDark 
                   ? (isOverdue ? "bg-red-950/40 border-red-500" : "bg-zinc-900 border-white/10") 
                   : (isOverdue ? "bg-red-50 border-red-500 shadow-red-500/10" : "bg-white border-gray-200")
              )}>
                <div className={cn("text-5xl font-black mb-2", isOverdue ? "text-red-500 animate-pulse" : isDark ? "text-brand-gold" : "text-gray-900")}>
                  x{group.quantity}
                </div>
                <h3 className={cn("font-bold text-lg uppercase leading-tight", isDark ? "text-white" : "text-gray-900")}>{group.name}</h3>
                
                {group.modifiers && group.modifiers.length > 0 && (
                  <div className="text-sm font-bold text-brand-gold mt-1 space-y-0.5 uppercase leading-tight">
                    {group.modifiers.map((m, mIdx) => (
                      <div key={mIdx}>+ {m}</div>
                    ))}
                  </div>
                )}
                {group.notes && group.notes.length > 0 && (
                  <div className="text-xs italic text-red-500 mt-2 uppercase flex flex-col gap-1">
                    {group.notes.map((note, nIdx) => (
                      <div key={nIdx}>** {note} **</div>
                    ))}
                  </div>
                )}
                <div className={cn("mt-3 text-sm font-bold flex items-center justify-center gap-1 border-t pt-2 w-full", isDark ? "text-slate-300 border-white/10" : "text-slate-600 border-gray-200")}>
                  <Clock size={14} /> Pedido más antiguo: {formatElapsed(group.oldestTime)}
                </div>
              </div>
            );
          })
        ) : (
          activeOrders.map(order => {
            const minElapsed = Math.floor((now - new Date(order.createdAt).getTime()) / 60000);
            const isOverdue = minElapsed >= warningMinutesLimit;
            const isCompact = viewMode === 'compact';
            return (
              <div key={order.id} className={cn(
                "rounded-2xl shadow-xl border-t-8 flex flex-col gap-3",
                isCompact ? "p-3" : "p-5 gap-4",
                isDark 
                   ? (isOverdue ? "bg-red-950/40 border-t-red-500" : "bg-zinc-900 border-t-brand-gold") 
                   : (isOverdue ? "bg-red-50 border-t-red-500 shadow-red-500/10" : "bg-white border-t-brand-blue")
              )}>
                <div className={cn("flex justify-between items-start border-b dark:border-white/10", isCompact ? "pb-2" : "pb-3")}>
                  <div>
                    <h3 className={cn("font-black leading-tight", isCompact ? "text-base" : "text-xl", isDark ? "text-white" : "text-gray-900")}>
                      MESA: {getTableName(order.tableId)}
                    </h3>
                    <p className={cn("font-bold text-xs mt-0.5", isCompact ? "text-[10px]" : "text-sm", isDark ? "text-slate-300" : "text-slate-600")}>
                      PEDIDO: #{order.orderNumber || String(order.id).slice(-4).toUpperCase()}
                    </p>
                  </div>
                  <div className={cn(
                    "flex items-center gap-1 font-bold font-mono", 
                    isCompact ? "text-sm" : "text-xl",
                    isOverdue ? "text-red-500 animate-pulse" : (order.status === 'preparing' ? "text-red-500" : "text-brand-gold")
                  )}>
                     <Clock size={isCompact ? 14 : 18} /> {formatElapsed(order.createdAt)}
                  </div>
                </div>
                
                <div className={cn("flex-1 space-y-2 font-mono overflow-y-auto max-h-[400px] font-bold", isCompact ? "text-xs space-y-1" : "text-sm space-y-3")}>
                  {order.items.map((item, idx) => (
                    <div key={idx} className={cn("flex gap-2 border-b border-dashed dark:border-white/10", isCompact ? "pb-1" : "pb-2")}>
                      <span className={cn("px-2 py-0.5 rounded-lg bg-black/5 dark:bg-white/10 h-fit", isCompact ? "text-sm" : "text-xl px-2.5")}>
                        {item.quantity}
                      </span>
                      <div className="pt-0.5">
                        <p className={cn("leading-tight uppercase relative", isCompact ? "text-sm font-bold" : "text-[17px]", isDark ? "text-white" : "text-gray-900")}>{item.name}</p>
                        {item.modifiers && item.modifiers.length > 0 && (
                          <div className={cn("font-bold text-brand-gold mt-1 space-y-0.5 uppercase leading-tight", isCompact ? "text-[10px]" : "text-sm")}>
                            {item.modifiers.map((m, mIdx) => (
                              <div key={mIdx}>+ {m.optionName}</div>
                            ))}
                          </div>
                        )}
                        {item.notes && <p className={cn("italic text-red-500 mt-1 uppercase leading-tight", isCompact ? "text-[10px]" : "text-sm")}>** {item.notes} **</p>}
                      </div>
                    </div>
                  ))}
                </div>

                <div className={cn(isCompact ? "pt-1" : "pt-2")}>
                  {order.status === 'pending' ? (
                    <button 
                      onClick={() => onUpdateOrderStatus(order.id, 'preparing')}
                      className={cn(
                        "w-full flex items-center justify-center gap-2 bg-brand-gold text-brand-blue-dark font-bold rounded-xl uppercase tracking-wider shadow-lg active:scale-95 transition-all",
                        isCompact ? "py-2 text-xs" : "py-3 text-sm"
                      )}
                    >
                      <Clock size={isCompact ? 14 : 18} /> En Preparación
                    </button>
                  ) : (
                    <button 
                      onClick={() => onUpdateOrderStatus(order.id, 'delivered')}
                      className={cn(
                        "w-full flex items-center justify-center gap-2 bg-emerald-500 text-white font-bold rounded-xl uppercase tracking-wider shadow-lg active:scale-95 transition-all",
                        isCompact ? "py-2 text-xs" : "py-3 text-sm"
                      )}
                    >
                      <CheckCircle size={isCompact ? 14 : 18} /> Marcar Listo
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
        
        {((viewMode !== 'summary' && activeOrders.length === 0) || (viewMode === 'summary' && groupedItems.length === 0)) && (
          <div className={cn("col-span-full py-20 flex flex-col items-center justify-center", isDark ? "text-slate-300" : "text-slate-600")}>
             <CheckCircle size={64} className="mb-4 opacity-60" />
             <p className="text-2xl font-black uppercase tracking-widest text-center">No hay comandas activas</p>
          </div>
        )}
      </motion.div>

      {isConfigOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div aria-hidden="true" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsConfigOpen(false)} />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="kds-config-modal-title"
            className={cn(
              "relative w-full max-w-sm rounded-3xl p-6 shadow-2xl z-10",
              isDark ? "bg-zinc-900 border border-white/10 text-white" : "bg-white border text-gray-900"
            )}
          >
            <h3 id="kds-config-modal-title" className="font-display font-black text-xl mb-4">Configuración KDS</h3>
            <div className="mb-6">
              <label htmlFor="kds-warning-minutes" className={cn("block text-sm font-bold mb-2 uppercase tracking-wider", isDark ? "text-slate-300" : "text-slate-600")}>Minutos para alerta de espera</label>
              <input 
                id="kds-warning-minutes"
                type="number" 
                inputMode="numeric"
                value={tempWarningMinutes} 
                onChange={(e) => setTempWarningMinutes(Number(e.target.value))} 
                min={1} 
                max={120} 
                className={cn("w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-brand-gold font-bold text-lg text-center", isDark ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")}
              />
              <p className={cn("text-xs mt-2 text-center text-balance", isDark ? "text-slate-300" : "text-slate-600")}>
                Las órdenes con más de estos minutos se marcarán en <span className="text-red-600 dark:text-red-400 font-bold">ROJO</span>.
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setIsConfigOpen(false)}
                className={cn("px-4 py-2 font-bold uppercase text-sm rounded-lg transition-colors", isDark ? "text-slate-300 hover:bg-white/10" : "text-slate-600 hover:bg-gray-100")}
              >
                Cancelar
              </button>
              <button 
                onClick={() => {
                  if (currentTenant?.id && onUpdateTenant) {
                    onUpdateTenant(currentTenant.id, { kdsWarningMinutes: tempWarningMinutes });
                  }
                  setIsConfigOpen(false);
                }}
                className="px-4 py-2 font-bold uppercase text-sm bg-brand-gold text-brand-blue-dark rounded-lg hover:opacity-90"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
