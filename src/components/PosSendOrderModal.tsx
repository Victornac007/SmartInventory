import React, { useEffect, useState } from 'react';
import { X, Send, Utensils, ShoppingBag, Truck, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { OrderItem, TakeawayServiceMode } from '../types';
import { cn } from '../lib/utils';
import { useModalAccessibility } from '../hooks/useModalAccessibility';

export interface PosSendOrderModalProps {
  isOpen: boolean;
  isDark: boolean;
  defaultLabel: string;
  isUpdatingExisting: boolean;
  existingOrderNumber?: number;
  initialMode?: TakeawayServiceMode;
  initialScheduledTime?: string;
  initialDeliveryAddress?: string;
  initialContactPhone?: string;
  itemsToSend: OrderItem[];
  totalCartAmount: number;
  getAreaLabel?: (area: string) => string;
  onClose: () => void;
  onConfirm: (payload: {
    label: string;
    serviceMode: TakeawayServiceMode;
    scheduledTime?: string;
    deliveryAddress?: string;
    contactPhone?: string;
    forceReprintAll?: boolean;
  }) => void;
}

export function PosSendOrderModal({
  isOpen,
  isDark,
  defaultLabel,
  isUpdatingExisting,
  existingOrderNumber,
  initialMode = 'counter',
  initialScheduledTime = '',
  initialDeliveryAddress = '',
  initialContactPhone = '',
  itemsToSend,
  totalCartAmount,
  getAreaLabel,
  onClose,
  onConfirm,
}: PosSendOrderModalProps) {
  useModalAccessibility(isOpen, onClose);
  const [label, setLabel] = useState(defaultLabel);
  const [serviceMode, setServiceMode] = useState<TakeawayServiceMode>(initialMode);
  const [scheduledTime, setScheduledTime] = useState(initialScheduledTime);
  const [deliveryAddress, setDeliveryAddress] = useState(initialDeliveryAddress);
  const [contactPhone, setContactPhone] = useState(initialContactPhone);
  const [forceReprintAll, setForceReprintAll] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLabel(defaultLabel);
      setServiceMode(initialMode);
      setScheduledTime(initialScheduledTime);
      setDeliveryAddress(initialDeliveryAddress);
      setContactPhone(initialContactPhone);
      setForceReprintAll(false);
    }
  }, [isOpen, defaultLabel, initialMode, initialScheduledTime, initialDeliveryAddress, initialContactPhone]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const decimals = typeof window !== 'undefined' ? ((window as any).appCurrencyDecimals ?? 0) : 0;
  const fmt = (n: number) =>
    n.toLocaleString('es-CL', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalLabel = label.trim() || defaultLabel;
    onConfirm({
      label: finalLabel,
      serviceMode,
      scheduledTime: scheduledTime.trim() || undefined,
      deliveryAddress: serviceMode === 'delivery' && deliveryAddress.trim() ? deliveryAddress.trim() : undefined,
      contactPhone: contactPhone.trim() || undefined,
      forceReprintAll,
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pos-send-order-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden="true"
            className="absolute inset-0 bg-brand-blue-dark/80 backdrop-blur-sm"
          />
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.15 }}
            className={cn(
              'relative w-full max-w-md max-h-[90vh] rounded-3xl shadow-2xl border flex flex-col overflow-hidden',
              isDark ? 'bg-brand-blue border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
            )}
          >
            {/* Header */}
            <div className={cn('shrink-0 px-5 py-4 border-b flex items-center justify-between gap-3', isDark ? 'border-white/10 bg-brand-blue-dark/40' : 'border-slate-100 bg-slate-50')}>
              <div className="min-w-0">
                <h3 id="pos-send-order-title" className="font-display font-bold text-lg leading-tight flex items-center gap-2">
                  <Send size={18} className="text-brand-gold" />
                  {isUpdatingExisting
                    ? `Enviar cambios #${existingOrderNumber || ''}`
                    : 'Enviar a preparación'}
                </h3>
                <p className={cn('text-xs mt-0.5', isDark ? 'text-slate-300' : 'text-slate-600')}>
                  {isUpdatingExisting
                    ? 'Se despacha solo lo nuevo a cada área sin cobrar aún.'
                    : 'Quedará abierto en "Por cobrar" y se despachará a cada área.'}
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

            {/* Body */}
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-5 space-y-4">
              <div>
                <label className={cn('block text-xs font-bold mb-1.5', isDark ? 'text-slate-300' : 'text-slate-600')}>
                  Nombre / referencia del pedido
                </label>
                <input
                  type="text"
                  autoFocus
                  onFocus={e => e.target.select()}
                  value={label}
                  onChange={e => setLabel(e.target.value)}
                  placeholder="Ej: Juan, Mesa 4, Auto rojo..."
                  className={cn(
                    'w-full px-3.5 py-2.5 rounded-xl border text-sm font-semibold outline-none focus:ring-2 focus:ring-brand-gold/50',
                    isDark ? 'bg-black/25 border-white/15 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  )}
                />
              </div>

              <div>
                <label className={cn('block text-xs font-bold mb-1.5', isDark ? 'text-slate-300' : 'text-slate-600')}>
                  Modalidad
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: 'counter', label: 'Local', icon: Utensils },
                    { id: 'pickup', label: 'Retiro', icon: ShoppingBag },
                    { id: 'delivery', label: 'Delivery', icon: Truck },
                  ] as Array<{ id: TakeawayServiceMode; label: string; icon: React.ElementType }>).map(opt => {
                    const Icon = opt.icon;
                    const active = serviceMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setServiceMode(opt.id)}
                        className={cn(
                          'flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer',
                          active
                            ? 'bg-brand-gold text-brand-blue-dark border-brand-gold shadow-sm'
                            : isDark
                              ? 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        )}
                      >
                        <Icon size={16} />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {(serviceMode === 'pickup' || serviceMode === 'delivery') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={cn('block text-xs font-bold mb-1 flex items-center gap-1', isDark ? 'text-slate-300' : 'text-slate-600')}>
                      <Clock size={12} /> Hora entrega (opcional)
                    </label>
                    <input
                      type="time"
                      value={scheduledTime}
                      onChange={e => setScheduledTime(e.target.value)}
                      className={cn(
                        'w-full px-3 py-2 rounded-xl border text-sm outline-none',
                        isDark ? 'bg-black/25 border-white/15 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      )}
                    />
                  </div>
                  <div>
                    <label className={cn('block text-xs font-bold mb-1', isDark ? 'text-slate-300' : 'text-slate-600')}>
                      Teléfono (opcional)
                    </label>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={e => setContactPhone(e.target.value)}
                      placeholder="+56 9..."
                      className={cn(
                        'w-full px-3 py-2 rounded-xl border text-sm outline-none',
                        isDark ? 'bg-black/25 border-white/15 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      )}
                    />
                  </div>
                  {serviceMode === 'delivery' && (
                    <div className="sm:col-span-2">
                      <label className={cn('block text-xs font-bold mb-1', isDark ? 'text-slate-300' : 'text-slate-600')}>
                        Dirección de despacho (opcional)
                      </label>
                      <input
                        type="text"
                        value={deliveryAddress}
                        onChange={e => setDeliveryAddress(e.target.value)}
                        placeholder="Calle, número, depto / referencia..."
                        className={cn(
                          'w-full px-3 py-2 rounded-xl border text-sm outline-none',
                          isDark ? 'bg-black/25 border-white/15 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                        )}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Dispatch Summary */}
              <div className={cn('p-3.5 rounded-2xl border space-y-2', isDark ? 'bg-black/20 border-white/10' : 'bg-slate-50 border-slate-200')}>
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>
                    {forceReprintAll
                      ? 'Se reimprimirán todos los productos'
                      : itemsToSend.length > 0
                        ? `A despachar (${itemsToSend.reduce((s, i) => s + i.quantity, 0)} unid.)`
                        : 'No hay productos nuevos por enviar'}
                  </span>
                  <span className="font-mono tabular-nums text-brand-gold">${fmt(totalCartAmount)}</span>
                </div>
                {itemsToSend.length > 0 && !forceReprintAll && (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar pr-1">
                    {itemsToSend.map((it, idx) => (
                      <div key={idx} className="text-xs flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-bold">{it.quantity}x {it.name}</span>
                          {it.modifiers && it.modifiers.length > 0 && (
                            <span className={cn('block text-[11px]', isDark ? 'text-slate-300' : 'text-slate-600')}>
                              {it.modifiers.map(m => m.optionName).join(', ')}
                            </span>
                          )}
                          {it.notes && (
                            <span className={cn('block text-[11px] italic', isDark ? 'text-amber-300' : 'text-amber-700')}>
                              Nota: {it.notes}
                            </span>
                          )}
                        </div>
                        <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0', isDark ? 'bg-white/10 text-slate-200' : 'bg-white border border-slate-200 text-slate-600')}>
                          {getAreaLabel ? getAreaLabel(it.routingArea || 'general') : (it.routingArea || 'Cocina')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {isUpdatingExisting && (
                  <label className="flex items-center gap-2 pt-1.5 border-t border-white/10 text-[11px] font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={forceReprintAll}
                      onChange={e => setForceReprintAll(e.target.checked)}
                      className="accent-brand-gold w-3.5 h-3.5"
                    />
                    Reimprimir comanda completa en las áreas
                  </label>
                )}
              </div>
            </div>

            {/* Pinned Footer */}
            <div className={cn('shrink-0 px-5 py-4 border-t flex gap-2.5', isDark ? 'border-white/10 bg-brand-blue-dark/50' : 'border-slate-200 bg-white')}>
              <button
                type="button"
                onClick={onClose}
                className={cn(
                  'px-4 py-3 rounded-xl font-bold text-sm cursor-pointer transition-colors',
                  isDark ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                )}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 py-3 px-4 rounded-xl bg-brand-gold text-brand-blue-dark font-bold text-sm shadow-lg hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Send size={16} />
                {isUpdatingExisting ? (itemsToSend.length > 0 || forceReprintAll ? 'Guardar y despachar' : 'Guardar referencia') : 'Confirmar y enviar'}
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}
