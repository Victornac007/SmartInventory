import React, { useState, useMemo, useEffect } from 'react';
import { cn } from '../lib/utils';
import { Customer, StoreSettings, PaymentSplit, CartItem, SubSale, CompanyAgreement } from '../types';
import { Wallet, Briefcase, Banknote, CreditCard, X, Calculator, User, AlertCircle, Plus, SplitSquareHorizontal, CheckCircle2, ShoppingCart, Receipt, Search, UserPlus, Printer } from 'lucide-react';
import { appConfirm, appToast } from './AppFeedbackProvider';
import { useModalAccessibility } from '../hooks/useModalAccessibility';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  paymentMethodsList: string[];
  companyAgreements?: CompanyAgreement[];
  loyaltyCampaigns?: any[];
  isDark: boolean;
  storeSettings: StoreSettings;
  customers: Customer[];
  onAddCustomer?: (c: Customer) => void;
  preselectedCustomerId?: string | null;
  preselectedPaymentMethod?: string | null;
  onConfirm: (subSales: SubSale[], options?: { printReceipt?: boolean }) => void;
}

type SplitMode = 'total' | 'equal' | 'amount' | 'products';

// Helper to calculate total of a cart
const calcCartTotal = (items: CartItem[]) => {
  return items.reduce((acc, i) => {
    const mods = i.modifiers?.reduce((mAcc, m) => mAcc + (m.priceModifier || 0), 0) || 0;
    return acc + ((i.product.price || 0) + mods) * i.quantity;
  }, 0);
};

export function PaymentModal({
  isOpen,
  onClose,
  cart,
  paymentMethodsList,
  companyAgreements = [],
  loyaltyCampaigns = [],
  isDark,
  storeSettings,
  customers,
  onAddCustomer,
  preselectedCustomerId,
  preselectedPaymentMethod,
  onConfirm
}: PaymentModalProps) {
  const [splitMode, setSplitMode] = useState<SplitMode>('total');
  useModalAccessibility(isOpen, onClose);
  
  // State for all sub-sales accumulated so far
  const [subSales, setSubSales] = useState<SubSale[]>([]);
  
  // Reset when modal opens
  useEffect(() => {
    if (isOpen) {
      setSplitMode('total');
      setSubSales([]);
      setEqualPartsCount(2);
      setCurrentEqualPart(1);
      setCustomAmount('');
      setPendingCart(cart.map(item => ({
        ...item,
        modifiers: item.modifiers ? item.modifiers.map(m => ({ ...m })) : undefined
      })));
      setSelectedForPayment([]);
    }
  }, [isOpen, cart]);

  const originalTotal = useMemo(() => calcCartTotal(cart), [cart]);
  const amountAlreadyPaid = useMemo(() => {
    return subSales.reduce((acc, sale) => {
       const saleTotal = sale.splits.reduce((sAcc, sp) => sAcc + sp.amount, 0);
       return acc + saleTotal;
    }, 0);
  }, [subSales]);
  
  const remainingTotal = originalTotal - amountAlreadyPaid;

  // --- EQUAL PARTS STATE ---
  const [equalPartsCount, setEqualPartsCount] = useState(2);
  const [currentEqualPart, setCurrentEqualPart] = useState(1);
  const equalPartAmount = Math.floor(originalTotal / equalPartsCount);
  
  // The amount to pay for the current part. The last part gets the remainder to avoid rounding issues.
  const currentEqualAmountToPay = currentEqualPart === equalPartsCount 
    ? remainingTotal 
    : equalPartAmount;

  // --- CUSTOM AMOUNT STATE ---
  const [customAmount, setCustomAmount] = useState<string>('');
  const parsedCustomAmount = parseInt(customAmount) || 0;
  const validCustomAmount = Math.min(Math.max(parsedCustomAmount, 0), remainingTotal);

  // --- PRODUCTS SPLIT STATE ---
  const [pendingCart, setPendingCart] = useState<CartItem[]>([]);
  // selectedForPayment stores what the user is selecting RIGHT NOW to pay
  const [selectedForPayment, setSelectedForPayment] = useState<CartItem[]>([]);
  const selectedProductsTotal = useMemo(() => calcCartTotal(selectedForPayment), [selectedForPayment]);

  const handleSelectProduct = (item: CartItem, idx: number, addQty: number) => {
     const pendingItem = pendingCart[idx];
     if (!pendingItem || pendingItem.quantity < addQty) return;

     const newPending = pendingItem.quantity - addQty <= 0
       ? pendingCart.filter((_, i) => i !== idx)
       : pendingCart.map((p, i) => i === idx ? { ...p, quantity: p.quantity - addQty } : p);

     const itemModsKey = JSON.stringify(item.modifiers);
     const existingSelectedIdx = selectedForPayment.findIndex(
       s => s.product.id === item.product.id && JSON.stringify(s.modifiers) === itemModsKey && s.notes === item.notes
     );
     const newSelected = existingSelectedIdx >= 0
       ? selectedForPayment.map((s, i) => i === existingSelectedIdx ? { ...s, quantity: s.quantity + addQty } : s)
       : [...selectedForPayment, { ...item, quantity: addQty }];

     setPendingCart(newPending);
     setSelectedForPayment(newSelected);
  };
  
  const handleDeselectProduct = (item: CartItem, idx: number, removeQty: number) => {
     const selectedItem = selectedForPayment[idx];
     if (!selectedItem || selectedItem.quantity < removeQty) return;

     const newSelected = selectedItem.quantity - removeQty <= 0
       ? selectedForPayment.filter((_, i) => i !== idx)
       : selectedForPayment.map((s, i) => i === idx ? { ...s, quantity: s.quantity - removeQty } : s);

     const itemModsKey = JSON.stringify(item.modifiers);
     const existingPendingIdx = pendingCart.findIndex(
       p => p.product.id === item.product.id && JSON.stringify(p.modifiers) === itemModsKey && p.notes === item.notes
     );
     const newPending = existingPendingIdx >= 0
       ? pendingCart.map((p, i) => i === existingPendingIdx ? { ...p, quantity: p.quantity + removeQty } : p)
       : [...pendingCart, { ...item, quantity: removeQty }];

     setSelectedForPayment(newSelected);
     setPendingCart(newPending);
  };


  // Current Amount determined by Mode
  const currentAmountToPay = useMemo(() => {
    if (splitMode === 'total') return remainingTotal;
    if (splitMode === 'equal') return currentEqualAmountToPay;
    if (splitMode === 'amount') return validCustomAmount;
    if (splitMode === 'products') return selectedProductsTotal;
    return remainingTotal;
  }, [splitMode, remainingTotal, currentEqualAmountToPay, validCustomAmount, selectedProductsTotal]);


  const handlePaymentSuccess = (splits: PaymentSplit[], bType: any, cData: any, tipAmount: number, loyaltyDiscounts?: any[], printReceipt: boolean = false) => {
    let itemsForThisSubSale: CartItem[] = [];
    
    if (splitMode === 'products') {
      itemsForThisSubSale = [...selectedForPayment];
      setSelectedForPayment([]); // reset selection
    } else {
      itemsForThisSubSale = cart; 
    }

    const newSubSale: SubSale = {
      items: itemsForThisSubSale,
      splits,
      tipAmount,
      billingType: bType,
      customerData: cData,
      loyaltyDiscounts
    };
    
    const updatedSubSales = [...subSales, newSubSale];
    setSubSales(updatedSubSales);
    
    const newPaidAmount = updatedSubSales.reduce((acc, sale) => acc + sale.splits.reduce((sAcc, sp) => sAcc + sp.amount, 0), 0);
    const newRemaining = originalTotal - newPaidAmount;

    if (newRemaining <= 0) {
      // Done!
      onConfirm(updatedSubSales, { printReceipt });
    } else {
      // Still remaining
      if (splitMode === 'equal') {
        setCurrentEqualPart(prev => prev + 1);
      }
      if (splitMode === 'amount') {
        setCustomAmount('');
      }
    }
  };


  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div className="absolute inset-0 bg-brand-blue-dark/90 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      
      <div className={cn(
        "relative w-full max-w-5xl rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[95vh]",
        isDark ? "bg-brand-blue border border-white/10" : "bg-white border border-gray-100"
      )}>
        {/* Header & Tabs */}
        <div className="p-4 md:p-6 border-b border-gray-100 dark:border-white/10 shrink-0">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 id="payment-modal-title" className="font-display font-bold text-2xl">Cobrar Mesa / Venta</h3>
              <p className="text-slate-600 dark:text-slate-300 text-sm mt-1">Total de la cuenta: <strong className="text-brand-gold font-mono">${originalTotal.toLocaleString('es-CL')}</strong></p>
            </div>
            <button type="button" onClick={onClose} aria-label="Cerrar ventana de cobro" className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/5"><X size={24}/></button>
          </div>
          
          {remainingTotal > 0 && (
            <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-2">
              {[
                { id: 'total', label: 'Pago Total', icon: <Wallet size={16}/> },
                { id: 'equal', label: 'Dividir en Partes', icon: <SplitSquareHorizontal size={16}/> },
                { id: 'amount', label: 'Por Monto', icon: <Banknote size={16}/> },
                { id: 'products', label: 'Por Consumo', icon: <ShoppingCart size={16}/> }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={async () => {
                    if (subSales.length > 0) {
                      const confirmed = await appConfirm({
                        title: 'Reiniciar pagos parciales',
                        message: 'Cambiar el modo de división reiniciará los pagos parciales ya registrados. ¿Continuar?',
                        confirmLabel: 'Sí, continuar',
                        variant: 'warning',
                      });
                      if (!confirmed) return;
                      setSubSales([]);
                      setPendingCart(cart.map(item => ({
        ...item,
        modifiers: item.modifiers ? item.modifiers.map(m => ({ ...m })) : undefined
      })));
                      setSelectedForPayment([]);
                    }
                    setSplitMode(tab.id as SplitMode);
                  }}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all",
                    splitMode === tab.id 
                      ? "bg-brand-gold text-brand-blue-dark shadow-md" 
                      : (isDark ? "bg-white/5 text-white hover:bg-white/10" : "bg-gray-100 text-gray-700 hover:bg-gray-200")
                  )}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
          {/* Left Side: Split Config (Depends on Mode) */}
          <div className="w-full md:w-1/2 max-h-[32vh] md:max-h-none shrink-0 md:shrink p-4 md:p-6 border-b md:border-b-0 md:border-r border-gray-100 dark:border-white/10 overflow-y-auto custom-scrollbar flex flex-col">
            
            <div className="mb-6">
              <h4 className="text-sm font-bold uppercase text-gray-500 mb-2">Resumen de Pagos</h4>
              <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10">
                <div>
                  <p className="text-xs text-gray-500">Falta por cobrar</p>
                  <p className="text-3xl font-display font-bold text-red-500 font-mono">${remainingTotal.toLocaleString('es-CL')}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Pagado</p>
                  <p className="text-xl font-bold text-green-500 font-mono">${amountAlreadyPaid.toLocaleString('es-CL')}</p>
                </div>
              </div>
              {subSales.length > 0 && (
                 <div className="mt-3 space-y-2">
                   {subSales.map((s, idx) => (
                     <div key={idx} className="flex justify-between items-center text-sm p-2 rounded-lg bg-green-500/10 text-green-600 dark:text-green-400">
                       <span className="flex items-center gap-2"><CheckCircle2 size={16}/> Pago {idx + 1}</span>
                       <strong className="font-mono">${s.splits.reduce((acc, sp) => acc + sp.amount, 0).toLocaleString('es-CL')}</strong>
                     </div>
                   ))}
                 </div>
              )}
            </div>

            {/* Config Panels */}
            {splitMode === 'total' && (
               <div className={cn("flex-1 flex items-center justify-center text-center p-8", isDark ? "text-slate-300" : "text-slate-600")}>
                 <div>
                   <Wallet size={48} className="mx-auto mb-4 opacity-70" />
                   <p className="font-medium">Se cobrará el total de la cuenta en una sola transacción.</p>
                 </div>
               </div>
            )}

            {splitMode === 'equal' && (
               <div className="space-y-6">
                 <div>
                   <label className={cn("text-xs font-bold uppercase mb-2 block", isDark ? "text-slate-300" : "text-slate-600")}>¿Entre cuántas personas se divide?</label>
                   <div className="flex items-center gap-4">
                     <button onClick={() => setEqualPartsCount(Math.max(2, equalPartsCount - 1))} className={cn("w-12 h-12 rounded-xl flex items-center justify-center text-xl font-bold border", isDark ? "border-white/20 bg-white/5 hover:bg-white/10" : "border-gray-200 bg-white hover:bg-gray-50")}>-</button>
                     <span className="text-3xl font-display font-bold">{equalPartsCount}</span>
                     <button onClick={() => setEqualPartsCount(equalPartsCount + 1)} className={cn("w-12 h-12 rounded-xl flex items-center justify-center text-xl font-bold border", isDark ? "border-white/20 bg-white/5 hover:bg-white/10" : "border-gray-200 bg-white hover:bg-gray-50")}>+</button>
                   </div>
                 </div>
                 <div className="p-4 rounded-xl border border-brand-gold/30 bg-brand-gold/5">
                   <p className="text-sm font-bold text-brand-gold mb-1">Cobrando Persona {currentEqualPart} de {equalPartsCount}</p>
                   <p className={cn("text-sm font-medium", isDark ? "text-slate-200" : "text-slate-700")}>Monto sugerido por persona: ${equalPartAmount.toLocaleString('es-CL')}</p>
                 </div>
               </div>
            )}

            {splitMode === 'amount' && (
               <div className="space-y-6">
                 <div>
                   <label className={cn("text-xs font-bold uppercase mb-2 block", isDark ? "text-slate-300" : "text-slate-600")}>Monto a pagar en esta transacción</label>
                   <div className="relative">
                     <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">$</span>
                     <input
                       type="number"
                       inputMode="decimal"
                       value={customAmount}
                       onChange={e => setCustomAmount(e.target.value)}
                       placeholder="0"
                       className={cn("w-full pl-8 pr-4 py-4 text-2xl font-bold font-mono rounded-xl border focus:outline-none focus:ring-2 focus:ring-brand-gold", isDark ? "bg-black/20 border-white/20" : "bg-white border-gray-300")}
                     />
                   </div>
                   {parsedCustomAmount > remainingTotal && (
                     <p className="text-red-500 text-xs mt-2 flex items-center gap-1"><AlertCircle size={12}/> El monto no puede superar el restante.</p>
                   )}
                 </div>
               </div>
            )}

            {splitMode === 'products' && (
               <div className="flex-1 flex flex-col min-h-[300px]">
                 <h4 className={cn("text-sm font-bold uppercase mb-2", isDark ? "text-slate-300" : "text-slate-600")}>Productos Pendientes</h4>
                 <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-2">
                   {pendingCart.length === 0 ? (
                     <p className={cn("text-center py-8 text-sm", isDark ? "text-slate-300" : "text-slate-600")}>No hay productos pendientes.</p>
                   ) : (
                     pendingCart.map((item, idx) => {
                       const modsTotal = item.modifiers?.reduce((acc, m) => acc + (m.priceModifier || 0), 0) || 0;
                       const unitPrice = (item.product.price || 0) + modsTotal;
                       return (
                         <div key={idx} className={cn("p-3 rounded-xl border flex items-center justify-between", isDark ? "border-white/10 bg-white/5" : "border-gray-200 bg-white")}>
                           <div className="flex-1 min-w-0 pr-4">
                             <p className="font-bold text-sm truncate">{item.product.name}</p>
                             <p className="text-xs text-brand-gold font-mono">${unitPrice.toLocaleString('es-CL')} c/u</p>
                           </div>
                           <div className="flex items-center gap-3 shrink-0">
                             <span className={cn("text-sm font-bold", isDark ? "text-slate-300" : "text-slate-700")}>x{item.quantity}</span>
                             <button 
                               onClick={() => handleSelectProduct(item, idx, 1)}
                               className="px-3 py-1.5 rounded-lg bg-brand-gold text-brand-blue-dark text-xs font-bold hover:brightness-110"
                             >
                               Seleccionar
                             </button>
                           </div>
                         </div>
                       )
                     })
                   )}
                 </div>
                 
                 {selectedForPayment.length > 0 && (
                   <div className="mt-4 pt-4 border-t border-gray-200 dark:border-white/10">
                     <h4 className="text-sm font-bold uppercase text-brand-gold mb-2 flex justify-between">
                       <span>Productos a Cobrar Ahora</span>
                       <span className="font-mono">${selectedProductsTotal.toLocaleString('es-CL')}</span>
                     </h4>
                     <div className="max-h-[150px] overflow-y-auto space-y-2 custom-scrollbar">
                       {selectedForPayment.map((item, idx) => (
                         <div key={idx} className={cn("p-2 rounded-lg border flex items-center justify-between", isDark ? "border-brand-gold/20 bg-brand-gold/5" : "border-brand-gold/30 bg-brand-gold/10")}>
                           <div className="flex-1 min-w-0 pr-2">
                             <p className="font-bold text-xs truncate">{item.product.name}</p>
                           </div>
                           <div className="flex items-center gap-2 shrink-0">
                             <span className={cn("text-xs font-bold", isDark ? "text-slate-300" : "text-slate-700")}>x{item.quantity}</span>
                             <button onClick={() => handleDeselectProduct(item, idx, 1)} className={cn("p-1 hover:text-red-500", isDark ? "text-slate-300" : "text-slate-600")}><X size={14}/></button>
                           </div>
                         </div>
                       ))}
                     </div>
                   </div>
                 )}
               </div>
            )}

          </div>

          {/* Right Side: Payment Form */}
          <div className="w-full md:w-1/2 flex-1 min-h-0 bg-gray-50 dark:bg-black/20 flex flex-col overflow-hidden">
            {currentAmountToPay > 0 ? (
              <PaymentForm 
                amountToPay={currentAmountToPay}
                isFinalPayment={currentAmountToPay >= remainingTotal}
                paymentMethodsList={paymentMethodsList}
                companyAgreements={companyAgreements}
                loyaltyCampaigns={loyaltyCampaigns}
                isDark={isDark}
                storeSettings={storeSettings}
                customers={customers}
                onAddCustomer={onAddCustomer}
                preselectedCustomerId={preselectedCustomerId}
                preselectedPaymentMethod={preselectedPaymentMethod}
                onPay={handlePaymentSuccess}
                buttonLabel={splitMode === 'total' ? 'Cobrar' : 'Registrar Pago Parcial'}
                cart={splitMode === 'products' ? selectedForPayment : cart}
              />
            ) : (
              <div className={cn("flex-1 flex flex-col items-center justify-center text-center p-8", isDark ? "text-slate-300" : "text-slate-600")}>
                <AlertCircle size={48} className="mb-4 text-brand-gold" />
                <p className="text-lg font-display">
                  {splitMode === 'amount' && validCustomAmount <= 0 ? "Ingresa un monto a cobrar válido." : 
                   splitMode === 'products' && selectedProductsTotal <= 0 ? "Selecciona productos para cobrar." : 
                   "No hay saldo pendiente por cobrar en esta transacción."}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}


// --- INNER PAYMENT FORM COMPONENT ---

interface PaymentFormProps {
  loyaltyCampaigns?: any[];
  cart: CartItem[];
  amountToPay: number;
  isFinalPayment: boolean;
  paymentMethodsList: string[];
  companyAgreements?: CompanyAgreement[];
  isDark: boolean;
  storeSettings: StoreSettings;
  customers: Customer[];
  onAddCustomer?: (c: Customer) => void;
  preselectedCustomerId?: string | null;
  preselectedPaymentMethod?: string | null;
  onPay: (splits: PaymentSplit[], bType: 'boleta'|'factura'|'exenta', cData: any, tipAmount: number, loyaltyDiscounts?: any[], printReceipt?: boolean) => void;
  buttonLabel: string;
}

function PaymentForm({
  cart, amountToPay, isFinalPayment, paymentMethodsList, companyAgreements = [], loyaltyCampaigns = [], isDark, storeSettings, customers, onAddCustomer, preselectedCustomerId, preselectedPaymentMethod, onPay, buttonLabel
}: PaymentFormProps) {
  const initialMethod = (preselectedPaymentMethod && paymentMethodsList.includes(preselectedPaymentMethod))
    ? preselectedPaymentMethod
    : (preselectedPaymentMethod || paymentMethodsList[0] || 'Efectivo');
  const [splits, setSplits] = useState<PaymentSplit[]>([{ method: initialMethod, amount: amountToPay }]);
  const [billingType, setBillingType] = useState<'boleta' | 'factura' | 'exenta'>('boleta');
  
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(preselectedCustomerId || null);
  const [isCreatingCustomer, setIsCreatingCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', documentId: '', email: '', phone: '', address: '' });
  const [customerSearch, setCustomerSearch] = useState('');
  const isCustomerRequired = billingType === 'factura' || splits.some(s => s.method === 'Crédito Cliente');
  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(customerSearch.toLowerCase()) || 
    c.documentId.toLowerCase().includes(customerSearch.toLowerCase())
  );
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  
  const [tipAmount, setTipAmount] = useState<number>(0);

  const getMethodIcon = (method: string) => {
    const m = method.toLowerCase();
    if (m.includes('efectivo') || m.includes('cash')) return <Banknote size={16} className="shrink-0 text-amber-500" />;
    if (m.includes('tarjeta') || m.includes('card') || m.includes('débito') || m.includes('crédito')) return <CreditCard size={16} className="shrink-0 text-indigo-500" />;
    if (m.includes('cliente') || m.includes('fiado')) return <User size={16} className="shrink-0 text-emerald-500" />;
    if (m.includes('convenio') || m.includes('empresa') || m.includes('vale')) return <Briefcase size={16} className="shrink-0 text-amber-600" />;
    return <Wallet size={16} className="shrink-0 text-sky-500" />;
  };

  const allMethods = useMemo(() => {
    const methods = paymentMethodsList.map(m => ({ value: m, label: m }));
    if (!methods.some(m => m.value === 'Crédito Cliente')) {
      methods.push({ value: 'Crédito Cliente', label: 'Crédito Cliente' });
    }
    if (companyAgreements && companyAgreements.length > 0 && !methods.some(m => m.value === 'Convenio Empresa')) {
      methods.push({ value: 'Convenio Empresa', label: 'Convenio Empresa' });
    }
    return methods;
  }, [paymentMethodsList, companyAgreements]);


  const selectedCustomer = customers.find(c => c.id === selectedCustomerId);
  
  const calculatedLoyaltyDiscounts = useMemo(() => {
    if (!selectedCustomer || !loyaltyCampaigns || loyaltyCampaigns.length === 0 || !cart || cart.length === 0) return [];
    
    const discounts: any[] = [];
    
    loyaltyCampaigns.filter((c: any) => c.isActive).forEach((campaign: any) => {
      // Find how many of target product are in the cart
      const cartItemsCount = cart.filter(i => i.product.id === campaign.targetProductId).reduce((sum, i) => sum + i.quantity, 0);
      
      if (cartItemsCount > 0) {
        // Customer's previous progress
        const previousProgress = selectedCustomer.loyaltyProgress?.[campaign.id] || 0;
        const totalCount = previousProgress + cartItemsCount;
        
        // How many rewards earned?
        const rewardsEarned = Math.floor(totalCount / campaign.requiredQuantity);
        
        if (rewardsEarned > 0) {
          // Calculate discount value
          let discountAmount = 0;
          let label = '';
          
          if (campaign.rewardType === 'free_product') {
             // Let's assume the free product has a price, we need to know its price
             // But if the product is in the cart, we can just discount its price. 
             // If we don't have the product list here, we might just pass a flag.
             // We'll calculate it assuming they get it as a discount off the cart.
             // For simplicity, if they get a free product, we just pass the info.
             label = `¡Premio! ${rewardsEarned}x Gratis`;
             // In a real app we'd fetch the product price or add it to the cart with price 0.
          } else {
             // discount_percentage on the target product
             const targetItem = cart.find(i => i.product.id === campaign.targetProductId);
             if (targetItem) {
                const unitPrice = Number.isFinite(targetItem.product.price) ? (targetItem.product.price || 0) : 0;
                const rewardPct = Number.isFinite(campaign.rewardValue) ? (campaign.rewardValue || 0) : 0;
                discountAmount = unitPrice * (rewardPct / 100) * rewardsEarned;
                label = `Descuento Fidelidad: ${rewardPct}%`;
             }
          }
          
          discounts.push({
             campaignId: campaign.id,
             rewardsEarned,
             discountAmount,
             label
          });
        }
      }
    });
    
    return discounts;
  }, [selectedCustomer, loyaltyCampaigns, cart]);

  const totalLoyaltyDiscount = calculatedLoyaltyDiscounts.reduce((sum, d) => sum + (d.discountAmount || 0), 0);
  const effectiveAmountToPay = Math.max(0, amountToPay - totalLoyaltyDiscount);

  // Sync total when amountToPay changes

  useEffect(() => {
    setSplits([{ method: preselectedPaymentMethod || splits[0]?.method || paymentMethodsList[0] || 'Efectivo', amount: effectiveAmountToPay }]);
  }, [amountToPay, effectiveAmountToPay, preselectedPaymentMethod]);

  const totalAdded = splits.reduce((sum, s) => sum + s.amount, 0);
  const remaining = effectiveAmountToPay - totalAdded;

  const handleSubmit = (printReceipt: boolean = false) => {
    if (Math.abs(remaining) > 1) {
      appToast("El monto total de los métodos de pago no coincide con el total a cobrar.", 'warning');
      return;
    }

    if (isCustomerRequired && !selectedCustomerId) {
      appToast("Debes seleccionar o crear un cliente para emitir Factura o pagar con Crédito Cliente.", 'warning');
      return;
    }
    
    if (splits.some(s => s.method.toLowerCase().includes('convenio') && !s.companyAgreementId)) {
      appToast("Debes seleccionar la Empresa en Convenio para los pagos con este método.", 'warning');
      return;
    }
    
    let customerData: any = null;
    if (billingType === 'factura' || selectedCustomerId) {
      const cust = customers.find(c => c.id === selectedCustomerId);
      if (cust) {
        customerData = { name: cust.name, documentId: cust.documentId, email: cust.email, address: cust.address };
      }
    }
    
    const finalSplits = splits.map(s => {
      if (s.method === 'Crédito Cliente' && selectedCustomerId) {
        return { ...s, customerId: selectedCustomerId };
      }
      return s;
    });

    onPay(finalSplits, billingType, customerData || { name: '', documentId: '', taxId: '' }, tipAmount, calculatedLoyaltyDiscounts, printReceipt);
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4 md:p-6 space-y-5">
      {/* Loyalty Discounts Summary */}
      {calculatedLoyaltyDiscounts.length > 0 && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
          <h4 className="font-bold text-emerald-600 dark:text-emerald-400 text-sm mb-2">Recompensas de Fidelidad Aplicadas</h4>
          {calculatedLoyaltyDiscounts.map((d: any, idx: number) => (
            <div key={idx} className="flex justify-between items-center text-sm">
              <span className="text-emerald-700 dark:text-emerald-300">{d.label}</span>
              {d.discountAmount > 0 && <span className="font-bold font-mono text-emerald-600">-${d.discountAmount}</span>}
            </div>
          ))}
        </div>
      )}

      {/* Splits */}
      <div>
        <h4 className="text-sm font-bold uppercase text-gray-500 mb-3">Métodos de Pago</h4>
        <div className="space-y-4">
          {splits.map((split, idx) => (
            <div key={idx} className={cn("p-4 rounded-xl border relative space-y-4", isDark ? "border-white/10 bg-white/5" : "border-gray-200 bg-white")}>
              {splits.length > 1 && (
                <button onClick={() => setSplits(splits.filter((_, i) => i !== idx))} className="absolute top-3 right-3 text-gray-400 hover:text-red-500 p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors"><X size={16}/></button>
              )}
              
    <div className="space-y-2">
                <label className={cn("text-[10px] font-bold uppercase block", isDark ? "text-slate-300" : "text-slate-600")}>Selecciona Método</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {allMethods.map(m => {
                    const isSelected = split.method === m.value;
                    return (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => {
                          setSplits(prev => prev.map((s, i) => i === idx ? { ...s, method: m.value } : s));
                        }}
                        className={cn(
                          "py-2 px-3 rounded-lg text-xs font-bold transition-all border flex items-center gap-1.5 justify-center whitespace-nowrap",
                          isSelected 
                            ? "bg-brand-gold text-brand-blue-dark border-brand-gold shadow-md ring-2 ring-brand-gold/25 scale-[1.02]" 
                            : (isDark 
                                ? "bg-white/5 border-white/10 hover:bg-white/10 text-white" 
                                : "bg-gray-50 border-gray-200 hover:bg-gray-100 text-gray-800")
                        )}
                      >
                        {getMethodIcon(m.value)}
                        <span className="truncate">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              
              {(() => {
                const mLower = split.method.toLowerCase();
                if (mLower.includes('convenio') || mLower.includes('empresa') || mLower.includes('vale')) {
                  const selectedAg = companyAgreements.find(a => a.id === split.companyAgreementId);
                  const isVoucher = selectedAg?.agreementType === 'voucher';
                  const vVal = selectedAg?.voucherValue || 0;
                  const vCount = split.voucherCount ?? 1;
                  const covered = isVoucher ? Math.min(effectiveAmountToPay, vVal * Math.max(0, vCount)) : split.amount;
                  const excess = isVoucher ? Math.max(0, effectiveAmountToPay - vVal * Math.max(0, vCount)) : 0;

                  return (
                    <div className="space-y-2.5 pt-2 border-t border-gray-100 dark:border-white/10 mt-2">
                      <div>
                        <label className={cn("text-[10px] font-bold uppercase block mb-1", isDark ? "text-slate-300" : "text-slate-600")}>Empresa en Convenio</label>
                        <select
                          value={split.companyAgreementId || ''}
                          onChange={(e) => {
                            const agId = e.target.value || undefined;
                            const ag = companyAgreements.find(a => a.id === agId);
                            setSplits(prev => prev.map((s, i) => {
                              if (i !== idx) return s;
                              if (ag?.agreementType === 'voucher') {
                                return {
                                  ...s,
                                  companyAgreementId: agId,
                                  voucherCount: s.voucherCount ?? 1,
                                  voucherValue: ag.voucherValue || 0,
                                  excessPolicy: ag.voucherExcessPolicy || 'customer_pays',
                                };
                              }
                              const { voucherCount: _vc, voucherValue: _vv, excessPolicy: _ep, ...rest } = s;
                              return { ...rest, companyAgreementId: agId };
                            }));
                          }}
                          className={cn(
                            "w-full p-2 text-sm font-bold rounded-lg border focus:outline-none", 
                            isDark ? "bg-black/20 border-white/20 text-white" : "bg-gray-50 border-gray-200 text-gray-900"
                          )}
                        >
                          <option value="">-- Seleccionar Empresa --</option>
                          {companyAgreements.filter(a => a.isActive !== false).map(a => (
                            <option key={a.id} value={a.id}>
                              {a.name} ({a.agreementType === 'voucher' ? `Vales $${(a.voucherValue || 0).toLocaleString('es-CL')}` : 'Cuenta Corriente'})
                            </option>
                          ))}
                        </select>
                      </div>

                      {selectedAg && isVoucher && (
                        <div className={cn("p-2.5 rounded-lg border text-xs space-y-2", isDark ? "bg-amber-500/10 border-amber-500/25" : "bg-amber-50 border-amber-200")}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold">Cant. Vales (${vVal.toLocaleString('es-CL')} c/u)</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              value={vCount}
                              onChange={(e) => {
                                const cnt = Math.max(0, parseInt(e.target.value) || 0);
                                setSplits(prev => prev.map((s, i) => i === idx ? {
                                  ...s,
                                  voucherCount: cnt,
                                  voucherValue: vVal,
                                  ...(selectedAg.voucherExcessPolicy !== 'company_absorbs' ? { amount: Math.min(effectiveAmountToPay, vVal * cnt) } : {})
                                } : s));
                              }}
                              className={cn("w-16 px-2 py-1 rounded border text-center font-mono font-bold", isDark ? "bg-black/30 border-white/20 text-white" : "bg-white border-gray-300 text-gray-900")}
                            />
                          </div>
                          <div className="flex justify-between font-mono tabular-nums">
                            <span>Cubre vale(s):</span>
                            <strong>${covered.toLocaleString('es-CL')}</strong>
                          </div>
                          {excess > 0 && splits.length === 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                setSplits(prev => [
                                  ...prev.map((s, i) => i === idx ? { ...s, amount: covered, voucherCount: vCount, voucherValue: vVal } : s),
                                  { method: paymentMethodsList[0] || 'Efectivo', amount: excess }
                                ]);
                              }}
                              className="w-full py-1.5 px-2 rounded-lg bg-brand-gold text-brand-blue-dark font-bold text-[11px] hover:brightness-105 cursor-pointer"
                            >
                              Aplicar vale (${covered.toLocaleString('es-CL')}) y cobrar diferencia (${excess.toLocaleString('es-CL')}) en caja
                            </button>
                          )}
                        </div>
                      )}

                      <div>
                        <label className={cn("text-[11px] font-bold uppercase block mb-1", isDark ? "text-slate-300" : "text-slate-600")}>Colaborador / Referencia (opcional)</label>
                        <input
                          type="text"
                          value={split.referenceCode || ''}
                          onChange={(e) => {
                            const val = e.target.value || undefined;
                            setSplits(prev => prev.map((s, i) => i === idx ? { ...s, referenceCode: val } : s));
                          }}
                          placeholder="Ej. Nombre del trabajador"
                          className={cn(
                            "w-full px-2.5 py-1.5 text-xs rounded-lg border focus:outline-none",
                            isDark ? "bg-black/20 border-white/20 text-white" : "bg-gray-50 border-gray-200 text-gray-900"
                          )}
                        />
                      </div>
                    </div>
                  );
                }
                return null;
              })()}

              <div className="space-y-1.5">
                <label className={cn("text-[11px] font-bold uppercase block", isDark ? "text-slate-300" : "text-slate-600")}>Monto a Pagar</label>
                <div className="relative">
                  <span className={cn("absolute left-3 top-1/2 -translate-y-1/2 font-bold text-sm", isDark ? "text-slate-300" : "text-slate-600")}>$</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    value={split.amount || ''}
                    onChange={(e) => {
                      const val = Math.max(0, parseInt(e.target.value) || 0);
                      setSplits(prev => prev.map((s, i) => i === idx ? { ...s, amount: val } : s));
                    }}
                    className={cn(
                      "w-full pl-7 pr-3 py-2 text-sm font-bold rounded-lg border focus:outline-none font-mono", 
                      isDark ? "bg-black/20 border-white/20 text-white" : "bg-gray-50 border-gray-200 text-gray-900"
                    )}
                    placeholder="0"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {remaining > 0 && (
          <button 
            onClick={() => setSplits([...splits, { method: paymentMethodsList[0] || 'Efectivo', amount: remaining }])}
            className="mt-3 w-full p-3 rounded-xl border border-dashed flex items-center justify-center gap-2 text-sm font-bold text-gray-500 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
          >
            <Plus size={16}/> Agregar otro método de pago
          </button>
        )}
      </div>

      {/* Tip */}
      <div>
        <h4 className="text-sm font-bold uppercase text-gray-500 mb-2">Propina</h4>
        <div className="grid grid-cols-4 gap-2 mb-2">
          {[0, 10, 15, 20].map(pct => {
            const tipVal = Math.round(amountToPay * (pct / 100));
            return (
              <button
                key={pct}
                onClick={() => setTipAmount(tipVal)}
                className={cn(
                  "p-2 rounded-lg text-sm font-bold transition-all border",
                  tipAmount === tipVal && pct !== 0 ? "bg-brand-gold text-brand-blue-dark border-brand-gold" : 
                  (isDark ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-white border-gray-200 hover:bg-gray-50")
                )}
              >
                {pct === 0 ? 'Sin Propina' : `${pct}%`}
              </button>
            )
          })}
        </div>
      </div>

      {/* Document Type */}
      <div>
        <h4 className="text-sm font-bold uppercase text-gray-500 mb-2">Tipo de Documento</h4>
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => setBillingType('boleta')}
            className={cn(
              "p-2 rounded-lg text-sm font-bold text-center border transition-all cursor-pointer",
              billingType === 'boleta' 
                ? isDark ? "bg-brand-gold text-brand-blue-dark border-brand-gold shadow-sm font-black" : "bg-brand-gold text-brand-blue-dark border-brand-gold shadow-sm font-black"
                : isDark ? "bg-white/5 border-white/10 hover:bg-white/10 text-gray-300" : "bg-white border-gray-200 hover:bg-gray-50 text-gray-700"
            )}
          >
            Boleta
          </button>
          <button
            onClick={() => setBillingType('factura')}
            className={cn(
              "p-2 rounded-lg text-sm font-bold text-center border transition-all cursor-pointer",
              billingType === 'factura' 
                ? isDark ? "bg-brand-gold text-brand-blue-dark border-brand-gold shadow-sm font-black" : "bg-brand-gold text-brand-blue-dark border-brand-gold shadow-sm font-black"
                : isDark ? "bg-white/5 border-white/10 hover:bg-white/10 text-gray-300" : "bg-white border-gray-200 hover:bg-gray-50 text-gray-700"
            )}
          >
            Factura
          </button>
          <button
            onClick={() => setBillingType('exenta')}
            className={cn(
              "p-2 rounded-lg text-sm font-bold text-center border transition-all cursor-pointer",
              billingType === 'exenta' 
                ? isDark ? "bg-brand-gold text-brand-blue-dark border-brand-gold shadow-sm font-black" : "bg-brand-gold text-brand-blue-dark border-brand-gold shadow-sm font-black"
                : isDark ? "bg-white/5 border-white/10 hover:bg-white/10 text-gray-300" : "bg-white border-gray-200 hover:bg-gray-50 text-gray-700"
            )}
          >
            Exenta
          </button>
        </div>
      </div>

      {/* Customer Selection */}
      <div className="animate-in fade-in slide-in-from-top-2">
           <div className="flex justify-between items-center mb-2">
             <h4 className={cn("text-sm font-bold uppercase", isDark ? "text-slate-300" : "text-slate-600")}>
               {isCustomerRequired ? (billingType === 'factura' ? 'Datos de Facturación (Requerido)' : 'Cliente Crédito (Requerido)') : 'Asociar Cliente (Puntos / Opcional)'}
             </h4>
             {!isCreatingCustomer && (
               <button onClick={() => { setIsCreatingCustomer(true); setNewCustomer({...newCustomer, documentId: customerSearch}); }} className="text-xs font-bold text-brand-gold hover:underline flex items-center gap-1">
                 <UserPlus size={14} /> Nuevo Cliente
               </button>
             )}
           </div>
           
           {!isCreatingCustomer ? (
             <div className="relative">
               {selectedCustomerId ? (
                 <div className={cn("flex items-center justify-between w-full p-3 rounded-xl border border-brand-gold/50 bg-brand-gold/10", isDark ? "text-white" : "text-gray-900")}>
                   <div className="flex items-center gap-3 overflow-hidden">
                     <div className="w-8 h-8 rounded-full bg-brand-gold/20 flex items-center justify-center shrink-0">
                       <User size={16} className="text-brand-gold" />
                     </div>
                     <div className="flex flex-col truncate">
                       <span className="font-bold text-sm truncate">{selectedCustomer?.name || 'Cliente'}</span>
                       <span className={cn("text-xs font-mono", isDark ? "text-slate-300" : "text-slate-600")}>{selectedCustomer?.documentId || ''}</span>
                     </div>
                   </div>
                   <button onClick={() => setSelectedCustomerId(null)} className={cn("p-2 hover:bg-black/10 dark:hover:bg-white/10 rounded-full transition-colors hover:text-red-500", isDark ? "text-slate-300" : "text-slate-600")}>
                     <X size={16} />
                   </button>
                 </div>
               ) : (
                 <div className="space-y-1">
                   <div className="relative">
                     <Search size={16} className={cn("absolute left-3 top-1/2 -translate-y-1/2", isDark ? "text-slate-300" : "text-slate-500")} />
                     <input
                       type="text"
                       placeholder="Buscar o ingresar RUT..."
                       value={customerSearch}
                       onChange={(e) => {
                         setCustomerSearch(e.target.value);
                         setShowCustomerDropdown(true);
                       }}
                       onFocus={() => setShowCustomerDropdown(true)}
                       className={cn("w-full pl-9 pr-3 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-brand-gold transition-all", isDark ? "bg-black/20 border-white/20 text-white" : "bg-white border-gray-300 text-gray-900")}
                     />
                   </div>
                   {showCustomerDropdown && customerSearch.length > 0 && (
                     <div className={cn("absolute z-50 w-full mt-1 rounded-xl border shadow-xl max-h-48 overflow-y-auto", isDark ? "bg-brand-blue border-white/10" : "bg-white border-gray-200")}>
                       {filteredCustomers.length > 0 ? (
                         filteredCustomers.map(c => (
                           <button
                             key={c.id}
                             onClick={() => {
                               setSelectedCustomerId(c.id);
                               setCustomerSearch('');
                               setShowCustomerDropdown(false);
                             }}
                             className={cn("w-full text-left px-4 py-3 flex items-center justify-between border-b last:border-0 hover:bg-brand-gold/10 transition-colors", isDark ? "border-white/5" : "border-gray-100")}
                           >
                             <div className="flex flex-col">
                               <span className={cn("font-bold text-sm", isDark ? "text-white" : "text-gray-900")}>{c.name}</span>
                               <span className={cn("text-xs font-mono", isDark ? "text-slate-300" : "text-slate-600")}>{c.documentId}</span>
                             </div>
                             <Plus size={16} className="text-brand-gold" />
                           </button>
                         ))
                       ) : (
                         <div className="p-4 text-center">
                           <p className={cn("text-sm mb-3", isDark ? "text-slate-300" : "text-slate-600")}>No se encontró el cliente con RUT "{customerSearch}"</p>
                           <button 
                             onClick={() => { setIsCreatingCustomer(true); setNewCustomer({...newCustomer, documentId: customerSearch}); setShowCustomerDropdown(false); }}
                             className="px-4 py-2 bg-brand-gold text-brand-blue-dark font-bold text-sm rounded-lg flex items-center gap-2 mx-auto"
                           >
                             <UserPlus size={16} /> Crear rápido
                           </button>
                         </div>
                       )}
                     </div>
                   )}
                 </div>
               )}
             </div>
           ) : (
             <div className="space-y-3 p-4 rounded-xl border border-brand-gold/30 bg-brand-gold/5">
               <input
                 type="text"
                 placeholder="RUT / Documento (Ej: 12345678-9)"
                 value={newCustomer.documentId}
                 onChange={(e) => setNewCustomer({...newCustomer, documentId: e.target.value})}
                 className={cn("w-full p-2 text-sm rounded-lg border focus:outline-none font-mono", isDark ? "bg-black/20 border-white/20" : "bg-white border-gray-300")}
                 autoFocus
               />
               <input
                 type="text"
                 placeholder="Nombre o Razón Social"
                 value={newCustomer.name}
                 onChange={(e) => setNewCustomer({...newCustomer, name: e.target.value})}
                 className={cn("w-full p-2 text-sm rounded-lg border focus:outline-none", isDark ? "bg-black/20 border-white/20" : "bg-white border-gray-300")}
               />
               <div className="flex justify-end gap-2 mt-2">
                 <button onClick={() => setIsCreatingCustomer(false)} className="px-3 py-2 rounded-lg border border-transparent text-xs font-bold text-gray-500 hover:bg-black/5 dark:hover:bg-white/5 transition-colors">Cancelar</button>
                 <button 
                   onClick={() => {
                     if (newCustomer.name && newCustomer.documentId && onAddCustomer) {
                       const cId = `cust_${Date.now()}`;
                       onAddCustomer({ id: cId, ...newCustomer, creditBalance: 0, createdAt: new Date().toISOString() });
                       setSelectedCustomerId(cId);
                       setIsCreatingCustomer(false);
                     }
                   }} 
                   disabled={!newCustomer.name || !newCustomer.documentId}
                   className="px-4 py-2 rounded-lg bg-brand-gold text-brand-blue-dark text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                 >
                   Guardar y Seleccionar
                 </button>
               </div>
             </div>
           )}
      </div>

      </div>

      {/* Pinned Totals & Fast Action Submit Footer */}
      <div className={cn(
        "shrink-0 p-4 md:px-6 md:py-4 border-t",
        isDark ? "border-white/10 bg-brand-blue-dark/80 backdrop-blur-sm" : "border-gray-200 bg-white"
      )}>
        <div className="flex justify-between items-center mb-3">
          <span className={cn("text-xs font-bold uppercase tracking-wide", isDark ? "text-slate-300" : "text-slate-600")}>A Pagar Ahora</span>
          <span className="text-2xl sm:text-3xl font-display font-bold text-brand-gold font-mono tabular-nums">${(amountToPay + tipAmount).toLocaleString('es-CL')}</span>
        </div>
        {isFinalPayment ? (
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => handleSubmit(true)}
              disabled={remaining !== 0}
              className={cn(
                "flex-1 py-3.5 px-3 rounded-xl font-bold text-sm sm:text-base transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 border cursor-pointer whitespace-nowrap",
                isDark
                  ? "bg-white/5 border-white/15 text-white hover:bg-white/10"
                  : "bg-slate-100 border-slate-300 text-slate-900 hover:bg-slate-200"
              )}
            >
              <Printer size={18} />
              <span>Cobrar e imprimir</span>
            </button>
            <button
              type="button"
              onClick={() => handleSubmit(false)}
              disabled={remaining !== 0}
              className="flex-[1.25] py-3.5 px-4 rounded-xl bg-brand-gold text-brand-blue-dark font-bold text-sm sm:text-base hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none shadow-lg shadow-brand-gold/20 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 size={18} />
              <span>Cobrar</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => handleSubmit(false)}
            disabled={remaining !== 0}
            className="w-full py-3.5 rounded-xl bg-brand-gold text-brand-blue-dark font-bold text-base hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none shadow-lg shadow-brand-gold/20 cursor-pointer"
          >
            {buttonLabel}
          </button>
        )}
      </div>
    </div>
  );
}
