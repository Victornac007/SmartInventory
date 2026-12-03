import React, { useState, useMemo } from 'react';
import { Product, Category, UserProfile, RecipeItem, MovementType, StockMovement } from '../types';
import { Plus, Edit2, Trash2, Search, AlertCircle, ShoppingCart, Settings2, X, PlusCircle, Trash } from 'lucide-react';
import { cn } from '../lib/utils';
import { hasPermission } from '../lib/permissions';

interface MenuViewProps {
  products: Product[];
  categories: Category[];
  isDark: boolean;
  userProfile: UserProfile | null;
  onAddProduct: (p: Product) => void;
  onUpdateProduct: (id: string, p: Partial<Product>) => void;
  onDeleteProduct: (id: string) => void;
  onOpenProductModal: () => void;
  onEditProduct: (p: Product) => void;
}

export function MenuView({ products, categories, isDark, userProfile, onAddProduct, onUpdateProduct, onDeleteProduct, onOpenProductModal, onEditProduct }: MenuViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // Configuration Modal State
  const [configModalProduct, setConfigModalProduct] = useState<Product | null>(null);
  const [configActiveTab, setConfigActiveTab] = useState<'inventory' | 'modifiers'>('inventory');

  const canEdit = hasPermission(userProfile, 'module_inventory');

  const menuItems = useMemo(() => {
    return products.filter(p => p.type === 'final');
  }, [products]);

  const ingredients = useMemo(() => {
    return products.filter(p => p.type === 'insumo');
  }, [products]);

  const productsMap = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach(p => map.set(p.id, p));
    return map;
  }, [products]);

  const filteredItems = useMemo(() => {
    return menuItems.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || p.categoryId === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [menuItems, searchTerm, selectedCategory]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold">La Carta / Menú</h2>
          <p className={cn("text-sm", isDark ? "text-slate-300" : "text-slate-600")}>Gestión de productos finales, recetas y disponibilidad.</p>
        </div>
        {canEdit && (
          <button 
            onClick={onOpenProductModal}
            className="bg-brand-gold text-brand-blue-dark px-4 py-2 rounded-xl font-bold hover:bg-yellow-500 transition-colors flex items-center gap-2"
          >
            <Plus size={18} /> Nuevo Plato
          </button>
        )}
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="Buscar plato..." 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className={cn("w-full pl-10 pr-4 py-2 rounded-xl border focus:outline-none focus:ring-2 focus:ring-brand-gold", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}
          />
        </div>
        <select 
          value={selectedCategory}
          onChange={e => setSelectedCategory(e.target.value)}
          className={cn("w-full md:w-auto px-4 py-2 rounded-xl border focus:outline-none focus:ring-2 focus:ring-brand-gold", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}
        >
          <option value="all">Todas las categorías</option>
          {categories.map(c => (
             <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredItems.map(item => {
          let availableQty = 0;
          if (item.isFixedStock) {
            availableQty = item.currentStock;
          } else if (item.recipe && item.recipe.length > 0) {
            availableQty = Math.min(...item.recipe.map(r => {
              const ing = productsMap.get(r.productId);
              return ing ? Math.floor(ing.currentStock / r.quantity) : 0;
            }));
          } else {
             availableQty = 999;
          }

          const isLowStock = availableQty > 0 && availableQty <= 5;
          const isOutOfStock = availableQty === 0;

          return (
            <div key={item.id} className={cn("p-4 rounded-2xl border relative flex flex-col group transition-all hover:border-brand-gold/30 h-full", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
               <div className="flex justify-between items-start gap-2 relative">
                 <h3 className="font-bold text-lg leading-tight break-words flex-1 pr-16 lg:pr-0 lg:group-hover:pr-16 transition-all">{item.name}</h3>
                 {canEdit && (
                   <div className="flex gap-1 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity absolute right-0 top-0 bg-white/95 dark:bg-black/90 p-1 rounded-lg backdrop-blur-sm z-10 shadow-sm border border-black/10 dark:border-white/15 shrink-0">
                     <button 
                       onClick={() => {
                         setConfigModalProduct(item);
                         setConfigActiveTab('inventory');
                       }}
                       title="Configuración Avanzada"
                       className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 rounded-lg transition-all"
                     >
                       <Settings2 size={16} className="text-slate-700 dark:text-slate-200" />
                     </button>
                     <button 
                       onClick={() => onEditProduct(item)}
                       title="Editar Detalles"
                       className="p-1.5 hover:bg-black/5 dark:hover:bg-white/10 rounded-lg transition-all"
                     >
                       <Edit2 size={16} className="text-slate-700 dark:text-slate-200" />
                     </button>
                   </div>
                 )}
               </div>
               <p className="font-mono text-sm text-brand-gold mt-1 font-bold">${(item.price || 0).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
               
               <div className="mt-4 mt-auto pt-4 border-t border-gray-200 dark:border-white/10 shrink-0">
                 {isOutOfStock ? (
                    <div className="flex items-center gap-1.5 text-red-700 dark:text-red-400 font-bold text-sm">
                      <AlertCircle size={16} /> Agotado
                    </div>
                 ) : isLowStock ? (
                    <div className="flex items-center gap-1.5 text-orange-700 dark:text-orange-300 font-bold text-sm">
                      <AlertCircle size={16} /> Quedan {availableQty}
                    </div>
                 ) : (
                    <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-bold text-sm">
                      <ShoppingCart size={16} /> {availableQty > 900 ? 'No aplicable / Infinito' : `${availableQty} disponibles`}
                    </div>
                 )}
                 <div className={cn("text-[10px] mt-1 font-medium", isDark ? "text-slate-300" : "text-slate-600")}>
                   {item.isFixedStock ? 'Stock Fijo' : (item.recipe && item.recipe.length > 0) ? 'Conectado a Insumos' : 'Sin receta configurada'}
                 </div>
               </div>
            </div>
          )
        })}
      </div>

      {/* Configuration Modal */}
      {configModalProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className={cn("w-full max-w-2xl rounded-3xl shadow-2xl p-6 flex flex-col max-h-[90vh]", isDark ? "bg-[#0d121e] border border-white/10" : "bg-white border border-gray-200")}>
             <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-display font-bold">Configuración: {configModalProduct.name}</h3>
                  <p className="text-sm text-gray-500">Ajusta la receta o configura excepciones para el punto de venta.</p>
                </div>
                <button 
                  onClick={() => setConfigModalProduct(null)}
                  className="p-2 bg-black/5 dark:bg-white/5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                >
                  <X size={20} />
                </button>
             </div>

             <div className="flex gap-4 mb-6 border-b border-gray-200 dark:border-white/10">
               <button
                 className={cn("pb-3 font-bold text-sm px-2 border-b-2 transition-colors", configActiveTab === 'inventory' ? "border-brand-gold text-brand-gold" : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white")}
                 onClick={() => setConfigActiveTab('inventory')}
               >
                 Ajustes de Inventario/Receta
               </button>
               <button
                 className={cn("pb-3 font-bold text-sm px-2 border-b-2 transition-colors", configActiveTab === 'modifiers' ? "border-brand-gold text-brand-gold" : "border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white")}
                 onClick={() => setConfigActiveTab('modifiers')}
               >
                 Atributos / Opciones (Comanda)
               </button>
             </div>

             <div className="flex-1 overflow-y-auto mb-6 pr-2">
                {configActiveTab === 'inventory' && (
                  <>
                    <div className="flex flex-col gap-4">
                      <label className="flex items-center gap-3 p-4 border rounded-xl cursor-pointer">
                        <input 
                          type="radio" 
                          name="stockType" 
                          className="w-5 h-5 accent-brand-gold"
                          checked={configModalProduct.isFixedStock || false} 
                          onChange={() => setConfigModalProduct({...configModalProduct, isFixedStock: true})} 
                        />
                        <div>
                          <div className="font-bold">Stock Fijo Individual</div>
                          <div className="text-sm text-gray-500">El producto se vende por unidades y no descuenta ingredientes. Ideal para bebidas.</div>
                        </div>
                      </label>

                      <label className="flex items-center gap-3 p-4 border rounded-xl cursor-pointer">
                        <input 
                          type="radio" 
                          name="stockType" 
                          className="w-5 h-5 accent-brand-gold"
                          checked={!configModalProduct.isFixedStock} 
                          onChange={() => setConfigModalProduct({...configModalProduct, isFixedStock: false})} 
                        />
                        <div>
                          <div className="font-bold">Receta (Conectado a Insumos)</div>
                          <div className="text-sm text-gray-500">Al preparar este plato se descontarán ingredientes del inventario automáticamente.</div>
                        </div>
                      </label>
                    </div>

                    {!configModalProduct.isFixedStock && (
                      <div className="mt-8">
                        <h4 className="font-bold mb-4 flex justify-between items-center">
                          Ingredientes de la Receta
                          <button 
                             onClick={() => {
                               const currentRecipe = configModalProduct.recipe || [];
                               setConfigModalProduct({
                                 ...configModalProduct,
                                 recipe: [...currentRecipe, { productId: '', quantity: 1 }]
                               });
                             }}
                             className="flex items-center gap-2 text-sm text-brand-blue dark:text-brand-gold font-bold hover:underline"
                          >
                             <PlusCircle size={16} /> Añadir Ingrediente
                          </button>
                        </h4>
                        
                        <div className="space-y-3">
                          {(configModalProduct.recipe || []).map((ritem, index) => (
                             <div key={index} className="flex gap-2 items-center">
                               <select 
                                 className={cn("flex-1 px-3 py-2 rounded-lg border", isDark ? "bg-black/30 border-white/10" : "bg-gray-50")}
                                 value={ritem.productId}
                                 onChange={(e) => {
                                   const newR = [...(configModalProduct.recipe || [])];
                                   newR[index].productId = e.target.value;
                                   setConfigModalProduct({...configModalProduct, recipe: newR});
                                 }}
                               >
                                 <option value="">Seleccionar Insumo...</option>
                                 {ingredients.map(ing => (
                                   <option key={ing.id} value={ing.id}>{ing.name} ({ing.unit})</option>
                                 ))}
                               </select>
                               <input 
                                 type="number"
                                 min="0.01"
                                 step="0.01"
                                 className={cn("w-24 px-3 py-2 rounded-lg border", isDark ? "bg-black/30 border-white/10" : "bg-gray-50")}
                                 value={ritem.quantity}
                                 onChange={(e) => {
                                   const newR = [...(configModalProduct.recipe || [])];
                                   newR[index].quantity = Number(e.target.value) || 0;
                                   setConfigModalProduct({...configModalProduct, recipe: newR});
                                 }}
                               />
                               <button 
                                 onClick={() => {
                                   const newR = [...(configModalProduct.recipe || [])];
                                   newR.splice(index, 1);
                                   setConfigModalProduct({...configModalProduct, recipe: newR});
                                 }}
                                 className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg"
                               >
                                  <Trash size={18} />
                               </button>
                             </div>
                          ))}
                          {(configModalProduct.recipe || []).length === 0 && (
                            <div className="text-center p-4 border border-dashed rounded-xl text-gray-500 text-sm">
                              No hay insumos en la receta.
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {configActiveTab === 'modifiers' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-gray-500">Agrega grupos de opciones (ej: "Sin ingredientes", "Tipo de pan") que el garzón puede seleccionar al tomar el pedido.</p>
                      <button 
                        onClick={() => {
                           const currentGroups = configModalProduct.modifierGroups || [];
                           setConfigModalProduct({
                             ...configModalProduct,
                             modifierGroups: [...currentGroups, {
                               id: Date.now().toString(),
                               name: '',
                               isRequired: false,
                               allowMultiple: true,
                               options: [{ name: '', priceModifier: 0 }]
                             }]
                           });
                        }}
                        className="flex items-center gap-2 text-sm text-brand-gold font-bold px-3 py-1.5 rounded-lg bg-brand-gold/10 hover:bg-brand-gold/20 transition-colors"
                      >
                        <PlusCircle size={16} /> Agregar Grupo
                      </button>
                    </div>

                    <div className="space-y-6">
                      {(configModalProduct.modifierGroups || []).map((group, groupIndex) => (
                        <div key={group.id} className="p-4 border rounded-2xl dark:border-white/10 space-y-4">
                           <div className="flex flex-col md:flex-row md:items-center gap-4">
                             <input 
                               type="text" 
                               placeholder="Nombre del grupo (ej: Tipo de Pan)" 
                               className={cn("flex-1 px-3 py-2 rounded-lg border font-bold", isDark ? "bg-black/30 border-white/10" : "bg-white")}
                               value={group.name}
                               onChange={(e) => {
                                 const groups = [...(configModalProduct.modifierGroups || [])];
                                 groups[groupIndex].name = e.target.value;
                                 setConfigModalProduct({...configModalProduct, modifierGroups: groups});
                               }}
                             />
                             <div className="flex items-center gap-4 text-sm">
                               <label className="flex items-center gap-2 cursor-pointer">
                                 <input 
                                   type="checkbox" 
                                   className="rounded text-brand-gold focus:ring-brand-gold"
                                   checked={group.isRequired}
                                   onChange={(e) => {
                                     const groups = [...(configModalProduct.modifierGroups || [])];
                                     groups[groupIndex].isRequired = e.target.checked;
                                     setConfigModalProduct({...configModalProduct, modifierGroups: groups});
                                   }}
                                 />
                                 Requerido
                               </label>
                               <label className="flex items-center gap-2 cursor-pointer">
                                 <input 
                                   type="checkbox" 
                                   className="rounded text-brand-gold focus:ring-brand-gold"
                                   checked={group.allowMultiple}
                                   onChange={(e) => {
                                     const groups = [...(configModalProduct.modifierGroups || [])];
                                     groups[groupIndex].allowMultiple = e.target.checked;
                                     setConfigModalProduct({...configModalProduct, modifierGroups: groups});
                                   }}
                                 />
                                 Opción Múltiple
                               </label>
                               <button 
                                 onClick={() => {
                                   const groups = [...(configModalProduct.modifierGroups || [])];
                                   groups.splice(groupIndex, 1);
                                   setConfigModalProduct({...configModalProduct, modifierGroups: groups});
                                 }}
                                 className="text-red-500 p-2 hover:bg-red-500/10 rounded-lg"
                                 title="Eliminar grupo"
                               >
                                 <Trash2 size={16} />
                               </button>
                             </div>
                           </div>
                           
                           <div className="pl-4 border-l-2 border-gray-100 dark:border-white/5 space-y-2">
                             {group.options.map((opt, optIndex) => (
                               <div key={optIndex} className="flex gap-2 items-center">
                                 <input 
                                   type="text" 
                                   placeholder="Opción (ej: Sin tomate)" 
                                   className={cn("flex-1 px-3 py-1.5 text-sm rounded-lg border", isDark ? "bg-black/30 border-white/10" : "bg-white")}
                                   value={opt.name}
                                   onChange={(e) => {
                                     const groups = [...(configModalProduct.modifierGroups || [])];
                                     groups[groupIndex].options[optIndex].name = e.target.value;
                                     setConfigModalProduct({...configModalProduct, modifierGroups: groups});
                                   }}
                                 />
                                 <div className="flex items-center gap-2">
                                   <span className="text-gray-500 text-sm">$</span>
                                   <input 
                                     type="number" 
                                     placeholder="0"
                                     className={cn("w-24 px-3 py-1.5 text-sm rounded-lg border", isDark ? "bg-black/30 border-white/10" : "bg-white")}
                                     value={opt.priceModifier || 0}
                                     onChange={(e) => {
                                       const groups = [...(configModalProduct.modifierGroups || [])];
                                       groups[groupIndex].options[optIndex].priceModifier = Number(e.target.value) || 0;
                                       setConfigModalProduct({...configModalProduct, modifierGroups: groups});
                                     }}
                                   />
                                 </div>
                                  <button 
                                    onClick={() => {
                                      const groups = [...(configModalProduct.modifierGroups || [])];
                                      groups[groupIndex].options.splice(optIndex, 1);
                                      setConfigModalProduct({...configModalProduct, modifierGroups: groups});
                                    }}
                                    className="text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 p-1 rounded transition-colors"
                                  >
                                    <X size={16} />
                                  </button>
                                </div>
                              ))}
                              
                              <button
                                onClick={() => {
                                  const groups = [...(configModalProduct.modifierGroups || [])];
                                  groups[groupIndex].options.push({ name: '', priceModifier: 0 });
                                  setConfigModalProduct({...configModalProduct, modifierGroups: groups});
                                }}
                                className="text-sm font-bold text-slate-700 dark:text-slate-200 hover:text-brand-gold transition-colors flex items-center gap-1 mt-2"
                              >
                                <Plus size={14} /> Añadir opción
                              </button>
                            </div>
                         </div>
                       ))}
                       {(configModalProduct.modifierGroups || []).length === 0 && (
                         <div className="text-center p-8 border border-dashed rounded-xl text-slate-600 dark:text-slate-300">
                           <AlertCircle size={24} className="mx-auto mb-2 text-brand-gold" />
                           No hay modificadores configurados para este plato.
                         </div>
                       )}
                    </div>
                  </div>
                )}
             </div>

             <div className="flex gap-4 pt-4 border-t border-gray-200 dark:border-white/10">
                <button 
                  onClick={() => setConfigModalProduct(null)}
                  className="flex-1 py-3 px-4 font-bold border rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={() => {
                    // Validar inputs de modificadores (limpiar vacíos, etc)
                    const cleanModifierGroups = configModalProduct.modifierGroups?.map(g => ({
                       ...g,
                       options: g.options.filter(o => o.name.trim() !== '')
                    })).filter(g => g.name.trim() !== '' && g.options.length > 0) || [];

                    onUpdateProduct(configModalProduct.id, {
                      isFixedStock: configModalProduct.isFixedStock,
                      recipe: configModalProduct.isFixedStock ? [] : configModalProduct.recipe?.filter(r => r.productId && r.quantity > 0),
                      modifierGroups: cleanModifierGroups
                    });
                    setConfigModalProduct(null);
                  }}
                  className="flex-1 py-3 px-4 font-bold rounded-xl bg-brand-gold text-brand-blue-dark hover:bg-yellow-500 transition-colors shadow-lg"
                >
                  Guardar Configuración
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  )
}
