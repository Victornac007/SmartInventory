import React, { useState, useMemo } from 'react';
import { Product, OrderItemModifier } from '../types';
import { X, Plus, Minus } from 'lucide-react';
import { cn } from '../lib/utils';
import { appToast } from './AppFeedbackProvider';
import { useModalAccessibility } from '../hooks/useModalAccessibility';

interface CustomizeItemModalProps {
  product: Product;
  isDark: boolean;
  onClose: () => void;
  onAdd: (quantity: number, notes: string, modifiers: OrderItemModifier[], finalPrice: number) => void;
}

export function CustomizeItemModal({ product, isDark, onClose, onAdd }: CustomizeItemModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  
  // Store selected modifiers by group id
  const [selectedModifiers, setSelectedModifiers] = useState<Record<string, string[]>>({});
  useModalAccessibility(true, onClose);

  const handleToggleModifier = (groupId: string, optionName: string, allowMultiple: boolean) => {
    setSelectedModifiers(prev => {
      const current = prev[groupId] || [];
      if (allowMultiple) {
        if (current.includes(optionName)) {
          return { ...prev, [groupId]: current.filter(o => o !== optionName) };
        } else {
          return { ...prev, [groupId]: [...current, optionName] };
        }
      } else {
        // Single selection
        return { ...prev, [groupId]: [optionName] };
      }
    });
  };

  const currentPrice = useMemo(() => {
    let price = product.price || 0;
    Object.entries(selectedModifiers).forEach(([groupId, optionNames]) => {
      const group = product.modifierGroups?.find(g => g.id === groupId);
      if (group) {
        optionNames.forEach(optName => {
          const opt = group.options.find(o => o.name === optName);
          if (opt && opt.priceModifier) {
            price += opt.priceModifier;
          }
        });
      }
    });
    return price > 0 ? price : 0;
  }, [product, selectedModifiers]);

  const isValid = useMemo(() => {
    if (!product.modifierGroups) return true;
    return product.modifierGroups.every(group => {
      if (group.isRequired) {
        const selected = selectedModifiers[group.id] || [];
        return selected.length > 0;
      }
      return true;
    });
  }, [product, selectedModifiers]);

  const handleAdd = () => {
    if (!isValid) {
      appToast('Por favor selecciona las opciones requeridas.', 'warning');
      return;
    }

    const compiledModifiers: OrderItemModifier[] = [];
    Object.entries(selectedModifiers).forEach(([groupId, optionNames]) => {
      const group = product.modifierGroups?.find(g => g.id === groupId);
      if (group) {
        optionNames.forEach(optName => {
          const opt = group.options.find(o => o.name === optName);
          compiledModifiers.push({
            groupName: group.name,
            optionName: optName,
            priceModifier: opt?.priceModifier || 0
          });
        });
      }
    });

    onAdd(quantity, notes, compiledModifiers, currentPrice);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-item-modal-title"
    >
      <div className={cn("w-full max-w-lg rounded-none sm:rounded-3xl shadow-2xl flex flex-col h-[100dvh] sm:max-h-[90vh] sm:h-auto", isDark ? "bg-[#0d121e] border-0 sm:border border-white/10" : "bg-white border-0 sm:border border-gray-200")}>
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200 dark:border-white/10">
          <div>
            <h3 id="customize-item-modal-title" className="text-xl font-display font-bold">{product.name}</h3>
            <p className="text-slate-600 dark:text-slate-300 font-mono mt-1">${currentPrice.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
          </div>
          <button 
            type="button"
            onClick={onClose}
            aria-label="Cerrar personalización"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center bg-black/5 dark:bg-white/5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
          {/* Notes */}
          <div>
            <label className="block text-sm font-bold mb-2">Comentarios (Opcional)</label>
            <textarea
              className={cn("w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-brand-gold min-h-[80px]", isDark ? "bg-black/30 border-white/10" : "bg-gray-50 border-gray-200")}
              placeholder="Ej: Sin sal, muy cocido..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
            />
          </div>

          {/* Modifier Groups */}
          {product.modifierGroups?.map(group => (
            <div key={group.id} className="space-y-3">
              <div className="flex items-center gap-2">
                <label className="text-sm font-bold">{group.name}</label>
                {group.isRequired && <span className="text-[11px] uppercase font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300">Requerido</span>}
                {!group.isRequired && <span className={cn("text-[11px] uppercase font-bold", isDark ? "text-slate-300" : "text-slate-600")}>Opcional</span>}
              </div>
              <div className="space-y-2">
                {group.options.map(opt => {
                  const isSelected = (selectedModifiers[group.id] || []).includes(opt.name);
                  return (
                    <label 
                      key={opt.name} 
                      className={cn(
                        "flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all",
                        isSelected
                          ? "border-brand-gold bg-brand-gold/5" 
                          : (isDark ? "border-white/10 hover:border-white/20" : "border-gray-200 hover:border-gray-300")
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <input 
                          type={group.allowMultiple ? "checkbox" : "radio"}
                          name={`mod_${group.id}`}
                          className="w-5 h-5 accent-brand-gold focus:ring-brand-gold"
                          checked={isSelected}
                          onChange={() => handleToggleModifier(group.id, opt.name, group.allowMultiple)}
                        />
                        <span className="font-medium">{opt.name}</span>
                      </div>
                      {opt.priceModifier ? (
                        <span className="text-sm font-mono text-gray-500">
                          {opt.priceModifier > 0 ? '+' : ''}${opt.priceModifier.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                        </span>
                      ) : null}
                    </label>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Quantity */}
          <div className="pt-4 border-t border-gray-200 dark:border-white/10">
            <div className="flex items-center justify-between">
              <span className="font-bold">Cantidad</span>
              <div className="flex items-center gap-4 bg-black/5 dark:bg-white/5 rounded-xl p-1 text-sm">
                <button 
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="p-2 hover:bg-black/10 dark:hover:bg-white/10 rounded-lg transition-colors"
                >
                  <Minus size={16} />
                </button>
                <span className="font-bold w-4 text-center">{quantity}</span>
                <button 
                  onClick={() => setQuantity(q => q + 1)}
                  className="p-2 hover:bg-black/10 dark:hover:bg-white/10 rounded-lg transition-colors"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 dark:border-white/10">
          <button 
            onClick={handleAdd}
            disabled={!isValid}
            className="w-full py-4 text-lg font-bold rounded-2xl bg-brand-gold text-brand-blue-dark hover:bg-yellow-500 transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between px-6"
          >
            <span>Añadir a la orden</span>
            <span className="font-mono">${(currentPrice * quantity).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
