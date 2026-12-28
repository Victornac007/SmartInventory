import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Table as TableType, Order, OrderItem, Product, UserRole, UserProfile, TableArea, StoreSettings } from '../types';
import { Plus, Edit2, Trash2, Users, Coffee, Grid, Map as MapIcon, Settings, X, Check, Layers } from 'lucide-react';
import { cn } from '../lib/utils';
import { hasPermission, hasRole } from '../lib/permissions';
import { motion, PanInfo } from 'motion/react';
import { appConfirm } from './AppFeedbackProvider';
import { useModalAccessibility } from '../hooks/useModalAccessibility';

interface TablesViewProps {
  hideTakeaway?: boolean;
  tables: TableType[];
  orders: Order[];
  isDark: boolean;
  isAdmin: boolean;
  userProfile: UserProfile | null;
  tableAreas?: TableArea[];
  onUpdateStoreSettings?: (settings: Partial<StoreSettings>) => void;
  onAddTable: (isTakeaway?: boolean, areaId?: string) => void;
  onEditTable?: (table: TableType) => void;
  onDeleteTable: (tableId: string) => void;
  onTableClick: (table: TableType, order?: Order) => void;
  onUpdateTable?: (table: TableType) => void;
  onMergeAndPay?: (tables: TableType[], orders: Order[]) => void;
}

export function TablesView({
  hideTakeaway = false,
  tables,
  orders,
  isDark,
  isAdmin,
  userProfile,
  tableAreas,
  onUpdateStoreSettings,
  onAddTable,
  onEditTable,
  onDeleteTable,
  onTableClick,
  onUpdateTable,
  onMergeAndPay
}: TablesViewProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'floor'>('floor');
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

  const canCreate = hasRole(userProfile, 'admin') || hasRole(userProfile, 'superadmin') || hasRole(userProfile, 'waiter') || hasRole(userProfile, 'cashier');
  const canEditLayout = hasRole(userProfile, 'admin') || hasRole(userProfile, 'superadmin');

  const activeAreas: TableArea[] = tableAreas && tableAreas.length > 0 
    ? tableAreas 
    : [{ id: 'default', name: 'Salón Principal' }];

  const [selectedAreaId, setSelectedAreaId] = useState<string>(activeAreas[0].id);

  const [isMergeMode, setIsMergeMode] = useState(false);
  const [selectedForMerge, setSelectedForMerge] = useState<{table: TableType, order: Order}[]>([]);

  const handleTableClick = (table: TableType, activeOrder?: Order) => {
    if (isMergeMode) {
      if (activeOrder) {
        setSelectedForMerge(prev => {
          const exists = prev.find(item => item.order.id === activeOrder.id);
          if (exists) {
            return prev.filter(item => item.order.id !== activeOrder.id);
          }
          return [...prev, { table, order: activeOrder }];
        });
      }
    } else {
      onTableClick(table, activeOrder);
    }
  };

  // Keep selectedAreaId valid if activeAreas changes
  useEffect(() => {
    if (!activeAreas.some(a => a.id === selectedAreaId)) {
      setSelectedAreaId(activeAreas[0].id);
    }
  }, [tableAreas, selectedAreaId]);

  const [isManagingAreas, setIsManagingAreas] = useState(false);
  const [newAreaName, setNewAreaName] = useState('');
  const [editingAreaId, setEditingAreaId] = useState<string | null>(null);
  const [editingAreaName, setEditingAreaName] = useState('');

  // Table edit additional fields
  const [tempTableAreaId, setTempTableAreaId] = useState<string>('default');

  const [editingTable, setEditingTable] = useState<TableType | null>(null);
  const [tempTableName, setTempTableName] = useState('');
  const [deletingTableId, setDeletingTableId] = useState<string | null>(null);
  useModalAccessibility(Boolean(editingTable), () => setEditingTable(null));
  useModalAccessibility(Boolean(deletingTableId), () => setDeletingTableId(null));
  useModalAccessibility(isManagingAreas, () => setIsManagingAreas(false));

  // Sync tempTableAreaId when editingTable changes
  useEffect(() => {
    if (editingTable) {
      setTempTableAreaId(editingTable.areaId || 'default');
    }
  }, [editingTable]);

  const [now, setNow] = useState(Date.now());

  // Mapa optimizado O(1) de pedidos abiertos por mesa (evita escanear miles de pedidos cobrados)
  const activeOrdersByTableId = useMemo(() => {
    const map = new Map<string, Order>();
    if (!orders) return map;
    for (let i = 0; i < orders.length; i++) {
      const o = orders[i];
      if (o.status !== 'paid' && !map.has(o.tableId)) {
        map.set(o.tableId, o);
      }
    }
    return map;
  }, [orders]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  const handleDragEnd = (table: TableType, event: any, info: PanInfo) => {
    if (!canEditLayout || !onUpdateTable) return;
    const currentX = table.x || 0;
    const currentY = table.y || 0;
    
    const newX = Math.max(0, currentX + info.offset.x);
    const newY = Math.max(0, currentY + info.offset.y);
    
    onUpdateTable({ ...table, x: newX, y: newY });
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
        <h3 className="font-display font-bold text-lg flex items-center gap-2">
          <Coffee size={20} className="text-brand-gold" />
          Plano de Mesas
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <div className={cn("flex rounded-xl p-1 border", isDark ? "bg-white/5 border-white/10" : "bg-gray-100 border-gray-200")}>
            {(
              [
                { id: 'grid', label: 'Cuadrícula', title: 'Vista Cuadrícula', icon: Grid },
                { id: 'floor', label: 'Plano', title: 'Plano Visual', icon: MapIcon },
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
                    "relative p-2 rounded-lg transition-colors flex items-center gap-2 cursor-pointer",
                    isActive
                      ? (isDark ? "text-white" : "text-slate-900")
                      : (isDark ? "text-slate-300 hover:text-white" : "text-slate-700 hover:text-slate-950")
                  )}
                  title={mode.title}
                >
                  {isActive && (
                    <motion.span
                      layoutId="tables-active-view"
                      aria-hidden="true"
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      className={cn(
                        "absolute inset-0 rounded-lg shadow-sm",
                        isDark ? "bg-brand-blue-dark" : "bg-white"
                      )}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2">
                    <Icon size={16} /> <span className="text-xs font-bold hidden sm:inline">{mode.label}</span>
                  </span>
                </button>
              );
            })}
            {onMergeAndPay && (
              <button
                onClick={() => {
                  setIsMergeMode(!isMergeMode);
                  setSelectedForMerge([]);
                }}
                className={cn(
                  "p-2 rounded-lg transition-colors flex items-center gap-2 border-l ml-1 pl-3",
                  isDark ? "border-white/15" : "border-gray-300",
                  isMergeMode 
                    ? "bg-brand-gold text-brand-blue-dark shadow-sm" 
                    : (isDark ? "text-slate-300 hover:bg-white/10 hover:text-white" : "text-slate-700 hover:bg-gray-200 hover:text-slate-950")
                )}
                title="Unificar Cuentas"
              >
                <Layers size={16} /> <span className="text-xs font-bold hidden sm:inline">{isMergeMode ? 'Cancelar' : 'Unificar Cuentas'}</span>
              </button>
            )}
          </div>
          {canCreate && (
            <div className="flex gap-2">
              <button 
                onClick={() => onAddTable(false, selectedAreaId)}
                className="px-4 py-2 bg-brand-gold text-brand-blue-dark font-bold rounded-xl text-sm flex items-center gap-2 hover:bg-yellow-500 transition-colors"
                title="Agregar mesa normal"
              >
                <Plus size={16} /> Mesa
              </button>
              <button 
                onClick={() => onAddTable(true)} /* We will pass isTakeaway as true to a modified handler */
                className={cn(
                  "px-4 py-2 font-bold rounded-xl text-sm flex items-center gap-2 transition-colors border",
                  isDark
                    ? "bg-slate-800 hover:bg-slate-700 text-white border-white/20"
                    : "bg-brand-blue hover:bg-brand-blue-dark text-white border-transparent"
                )}
                title="Agregar Mostrador o Barra"
              >
                <Plus size={16} /> Mostrador
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Selector de Áreas / Sectores */}
      <div className={cn(
        "p-4 rounded-2xl mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border",
        isDark ? "bg-zinc-900/60 border-white/5" : "bg-white border-gray-100 shadow-sm"
      )}>
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <span className={cn("text-xs font-black uppercase tracking-wider mr-2", isDark ? "text-slate-300" : "text-slate-600")}>Sectores del Local:</span>
          {activeAreas.map((area) => {
            const isSelected = selectedAreaId === area.id;
            return (
              <button
                key={area.id}
                type="button"
                onClick={() => setSelectedAreaId(area.id)}
                className={cn(
                  "relative px-4 py-2 rounded-xl text-xs font-black transition-colors flex items-center gap-1.5 cursor-pointer",
                  isSelected
                    ? "text-on-accent"
                    : (isDark ? "bg-white/10 text-slate-200 hover:bg-white/15" : "bg-gray-100 text-gray-800 hover:bg-gray-200")
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId="tables-active-area"
                    aria-hidden="true"
                    transition={{ type: "spring", stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-brand-gold shadow-md"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <span>{area.name}</span>
                  <span className={cn(
                    "ml-1 px-1.5 py-0.5 text-[10px] rounded-full font-mono",
                    isSelected ? "bg-black/15 text-on-accent" : (isDark ? "bg-white/15 text-slate-200" : "bg-black/10 text-slate-800")
                  )}>
                    {tables.filter(t => !t.isTakeaway && (t.areaId === area.id || (!t.areaId && area.id === 'default'))).length}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        
        {canEditLayout && (
          <button
            onClick={() => setIsManagingAreas(true)}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border border-dashed",
              isDark ? "border-white/25 text-slate-300 hover:text-white hover:border-white/50" : "border-gray-300 text-slate-700 hover:text-gray-950 hover:border-gray-500"
            )}
          >
            <Settings size={14} />
            Gestionar Sectores
          </button>
        )}
      </div>

      <motion.div
        key={`${viewMode}-${selectedAreaId}`}
        initial={{ opacity: 0, y: 12, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1, transitionEnd: { transform: 'none' } }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      >
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {tables.filter(t => !t.isTakeaway && (t.areaId === selectedAreaId || (!t.areaId && selectedAreaId === 'default'))).map(table => {
            const activeOrder = activeOrdersByTableId.get(table.id);
            const isOccupied = !!activeOrder;
            const isNewOrder = isOccupied && activeOrder && (now - new Date(activeOrder.createdAt).getTime() < 60000); // 1 minute
            const isSelectedForMerge = isMergeMode && selectedForMerge.some(s => s.table.id === table.id);

            return (
              <div 
                key={table.id}
                role="button"
                tabIndex={0}
                aria-label={`${table.name}: ${isOccupied ? 'Ocupada' : 'Disponible'}${isSelectedForMerge ? ', seleccionada' : ''}`}
                onClick={() => handleTableClick(table, activeOrder)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleTableClick(table, activeOrder);
                  }
                }}
                className={cn(
                  "relative group cursor-pointer border rounded-2xl p-4 flex flex-col items-center justify-center aspect-square transition-all hover:scale-105",
                  isSelectedForMerge ? "ring-4 ring-brand-gold bg-brand-gold/10 border-brand-gold" : 
                  isOccupied 
                    ? (isDark ? "bg-red-500/10 border-red-500/30" : "bg-red-50 border-red-200") 
                    : (isDark ? "bg-brand-blue border-white/5 hover:border-brand-gold/30" : "bg-white border-gray-200 hover:border-brand-gold/30")
                )}
              >
                <div className={cn(
                  "mb-2 p-3 rounded-full transition-all duration-700",
                  isOccupied
                    ? (isNewOrder ? "bg-orange-500/20 text-orange-700 dark:text-orange-400 animate-pulse" : "bg-red-500/20 text-red-700 dark:text-red-400")
                    : (isDark ? "bg-white/10 text-slate-200" : "bg-slate-100 text-slate-700")
                )}>
                  <Users size={24} aria-hidden="true" />
                </div>
                <h4 className={cn("font-bold text-lg text-center truncate w-full", isDark ? "text-white" : "text-gray-900")}>{table.name}</h4>
                {isOccupied && activeOrder?.customerName && (
                  <p className={cn("text-xs font-semibold text-center truncate w-full mt-0.5", isDark ? "text-brand-gold" : "text-amber-800")}>
                    {activeOrder.customerName}
                  </p>
                )}
                <span className={cn(
                  "text-[11px] font-bold uppercase tracking-wider mt-1 px-2 py-0.5 rounded-full transition-all duration-700",
                  isOccupied
                    ? (isNewOrder ? "bg-orange-600 text-white animate-pulse" : "bg-red-600 text-white")
                    : (isDark ? "bg-white/15 text-slate-200" : "bg-slate-200 text-slate-800")
                )}>
                  {isOccupied ? (isNewOrder ? 'NUEVA ORDEN' : 'Ocupada') : 'Disponible'}
                </span>
                
                {isOccupied && activeOrder && (
                  <div className="mt-2 text-xs font-bold font-mono">
                    ${activeOrder.items.reduce((sum, item) => sum + (item.price * item.quantity), 0).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                  </div>
                )}

                {canEditLayout && (
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 flex gap-1 transition-opacity">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setEditingTable(table); setTempTableName(table.name); }}
                      className="p-1.5 rounded-lg bg-black/50 text-white hover:bg-brand-gold hover:text-black transition-colors"
                      title="Editar nombre"
                    >
                      <Edit2 size={12} />
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setDeletingTableId(table.id); }}
                      className="p-1.5 rounded-lg bg-black/50 text-white hover:bg-red-500 hover:text-white transition-colors"
                      title="Eliminar mesa"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {tables.filter(t => !t.isTakeaway && (t.areaId === selectedAreaId || (!t.areaId && selectedAreaId === 'default'))).length === 0 && (
            <div className="col-span-full py-12 text-center text-gray-500 border-2 border-dashed rounded-3xl dark:border-white/10">
              No hay mesas configuradas en este sector.
            </div>
          )}
        </div>
      ) : (
        <div 
          ref={containerRef}
          className={cn(
            "relative w-full h-[600px] border-2 rounded-2xl overflow-hidden",
            isDark ? "bg-black/20 border-white/5" : "bg-gray-50/50 border-gray-200",
            canEditLayout && "border-dashed"
          )}
          style={{
            backgroundImage: isDark 
              ? 'radial-gradient(circle at 20px 20px, rgba(255,255,255,0.05) 2px, transparent 0)'
              : 'radial-gradient(circle at 20px 20px, rgba(0,0,0,0.05) 2px, transparent 0)',
            backgroundSize: '40px 40px'
          }}
        >
          {tables.filter(t => !t.isTakeaway && (t.areaId === selectedAreaId || (!t.areaId && selectedAreaId === 'default'))).map(table => {
            const activeOrder = activeOrdersByTableId.get(table.id);
            const isOccupied = !!activeOrder;
            const isNewOrder = isOccupied && activeOrder && (now - new Date(activeOrder.createdAt).getTime() < 60000); // 1 minute
            
            return (
              <motion.div
                key={table.id}
                drag={canEditLayout}
                dragMomentum={false}
                dragConstraints={containerRef}
                onDragStart={() => {
                  isDraggingRef.current = true;
                }}
                onDragEnd={(e, info) => {
                  handleDragEnd(table, e, info);
                  setTimeout(() => {
                    isDraggingRef.current = false;
                  }, 50);
                }}
                initial={{ x: table.x || 0, y: table.y || 0 }}
                animate={{ x: table.x || 0, y: table.y || 0 }}
                className={cn(
                  "absolute cursor-pointer border rounded-2xl p-4 flex flex-col items-center justify-center w-32 h-32 transition-colors z-10",
                  canEditLayout ? "active:cursor-grabbing hover:ring-2 hover:ring-brand-gold shadow-lg" : "",
                  isOccupied 
                    ? (isDark ? "bg-red-500/10 border-red-500/30" : "bg-red-50 border-red-200") 
                    : (isDark ? "bg-brand-blue border-white/5" : "bg-white border-gray-200")
                )}
                onClick={(e) => {
                  if (isDraggingRef.current) {
                     e.preventDefault();
                     e.stopPropagation();
                     return;
                  }
                  onTableClick(table, activeOrder);
                }}
                title={canEditLayout ? "Arrastra para mover la mesa" : ""}
              >
                <div className={cn(
                  "mb-1.5 p-2 rounded-full transition-all duration-700",
                  isOccupied
                    ? (isNewOrder ? "bg-orange-500/20 text-orange-700 dark:text-orange-400 animate-pulse" : "bg-red-500/20 text-red-700 dark:text-red-400")
                    : (isDark ? "bg-white/10 text-slate-200" : "bg-slate-100 text-slate-700")
                )}>
                  <Users size={20} />
                </div>
                <h4 className={cn("font-bold text-sm text-center truncate w-full", isDark ? "text-white" : "text-gray-900")}>{table.name}</h4>
                <span className={cn(
                  "text-[9px] font-bold uppercase tracking-wider mt-1 px-1.5 py-0.5 rounded-full transition-all duration-700",
                  isOccupied
                    ? (isNewOrder ? "bg-orange-600 text-white animate-pulse" : "bg-red-600 text-white")
                    : (isDark ? "bg-white/15 text-slate-200" : "bg-slate-200 text-slate-800")
                )}>
                  {isOccupied ? (isNewOrder ? 'NUEVA ORDEN' : 'Ocupada') : 'Libre'}
                </span>
                
                {isOccupied && activeOrder && (
                  <div className="mt-1.5 text-[10px] font-bold font-mono">
                    ${activeOrder.items.reduce((sum, item) => sum + (item.price * item.quantity), 0).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                  </div>
                )}

                {canEditLayout && (
                  <div className="absolute top-1 right-1 flex gap-0.5 opacity-0 hover:opacity-100 z-10">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setEditingTable(table); setTempTableName(table.name); }}
                      className="p-1 rounded bg-black/50 text-white hover:bg-brand-gold hover:text-black transition-colors"
                      title="Editar nombre"
                    >
                      <Edit2 size={10} />
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setDeletingTableId(table.id); }}
                      className="p-1 rounded bg-black/50 text-white hover:bg-red-500 hover:text-white transition-colors"
                      title="Eliminar mesa"
                    >
                      <Trash2 size={10} />
                    </button>
                  </div>
                )}
              </motion.div>
            );
          })}
          
          {tables.filter(t => !t.isTakeaway && (t.areaId === selectedAreaId || (!t.areaId && selectedAreaId === 'default'))).length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500 pointer-events-none">
              <MapIcon size={48} className="mb-4 opacity-50" />
              <p>El plano de este sector está vacío. Agrega mesas para comenzar.</p>
            </div>
          )}
        </div>
      )}
      </motion.div>

      {/* Mostrador / Barra (Para Llevar) Section */}
      {!hideTakeaway && (
        <div className="mt-12">
          <h3 className="font-display font-bold text-lg flex items-center gap-2 mb-6">
            <Coffee size={20} className="text-brand-gold" />
            Mostrador / Barra (Para Llevar)
          </h3>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {tables.filter(t => t.isTakeaway).map(table => {
              const activeOrder = activeOrdersByTableId.get(table.id);
              const isOccupied = !!activeOrder;
              const isSelectedForMerge = isMergeMode && selectedForMerge.some(s => s.table.id === table.id);

              return (
                <div 
                  key={table.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${table.name}: ${isOccupied ? 'Pedido activo' : 'Disponible'}${isSelectedForMerge ? ', seleccionada' : ''}`}
                  onClick={() => handleTableClick(table, activeOrder)}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleTableClick(table, activeOrder);
                    }
                  }}
                  className={cn(
                    "relative group cursor-pointer border rounded-2xl p-4 flex flex-col items-center justify-center aspect-square transition-all hover:scale-105",
                    isSelectedForMerge ? "ring-4 ring-brand-gold bg-brand-gold/10 border-brand-gold" : 
                    isOccupied 
                      ? (isDark ? "bg-brand-gold/10 border-brand-gold/30" : "bg-yellow-50 border-yellow-200") 
                      : (isDark ? "bg-white/5 border-white/5 hover:border-brand-gold/30" : "bg-gray-50 border-gray-200 hover:border-brand-gold/30")
                  )}
                >
                  <div className={cn(
                    "mb-2 p-3 rounded-full",
                    isOccupied ? "bg-brand-gold/20 text-brand-gold" : (isDark ? "bg-white/10 text-slate-200" : "bg-slate-200 text-slate-700")
                  )}>
                    <Coffee size={24} aria-hidden="true" />
                  </div>
                  <h4 className="font-bold text-lg text-center truncate w-full">{table.name}</h4>
                  <span className={cn(
                    "text-[11px] font-bold uppercase tracking-wider mt-1 px-2 py-0.5 rounded-full",
                    isOccupied ? "bg-brand-gold text-brand-blue-dark" : (isDark ? "bg-white/15 text-slate-200" : "bg-slate-200 text-slate-800")
                  )}>
                    {isOccupied ? 'Pedido Activo' : 'Disponible'}
                  </span>
                  
                  {isOccupied && activeOrder && (
                    <div className="mt-2 text-xs font-bold font-mono">
                      ${activeOrder.items.reduce((sum, item) => sum + (item.price * item.quantity), 0).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                    </div>
                  )}

                  {canEditLayout && (
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 flex gap-1 transition-opacity">
                      <button 
                        onClick={(e) => { e.stopPropagation(); setEditingTable(table); setTempTableName(table.name); }}
                        className="p-1.5 rounded-lg bg-black/50 text-white hover:bg-brand-gold hover:text-black transition-colors"
                        title="Editar nombre"
                      >
                        <Edit2 size={12} />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); setDeletingTableId(table.id); }}
                        className="p-1.5 rounded-lg bg-black/50 text-white hover:bg-red-500 hover:text-white transition-colors"
                        title="Eliminar mostrador"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            {tables.filter(t => t.isTakeaway).length === 0 && (
              <div className="col-span-full py-12 text-center text-gray-500 border-2 border-dashed rounded-3xl dark:border-white/10">
                No hay mostradores o barras configuradas.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal para editar nombre de mesa */}
      {editingTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div aria-hidden="true" className="absolute inset-0 bg-black/60 backdrop-blur-sm shadow-xl" onClick={() => setEditingTable(null)} />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-table-modal-title"
            className={cn(
              "relative w-full max-w-sm rounded-3xl p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-200",
              isDark ? "bg-zinc-900 border border-white/10 text-white" : "bg-white border text-gray-900"
            )}
          >
            <h3 id="edit-table-modal-title" className="font-display font-black text-xl mb-4">Editar Identificador</h3>
            <div className="mb-4">
              <label className="block text-sm font-bold mb-2 uppercase tracking-wider text-gray-500">
                {editingTable.isTakeaway ? 'Nombre del Mostrador' : 'Nombre o número de la mesa'}
              </label>
              <input 
                type="text" 
                value={tempTableName} 
                onChange={(e) => setTempTableName(e.target.value)} 
                className={cn(
                  "w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-brand-gold font-bold text-lg text-center", 
                  isDark ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200"
                )}
                autoFocus
              />
            </div>

            {/* Sector selection ONLY for non-takeaway tables */}
            {!editingTable.isTakeaway && (
              <div className="mb-6">
                <label className="block text-sm font-bold mb-2 uppercase tracking-wider text-gray-500">
                  Sector del Local
                </label>
                <select
                  value={tempTableAreaId}
                  onChange={(e) => setTempTableAreaId(e.target.value)}
                  className={cn(
                    "w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-brand-gold font-bold", 
                    isDark ? "bg-zinc-800 border-white/10 text-white" : "bg-gray-50 border-gray-200 text-gray-800"
                  )}
                >
                  {activeAreas.map(area => (
                    <option key={area.id} value={area.id}>
                      {area.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setEditingTable(null)}
                className="px-4 py-2 font-bold uppercase text-sm text-gray-500 hover:bg-gray-100 rounded-lg dark:hover:bg-white/5"
              >
                Cancelar
              </button>
              <button 
                onClick={() => {
                  if (tempTableName.trim() && onUpdateTable) {
                    onUpdateTable({ 
                      ...editingTable, 
                      name: tempTableName.trim(),
                      areaId: editingTable.isTakeaway ? undefined : (tempTableAreaId === 'default' ? undefined : tempTableAreaId)
                    });
                  }
                  setEditingTable(null);
                }}
                className="px-4 py-2 font-bold uppercase text-sm bg-brand-gold text-brand-blue-dark rounded-lg hover:opacity-90"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para confirmar eliminación de mesa */}
      {deletingTableId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div aria-hidden="true" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setDeletingTableId(null)} />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-table-modal-title"
            className={cn(
              "relative w-full max-w-sm rounded-3xl p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-200",
              isDark ? "bg-zinc-900 border border-white/10 text-white" : "bg-white border text-gray-900"
            )}
          >
            <h3 id="delete-table-modal-title" className="font-display font-black text-xl mb-3 text-red-500">¿Eliminar esta mesa?</h3>
            <p className="text-sm text-gray-500 mb-6 font-medium">
              Esta acción no se puede deshacer. Se removerá la mesa permanentemente del plano.
            </p>
            <div className="flex justify-end gap-3">
              <button 
                onClick={() => setDeletingTableId(null)}
                className="px-4 py-2 font-bold uppercase text-sm text-gray-500 hover:bg-gray-100 rounded-lg dark:hover:bg-white/5"
              >
                Cancelar
              </button>
              <button 
                onClick={() => {
                  onDeleteTable(deletingTableId);
                  setDeletingTableId(null);
                }}
                className="px-4 py-2 font-bold uppercase text-sm bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para gestionar sectores/áreas */}
      {isManagingAreas && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div aria-hidden="true" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsManagingAreas(false)} />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="manage-areas-modal-title"
            className={cn(
              "relative w-full max-w-md rounded-3xl p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-200",
              isDark ? "bg-zinc-900 border border-white/10 text-white" : "bg-white border text-gray-900"
            )}
          >
            <div className="flex justify-between items-center mb-6">
              <h3 id="manage-areas-modal-title" className="font-display font-black text-xl flex items-center gap-2">
                <Settings size={20} className="text-brand-gold" aria-hidden="true" />
                Sectores de Mesas
              </h3>
              <button 
                type="button"
                onClick={() => setIsManagingAreas(false)}
                aria-label="Cerrar sectores de mesas"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/5 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Formulario para agregar una nueva área/sector */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (!newAreaName.trim().length) return;
                const newId = `area_${Date.now()}`;
                const newArea: TableArea = { id: newId, name: newAreaName.trim() };
                
                // Get existing areas
                const updatedAreas = [...(tableAreas || [])];
                updatedAreas.push(newArea);
                
                if (onUpdateStoreSettings) {
                  onUpdateStoreSettings({ tableAreas: updatedAreas });
                }
                setNewAreaName('');
              }}
              className="flex gap-2 mb-6"
            >
              <input 
                type="text"
                placeholder="Ej. Terraza, VIP..."
                value={newAreaName}
                onChange={(e) => setNewAreaName(e.target.value)}
                className={cn(
                  "flex-1 px-4 py-2 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-brand-gold font-bold",
                  isDark ? "bg-white/5 border-white/10 text-white" : "bg-gray-50 border-gray-200"
                )}
              />
              <button
                type="submit"
                disabled={!newAreaName.trim()}
                className="px-4 py-2 text-xs font-black bg-brand-gold text-brand-blue-dark rounded-xl hover:opacity-90 disabled:opacity-50 flex items-center gap-1"
              >
                <Plus size={14} />
                Agregar
              </button>
            </form>

            {/* Lista de sectores existentes */}
            <div className="space-y-2 max-h-60 overflow-y-auto mb-6 pr-1">
              <label className={cn("block text-xs font-bold uppercase tracking-wider mb-2", isDark ? "text-slate-300" : "text-slate-600")}>
                Sectores Configurados ({activeAreas.length})
              </label>
              
              {activeAreas.map((area) => {
                const isDefaultVirtual = area.id === 'default' && (!tableAreas || tableAreas.length === 0);
                const tableCount = tables.filter(t => !t.isTakeaway && (t.areaId === area.id || (!t.areaId && area.id === 'default'))).length;
                
                return (
                  <div 
                    key={area.id}
                    className={cn(
                      "flex items-center justify-between p-3 rounded-2xl border",
                      isDark ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200"
                    )}
                  >
                    {editingAreaId === area.id ? (
                      <div className="flex items-center gap-2 flex-1 mr-2">
                        <input
                          type="text"
                          value={editingAreaName}
                          onChange={(e) => setEditingAreaName(e.target.value)}
                          className={cn(
                            "flex-1 px-3 py-1 text-xs rounded-lg border focus:outline-none focus:ring-1 focus:ring-brand-gold font-bold",
                            isDark ? "bg-zinc-800 border-white/20 text-white" : "bg-white border-gray-300 pointer-events-auto"
                          )}
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (editingAreaName.trim() && onUpdateStoreSettings) {
                              const updated = (tableAreas || []).map(a => a.id === area.id ? { ...a, name: editingAreaName.trim() } : a);
                              onUpdateStoreSettings({ tableAreas: updated });
                            }
                            setEditingAreaId(null);
                          }}
                          className="p-1 rounded bg-brand-gold text-brand-blue-dark hover:opacity-85 pointer-events-auto"
                          title="Guardar nombre"
                        >
                          <Check size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingAreaId(null);
                          }}
                          className={cn("p-1 rounded hover:opacity-85 pointer-events-auto", isDark ? "bg-white/10 text-slate-200" : "bg-gray-200 text-slate-700")}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col">
                        <span className="text-sm font-black flex items-center gap-1.5">
                          {area.name}
                          {isDefaultVirtual && (
                            <span className={cn("text-[9px] px-1.5 py-0.5 rounded-full font-bold", isDark ? "bg-white/15 text-slate-200" : "bg-gray-200 text-slate-700")}>
                              Por defecto
                            </span>
                          )}
                        </span>
                        <span className={cn("text-[10px] font-mono", isDark ? "text-slate-300" : "text-slate-600")}>
                          {tableCount} {tableCount === 1 ? 'mesa' : 'mesas'}
                        </span>
                      </div>
                    )}

                    {!isDefaultVirtual && !editingAreaId && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingAreaId(area.id);
                            setEditingAreaName(area.name);
                          }}
                          className={cn("p-1.5 rounded-lg transition-colors", isDark ? "text-slate-300 hover:text-brand-gold hover:bg-white/10" : "text-slate-600 hover:text-amber-700 hover:bg-gray-200")}
                          title="Renombrar sector"
                        >
                          <Edit2 size={13} />
                        </button>
                        
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            if (!onUpdateStoreSettings || !tableAreas) return;
                            const hasAssociatedTables = tables.some(t => !t.isTakeaway && t.areaId === area.id);
                            if (hasAssociatedTables) {
                              const confirmed = await appConfirm({
                                title: 'Eliminar sector con mesas',
                                message: 'Hay mesas asociadas a este sector. Al eliminar el sector, estas mesas volverán al sector principal. ¿Deseas continuar?',
                                confirmLabel: 'Eliminar sector',
                                variant: 'warning',
                              });
                              if (!confirmed) return;
                            }
                            
                            const updated = tableAreas.filter(a => a.id !== area.id);
                            onUpdateStoreSettings({ tableAreas: updated });
                          }}
                          className={cn("p-1.5 rounded-lg transition-colors", isDark ? "text-slate-300 hover:text-red-400 hover:bg-white/10" : "text-slate-600 hover:text-red-700 hover:bg-gray-200")}
                          title="Eliminar sector"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-2">
              <button 
                onClick={() => setIsManagingAreas(false)}
                className="px-5 py-2.5 font-bold uppercase text-xs bg-brand-gold text-brand-blue-dark rounded-xl hover:opacity-90"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Merge Bottom Bar */}
      {isMergeMode && selectedForMerge.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-10 fade-in duration-300">
          <div className="bg-brand-blue-dark text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-6 border border-white/10">
            <div className="flex flex-col">
              <span className="font-bold text-lg">{selectedForMerge.length} {selectedForMerge.length === 1 ? 'cuenta seleccionada' : 'cuentas seleccionadas'}</span>
              <span className="text-brand-gold text-sm font-bold">
                Total a unificar: ${selectedForMerge.reduce((sum, item) => sum + item.order.items.reduce((s, i) => s + i.price * i.quantity, 0), 0).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
              </span>
            </div>
            <button 
              onClick={() => {
                if (onMergeAndPay) {
                  const tables = selectedForMerge.map(s => s.table);
                  const orders = selectedForMerge.map(s => s.order);
                  onMergeAndPay(tables, orders);
                  setIsMergeMode(false);
                  setSelectedForMerge([]);
                }
              }}
              className="px-6 py-3 bg-brand-gold text-brand-blue-dark font-black rounded-xl hover:bg-yellow-500 transition-colors shadow-lg"
            >
              Unificar y Cobrar
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
