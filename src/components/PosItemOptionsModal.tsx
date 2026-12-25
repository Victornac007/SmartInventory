import React, { useEffect, useMemo, useState } from 'react';
import { X, Plus, Minus, Check, MessageSquare, AlertCircle, Scale } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { OrderItemModifier, Product } from '../types';
import { QUICK_ORDER_NOTES, isWeightProduct, roundWeightKg, formatSaleQuantity } from '../lib/posCartHelpers';
import { cn } from '../lib/utils';
import { useModalAccessibility } from '../hooks/useModalAccessibility';
import { useGenieMotion } from '../lib/genieMotion';

export interface PosItemOptionsModalProps {
  isOpen: boolean;
  isDark: boolean;
  product: Product | null;
  mode: 'add' | 'edit';
  initialQuantity?: number;
  initialModifiers?: OrderItemModifier[];
  initialNotes?: string;
  onClose: () => void;
  onConfirm: (payload: {
    quantity: number;
    modifiers: OrderItemModifier[];
    notes: string;
  }) => void;
}

export function PosItemOptionsModal({
  isOpen,
  isDark,
  product,
  mode,
  initialQuantity = 1,
  initialModifiers = [],
  initialNotes = '',
  onClose,
  onConfirm,
}: PosItemOptionsModalProps) {
  const [quantity, setQuantity] = useState(initialQuantity);
  const [weightUnit, setWeightUnit] = useState<'g' | 'kg'>('g');
  const [weightInput, setWeightInput] = useState('');
  const [selectedMods, setSelectedMods] = useState<OrderItemModifier[]>(initialModifiers);
  const [notes, setNotes] = useState(initialNotes);
  const [validationError, setValidationError] = useState('');
  const byWeight = isWeightProduct(product);
  useModalAccessibility(isOpen, onClose);
  const genie = useGenieMotion(isOpen);

  useEffect(() => {
    if (isOpen && product) {
      const productByWeight = isWeightProduct(product);
      if (productByWeight) {
        const initKg = mode === 'edit' && initialQuantity > 0 ? roundWeightKg(initialQuantity) : 0.25;
        setQuantity(initKg);
        if (initKg < 1) {
          setWeightUnit('g');
          setWeightInput(String(Math.round(initKg * 1000)));
        } else {
          setWeightUnit('kg');
          setWeightInput(String(initKg));
        }
      } else {
        setQuantity(initialQuantity);
        setWeightInput('');
      }
      setSelectedMods(initialModifiers || []);
      setNotes(initialNotes || '');
      setValidationError('');
    }
  }, [isOpen, product, mode, initialQuantity, initialModifiers, initialNotes]);

  const applyWeightValue = (raw: string, unit: 'g' | 'kg') => {
    setWeightInput(raw);
    setValidationError('');
    const normalized = raw.replace(',', '.');
    const num = parseFloat(normalized);
    if (!Number.isFinite(num) || num <= 0) {
      setQuantity(0);
      return;
    }
    const kg = unit === 'g' ? num / 1000 : num;
    setQuantity(roundWeightKg(kg));
  };

  const switchWeightUnit = (nextUnit: 'g' | 'kg') => {
    if (nextUnit === weightUnit) return;
    setWeightUnit(nextUnit);
    if (quantity > 0) {
      setWeightInput(nextUnit === 'g' ? String(Math.round(quantity * 1000)) : String(roundWeightKg(quantity)));
    } else {
      setWeightInput('');
    }
  };

  const groups = useMemo(
    () => (product?.modifierGroups || []).filter(g => g.options && g.options.length > 0),
    [product]
  );

  const decimals = typeof window !== 'undefined' ? ((window as any).appCurrencyDecimals ?? 0) : 0;
  const fmt = (n: number) =>
    n.toLocaleString('es-CL', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  const isOptionSelected = (groupName: string, optionName: string) =>
    selectedMods.some(m => m.groupName === groupName && m.optionName === optionName);

  const toggleOption = (groupName: string, optionName: string, priceModifier: number, allowMultiple: boolean) => {
    setValidationError('');
    setSelectedMods(prev => {
      const exists = prev.some(m => m.groupName === groupName && m.optionName === optionName);
      if (allowMultiple) {
        return exists
          ? prev.filter(m => !(m.groupName === groupName && m.optionName === optionName))
          : [...prev, { groupName, optionName, priceModifier }];
      }
      const withoutGroup = prev.filter(m => m.groupName !== groupName);
      return exists ? withoutGroup : [...withoutGroup, { groupName, optionName, priceModifier }];
    });
  };

  const toggleQuickNote = (chip: string) => {
    setNotes(prev => {
      const parts = prev
        .split(',')
        .map(p => p.trim())
        .filter(Boolean);
      const exists = parts.some(p => p.toLowerCase() === chip.toLowerCase());
      if (exists) {
        return parts.filter(p => p.toLowerCase() !== chip.toLowerCase()).join(', ');
      }
      return parts.length > 0 ? `${parts.join(', ')}, ${chip}` : chip;
    });
  };

  const unitPrice = useMemo(() => {
    if (!product) return 0;
    const modsTotal = selectedMods.reduce((sum, m) => sum + (m.priceModifier || 0), 0);
    return (product.price || 0) + modsTotal;
  }, [product, selectedMods]);

  const missingRequiredGroup = useMemo(() => {
    return groups.find(g => g.isRequired && !selectedMods.some(m => m.groupName === g.name));
  }, [groups, selectedMods]);

  const handleConfirm = () => {
    if (!product) return;
    if (missingRequiredGroup) {
      setValidationError(`Selecciona al menos una opción en "${missingRequiredGroup.name}".`);
      return;
    }
    if (byWeight) {
      const kg = roundWeightKg(quantity);
      if (kg <= 0) {
        setValidationError('Ingresa un peso mayor a 0.');
        return;
      }
      onConfirm({
        quantity: kg,
        modifiers: selectedMods,
        notes: notes.trim(),
      });
      return;
    }
    onConfirm({
      quantity: Math.max(1, quantity),
      modifiers: selectedMods,
      notes: notes.trim(),
    });
  };

  return (
    <AnimatePresence>
      {isOpen && product && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pos-item-options-title"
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
              'relative w-full max-w-lg max-h-[90vh] rounded-3xl shadow-2xl border flex flex-col overflow-hidden',
              isDark ? 'bg-brand-blue border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
            )}
          >
            {/* Header */}
            <div className={cn('shrink-0 px-5 py-4 border-b flex items-start justify-between gap-3', isDark ? 'border-white/10 bg-brand-blue-dark/40' : 'border-slate-100 bg-slate-50')}>
              <div className="min-w-0">
                <p className={cn('text-[11px] font-bold uppercase tracking-wider mb-0.5', isDark ? 'text-brand-gold' : 'text-amber-700')}>
                  {byWeight
                    ? (mode === 'edit' ? 'Editar peso en boleta' : 'Ingresar peso o gramos')
                    : (mode === 'edit' ? 'Editar producto en boleta' : 'Elegir variantes y nota')}
                </p>
                <h3 id="pos-item-options-title" className="font-display font-bold text-lg leading-tight break-words">{product.name}</h3>
                <p className={cn('text-xs font-mono tabular-nums mt-0.5', isDark ? 'text-slate-300' : 'text-slate-600')}>
                  {byWeight ? `Precio por kg: $${fmt(product.price || 0)}/kg` : `Base: $${fmt(product.price || 0)}`}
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

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-5 space-y-5">
              {byWeight && (
                <div className={cn('p-4 rounded-2xl border space-y-3', isDark ? 'bg-brand-gold/10 border-brand-gold/30' : 'bg-amber-50 border-amber-200')}>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="pos-weight-input" className="font-bold text-sm flex items-center gap-2">
                      <Scale size={16} className="text-brand-gold" aria-hidden="true" />
                      Peso a vender
                    </label>
                    <div className={cn('inline-flex p-0.5 rounded-xl border', isDark ? 'bg-black/30 border-white/15' : 'bg-white border-slate-200')}>
                      <button
                        type="button"
                        onClick={() => switchWeightUnit('g')}
                        className={cn(
                          'px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer',
                          weightUnit === 'g' ? 'bg-brand-gold text-brand-blue-dark' : (isDark ? 'text-slate-300' : 'text-slate-600')
                        )}
                      >
                        Gramos (g)
                      </button>
                      <button
                        type="button"
                        onClick={() => switchWeightUnit('kg')}
                        className={cn(
                          'px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer',
                          weightUnit === 'kg' ? 'bg-brand-gold text-brand-blue-dark' : (isDark ? 'text-slate-300' : 'text-slate-600')
                        )}
                      >
                        Kilos (kg)
                      </button>
                    </div>
                  </div>
                  <div className="relative">
                    <input
                      id="pos-weight-input"
                      type="text"
                      inputMode="decimal"
                      autoFocus
                      value={weightInput}
                      onChange={e => applyWeightValue(e.target.value, weightUnit)}
                      placeholder={weightUnit === 'g' ? 'Ej: 250' : 'Ej: 1.5'}
                      className={cn(
                        'w-full px-4 py-3 pr-14 rounded-xl border text-2xl font-mono font-black tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-gold/60',
                        isDark ? 'bg-black/30 border-white/20 text-white' : 'bg-white border-slate-300 text-slate-900'
                      )}
                    />
                    <span className={cn('absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold uppercase pointer-events-none', isDark ? 'text-slate-300' : 'text-slate-600')}>
                      {weightUnit}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: '100 g', kg: 0.1 },
                      { label: '250 g', kg: 0.25 },
                      { label: '500 g', kg: 0.5 },
                      { label: '750 g', kg: 0.75 },
                      { label: '1 kg', kg: 1 },
                      { label: '2 kg', kg: 2 },
                    ].map(preset => {
                      const active = Math.abs(quantity - preset.kg) < 0.0005;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setQuantity(preset.kg);
                            setValidationError('');
                            if (preset.kg < 1) {
                              setWeightUnit('g');
                              setWeightInput(String(Math.round(preset.kg * 1000)));
                            } else {
                              setWeightUnit('kg');
                              setWeightInput(String(preset.kg));
                            }
                          }}
                          className={cn(
                            'px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer min-h-[36px]',
                            active
                              ? 'bg-brand-gold text-brand-blue-dark border-brand-gold'
                              : isDark
                                ? 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
                                : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                          )}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {groups.map(group => {
                const satisfied = selectedMods.some(m => m.groupName === group.name);
                return (
                  <div key={group.id || group.name} className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-sm">{group.name}</h4>
                      <span
                        className={cn(
                          'text-[11px] font-bold uppercase px-2 py-0.5 rounded-full',
                          group.isRequired
                            ? satisfied
                              ? isDark
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-emerald-100 text-emerald-800'
                              : isDark
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-rose-100 text-rose-700'
                            : isDark
                              ? 'bg-white/10 text-slate-300'
                              : 'bg-slate-100 text-slate-600'
                        )}
                      >
                        {group.isRequired ? (satisfied ? 'Listo' : 'Obligatorio') : group.allowMultiple ? 'Múltiple' : 'Opcional'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {group.options.map(opt => {
                        const selected = isOptionSelected(group.name, opt.name);
                        const modPrice = opt.priceModifier || 0;
                        return (
                          <button
                            key={opt.name}
                            type="button"
                            onClick={() => toggleOption(group.name, opt.name, modPrice, group.allowMultiple)}
                            className={cn(
                              'flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer active:scale-[0.98]',
                              selected
                                ? 'border-brand-gold bg-brand-gold/15 ring-1 ring-brand-gold/60'
                                : isDark
                                  ? 'border-white/10 bg-white/[0.04] hover:border-white/25'
                                  : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                            )}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={cn(
                                  'w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-colors',
                                  !group.allowMultiple && 'rounded-full',
                                  selected
                                    ? 'bg-brand-gold border-brand-gold text-brand-blue-dark'
                                    : isDark
                                      ? 'border-white/25'
                                      : 'border-slate-300'
                                )}
                              >
                                {selected && <Check size={12} strokeWidth={3} />}
                              </span>
                              <span className="text-sm font-semibold truncate">{opt.name}</span>
                            </div>
                            {modPrice !== 0 && (
                              <span className={cn('text-xs font-mono tabular-nums font-bold shrink-0', isDark ? 'text-brand-gold' : 'text-amber-700')}>
                                {modPrice > 0 ? `+$${fmt(modPrice)}` : `-$${fmt(Math.abs(modPrice))}`}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Comment / Notes */}
              <div className="space-y-2.5">
                <label className="font-bold text-sm flex items-center gap-2">
                  <MessageSquare size={15} className="text-brand-gold" />
                  Comentario para preparación
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_ORDER_NOTES.map(chip => {
                    const active = notes
                      .split(',')
                      .map(p => p.trim().toLowerCase())
                      .includes(chip.toLowerCase());
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => toggleQuickNote(chip)}
                        className={cn(
                          'px-2.5 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer',
                          active
                            ? 'bg-brand-gold text-brand-blue-dark border-brand-gold'
                            : isDark
                              ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                              : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
                        )}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Ej: Sin cebolla, salsa aparte, servir bien caliente..."
                  className={cn(
                    'w-full px-3.5 py-2.5 rounded-xl border text-sm resize-none outline-none focus:ring-2 focus:ring-brand-gold/50',
                    isDark ? 'bg-black/25 border-white/15 text-white placeholder:text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
                  )}
                />
              </div>

              {validationError && (
                <div className={cn('flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold border', isDark ? 'bg-rose-500/15 border-rose-400/30 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-700')}>
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}
            </div>

            {/* Pinned Footer */}
            <div className={cn('shrink-0 px-5 py-4 border-t flex items-center gap-3', isDark ? 'border-white/10 bg-brand-blue-dark/50' : 'border-slate-200 bg-white')}>
              {byWeight ? (
                <div className={cn('px-3 py-2 rounded-xl border shrink-0 text-center min-w-[78px]', isDark ? 'bg-white/5 border-white/10' : 'bg-slate-100 border-slate-200')}>
                  <p className={cn('text-[11px] uppercase font-bold leading-none mb-0.5', isDark ? 'text-slate-300' : 'text-slate-600')}>Peso</p>
                  <p className="font-mono font-black text-sm tabular-nums leading-tight">{quantity > 0 ? formatSaleQuantity(quantity, true) : '—'}</p>
                </div>
              ) : (
                <div className={cn('flex items-center rounded-xl border p-1 shrink-0', isDark ? 'bg-white/5 border-white/10' : 'bg-slate-100 border-slate-200')}>
                  <button
                    type="button"
                    aria-label="Reducir cantidad"
                    onClick={() => setQuantity(q => Math.max(1, q - 1))}
                    className={cn('w-9 h-9 rounded-lg flex items-center justify-center font-bold cursor-pointer', isDark ? 'hover:bg-white/10' : 'hover:bg-white')}
                  >
                    <Minus size={16} />
                  </button>
                  <span className="w-9 text-center font-bold font-mono tabular-nums text-sm">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Aumentar cantidad"
                    onClick={() => setQuantity(q => q + 1)}
                    className={cn('w-9 h-9 rounded-lg flex items-center justify-center font-bold cursor-pointer', isDark ? 'hover:bg-white/10' : 'hover:bg-white')}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={handleConfirm}
                className="flex-1 py-3 px-4 rounded-xl bg-brand-gold text-brand-blue-dark font-bold text-sm shadow-lg hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer flex items-center justify-between gap-2 min-h-[44px]"
              >
                <span>{mode === 'edit' ? 'Guardar cambios' : 'Agregar a boleta'}</span>
                <span className="font-mono tabular-nums font-black">${fmt(Math.round(unitPrice * quantity))}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
