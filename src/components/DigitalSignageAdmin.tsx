import React, { useState } from 'react';
import { motion } from 'motion/react';
import { DisplayScreen, Product, DisplayItem } from '../types';
import { cn } from '../lib/utils';
import { MonitorPlay, Plus, Settings, Image as ImageIcon, Trash2, Save, Edit3, Monitor, Copy, Link, LayoutGrid, X } from 'lucide-react';
import { appConfirm } from './AppFeedbackProvider';

interface DigitalSignageAdminProps {
  screens: DisplayScreen[];
  products: Product[];
  isDark: boolean;
  onAddScreen: (screen: DisplayScreen) => void;
  onUpdateScreen: (screen: DisplayScreen) => void;
  onDeleteScreen: (id: string) => void;
}

export function DigitalSignageAdmin({
  screens,
  products,
  isDark,
  onAddScreen,
  onUpdateScreen,
  onDeleteScreen
}: DigitalSignageAdminProps) {
  const [editingScreen, setEditingScreen] = useState<DisplayScreen | null>(null);

  const handleCreateNew = () => {
    const newScreen: DisplayScreen = {
      id: `screen_${Date.now()}`,
      name: `Nueva Pantalla`,
      type: 'rotating',
      durationSeconds: 10,
      items: [],
      theme: {
        backgroundColor: '#000000',
        textColor: '#ffffff',
        primaryColor: '#FFB800',
        fontFamily: 'system-ui'
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    onAddScreen(newScreen);
    setEditingScreen(newScreen);
  };

  const handleSave = () => {
    if (editingScreen) {
      onUpdateScreen({ ...editingScreen, updatedAt: new Date().toISOString() });
      setEditingScreen(null);
    }
  };

  if (editingScreen) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-2xl">Editar Pantalla</h2>
            <p className="text-sm opacity-70">Personaliza el diseño, los colores y los productos que se mostrarán en esta pantalla.</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setEditingScreen(null)}
              className="px-4 py-2 font-bold text-sm bg-gray-200 dark:bg-white/10 rounded-xl"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 font-bold text-sm bg-brand-gold text-brand-blue-dark rounded-xl flex items-center gap-2"
            >
              <Save size={16} /> Guardar Cambios
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-6">
            <div className={cn("p-6 rounded-3xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
              <h3 className="font-bold mb-4 flex items-center gap-2"><Settings size={18} className="text-brand-gold" /> Configuración General</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold uppercase tracking-widest opacity-70 mb-1 block">Nombre de la Pantalla</label>
                  <input
                    type="text"
                    value={editingScreen.name}
                    onChange={(e) => setEditingScreen({ ...editingScreen, name: e.target.value })}
                    className={cn("w-full px-3 py-2 text-sm rounded-lg border font-bold focus:outline-none", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest opacity-70 mb-1 block">Comportamiento</label>
                    <select
                      value={editingScreen.type}
                      onChange={(e) => setEditingScreen({ ...editingScreen, type: e.target.value as 'static' | 'rotating' })}
                      className={cn("w-full px-3 py-2 text-sm rounded-lg border font-bold focus:outline-none", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}
                    >
                      <option value="static">Estático (Cuadrícula)</option>
                      <option value="rotating">Rotatorio (Carrusel)</option>
                    </select>
                  </div>
                  {editingScreen.type === 'rotating' && (
                    <div>
                      <label className="text-xs font-bold uppercase tracking-widest opacity-70 mb-1 block">Segundos x Slide</label>
                      <input
                        type="number"
                        min={1}
                        value={editingScreen.durationSeconds}
                        onChange={(e) => setEditingScreen({ ...editingScreen, durationSeconds: parseInt(e.target.value) || 10 })}
                        className={cn("w-full px-3 py-2 text-sm rounded-lg border font-bold focus:outline-none", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className={cn("p-6 rounded-3xl border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
              <h3 className="font-bold mb-4 flex items-center gap-2"><ImageIcon size={18} className="text-brand-gold" /> Tema y Apariencia</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest opacity-70 mb-1 block">Color de Fondo</label>
                    <input
                      type="color"
                      value={editingScreen.theme.backgroundColor}
                      onChange={(e) => setEditingScreen({ ...editingScreen, theme: { ...editingScreen.theme, backgroundColor: e.target.value } })}
                      className="w-full h-10 rounded-lg cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest opacity-70 mb-1 block">Color de Texto</label>
                    <input
                      type="color"
                      value={editingScreen.theme.textColor}
                      onChange={(e) => setEditingScreen({ ...editingScreen, theme: { ...editingScreen.theme, textColor: e.target.value } })}
                      className="w-full h-10 rounded-lg cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-widest opacity-70 mb-1 block">Color Acento</label>
                    <input
                      type="color"
                      value={editingScreen.theme.primaryColor}
                      onChange={(e) => setEditingScreen({ ...editingScreen, theme: { ...editingScreen.theme, primaryColor: e.target.value } })}
                      className="w-full h-10 rounded-lg cursor-pointer"
                    />
                  </div>
                  <div>
                     <label className="text-xs font-bold uppercase tracking-widest opacity-70 mb-1 block">Fuente</label>
                     <select
                       value={editingScreen.theme.fontFamily}
                       onChange={(e) => setEditingScreen({ ...editingScreen, theme: { ...editingScreen.theme, fontFamily: e.target.value } })}
                       className={cn("w-full px-3 py-2 text-sm rounded-lg border font-bold focus:outline-none", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}
                     >
                       <option value="system-ui">Predeterminada</option>
                       <option value="'Bebas Neue', cursive">Bebas Neue (Moderna/Display)</option>
                       <option value="'Space Grotesk', sans-serif">Space Grotesk (Tech)</option>
                       <option value="'Playfair Display', serif">Playfair (Elegante)</option>
                       <option value="'Comic Sans MS', cursive">Comic Sans (Divertida)</option>
                     </select>
                  </div>
                </div>
                <div>
                  <label className={cn("text-xs font-bold uppercase tracking-widest mb-1 block", isDark ? "text-gray-300" : "text-gray-600")}>URL Imagen, Video o YouTube para el Fondo (Opcional)</label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={editingScreen.theme.backgroundImage || ''}
                    onChange={(e) => setEditingScreen({ ...editingScreen, theme: { ...editingScreen.theme, backgroundImage: e.target.value } })}
                    className={cn("w-full px-3 py-2 text-sm rounded-lg border focus:outline-none", isDark ? "bg-black/20 border-white/15 text-white placeholder:text-slate-400" : "bg-gray-50 border-gray-300 text-gray-900 placeholder:text-slate-500")}
                  />
                  <p className={cn("text-[11px] mt-1", isDark ? "text-slate-300" : "text-slate-600")}>Si usas un enlace de YouTube o video (mp4), se reproducirá en loop automáticamente.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className={cn("p-6 rounded-3xl border h-full flex flex-col", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold flex items-center gap-2"><LayoutGrid size={18} className="text-brand-gold" /> Elementos a Mostrar</h3>
                <button
                  onClick={() => {
                    const newItem: DisplayItem = {
                      id: `item_${Date.now()}`,
                      type: 'product'
                    };
                    setEditingScreen({ ...editingScreen, items: [...editingScreen.items, newItem] });
                  }}
                  className="px-3 py-1.5 bg-brand-gold/10 text-brand-gold rounded-lg font-bold text-xs flex items-center gap-1 hover:bg-brand-gold/20"
                >
                  <Plus size={14} /> Añadir Elemento
                </button>
              </div>

              <div className="space-y-3 flex-1 overflow-y-auto">
                {editingScreen.items.length === 0 ? (
                  <div className={cn("h-40 flex flex-col items-center justify-center text-center border-2 border-dashed rounded-xl", isDark ? "border-white/20 text-gray-300" : "border-gray-300 text-gray-600")}>
                    <MonitorPlay size={32} className="mb-2 opacity-70" />
                    <p className="text-sm font-bold">No hay elementos agregados</p>
                    <p className="text-xs">Añade productos o promociones personalizadas.</p>
                  </div>
                ) : (
                  editingScreen.items.map((item, index) => (
                    <div key={item.id} className={cn("p-4 rounded-xl border flex gap-4 relative", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}>
                      <button 
                        type="button"
                        onClick={() => setEditingScreen({ ...editingScreen, items: editingScreen.items.filter(i => i.id !== item.id) })}
                        aria-label="Eliminar elemento"
                        className={cn("absolute top-1 right-1 min-h-[40px] min-w-[40px] flex items-center justify-center p-1 hover:text-red-500 rounded-full hover:bg-red-500/10 transition-colors cursor-pointer", isDark ? "text-slate-300" : "text-slate-600")}
                      >
                        <Trash2 size={16} />
                      </button>
                      
                      <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                        <div>
                           <label className="text-[11px] font-bold uppercase tracking-widest opacity-80 mb-1 block">Tipo de Elemento</label>
                           <select
                             value={item.type}
                             onChange={(e) => {
                               const newItems = [...editingScreen.items];
                               newItems[index] = { ...newItems[index], type: e.target.value as 'product' | 'custom' };
                               setEditingScreen({ ...editingScreen, items: newItems });
                             }}
                             className={cn("w-full px-2 py-1.5 text-xs rounded-lg border font-bold focus:outline-none", isDark ? "bg-black/40 border-white/10" : "bg-white border-gray-300")}
                           >
                             <option value="product">Producto del Inventario</option>
                             <option value="custom">Promoción Personalizada</option>
                           </select>
                        </div>
                        
                        {item.type === 'product' ? (
                          <div>
                            <label className="text-[10px] font-bold uppercase tracking-widest opacity-70 mb-1 block">Seleccionar Producto</label>
                            <select
                              value={item.productId || ''}
                              onChange={(e) => {
                                const newItems = [...editingScreen.items];
                                newItems[index] = { ...newItems[index], productId: e.target.value };
                                setEditingScreen({ ...editingScreen, items: newItems });
                              }}
                              className={cn("w-full px-2 py-1.5 text-xs rounded-lg border font-bold focus:outline-none", isDark ? "bg-black/40 border-white/10" : "bg-white border-gray-300")}
                            >
                              <option value="">Seleccione un producto...</option>
                              {products.filter(p => !p.type || p.type === 'final' || p.type === 'service').map(p => (
                                <option key={p.id} value={p.id}>{p.name} (${p.price})</option>
                              ))}
                            </select>
                          </div>
                        ) : (
                          <div className="space-y-2 md:col-span-2 grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[10px] font-bold uppercase tracking-widest opacity-70 mb-1 block">Título Promocional</label>
                              <input
                                type="text"
                                value={item.title || ''}
                                onChange={(e) => {
                                  const newItems = [...editingScreen.items];
                                  newItems[index] = { ...newItems[index], title: e.target.value };
                                  setEditingScreen({ ...editingScreen, items: newItems });
                                }}
                                className={cn("w-full px-2 py-1.5 text-xs rounded-lg border focus:outline-none", isDark ? "bg-black/40 border-white/10" : "bg-white border-gray-300")}
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold uppercase tracking-widest opacity-70 mb-1 block">Subtítulo / Descripción</label>
                              <input
                                type="text"
                                value={item.subtitle || ''}
                                onChange={(e) => {
                                  const newItems = [...editingScreen.items];
                                  newItems[index] = { ...newItems[index], subtitle: e.target.value };
                                  setEditingScreen({ ...editingScreen, items: newItems });
                                }}
                                className={cn("w-full px-2 py-1.5 text-xs rounded-lg border focus:outline-none", isDark ? "bg-black/40 border-white/10" : "bg-white border-gray-300")}
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold uppercase tracking-widest opacity-70 mb-1 block">URL de Imagen HD</label>
                              <input
                                type="text"
                                value={item.imageUrl || ''}
                                onChange={(e) => {
                                  const newItems = [...editingScreen.items];
                                  newItems[index] = { ...newItems[index], imageUrl: e.target.value };
                                  setEditingScreen({ ...editingScreen, items: newItems });
                                }}
                                className={cn("w-full px-2 py-1.5 text-xs rounded-lg border focus:outline-none", isDark ? "bg-black/40 border-white/10" : "bg-white border-gray-300")}
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-bold uppercase tracking-widest opacity-70 mb-1 block">Precio Especial (Opcional)</label>
                              <input
                                type="number"
                                value={item.price || ''}
                                onChange={(e) => {
                                  const newItems = [...editingScreen.items];
                                  newItems[index] = { ...newItems[index], price: parseInt(e.target.value) || undefined };
                                  setEditingScreen({ ...editingScreen, items: newItems });
                                }}
                                className={cn("w-full px-2 py-1.5 text-xs rounded-lg border focus:outline-none", isDark ? "bg-black/40 border-white/10" : "bg-white border-gray-300")}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-2xl">Pantallas Digitales (Exhibición)</h2>
          <p className={cn("text-sm", isDark ? "text-gray-300" : "text-gray-600")}>Administra los carteles digitales, televisores o tablets de exhibición para clientes.</p>
        </div>
        <button
          onClick={handleCreateNew}
          className="px-4 py-2 font-bold text-sm bg-brand-gold text-brand-blue-dark rounded-xl flex items-center gap-2 hover:bg-yellow-500 transition-colors"
        >
          <Plus size={16} /> Nueva Pantalla
        </button>
      </div>

      {screens.length === 0 ? (
        <div className={cn("p-12 text-center rounded-3xl border border-dashed", isDark ? "border-white/20 bg-white/5 text-gray-200" : "border-gray-300 bg-gray-50 text-gray-700")}>
          <MonitorPlay size={48} className="mx-auto mb-4 opacity-70" />
          <h3 className="text-lg font-bold mb-2">No hay pantallas configuradas</h3>
          <p className={cn("text-sm mb-6 max-w-md mx-auto", isDark ? "text-gray-300" : "text-gray-600")}>
            Crea pantallas digitales para exhibir tu carta, promociones o productos más vendidos en los televisores de tu local.
          </p>
          <button
            onClick={handleCreateNew}
            className="px-6 py-3 font-bold text-sm bg-brand-gold text-brand-blue-dark rounded-xl mx-auto"
          >
            Crear Primera Pantalla
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {screens.map(screen => (
            <motion.div
              key={screen.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className={cn("p-6 rounded-3xl border flex flex-col relative group transition-all hover:shadow-lg", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}
            >
              <div className="absolute top-4 right-4 flex gap-2">
                <button
                  onClick={() => setEditingScreen(screen)}
                  className="p-2 bg-black/5 dark:bg-white/5 text-gray-500 hover:text-brand-gold rounded-xl transition-colors"
                  title="Editar pantalla"
                >
                  <Edit3 size={16} />
                </button>
                <button
                  onClick={async () => {
                    const confirmed = await appConfirm({
                      title: 'Eliminar pantalla',
                      message: '¿Seguro que deseas eliminar esta pantalla?',
                      confirmLabel: 'Eliminar',
                      variant: 'danger',
                    });
                    if (confirmed) {
                      onDeleteScreen(screen.id);
                    }
                  }}
                  className="p-2 bg-black/5 dark:bg-white/5 text-gray-500 hover:text-red-500 rounded-xl transition-colors"
                  title="Eliminar"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="mb-4">
                <Monitor size={32} className="text-brand-gold mb-2" />
                <h3 className="font-bold text-lg">{screen.name}</h3>
                <p className="text-xs opacity-70 uppercase tracking-widest">{screen.type === 'rotating' ? 'Carrusel Rotatorio' : 'Cuadrícula Estática'}</p>
              </div>

              <div className="space-y-2 mb-6 flex-1">
                <div className="flex justify-between text-sm">
                  <span className="opacity-70">Elementos:</span>
                  <span className="font-bold">{screen.items.length}</span>
                </div>
                {screen.type === 'rotating' && (
                  <div className="flex justify-between text-sm">
                    <span className="opacity-70">Transición:</span>
                    <span className="font-bold">{screen.durationSeconds}s</span>
                  </div>
                )}
                <div className="flex gap-1 mt-2">
                   <div className="w-6 h-6 rounded-full border border-black/10" style={{ backgroundColor: screen.theme.backgroundColor }} title="Fondo" />
                   <div className="w-6 h-6 rounded-full border border-black/10 flex items-center justify-center text-[10px] font-bold" style={{ backgroundColor: screen.theme.backgroundColor, color: screen.theme.textColor }} title="Texto">A</div>
                   <div className="w-6 h-6 rounded-full border border-black/10" style={{ backgroundColor: screen.theme.primaryColor }} title="Acento" />
                </div>
              </div>

              <div className="pt-4 border-t border-black/10 dark:border-white/10">
                <button
                  onClick={() => {
                    // Abrir en nueva ventana
                    window.open(`/?display=${screen.id}`, '_blank');
                  }}
                  className="w-full px-4 py-2 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 rounded-xl text-sm font-bold flex justify-center items-center gap-2 transition-colors"
                >
                  <MonitorPlay size={16} /> Lanzar en esta o nueva pantalla
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
