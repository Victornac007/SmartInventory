import React, { useState } from 'react';
import { Customer } from '../types';
import { Plus, Search, Edit2, Wallet, Trash2, X, DollarSign, UserCheck } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { appToast } from './AppFeedbackProvider';
import { useGenieMotion } from '../lib/genieMotion';

interface CustomersViewProps {
  customers: Customer[];
  isDark: boolean;
  onAddCustomer: (c: Customer) => void;
  onUpdateCustomer: (c: Customer) => void;
  onDeleteCustomer: (id: string) => void;
  onAddCashTransaction?: (t: any) => void; // To add to finance box when debt is paid
}

export function CustomersView({
  customers,
  isDark,
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onAddCashTransaction
}: CustomersViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const customerGenie = useGenieMotion(showModal);
  const payGenie = useGenieMotion(showPayModal);

  const [formData, setFormData] = useState<Partial<Customer>>({
    name: '', documentId: '', email: '', phone: '', address: '', creditBalance: 0, creditLimit: 0
  });

  const [payAmount, setPayAmount] = useState<number>(0);

  const filtered = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.documentId.includes(searchTerm)
  );

  const handleSave = () => {
    if (!formData.name || !formData.documentId) return;
    
    if (editingCustomer) {
      onUpdateCustomer({ ...editingCustomer, ...formData } as Customer);
    } else {
      onAddCustomer({
        ...formData,
        id: `cust_${Date.now()}`,
        createdAt: new Date().toISOString(),
        creditBalance: formData.creditBalance || 0
      } as Customer);
    }
    setShowModal(false);
  };

  const handlePayDebt = () => {
    if (!editingCustomer || payAmount <= 0) return;
    
    const maxPayable = editingCustomer.creditBalance; // They owe positive value (debt)
    if (payAmount > maxPayable) {
      appToast("El abono no puede superar la deuda actual.", 'warning');
      return;
    }

    onUpdateCustomer({
      ...editingCustomer,
      creditBalance: editingCustomer.creditBalance - payAmount
    });

    if (onAddCashTransaction) {
      onAddCashTransaction({
        id: `trans_${Date.now()}`,
        type: 'in',
        category: 'Abono Crédito Cliente',
        amount: payAmount,
        description: `Abono deuda de ${editingCustomer.name}`,
        date: new Date().toISOString()
      });
    }

    setShowPayModal(false);
    setPayAmount(0);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-display font-black text-2xl">Billetera de Clientes</h2>
          <p className={cn("text-sm", isDark ? "text-slate-300" : "text-slate-600")}>Gestiona cuentas corrientes y deudores.</p>
        </div>
        <button
          onClick={() => {
            setEditingCustomer(null);
            setFormData({ name: '', documentId: '', email: '', phone: '', address: '', creditBalance: 0, creditLimit: 0 });
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 bg-brand-gold text-brand-blue-dark font-bold rounded-xl hover:bg-yellow-500 transition-colors"
        >
          <Plus size={18} /> Nuevo Cliente
        </button>
      </div>

      <div className="relative">
        <Search className={cn("absolute left-3 top-1/2 -translate-y-1/2", isDark ? "text-slate-300" : "text-slate-500")} size={18} />
        <input
          type="text"
          placeholder="Buscar por nombre o RUT..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className={cn("w-full pl-10 pr-4 py-3 rounded-xl border focus:outline-none transition-all", isDark ? "bg-white/5 border-white/10 text-white" : "bg-white border-gray-200 text-gray-900")}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(c => (
          <div key={c.id} className={cn("p-5 rounded-2xl border flex flex-col gap-3 relative overflow-hidden", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
            <div className="flex justify-between items-start mb-2">
              <div>
                <h3 className="font-bold text-lg flex items-center gap-2 truncate pr-6">{c.name} {c.creditBalance > 0 && <UserCheck size={16} className="text-red-500"/>}</h3>
                <p className={cn("text-xs font-mono", isDark ? "text-slate-300" : "text-slate-600")}>{c.documentId}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => { setEditingCustomer(c); setFormData(c); setShowModal(true); }} className={cn("p-1.5 hover:text-brand-gold transition-colors", isDark ? "text-slate-300" : "text-slate-600")}><Edit2 size={16}/></button>
                <button onClick={() => onDeleteCustomer(c.id)} className={cn("p-1.5 hover:text-red-500 transition-colors", isDark ? "text-slate-300" : "text-slate-600")}><Trash2 size={16}/></button>
              </div>
            </div>

            <div className={cn("p-4 rounded-xl flex items-center justify-between border", c.creditBalance > 0 ? "bg-red-500/10 border-red-500/25" : (isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200"))}>
               <div>
                  <p className={cn("text-[10px] font-bold uppercase", isDark ? "text-slate-300" : "text-slate-600")}>Deuda / Saldo</p>
                  <p className={cn("font-mono text-xl font-black", c.creditBalance > 0 ? "text-red-700 dark:text-red-400" : (isDark ? "text-white" : "text-gray-900"))}>${c.creditBalance.toLocaleString('es-CL')}</p>
               </div>
               
               {c.creditBalance > 0 && (
                 <button 
                  onClick={() => { setEditingCustomer(c); setPayAmount(c.creditBalance); setShowPayModal(true); }}
                  className="px-3 py-2 bg-red-600 text-white font-bold text-xs rounded-lg hover:bg-red-700 shadow-md">
                   ABONAR
                 </button>
               )}
            </div>

            <div className={cn("grid grid-cols-2 gap-2 text-xs", isDark ? "text-slate-300" : "text-slate-600")}>
               {c.phone && <p>📞 {c.phone}</p>}
               {c.email && <p className="truncate">✉️ {c.email}</p>}
               {c.address && <p className="col-span-2 truncate">📍 {c.address}</p>}
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
            <motion.div {...customerGenie.panelProps} initial={customerGenie.panelInitial} animate={customerGenie.panelAnimate} exit={customerGenie.panelExit} className={cn("w-full max-w-lg p-6 rounded-2xl shadow-xl", isDark ? "bg-brand-blue border border-white/10" : "bg-white border border-gray-100")}>
              <h3 className="text-xl font-black mb-4">{editingCustomer ? 'Editar Cliente' : 'Nuevo Cliente'}</h3>
              <div className="space-y-4">
                <input placeholder="RUT / NIT" value={formData.documentId} onChange={e => setFormData({...formData, documentId: e.target.value})} className={cn("w-full px-3 py-2.5 rounded-xl border focus:outline-none", isDark ? "bg-black/30 border-white/10" : "bg-gray-50 border-gray-200")} />
                <input placeholder="Nombre / Razón Social" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className={cn("w-full px-3 py-2.5 rounded-xl border focus:outline-none", isDark ? "bg-black/30 border-white/10" : "bg-gray-50 border-gray-200")} />
                <input placeholder="Correo electrónico" type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className={cn("w-full px-3 py-2.5 rounded-xl border focus:outline-none", isDark ? "bg-black/30 border-white/10" : "bg-gray-50 border-gray-200")} />
                <input placeholder="Teléfono" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className={cn("w-full px-3 py-2.5 rounded-xl border focus:outline-none", isDark ? "bg-black/30 border-white/10" : "bg-gray-50 border-gray-200")} />
                <input placeholder="Dirección" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className={cn("w-full px-3 py-2.5 rounded-xl border focus:outline-none", isDark ? "bg-black/30 border-white/10" : "bg-gray-50 border-gray-200")} />
                {!editingCustomer && (
                  <div className="flex flex-col">
                    <label className={cn("text-xs uppercase font-bold mb-1", isDark ? "text-slate-300" : "text-slate-600")}>Deuda Inicial</label>
                    <input type="number" placeholder="0" value={formData.creditBalance} onChange={e => setFormData({...formData, creditBalance: Number(e.target.value)})} className={cn("w-full px-3 py-2.5 rounded-xl border focus:outline-none", isDark ? "bg-black/30 border-white/10" : "bg-gray-50 border-gray-200")} />
                  </div>
                )}
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setShowModal(false)} className={cn("flex-1 py-3 font-bold rounded-xl transition-colors", isDark ? "text-slate-200 hover:bg-white/10" : "text-slate-700 hover:bg-gray-100")}>Cancelar</button>
                <button onClick={handleSave} className="flex-[2] py-3 bg-brand-gold text-brand-blue-dark font-bold rounded-xl">Guardar Cliente</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPayModal && editingCustomer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
            <motion.div {...payGenie.panelProps} initial={payGenie.panelInitial} animate={payGenie.panelAnimate} exit={payGenie.panelExit} className={cn("w-full max-w-sm p-6 rounded-2xl shadow-xl text-center", isDark ? "bg-brand-blue border border-white/10" : "bg-white border border-gray-100")}>
              <div className="w-16 h-16 bg-red-500/10 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-4"><DollarSign size={32}/></div>
              <h3 className="text-xl font-black mb-1">Abonar Deuda</h3>
              <p className={cn("text-sm mb-6", isDark ? "text-slate-300" : "text-slate-600")}>{editingCustomer.name}</p>

              <div className="bg-black/5 dark:bg-white/5 p-4 rounded-xl mb-6">
                 <p className={cn("text-xs uppercase font-bold mb-1", isDark ? "text-slate-300" : "text-slate-600")}>Deuda Total</p>
                 <p className="text-2xl font-black text-red-700 dark:text-red-400 mb-4">${editingCustomer.creditBalance.toLocaleString('es-CL')}</p>
                 
                 <label className={cn("text-xs uppercase font-bold mb-1 block text-left", isDark ? "text-slate-300" : "text-slate-600")}>Monto a Abonar</label>
                 <input 
                   type="number" 
                   value={payAmount || ''} 
                   onChange={e => setPayAmount(Number(e.target.value))}
                   className={cn("w-full px-3 py-3 text-lg font-mono font-bold rounded-xl border focus:outline-none text-right", isDark ? "bg-black/30 border-white/10 text-white" : "bg-white border-gray-200 text-gray-900")} 
                 />
              </div>

              <div className="flex gap-3">
                <button onClick={() => setShowPayModal(false)} className={cn("flex-1 py-3 font-bold rounded-xl transition-colors", isDark ? "text-slate-200 hover:bg-white/10" : "text-slate-700 hover:bg-gray-100")}>Cancelar</button>
                <button onClick={handlePayDebt} className="flex-[2] py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl transition-colors">Confirmar Abono</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
