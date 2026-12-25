import React, { useState } from 'react';
import { LoyaltyCampaign, Product } from '../types';
import { Plus, Edit2, Trash2, Gift, Search, Tag, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { appConfirm } from './AppFeedbackProvider';
import { useGenieMotion } from '../lib/genieMotion';

interface LoyaltyCampaignsViewProps {
  campaigns: LoyaltyCampaign[];
  products: Product[];
  onAdd: (campaign: LoyaltyCampaign) => void;
  onUpdate: (campaign: LoyaltyCampaign) => void;
  onDelete: (id: string) => void;
  isDark: boolean;
}

export function LoyaltyCampaignsView({ campaigns, products, onAdd, onUpdate, onDelete, isDark }: LoyaltyCampaignsViewProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const campaignGenie = useGenieMotion(isEditing);
  const [currentCampaign, setCurrentCampaign] = useState<Partial<LoyaltyCampaign>>({
    name: '',
    description: '',
    isActive: true,
    targetProductId: '',
    requiredQuantity: 5,
    rewardType: 'free_product',
    rewardProductId: '',
    rewardValue: 0
  });

  const filteredCampaigns = campaigns.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()));

  const handleSave = () => {
    if (!currentCampaign.name || !currentCampaign.targetProductId || !currentCampaign.requiredQuantity) return;
    
    if (currentCampaign.id) {
      onUpdate(currentCampaign as LoyaltyCampaign);
    } else {
      onAdd({
        ...currentCampaign,
        id: `camp_${Date.now()}`,
        createdAt: new Date().toISOString()
      } as LoyaltyCampaign);
    }
    setIsEditing(false);
  };

  const getProductName = (id: string) => products.find(p => p.id === id)?.name || 'Producto Desconocido';

  return (
    <div className="p-6 h-full flex flex-col max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold font-display flex items-center gap-2">
            <Gift className="text-brand-gold" />
            Campañas de Fidelización
          </h2>
          <p className={cn("text-sm mt-1", isDark ? "text-slate-300" : "text-slate-600")}>Premiar a clientes frecuentes automáticamente.</p>
        </div>
        <button
          onClick={() => {
            setCurrentCampaign({
              name: '', description: '', isActive: true, targetProductId: '',
              requiredQuantity: 5, rewardType: 'free_product', rewardProductId: '', rewardValue: 0
            });
            setIsEditing(true);
          }}
          className="bg-brand-gold text-brand-blue-dark px-4 py-2 rounded-xl font-bold hover:brightness-110 flex items-center gap-2"
        >
          <Plus size={18} />
          Nueva Campaña
        </button>
      </div>

      <div className="relative mb-6">
        <Search className={cn("absolute left-3 top-1/2 -translate-y-1/2", isDark ? "text-slate-300" : "text-slate-500")} size={20} />
        <input
          type="text"
          placeholder="Buscar campañas..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className={cn(
            "w-full pl-10 pr-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-brand-gold",
            isDark ? "bg-black/20 border-white/10 text-white" : "bg-white border-gray-200 text-gray-900"
          )}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCampaigns.map(camp => (
          <div key={camp.id} className={cn("p-4 rounded-xl border relative", isDark ? "border-white/10 bg-white/5" : "border-gray-200 bg-white")}>
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-bold text-lg pr-8">{camp.name}</h3>
              <div className="flex items-center gap-1 absolute top-4 right-4">
                <button onClick={() => { setCurrentCampaign(camp); setIsEditing(true); }} className={cn("p-1.5 hover:text-brand-gold transition-colors", isDark ? "text-slate-300" : "text-slate-600")}>
                  <Edit2 size={16} />
                </button>
                <button onClick={async () => { const confirmed = await appConfirm({ title: 'Eliminar campaña', message: '¿Eliminar campaña?', confirmLabel: 'Eliminar', variant: 'danger' }); if (confirmed) onDelete(camp.id); }} className={cn("p-1.5 hover:text-red-500 transition-colors", isDark ? "text-slate-300" : "text-slate-600")}>
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <span className={cn("text-xs font-bold px-2 py-0.5 rounded-full", camp.isActive ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-slate-500/15 text-slate-700 dark:text-slate-300")}>
              {camp.isActive ? 'Activa' : 'Inactiva'}
            </span>
            <p className={cn("text-sm mt-2 line-clamp-2", isDark ? "text-slate-300" : "text-slate-600")}>{camp.description}</p>
            
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <Tag size={14} className="text-brand-gold" />
                <span><span className={isDark ? "text-slate-300" : "text-slate-600"}>Requisito:</span> <b>{camp.requiredQuantity}x</b> {getProductName(camp.targetProductId)}</span>
              </div>
              <div className="flex items-center gap-2">
                <Gift size={14} className="text-emerald-600 dark:text-emerald-400" />
                <span>
                  <span className={isDark ? "text-slate-300" : "text-slate-600"}>Premio:</span>{' '}
                  {camp.rewardType === 'free_product' 
                    ? <b>1x {getProductName(camp.rewardProductId || '')} (Gratis)</b>
                    : <b>{camp.rewardValue}% de Dcto.</b>
                  }
                </span>
              </div>
            </div>
          </div>
        ))}
        {filteredCampaigns.length === 0 && (
          <div className={cn("col-span-full py-12 text-center", isDark ? "text-slate-300" : "text-slate-600")}>
            No se encontraron campañas.
          </div>
        )}
      </div>

      <AnimatePresence>
        {isEditing && (
          <motion.div
            initial={campaignGenie.backdropInitial}
            animate={campaignGenie.backdropAnimate}
            exit={campaignGenie.backdropExit}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              {...campaignGenie.panelProps}
              initial={campaignGenie.panelInitial}
              animate={campaignGenie.panelAnimate}
              exit={campaignGenie.panelExit}
              className={cn(
                "w-full max-w-lg p-6 rounded-2xl shadow-2xl",
                isDark ? "bg-gray-900 border border-white/10" : "bg-white"
              )}
            >
              <h3 className="text-xl font-bold mb-4">{currentCampaign.id ? 'Editar Campaña' : 'Nueva Campaña'}</h3>
              
              <div className="space-y-4">
                <div>
                  <label className={cn("text-xs font-bold uppercase mb-1 block", isDark ? "text-slate-300" : "text-slate-600")}>Nombre</label>
                  <input
                    type="text"
                    value={currentCampaign.name}
                    onChange={e => setCurrentCampaign({...currentCampaign, name: e.target.value})}
                    className={cn("w-full p-2 rounded-lg border", isDark ? "bg-black/20 border-white/20 text-white" : "bg-gray-50 border-gray-200 text-gray-900")}
                  />
                </div>
                <div>
                  <label className={cn("text-xs font-bold uppercase mb-1 block", isDark ? "text-slate-300" : "text-slate-600")}>Descripción</label>
                  <textarea
                    value={currentCampaign.description}
                    onChange={e => setCurrentCampaign({...currentCampaign, description: e.target.value})}
                    className={cn("w-full p-2 rounded-lg border", isDark ? "bg-black/20 border-white/20 text-white" : "bg-gray-50 border-gray-200 text-gray-900")}
                    rows={2}
                  />
                </div>
                
                <div className="p-4 rounded-xl bg-brand-gold/5 border border-brand-gold/20 space-y-4">
                  <h4 className="font-bold text-sm uppercase text-brand-gold">Condición de Compra</h4>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className={cn("text-xs font-bold uppercase mb-1 block", isDark ? "text-slate-300" : "text-slate-600")}>Producto a comprar</label>
                      <select
                        value={currentCampaign.targetProductId}
                        onChange={e => setCurrentCampaign({...currentCampaign, targetProductId: e.target.value})}
                        className={cn("w-full p-2 rounded-lg border", isDark ? "bg-black/20 border-white/20 text-white" : "bg-white border-gray-200 text-gray-900")}
                      >
                        <option value="">Seleccionar...</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={cn("text-xs font-bold uppercase mb-1 block", isDark ? "text-slate-300" : "text-slate-600")}>Cantidad Req.</label>
                      <input
                        type="number"
                        min="1"
                        value={currentCampaign.requiredQuantity}
                        onChange={e => setCurrentCampaign({...currentCampaign, requiredQuantity: parseInt(e.target.value) || 1})}
                        className={cn("w-full p-2 rounded-lg border", isDark ? "bg-black/20 border-white/20 text-white" : "bg-white border-gray-200 text-gray-900")}
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-4">
                  <h4 className="font-bold text-sm uppercase text-emerald-700 dark:text-emerald-400">Recompensa Automática</h4>
                  <div>
                    <label className={cn("text-xs font-bold uppercase mb-1 block", isDark ? "text-slate-300" : "text-slate-600")}>Tipo de Recompensa</label>
                    <select
                      value={currentCampaign.rewardType}
                      onChange={e => setCurrentCampaign({...currentCampaign, rewardType: e.target.value as any})}
                      className={cn("w-full p-2 rounded-lg border", isDark ? "bg-black/20 border-white/20 text-white" : "bg-white border-gray-200 text-gray-900")}
                    >
                      <option value="free_product">Producto Gratis</option>
                      <option value="discount_percentage">Descuento en Porcentaje (%)</option>
                    </select>
                  </div>
                  
                  {currentCampaign.rewardType === 'free_product' ? (
                    <div>
                      <label className={cn("text-xs font-bold uppercase mb-1 block", isDark ? "text-slate-300" : "text-slate-600")}>Producto de Regalo</label>
                      <select
                        value={currentCampaign.rewardProductId}
                        onChange={e => setCurrentCampaign({...currentCampaign, rewardProductId: e.target.value})}
                        className={cn("w-full p-2 rounded-lg border", isDark ? "bg-black/20 border-white/20 text-white" : "bg-white border-gray-200 text-gray-900")}
                      >
                        <option value="">Seleccionar...</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className={cn("text-xs font-bold uppercase mb-1 block", isDark ? "text-slate-300" : "text-slate-600")}>Porcentaje de Descuento (%) sobre el producto a comprar</label>
                      <input
                        type="number"
                        min="1" max="100"
                        value={currentCampaign.rewardValue}
                        onChange={e => setCurrentCampaign({...currentCampaign, rewardValue: parseInt(e.target.value) || 0})}
                        className={cn("w-full p-2 rounded-lg border", isDark ? "bg-black/20 border-white/20 text-white" : "bg-white border-gray-200 text-gray-900")}
                      />
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-2 cursor-pointer mt-4">
                  <input
                    type="checkbox"
                    checked={currentCampaign.isActive}
                    onChange={e => setCurrentCampaign({...currentCampaign, isActive: e.target.checked})}
                    className="w-5 h-5 rounded border-gray-300 text-brand-gold focus:ring-brand-gold"
                  />
                  <span className="font-bold">Campaña Activa</span>
                </label>
              </div>

              <div className="flex gap-3 justify-end mt-6">
                <button
                  onClick={() => setIsEditing(false)}
                  className={cn("px-4 py-2 rounded-lg font-bold transition-colors", isDark ? "text-slate-200 hover:bg-white/10" : "text-slate-700 hover:bg-gray-100")}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSave}
                  className="px-6 py-2 rounded-lg font-bold bg-brand-gold text-brand-blue-dark hover:brightness-110"
                >
                  Guardar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
