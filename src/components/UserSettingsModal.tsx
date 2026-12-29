import React from 'react';
import { motion } from 'motion/react';
import {
  X, Sun, Moon, Layout, Sidebar, AlertCircle, ShieldAlert,
  LayoutDashboard, MessageCircle, BellRing, ShoppingCart, BookOpen,
  Package, Truck, Wallet, Users, ArrowUp, ArrowDown, RefreshCw, Download,
  Utensils, Store, Activity, Star, CheckCircle2, CreditCard, Smartphone, Monitor,
  Power, Zap, Layers, Printer, Briefcase, UserCheck, Gift, MonitorPlay, Palette, Check, Sparkles
} from 'lucide-react';
import { cn } from '../lib/utils';
import { Theme, StoreSettings, BusinessType, SubscriptionPlan, Tenant, PrintSettings } from '../types';
import { defaultPlans } from '../lib/plans';
import { COLOR_PALETTES, ColorPaletteId, DEFAULT_COLOR_PALETTE } from '../lib/colorPalettes';
import { appPrompt, appToast } from './AppFeedbackProvider';
import { useModalAccessibility } from '../hooks/useModalAccessibility';
import { StoreLogoUploader } from './StoreLogoUploader';
import { buildReceiptLogoVisibilityPatch } from '../lib/storeLogo';
import { resolveReceiptConfig } from '../lib/receiptLayout';

interface UserSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  theme: Theme;
  onToggleTheme: () => void;
  colorPalette?: ColorPaletteId;
  onUpdateColorPalette?: (palette: ColorPaletteId) => void;
  ambientLight?: boolean;
  onToggleAmbientLight?: () => void;
  navigationStyle: 'fixed' | 'collapsible' | 'top';
  onUpdateNavigationStyle: (style: 'fixed' | 'collapsible' | 'top') => void;
  userEmail: string;
  isAdmin?: boolean;
  storeSettings?: StoreSettings;
  onUpdateSettings?: (val: Partial<StoreSettings>) => void;
  businessType?: BusinessType;
  onExportBackup?: () => void;
  currentTenant?: Tenant;
  plans?: SubscriptionPlan[];
  onUpdateTenant?: (id: string, update: Partial<Tenant>) => Promise<void> | void;
  onResetSales?: () => Promise<void> | void;
  onJoinTenant?: (code: string) => Promise<void> | void;
  initialTab?: 'general' | 'features' | 'subscription';
}

export function UserSettingsModal({
  isOpen,
  onClose,
  isDark,
  theme,
  onToggleTheme,
  colorPalette = DEFAULT_COLOR_PALETTE,
  onUpdateColorPalette,
  ambientLight = true,
  onToggleAmbientLight,
  navigationStyle,
  onUpdateNavigationStyle,
  userEmail,
  isAdmin,
  storeSettings,
  onUpdateSettings,
  businessType = 'generic',
  onExportBackup,
  currentTenant,
  plans = [],
  onUpdateTenant,
  onResetSales,
  onJoinTenant,
  initialTab = 'general'
}: UserSettingsModalProps) {
  useModalAccessibility(isOpen, onClose);
  const [activeTab, setActiveTab] = React.useState<'general' | 'features' | 'subscription'>(initialTab);

  React.useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);
  const [newPaymentMethod, setNewPaymentMethod] = React.useState('');
  const [paymentError, setPaymentError] = React.useState('');
  const [newRegisterName, setNewRegisterName] = React.useState('');
  const [registerError, setRegisterError] = React.useState('');
  const [loadingPlan, setLoadingPlan] = React.useState<string | null>(null);
  const [syncCodeInput, setSyncCodeInput] = React.useState('');
  const [syncCodeStatus, setSyncCodeStatus] = React.useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [isJoiningTenant, setIsJoiningTenant] = React.useState(false);
  const [copiedTenantCode, setCopiedTenantCode] = React.useState(false);

  if (!isOpen) return null;

  const disabledModules = storeSettings?.disabledModules || [];

  const handleToggleModule = (modId: string) => {
    if (!onUpdateSettings) return;
    const current = storeSettings?.disabledModules || [];
    const isCurrentlyDisabled = current.includes(modId);
    const updated = isCurrentlyDisabled
      ? current.filter(id => id !== modId)
      : [...current, modId];
    onUpdateSettings({ disabledModules: updated });
  };

  const handleEnableAllModules = () => {
    if (!onUpdateSettings) return;
    onUpdateSettings({ disabledModules: [] });
  };

  const toggleableModules = [
    {
      id: 'kitchen',
      name: 'Monitor de Cocina (KDS Pantalla de Cocina)',
      category: 'Operativa de Cocina',
      icon: <BellRing size={20} className="text-amber-500" />,
      description: 'Pantalla digital de preparación de pedidos para chefs y cocineros, con cronómetro y alertas sonoras de nuevas comandas.',
      impact: 'Apágalo si tu restaurante trabaja solo con comandas impresas por QZ Tray. No afecta la impresión automática de tickets.',
      showFor: ['restaurant'],
    },
    {
      id: 'monitor',
      name: 'Monitor en Vivo de Comandas',
      category: 'Supervisión en Sala',
      icon: <Activity size={20} className="text-blue-500" />,
      description: 'Tablero interactivo de seguimiento para administradores con estado en vivo de comandas abiertas, platos servidos e historial del turno.',
      impact: 'Apágalo si prefieres gestionar y cobrar todo directamente desde Mesas o Caja sin supervisión adicional.',
      showFor: ['restaurant'],
    },
    {
      id: 'mostrador',
      name: 'Pedidos de Mostrador / Para Llevar',
      category: 'Venta Rápida',
      icon: <Store size={20} className="text-orange-500" />,
      description: 'Control de pedidos de mostrador, entregas rápidas para llevar y tickets al paso desvinculados de mesas físicas.',
      impact: 'Apágalo si tu establecimiento solo atiende en mesas de salón o cobra directo en Caja POS.',
      showFor: ['restaurant'],
    },
    {
      id: 'tables',
      name: 'Salón y Plano de Mesas',
      category: 'Atención a Mesas',
      icon: <Utensils size={20} className="text-emerald-500" />,
      description: 'Plano interactivo del salón dividido en sectores (Salón, Terraza, Bar), mapa de ocupación y asignación de mozos por mesa.',
      impact: 'Apágalo si tu negocio opera 100% como mostrador, food truck, barra rápida o autoservicio sin mesas.',
      showFor: ['restaurant'],
    },
    {
      id: 'menu',
      name: 'La Carta / Menú Digital',
      category: 'Catálogo & Carta',
      icon: <BookOpen size={20} className="text-purple-500" />,
      description: 'Visualizador y gestor del menú de platos y bebidas con descripciones, categorías y precios para consulta rápida.',
      impact: 'Apágalo si ya gestionas todo desde Inventario o Caja para liberar memoria del componente.',
      showFor: ['restaurant'],
    },
    {
      id: 'printers',
      name: 'Impresoras y Diseño de Boletas',
      category: 'Impresión Térmica',
      icon: <Printer size={20} className="text-sky-500" />,
      description: 'Conexión con impresoras térmicas (QZ Tray), personalización de boletas, gaveta de caja y comandas según el rubro.',
      impact: 'Mantenlo ENCENDIDO si imprimes boletas o comandas térmicas. Apágalo solo si operas 100% digital sin impresoras.',
      showFor: ['generic', 'restaurant'],
    },
    {
      id: 'dashboard',
      name: 'Dashboard y Gráficos Estadísticos',
      category: 'Analítica General',
      icon: <LayoutDashboard size={20} className="text-brand-gold" />,
      description: 'Panel principal con gráficos de tendencias de stock, alertas de costos y resúmenes visuales del negocio.',
      impact: 'Apágalo en terminales de venta/garzones para evitar cálculos de gráficos y abrir directo en Mesas o Caja.',
      showFor: ['generic', 'restaurant', 'pharmacy'],
    },
    {
      id: 'pos',
      name: 'Caja / Punto de Venta Directo',
      category: 'Cobro & Boletas',
      icon: <ShoppingCart size={20} className="text-emerald-500" />,
      description: 'Módulo de venta directa con carrito, escáner de código de barras y emisión rápida de boletas/facturas.',
      impact: 'Apágalo únicamente si el local gestiona todos los pedidos y cobros desde otro sistema externo.',
      showFor: ['generic', 'restaurant', 'pharmacy'],
    },
    {
      id: 'inventory',
      name: 'Inventario y Bodega de Insumos',
      category: 'Control de Stock',
      icon: <Package size={20} className="text-amber-500" />,
      description: 'Gestión de stock actual, alertas críticas, movimientos de bodega y recetas/insumos.',
      impact: 'Apágalo si no controlas inventario ni movimientos de bodega; desconecta el listener de movimientos históricos.',
      showFor: ['generic', 'restaurant', 'pharmacy'],
    },
    {
      id: 'suppliers',
      name: 'Proveedores y Pedidos',
      category: 'Abastecimiento',
      icon: <Truck size={20} className="text-indigo-400" />,
      description: 'Directorio de proveedores, contactos comerciales y envío de pedidos automáticos por WhatsApp.',
      impact: 'Apágalo si no gestionas compras a proveedores dentro de la aplicación; desconecta el listener de proveedores.',
      showFor: ['generic', 'restaurant', 'pharmacy'],
    },
    {
      id: 'customers',
      name: 'Cuentas de Cliente y Billetera',
      category: 'Clientes & Crédito',
      icon: <UserCheck size={20} className="text-teal-500" />,
      description: 'Base de datos de clientes registrados, saldo de crédito interno y abonos en billetera virtual.',
      impact: 'Apágalo si vendes a público general sin cuentas corrientes de clientes; desconecta el listener de clientes.',
      showFor: ['generic', 'restaurant', 'pharmacy'],
    },
    {
      id: 'loyalty',
      name: 'Campañas de Fidelización y Puntos',
      category: 'Marketing & Fidelidad',
      icon: <Gift size={20} className="text-yellow-500" />,
      description: 'Programas de recompensas por consumo frecuente y premios automáticos por compras acumuladas.',
      impact: 'Apágalo si tu negocio no ofrece tarjetas de lealtad ni promociones por frecuencia; desconecta el listener de campañas.',
      showFor: ['generic', 'restaurant', 'pharmacy'],
    },
    {
      id: 'agreements',
      name: 'Convenios con Empresas',
      category: 'Crédito Corporativo',
      icon: <Briefcase size={20} className="text-cyan-500" />,
      description: 'Cuentas corrientes para empresas clientes y cobro acumulado diferido por empleado autorizado.',
      impact: 'Apágalo si no tienes convenios corporativos con empresas o instituciones; desconecta ese listener en tiempo real.',
      showFor: ['generic', 'restaurant', 'pharmacy'],
    },
    {
      id: 'finances',
      name: 'Finanzas, Control de IVA y Turnos',
      category: 'Contabilidad & Caja',
      icon: <Wallet size={20} className="text-green-500" />,
      description: 'Arqueo de caja, historial de turnos, egresos operativos, cálculo de IVA y reportes de ventas.',
      impact: 'Apágalo si llevas el control financiero fuera del sistema; desconecta los listeners de egresos y reportes.',
      showFor: ['generic', 'restaurant', 'pharmacy'],
    },
    {
      id: 'signage',
      name: 'Cartelería Digital / Pantallas TV',
      category: 'Publicidad en Pantallas',
      icon: <MonitorPlay size={20} className="text-indigo-500" />,
      description: 'Transmisión de diapositivas publicitarias, combos y menús del día proyectados en televisores del local.',
      impact: 'Apágalo si no dispones de pantallas o Smart TV publicitarios; desconecta el listener de pantallas.',
      showFor: ['generic', 'restaurant', 'pharmacy'],
    },
    {
      id: 'auditLogs',
      name: 'Registros de Auditoría y Accesos',
      category: 'Seguridad & Trazabilidad',
      icon: <ShieldAlert size={20} className="text-rose-500" />,
      description: 'Bitácora de inicios de sesión y registro histórico de acciones administrativas del personal.',
      impact: 'Apágalo si no necesitas revisar bitácoras en tiempo real; libera la suscripción de logs de acceso y auditoría.',
      showFor: ['generic', 'restaurant', 'pharmacy'],
    }
  ];

  const visibleToggleableModules = toggleableModules.filter(m => !m.showFor || m.showFor.includes(businessType));
  const disabledVisibleCount = visibleToggleableModules.filter(m => disabledModules.includes(m.id)).length;
  const activeVisibleCount = visibleToggleableModules.length - disabledVisibleCount;

  const rawPlans = plans.length > 0 ? plans : defaultPlans;
  const activePlans = rawPlans.map(plan => {
    const match = defaultPlans.find(dp => dp.id === plan.id);
    if (!match) return plan;
    return {
      ...plan,
      targetAudience: plan.targetAudience || match.targetAudience,
      possibilities: plan.possibilities && plan.possibilities.length > 0 ? plan.possibilities : match.possibilities,
      limitations: plan.limitations && plan.limitations.length > 0 ? plan.limitations : match.limitations,
      name: plan.name,
      description: plan.description || match.description,
    };
  });
  const currentPlanId = currentTenant?.planId || 'starter';
  const currentPlan = activePlans.find(p => p.id === currentPlanId) || defaultPlans[0];

  const handleUpgrade = async (planId: string) => {
    if (!isAdmin || !currentTenant || !onUpdateTenant) return;
    setLoadingPlan(planId);
    try {
      await onUpdateTenant(currentTenant.id, { planId });
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingPlan(null);
    }
  };

  const defaultPaymentMethods = ['Efectivo', 'Tarjeta', 'Amipass', 'Eden Red', 'Sodexo', 'Junaeb'];
  const paymentMethods = storeSettings?.paymentMethods && storeSettings.paymentMethods.length > 0
    ? storeSettings.paymentMethods
    : defaultPaymentMethods;

  const handleAddPaymentMethod = () => {
    if (!onUpdateSettings) return;
    const trimmed = newPaymentMethod.trim();
    if (!trimmed) return;
    if (paymentMethods.some(m => m.toLowerCase() === trimmed.toLowerCase())) {
      setPaymentError('Este método de pago ya existe.');
      return;
    }
    const updated = [...paymentMethods, trimmed];
    onUpdateSettings({ paymentMethods: updated });
    setNewPaymentMethod('');
    setPaymentError('');
  };

  const handleDeletePaymentMethod = (methodToDelete: string) => {
    if (!onUpdateSettings) return;
    if (paymentMethods.length <= 1) {
      setPaymentError('Debes tener al menos un método de pago.');
      return;
    }
    const updated = paymentMethods.filter(m => m !== methodToDelete);
    onUpdateSettings({ paymentMethods: updated });
    setPaymentError('');
  };

  const handleResetPaymentMethods = () => {
    if (!onUpdateSettings) return;
    onUpdateSettings({ paymentMethods: defaultPaymentMethods });
    setPaymentError('');
  };

  const cashRegisters = storeSettings?.cashRegisters || [];
  
  const handleAddRegister = () => {
    if (!onUpdateSettings) return;
    const trimmed = newRegisterName.trim();
    if (!trimmed) return;
    if (cashRegisters.some(r => r.name.toLowerCase() === trimmed.toLowerCase())) {
      setRegisterError('Esta caja ya está registrada.');
      return;
    }
    const updated = [...cashRegisters, { id: `reg_${Date.now()}`, name: trimmed }];
    onUpdateSettings({ cashRegisters: updated });
    setNewRegisterName('');
    setRegisterError('');
  };

  const handleDeleteRegister = (idToDelete: string) => {
    if (!onUpdateSettings) return;
    const updated = cashRegisters.filter(r => r.id !== idToDelete);
    onUpdateSettings({ cashRegisters: updated });
    setRegisterError('');
  };

  const defaultOrder = [
    'dashboard',
    'tables',
    'mostrador',
    'monitor',
    'kitchen',
    'pos',
    'menu',
    'inventory',
    'suppliers',
    'customers',
    'agreements',
    'loyalty',
    'finances',
    'printers',
    'signage',
    'auditLogs',
    'users'
  ];

  const currentOrder = storeSettings?.sidebarOrder && storeSettings.sidebarOrder.length > 0
    ? storeSettings.sidebarOrder
    : defaultOrder;

  // Make sure all default modules are part of the list
  const fullOrder = [...currentOrder];
  defaultOrder.forEach(item => {
    if (!fullOrder.includes(item)) {
      // Intelligently insert next to relevant modules if they exist
      if (item === 'mostrador') {
        const tablesIdx = fullOrder.indexOf('tables');
        if (tablesIdx !== -1) {
          fullOrder.splice(tablesIdx + 1, 0, 'mostrador');
        } else {
          fullOrder.push('mostrador');
        }
      } else if (item === 'monitor') {
        const mostradorIdx = fullOrder.indexOf('mostrador');
        if (mostradorIdx !== -1) {
          fullOrder.splice(mostradorIdx + 1, 0, 'monitor');
        } else {
          const tablesIdx = fullOrder.indexOf('tables');
          if (tablesIdx !== -1) {
            fullOrder.splice(tablesIdx + 1, 0, 'monitor');
          } else {
            fullOrder.push('monitor');
          }
        }
      } else {
        fullOrder.push(item);
      }
    }
  });

  const moduleDetails: Record<string, { label: string; icon: React.ReactNode; info: string; showFor: string[] }> = {
    dashboard: {
      label: 'Dashboard / Inicio',
      icon: <LayoutDashboard size={18} className="text-brand-gold" />,
      info: 'Métricas, gráficos y resumen general.',
      showFor: ['generic', 'restaurant', 'pharmacy']
    },
    tables: {
      label: 'Mesas',
      icon: <Utensils size={18} className="text-brand-gold" />,
      info: 'Gestión y estado de mesas en vivo.',
      showFor: ['restaurant']
    },
    mostrador: {
      label: 'Mostrador',
      icon: <Store size={18} className="text-brand-gold" />,
      info: 'Ventas de mostrador y pedidos rápidos para llevar.',
      showFor: ['restaurant']
    },
    monitor: {
      label: 'Monitor en Vivo',
      icon: <Activity size={18} className="text-brand-gold" />,
      info: 'Monitoreo en vivo de comandas, preparación e historial.',
      showFor: ['restaurant']
    },
    kitchen: {
      label: 'Monitor de Cocina',
      icon: <BellRing size={18} className="text-brand-gold" />,
      info: 'Pantalla de preparación comandas.',
      showFor: ['restaurant']
    },
    pos: {
      label: 'Caja / Punto de Venta',
      icon: <ShoppingCart size={18} className="text-brand-gold" />,
      info: 'Cobros, boletas, carrito e ingresos.',
      showFor: ['generic', 'restaurant', 'pharmacy']
    },
    menu: {
      label: 'La Carta / Menú',
      icon: <BookOpen size={18} className="text-brand-gold" />,
      info: 'Visualización rápida del menú o carta.',
      showFor: ['restaurant']
    },
    inventory: {
      label: 'Inventario / Almacén',
      icon: <Package size={18} className="text-brand-gold" />,
      info: 'Control de stock y alertas críticas.',
      showFor: ['generic', 'restaurant', 'pharmacy']
    },
    suppliers: {
      label: 'Proveedores',
      icon: <Truck size={18} className="text-brand-gold" />,
      info: 'Directorio de proveedores registrados.',
      showFor: ['generic', 'restaurant', 'pharmacy']
    },
    customers: {
      label: 'Cuentas de Cliente',
      icon: <UserCheck size={18} className="text-brand-gold" />,
      info: 'Billetera virtual y créditos de clientes.',
      showFor: ['generic', 'restaurant', 'pharmacy']
    },
    agreements: {
      label: 'Empresas en Convenio',
      icon: <Briefcase size={18} className="text-brand-gold" />,
      info: 'Crédito corporativo a empresas.',
      showFor: ['generic', 'restaurant', 'pharmacy']
    },
    loyalty: {
      label: 'Fidelización',
      icon: <Gift size={18} className="text-brand-gold" />,
      info: 'Campañas de puntos y premios.',
      showFor: ['generic', 'restaurant', 'pharmacy']
    },
    finances: {
      label: 'Finanzas e IVA',
      icon: <Wallet size={18} className="text-brand-gold" />,
      info: 'Corte de caja, impuestos y egresos.',
      showFor: ['generic', 'restaurant', 'pharmacy']
    },
    printers: {
      label: 'Impresoras y Boletas',
      icon: <Printer size={18} className="text-brand-gold" />,
      info: 'Impresoras térmicas, boletas y gaveta de caja.',
      showFor: ['generic', 'restaurant']
    },
    signage: {
      label: 'Exhibición (TV/Monitores)',
      icon: <MonitorPlay size={18} className="text-brand-gold" />,
      info: 'Cartelería digital en televisores.',
      showFor: ['generic', 'restaurant', 'pharmacy']
    },
    auditLogs: {
      label: 'Auditoría',
      icon: <ShieldAlert size={18} className="text-brand-gold" />,
      info: 'Bitácora de accesos y cambios.',
      showFor: ['generic', 'restaurant', 'pharmacy']
    },
    users: {
      label: 'Usuarios y Permisos',
      icon: <Users size={18} className="text-brand-gold" />,
      info: 'Gestión de roles de colaboradores.',
      showFor: ['generic', 'restaurant', 'pharmacy']
    }
  };

  const visibleToReorder = fullOrder.filter(id => {
    const details = moduleDetails[id];
    return details && details.showFor.includes(businessType);
  });

  const handleMove = (index: number, direction: 'up' | 'down') => {
    if (!onUpdateSettings) return;
    const newVisible = [...visibleToReorder];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= newVisible.length) return;

    // Swap elements inside visible array
    const temp = newVisible[index];
    newVisible[index] = newVisible[targetIdx];
    newVisible[targetIdx] = temp;

    // Create final array with visible + nonVisible modules
    const nonVisible = fullOrder.filter(id => !visibleToReorder.includes(id));
    const finalOrder = [...newVisible, ...nonVisible];

    onUpdateSettings({ sidebarOrder: finalOrder });
  };

  const handleReset = () => {
    if (!onUpdateSettings) return;
    onUpdateSettings({ sidebarOrder: defaultOrder });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
      />

      {/* Modal Card */}
      <div 
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-settings-modal-title"
        className={cn(
          "relative w-full rounded-3xl border shadow-2xl transition-all scale-100 z-10 max-h-[90vh] flex flex-col",
          (activeTab === 'subscription' || activeTab === 'features') ? "max-w-4xl" : "max-w-xl",
          isDark 
            ? "bg-brand-blue border-white/10 text-white" 
            : "bg-white border-gray-100 text-gray-900"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 md:p-8 pb-4 shrink-0 border-b border-gray-200 dark:border-white/5">
          <div className="flex flex-col gap-4 w-full">
            <div className="flex items-center justify-between w-full">
              <div>
                <h3 id="user-settings-modal-title" className="text-xl font-display font-bold">
                  {activeTab === 'features' 
                    ? 'Módulos y Desconexión de Funciones' 
                    : activeTab === 'subscription' 
                      ? 'Plan y Suscripción del Local' 
                      : 'Configuración de Local y Usuario'}
                </h3>
                <p className={cn("text-xs font-semibold mt-1", isDark ? "text-brand-gold/80" : "text-brand-blue/80")}>
                  {userEmail} {currentTenant?.name ? `• ${currentTenant.name}` : ''}
                </p>
              </div>
              <button 
                type="button"
                onClick={onClose}
                aria-label="Cerrar configuración"
                className={cn(
                  "min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-full transition-colors cursor-pointer",
                  isDark ? "hover:bg-white/10 text-slate-300 hover:text-white" : "hover:bg-gray-100 text-slate-600 hover:text-gray-900"
                )}
              >
                <X size={18} />
              </button>
            </div>
            
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('general')}
                className={cn(
                  "relative px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer",
                  activeTab === 'general' ? "text-on-accent font-black" : isDark ? "text-gray-300 hover:text-white hover:bg-white/5" : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                )}
              >
                {activeTab === 'general' && (
                  <motion.span
                    layoutId="user-settings-active-tab"
                    aria-hidden="true"
                    transition={{ type: "spring", stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-brand-gold shadow-sm"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  <Layout size={14} />
                  Configuración General
                </span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveTab('features')}
                  className={cn(
                    "relative px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer",
                    activeTab === 'features' ? "text-on-accent font-black" : isDark ? "text-gray-300 hover:text-white hover:bg-white/5" : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  )}
                >
                  {activeTab === 'features' && (
                    <motion.span
                      layoutId="user-settings-active-tab"
                      aria-hidden="true"
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-xl bg-brand-gold shadow-sm"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2">
                    <Power size={14} />
                    Módulos y Funciones
                    {disabledVisibleCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-amber-600 text-white">
                        {disabledVisibleCount} off
                      </span>
                    )}
                  </span>
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveTab('subscription')}
                  className={cn(
                    "relative px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer",
                    activeTab === 'subscription' ? "text-on-accent font-black" : isDark ? "text-gray-300 hover:text-white hover:bg-white/5" : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  )}
                >
                  {activeTab === 'subscription' && (
                    <motion.span
                      layoutId="user-settings-active-tab"
                      aria-hidden="true"
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-xl bg-brand-gold shadow-sm"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2">
                    <Wallet size={14} />
                    Mi Suscripción
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 md:p-8 overflow-y-auto custom-scrollbar">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
          {activeTab === 'general' && (
            <div className="space-y-6">
              {/* Sincronización de Local / Código del Restaurante */}
              <div className={cn(
                "p-4 rounded-2xl border space-y-3",
                isDark ? "bg-white/5 border-white/10" : "bg-slate-50 border-slate-200"
              )}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className={cn("text-[10px] font-black uppercase tracking-wider block", isDark ? "text-brand-gold" : "text-brand-blue")}>
                      Local Sincronizado Actualmente
                    </span>
                    <p className="text-sm font-bold mt-0.5">
                      {currentTenant?.name || 'Sin Local Asignado'}
                    </p>
                  </div>
                  {currentTenant?.id && (
                    <div className="flex items-center gap-2">
                      <code className={cn(
                        "px-2.5 py-1 rounded-lg text-xs font-mono font-bold border",
                        isDark ? "bg-black/30 border-white/15 text-brand-gold" : "bg-white border-slate-300 text-slate-800"
                      )}>
                        {currentTenant.id}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(currentTenant.id);
                          setCopiedTenantCode(true);
                          setTimeout(() => setCopiedTenantCode(false), 2000);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-brand-gold text-brand-blue-dark text-xs font-bold hover:bg-yellow-500 transition-colors cursor-pointer"
                      >
                        {copiedTenantCode ? '¡Copiado!' : 'Copiar Código'}
                      </button>
                    </div>
                  )}
                </div>

                {onJoinTenant && (
                  <div className={cn("pt-3 border-t", isDark ? "border-white/10" : "border-slate-200")}>
                    <label className={cn("text-[11px] font-bold block mb-1.5", isDark ? "text-slate-300" : "text-slate-600")}>
                      ¿No ves los pedidos de tu equipo? Ingresa el Código del Local principal para sincronizar tu cuenta:
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={syncCodeInput}
                        onChange={e => {
                          setSyncCodeInput(e.target.value);
                          setSyncCodeStatus(null);
                        }}
                        placeholder="Ej. t_1710000000000"
                        className={cn(
                          "flex-1 px-3 py-2 rounded-xl border text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-gold/40",
                          isDark ? "bg-black/25 border-white/15 text-white placeholder:text-slate-500" : "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
                        )}
                      />
                      <button
                        type="button"
                        disabled={!syncCodeInput.trim() || isJoiningTenant}
                        onClick={async () => {
                          if (!syncCodeInput.trim()) return;
                          setIsJoiningTenant(true);
                          setSyncCodeStatus(null);
                          try {
                            await onJoinTenant(syncCodeInput.trim());
                            setSyncCodeStatus({ type: 'success', msg: '¡Cuenta sincronizada con el local exitosamente!' });
                            setSyncCodeInput('');
                          } catch (err: any) {
                            setSyncCodeStatus({ type: 'error', msg: err?.message || 'Código no válido.' });
                          } finally {
                            setIsJoiningTenant(false);
                          }
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        {isJoiningTenant ? 'Sincronizando...' : 'Vincular al Local'}
                      </button>
                    </div>
                    {syncCodeStatus && (
                      <p className={cn(
                        "text-xs font-bold mt-2",
                        syncCodeStatus.type === 'success' ? "text-emerald-500" : "text-red-500"
                      )}>
                        {syncCodeStatus.msg}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Store Logo for Receipts & Future Invoicing */}
              {isAdmin && onUpdateSettings && (
                <StoreLogoUploader
                  isDark={isDark}
                  compact
                  logoUrl={storeSettings?.logoUrl}
                  businessName={storeSettings?.legalName || currentTenant?.name}
                  showOnReceipt={resolveReceiptConfig(storeSettings?.printSettings, storeSettings).showLogo}
                  onToggleShowOnReceipt={(visible) => {
                    const nextPrint = buildReceiptLogoVisibilityPatch(storeSettings?.printSettings, visible) as PrintSettings;
                    onUpdateSettings({ printSettings: nextPrint });
                  }}
                  onSaveLogo={(dataUrl, updatedAt) => {
                    const nextPrint = buildReceiptLogoVisibilityPatch(storeSettings?.printSettings, true) as PrintSettings;
                    onUpdateSettings({ logoUrl: dataUrl, logoUpdatedAt: updatedAt, printSettings: nextPrint });
                  }}
                  onRemoveLogo={() => {
                    const nextPrint = buildReceiptLogoVisibilityPatch(storeSettings?.printSettings, false) as PrintSettings;
                    onUpdateSettings({ logoUrl: '', logoUpdatedAt: '', printSettings: nextPrint });
                  }}
                />
              )}

              {/* Theme Selector */}
          <div>
            <label className={cn("text-xs font-black uppercase tracking-wider block mb-3", isDark ? "text-slate-300" : "text-slate-600")}>
              Tema Visual
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  { id: 'light', label: 'Modo Claro', icon: Sun },
                  { id: 'dark', label: 'Modo Oscuro', icon: Moon },
                ] as const
              ).map(option => {
                const Icon = option.icon;
                const isSelected = theme === option.id;
                return (
                  <motion.button
                    key={option.id}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => theme !== option.id && onToggleTheme()}
                    className={cn(
                      "relative flex flex-col items-center gap-3 p-4 rounded-2xl border transition-colors cursor-pointer font-bold overflow-hidden",
                      isSelected
                        ? (option.id === 'light'
                            ? "border-brand-gold text-amber-800 dark:text-brand-gold shadow-sm"
                            : "border-brand-gold text-brand-gold shadow-sm")
                        : (isDark ? "border-white/15 hover:border-white/30 text-slate-200 bg-white/5" : "border-gray-200 hover:bg-gray-50 text-slate-700 bg-transparent")
                    )}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="settings-theme-active"
                        aria-hidden="true"
                        transition={{ type: "spring", stiffness: 460, damping: 32 }}
                        className="absolute inset-0 bg-brand-gold/15 ring-1 ring-inset ring-brand-gold/30 rounded-2xl"
                      />
                    )}
                    <Icon
                      key={`${option.id}-${isSelected ? 'on' : 'off'}`}
                      size={24}
                      className={cn(
                        "relative z-10",
                        isSelected && "icon-swap-in",
                        isSelected
                          ? (option.id === 'light' ? "text-amber-700 dark:text-brand-gold" : "text-brand-gold")
                          : (isDark ? "text-slate-300" : "text-slate-600")
                      )}
                    />
                    <span className="relative z-10 text-sm">{option.label}</span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Industry Color Palette Selector */}
          {onUpdateColorPalette && (
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <label className={cn("text-xs font-black uppercase tracking-wider flex items-center gap-1.5", isDark ? "text-slate-300" : "text-slate-600")}>
                  <Palette size={14} className="text-brand-gold" />
                  Paleta de Colores
                </label>
                <span className={cn("text-[11px] font-medium", isDark ? "text-slate-400" : "text-slate-500")}>
                  {isAdmin ? 'Se aplica a todo el local' : 'Vista previa en este equipo'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup" aria-label="Paleta de colores del local">
                {COLOR_PALETTES.map((palette) => {
                  const isSelected = colorPalette === palette.id;
                  const isRecommended = palette.recommendedFor.includes(businessType);
                  const activeCanvas = isDark ? palette.swatches.darkCanvas : palette.swatches.lightCanvas;
                  const activeAccent = isDark ? palette.swatches.darkAccent : palette.swatches.lightAccent;
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => onUpdateColorPalette(palette.id)}
                      className={cn(
                        "text-left flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer",
                        isSelected
                          ? "border-brand-gold bg-brand-gold/10 ring-1 ring-brand-gold/30"
                          : isDark
                            ? "border-white/10 hover:border-white/25 bg-white/5"
                            : "border-slate-200 hover:border-slate-300 hover:bg-slate-50 bg-white"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "w-11 h-11 rounded-xl shrink-0 border flex items-center justify-center overflow-hidden shadow-xs",
                          isDark ? "border-white/15" : "border-slate-200"
                        )}
                        style={{ backgroundColor: activeCanvas }}
                      >
                        <span
                          className="w-6 h-6 rounded-lg flex items-center justify-center shadow-xs transition-transform duration-200"
                          style={{ backgroundColor: activeAccent, transform: isSelected ? 'scale(1.06)' : 'scale(1)' }}
                        >
                          {isSelected && (
                            <motion.span
                              initial={{ scale: 0, rotate: -25 }}
                              animate={{ scale: 1, rotate: 0 }}
                              transition={{ type: "spring", stiffness: 520, damping: 24 }}
                              className="flex items-center justify-center"
                            >
                              <Check
                                size={14}
                                strokeWidth={3}
                                style={{
                                  color: isDark
                                    ? '#0f172a'
                                    : palette.id === 'classic-gold'
                                      ? '#050a1a'
                                      : '#ffffff',
                                }}
                              />
                            </motion.span>
                          )}
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-sm font-bold leading-tight truncate", isDark ? "text-white" : "text-slate-900")}>
                          {palette.name}
                        </span>
                        <span className={cn("block text-[11px] leading-snug mt-0.5 line-clamp-2", isDark ? "text-slate-300" : "text-slate-600")}>
                          {palette.subtitle}
                        </span>
                        {isRecommended && (
                          <span className="block text-[11px] font-semibold text-brand-gold mt-0.5">
                            Sugerida para tu rubro
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Ambient Light Toggle */}
          {onToggleAmbientLight && (
            <button
              type="button"
              role="switch"
              aria-checked={ambientLight}
              onClick={onToggleAmbientLight}
              className={cn(
                "w-full text-left flex items-center justify-between gap-4 p-4 rounded-2xl border transition-all cursor-pointer",
                ambientLight
                  ? "border-brand-gold/50 bg-brand-gold/8"
                  : isDark
                    ? "border-white/10 bg-white/5 hover:border-white/20"
                    : "border-slate-200 bg-white hover:bg-slate-50"
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border",
                    ambientLight
                      ? "bg-brand-gold/15 border-brand-gold/30 text-brand-gold"
                      : isDark
                        ? "bg-white/5 border-white/10 text-slate-400"
                        : "bg-slate-100 border-slate-200 text-slate-500"
                  )}
                >
                  <Sparkles size={18} />
                </div>
                <div className="min-w-0">
                  <span className={cn("block text-sm font-bold leading-tight", isDark ? "text-white" : "text-slate-900")}>
                    Luz ambiental
                  </span>
                  <span className={cn("block text-xs mt-0.5 leading-snug", isDark ? "text-slate-300" : "text-slate-600")}>
                    Halos suaves adaptados a la paleta activa en el fondo de la app
                  </span>
                </div>
              </div>
              <span
                aria-hidden="true"
                className={cn(
                  "switch-track relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5",
                  ambientLight
                    ? "bg-brand-gold border-brand-gold"
                    : isDark
                      ? "bg-white/10 border-white/15"
                      : "bg-slate-200 border-slate-300"
                )}
              >
                <span
                  className={cn(
                    "switch-thumb inline-block h-4 w-4 rounded-full bg-white shadow-sm",
                    ambientLight ? "translate-x-5" : "translate-x-0"
                  )}
                />
              </span>
            </button>
          )}

          {/* Navigation Style Selector */}
          <div>
            <label className={cn("text-xs font-black uppercase tracking-wider block mb-3", isDark ? "text-slate-300" : "text-slate-600")}>
              Diseño de Barra de Navegación
            </label>
            <div className="space-y-3">
              {/* Fixed style */}
              <button
                type="button"
                onClick={() => onUpdateNavigationStyle('fixed')}
                className={cn(
                  "w-full text-left flex gap-4 p-4 rounded-2xl border transition-all cursor-pointer",
                  navigationStyle === 'fixed'
                    ? "border-brand-gold bg-brand-gold/10 text-current"
                    : (isDark ? "border-white/10 hover:border-white/20 bg-white/5 text-slate-200" : "border-slate-200 hover:bg-gray-50 text-slate-800 bg-transparent")
                )}
              >
                <div className="shrink-0 mt-0.5">
                  <Sidebar size={20} className={navigationStyle === 'fixed' ? "text-brand-gold" : (isDark ? "text-slate-300" : "text-slate-600")} />
                </div>
                <div>
                  <p className="text-sm font-bold">Barra Lateral Estándar</p>
                  <p className={cn("text-xs mt-1", isDark ? "text-slate-300" : "text-slate-600")}>
                    Barra lateral visible en computadoras y barra de botones en la parte inferior en móviles.
                  </p>
                </div>
              </button>

              {/* Collapsible drawer style */}
              <button
                type="button"
                onClick={() => onUpdateNavigationStyle('collapsible')}
                className={cn(
                  "w-full text-left flex gap-4 p-4 rounded-2xl border transition-all cursor-pointer",
                  navigationStyle === 'collapsible'
                    ? "border-brand-gold bg-brand-gold/10 text-current"
                    : (isDark ? "border-white/10 hover:border-white/20 bg-white/5 text-slate-200" : "border-slate-200 hover:bg-gray-50 text-slate-800 bg-transparent")
                )}
              >
                <div className="shrink-0 mt-0.5">
                  <Layout size={20} className={navigationStyle === 'collapsible' ? "text-brand-gold" : (isDark ? "text-slate-300" : "text-slate-600")} />
                </div>
                <div>
                  <p className="text-sm font-bold">Menú Lateral Oculto (Hamburguesa)</p>
                  <p className={cn("text-xs mt-1", isDark ? "text-slate-300" : "text-slate-600")}>
                    Optimiza el espacio. Elimina la barra inferior y lateral; accede mediante el ícono de hamburguesa (☰) arriba a la izquierda.
                  </p>
                </div>
              </button>

              {/* Top Navigation style */}
              <button
                type="button"
                onClick={() => onUpdateNavigationStyle('top')}
                className={cn(
                  "w-full text-left flex gap-4 p-4 rounded-2xl border transition-all cursor-pointer",
                  navigationStyle === 'top'
                    ? "border-brand-gold bg-brand-gold/10 text-current"
                    : (isDark ? "border-white/10 hover:border-white/20 bg-white/5 text-slate-200" : "border-slate-200 hover:bg-gray-50 text-slate-800 bg-transparent")
                )}
              >
                <div className="shrink-0 mt-0.5">
                  <Layout size={20} className={navigationStyle === 'top' ? "text-brand-gold" : (isDark ? "text-slate-300" : "text-slate-600")} />
                </div>
                <div>
                  <p className="text-sm font-bold">Barra de Navegación Superior</p>
                  <p className={cn("text-xs mt-1", isDark ? "text-slate-300" : "text-slate-600")}>
                    Coloca los módulos en un menú flotante en la parte superior, liberando todo el ancho de la pantalla para el contenido.
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Info Banner when Collapsible is active */}
          {navigationStyle === 'collapsible' && (
            <div className={cn(
              "p-3 rounded-xl border flex items-start gap-2.5 text-xs",
              isDark ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300" : "bg-emerald-50 border-emerald-200 text-emerald-900"
            )}>
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>
                <strong>¡Excelente para móviles!</strong> Al ocultar la barra de botones inferior, ganas más altura de pantalla para comandas, productos y listados.
              </span>
            </div>
          )}

          {/* Default Order View Mode Selector */}
          {onUpdateSettings && (() => {
            let localViewMode: 'full' | 'compact' | null = null;
            try {
              const saved = localStorage.getItem('si360_order_view_mode_v2');
              if (saved === 'full' || saved === 'compact') localViewMode = saved;
            } catch {}
            const activeViewMode: 'full' | 'compact' = localViewMode || 'full';

            const selectViewMode = (mode: 'full' | 'compact') => {
              try {
                localStorage.setItem('si360_order_view_mode_v2', mode);
              } catch {}
              onUpdateSettings({ defaultOrderViewMode: mode });
            };

            return (
              <div className="space-y-3">
                <label className={cn("text-xs font-black uppercase tracking-wider block", isDark ? "text-slate-300" : "text-slate-600")}>
                  Diseño Predeterminado de Ventana de Comandas
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => selectViewMode('full')}
                    className={cn(
                      "flex flex-col items-center text-center gap-2.5 p-3.5 rounded-2xl border transition-all cursor-pointer font-bold",
                      activeViewMode === 'full'
                        ? "border-brand-gold bg-brand-gold/10 text-current"
                        : (isDark ? "border-white/10 hover:border-white/20 bg-white/5 text-slate-200" : "border-slate-200 hover:bg-gray-50 text-slate-700 bg-transparent")
                    )}
                  >
                    <Monitor size={20} className={activeViewMode === 'full' ? "text-brand-gold" : (isDark ? "text-slate-300" : "text-slate-600")} />
                    <div className="text-xs text-left w-full flex flex-col items-center">
                      <p className="font-bold text-xs">Vista Completa (Desktop)</p>
                      <p className={cn("text-[10px] font-normal mt-0.5 leading-tight text-center", isDark ? "text-slate-300" : "text-slate-600")}>Dos columnas amplias en pantallas grandes</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => selectViewMode('compact')}
                    className={cn(
                      "flex flex-col items-center text-center gap-2.5 p-3.5 rounded-2xl border transition-all cursor-pointer font-bold",
                      activeViewMode === 'compact'
                        ? "border-brand-gold bg-brand-gold/10 text-brand-gold"
                        : (isDark ? "border-white/10 hover:border-white/20 bg-white/5 text-slate-200" : "border-slate-200 hover:bg-gray-50 text-slate-700 bg-transparent")
                    )}
                  >
                    <Smartphone size={20} className={activeViewMode === 'compact' ? "text-brand-gold" : (isDark ? "text-slate-300" : "text-slate-600")} />
                    <div className="text-xs text-left w-full flex flex-col items-center">
                      <p className="font-bold text-xs">Vista Compacta (Celular)</p>
                      <p className={cn("text-[10px] font-normal mt-0.5 leading-tight text-center", isDark ? "text-slate-300" : "text-slate-600")}>Unificado por pasos, optimizado y simple</p>
                    </div>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Modal / Popup Size Selector */}
          {onUpdateSettings && (() => {
            let localWidthMode: string | null = null;
            try {
              localWidthMode = localStorage.getItem('si360_order_modal_width_v2');
            } catch {}
            const currentValue = localWidthMode || storeSettings?.modalWidthMode || 'full';

            const selectWidthMode = (val: 'compact' | 'medium' | 'large' | 'full') => {
              try {
                localStorage.setItem('si360_order_modal_width_v2', val);
              } catch {}
              onUpdateSettings({ modalWidthMode: val });
            };

            return (
              <div className="space-y-3">
                <label className={cn("text-xs font-black uppercase tracking-wider block", isDark ? "text-slate-300" : "text-slate-600")}>
                  Tamaño de Ventanas de Comandas (Emergentes)
                </label>
                <p className={cn("text-[11px] font-medium -mt-1 leading-relaxed", isDark ? "text-slate-300" : "text-slate-600")}>
                  Ajusta el ancho de la ventana emergente de comanda para que se adapte perfectamente a la resolución y tamaño de tu pantalla o tablet.
                </p>
                <div className="grid grid-cols-2 xs:grid-cols-4 gap-2">
                  {[
                    { value: 'compact', label: 'Compacto', width: '900px', desc: 'Máx. 4XL (Ideal laptops chicas)' },
                    { value: 'medium', label: 'Mediano', width: '1024px', desc: 'Máx. 5XL (Estándar)' },
                    { value: 'large', label: 'Grande', width: '1280px', desc: 'Máx. 6XL (Amplio)' },
                    { value: 'full', label: 'Expandido', width: '1536px', desc: 'Máx. 7XL (Recomendado)' }
                  ].map((sizeOpt) => {
                    const isSelected = currentValue === sizeOpt.value;
                    return (
                      <button
                        key={sizeOpt.value}
                        type="button"
                        onClick={() => selectWidthMode(sizeOpt.value as any)}
                        className={cn(
                          "flex flex-col items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer font-bold h-24 text-center",
                          isSelected
                            ? "border-brand-gold bg-brand-gold/10 text-brand-gold"
                            : (isDark ? "border-white/10 hover:border-white/20 bg-white/5 text-slate-200" : "border-slate-200 hover:bg-gray-50 text-slate-700 bg-transparent")
                        )}
                      >
                        <span className="text-xs font-black uppercase tracking-wide">{sizeOpt.label}</span>
                        <div className="w-10 h-6 rounded border border-current/30 flex items-center justify-center p-0.5 bg-black/5 dark:bg-white/5 font-mono text-[9px] font-bold">
                          {sizeOpt.width}
                        </div>
                        <span className={cn("text-[8px] font-normal leading-none block px-1", isSelected ? "opacity-90" : (isDark ? "text-slate-300" : "text-slate-600"))}>
                          {sizeOpt.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Admin Sidebar Order Configuration */}
          {isAdmin && (
            <div className={cn(
              "border-t pt-6 space-y-4",
              isDark ? "border-white/10" : "border-gray-200"
            )}>
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase tracking-wider text-brand-gold block">
                  ⚙️ Orden del Menú (Admin)
                </label>
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center gap-1.5 text-[10px] uppercase font-bold text-brand-gold hover:opacity-85 transition-opacity cursor-pointer"
                  title="Restablecer al orden original"
                >
                  <RefreshCw size={11} className="animate-spin-hover" />
                  Restablecer
                </button>
              </div>
              
              <p className="text-xs text-gray-500 leading-relaxed font-medium">
                Prioriza los módulos del menú lateral para todos los colaboradores de tu local. Haz clic en las flechas para subir o bajar el orden.
              </p>
              
              <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                {visibleToReorder.map((id, index) => {
                  const details = moduleDetails[id];
                  if (!details) return null;
                  return (
                    <div 
                      key={id}
                      className={cn(
                        "flex items-center justify-between p-3 rounded-xl border transition-all",
                        isDark 
                          ? "bg-white/5 border-white/10 hover:border-white/20 text-white" 
                          : "bg-gray-50 border-slate-200 hover:bg-gray-100 text-gray-900"
                      )}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <div className={cn("p-2 rounded-lg shrink-0", isDark ? "bg-white/5 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark")}>
                          {details.icon}
                        </div>
                        <div className="truncate text-left">
                          <p className="text-xs font-bold truncate">
                            {details.label}
                            {disabledModules.includes(id) && (
                              <span className="ml-2 text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300">
                                Apagado
                              </span>
                            )}
                          </p>
                          <p className={cn("text-[10px] truncate max-w-[180px]", isDark ? "text-slate-300" : "text-slate-600")}>{details.info}</p>
                        </div>
                      </div>

                      {/* Sorting Arrows */}
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => handleMove(index, 'up')}
                          className={cn(
                            "p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed",
                            isDark ? "hover:bg-white/10 text-gray-400" : "hover:bg-gray-200 text-gray-600"
                          )}
                          title="Subir prioridad"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={index === visibleToReorder.length - 1}
                          onClick={() => handleMove(index, 'down')}
                          className={cn(
                            "p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed",
                            isDark ? "hover:bg-white/10 text-gray-400" : "hover:bg-gray-200 text-gray-600"
                          )}
                          title="Bajar prioridad"
                        >
                          <ArrowDown size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Admin Payment Methods Configuration */}
          {isAdmin && (
            <div className={cn(
              "border-t pt-6 space-y-4",
              isDark ? "border-white/10" : "border-gray-200"
            )}>
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase tracking-wider text-brand-gold block">
                  💳 Métodos de Pago (Admin)
                </label>
                <button
                  type="button"
                  onClick={handleResetPaymentMethods}
                  className="flex items-center gap-1.5 text-[10px] uppercase font-bold text-brand-gold hover:opacity-85 transition-opacity cursor-pointer"
                  title="Restablecer métodos por defecto"
                >
                  <RefreshCw size={11} />
                  Restablecer
                </button>
              </div>

              <p className="text-xs text-gray-500 leading-relaxed font-medium text-left">
                Personaliza las opciones de pago que se muestran al cobrar. Puedes agregar nuevos métodos (ej: Amipass, Eden Red, Sodexo, Junaeb) o eliminar opciones.
              </p>

              {paymentError && (
                <div role="alert" className="text-xs text-red-600 dark:text-red-400 font-bold bg-red-500/10 p-2.5 rounded-xl flex items-center gap-1.5 text-left">
                  <AlertCircle size={14} className="shrink-0" />
                  {paymentError}
                </div>
              )}

              {/* Add payment method input */}
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ej: Amipass, Junaeb"
                  value={newPaymentMethod}
                  onChange={(e) => {
                    setNewPaymentMethod(e.target.value);
                    if (paymentError) setPaymentError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPaymentMethod();
                    }
                  }}
                  className={cn(
                    "flex-1 px-3.5 py-2.5 rounded-xl text-xs font-medium border bg-transparent outline-none transition-all",
                    isDark
                      ? "border-white/10 focus:border-brand-gold text-white"
                      : "border-gray-200 focus:border-brand-gold text-gray-900"
                  )}
                />
                <button
                  type="button"
                  onClick={handleAddPaymentMethod}
                  className="px-4 py-2.5 rounded-xl font-bold bg-brand-gold text-brand-blue-dark hover:brightness-110 active:scale-95 transition-all text-xs cursor-pointer shrink-0"
                >
                  Agregar
                </button>
              </div>

              {/* List of current payment methods */}
              <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                {paymentMethods.map((method) => {
                  return (
                    <div
                      key={method}
                      className={cn(
                        "flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-semibold",
                        isDark
                          ? "bg-white/5 border-white/10 text-white"
                          : "bg-gray-50 border-slate-200 text-gray-900"
                      )}
                    >
                      <span className="truncate pr-1 text-left">{method}</span>
                      <button
                        type="button"
                        onClick={() => handleDeletePaymentMethod(method)}
                        className="p-1 rounded-lg hover:bg-red-500/10 text-slate-500 dark:text-slate-300 hover:text-red-500 transition-colors cursor-pointer shrink-0"
                        title="Eliminar método"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {isAdmin && (
            <div className={cn(
              "border-t pt-6 space-y-4",
              isDark ? "border-white/10" : "border-gray-200"
            )}>
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase tracking-wider text-brand-gold flex items-center gap-2">
                  <Monitor size={14} /> Gestión de Cajas / Puntos de Cobro
                </label>
              </div>

              <p className="text-xs text-gray-500 leading-relaxed font-medium text-left">
                Agregue las distintas cajas de su local (ej: Caja Restaurante, Caja Barra, Caja 1, Caja 2). Esto permite que varios cajeros puedan abrir turnos independientes de manera simultánea.
              </p>

              {registerError && (
                <div role="alert" className="text-xs text-red-600 dark:text-red-400 font-bold bg-red-500/10 p-2.5 rounded-xl flex items-center gap-1.5 text-left">
                  <AlertCircle size={14} className="shrink-0" />
                  {registerError}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ej: Caja Barra, Caja Delivery..."
                  value={newRegisterName}
                  onChange={(e) => {
                    setNewRegisterName(e.target.value);
                    if (registerError) setRegisterError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddRegister();
                    }
                  }}
                  className={cn(
                    "flex-1 px-3.5 py-2.5 rounded-xl text-xs font-medium border bg-transparent outline-none transition-all",
                    isDark
                      ? "border-white/10 focus:border-brand-gold text-white"
                      : "border-gray-200 focus:border-brand-gold text-gray-900"
                  )}
                />
                <button
                  type="button"
                  onClick={handleAddRegister}
                  className="px-4 py-2.5 rounded-xl font-bold bg-brand-gold text-brand-blue-dark hover:brightness-110 active:scale-95 transition-all text-xs cursor-pointer shrink-0"
                >
                  Agregar Caja
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                {cashRegisters.map((reg) => (
                  <div
                    key={reg.id}
                    className={cn(
                      "flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-semibold",
                      isDark
                        ? "bg-white/5 border-white/10 text-white"
                        : "bg-gray-50 border-slate-200 text-gray-900"
                    )}
                  >
                    <span className="truncate pr-1 text-left">{reg.name}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteRegister(reg.id)}
                      className={cn("p-1 rounded-lg hover:bg-red-500/10 hover:text-red-500 transition-colors cursor-pointer shrink-0", isDark ? "text-slate-300" : "text-slate-600")}
                      title="Eliminar caja"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
                {cashRegisters.length === 0 && (
                  <p className={cn("col-span-2 text-xs text-center italic font-medium py-2", isDark ? "text-slate-300" : "text-slate-600")}>
                    No hay cajas configuradas. Se usará una "Caja General" por defecto.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Data Backup Section */}
          <div className="pt-6 border-t border-dashed dark:border-white/10">
            <label className="text-xs font-black uppercase tracking-wider text-gray-500 block mb-3 flex items-center justify-between">
              <span>Guardar Respaldo Local</span>
              <span className="bg-brand-gold text-brand-blue flex items-center gap-1 font-bold px-2 py-0.5 rounded text-[10px]">
                RECOMENDADO
              </span>
            </label>
            <div className={cn(
                "p-4 rounded-xl border text-left",
                isDark ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200"
            )}>
              <p className={cn("text-xs font-semibold mb-4 leading-relaxed", isDark ? "text-gray-400" : "text-gray-600 font-medium")}>
                Tu información se almacena <strong className="text-brand-gold font-black">segura en la Nube</strong>.
                Las actualizaciones y el uso continuo del sistema no borrarán tus catálogos. Sin embargo, generar un
                respaldo te da control total y seguridad personal sobre tus datos.
              </p>
              <button
                type="button"
                onClick={onExportBackup}
                className={cn(
                  "w-full py-3.5 px-4 rounded-xl font-bold transition-all text-xs shadow-lg cursor-pointer flex items-center justify-center gap-2 border",
                  isDark 
                    ? "bg-white/10 hover:bg-white/20 text-white border-white/10" 
                    : "bg-brand-blue hover:bg-brand-blue-dark text-white border-brand-blue/30"
                )}
              >
                <Download size={16} className="text-brand-gold" /> Descargar Backup General
              </button>
            </div>
          </div>

          {/* Danger Zone / Reset Sales */}
          {isAdmin && onResetSales && (
            <div className="pt-6 border-t border-dashed border-red-500/30 mt-6">
              <label className="text-xs font-black uppercase tracking-wider text-red-500 block mb-3 flex items-center gap-2">
                <ShieldAlert size={14} /> Zona de Peligro: Reinicio Operativo
              </label>
              <div className={cn(
                  "p-4 rounded-xl border text-left flex flex-col gap-4",
                  isDark ? "bg-red-500/5 border-red-500/20" : "bg-red-50 border-red-200"
              )}>
                <div className="flex items-start gap-3">
                  <AlertCircle size={20} className="text-red-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-bold text-red-600 dark:text-red-400 mb-1">
                      Paso a Producción / Modo Limpio
                    </h4>
                    <p className="text-xs font-semibold leading-relaxed text-red-700/80 dark:text-red-300/80">
                      Esta acción eliminará de forma <b>permanente e irreversible</b> todas las comandas, 
                      ventas, sesiones de caja registradas, movimientos y gastos vigentes en el sistema. 
                      Útil para borrar datos de prueba ("modo de prueba") y comenzar a operar de forma oficial.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const pass = await appPrompt({
                      title: 'Reiniciar historial de ventas',
                      message: "Escriba la palabra 'CONFIRMAR' (en mayúsculas) para eliminar todo el historial de ventas permanentemente.",
                      placeholder: 'CONFIRMAR',
                      confirmLabel: 'Eliminar todo',
                      variant: 'danger',
                    });
                    if (pass === 'CONFIRMAR') {
                      onResetSales();
                      appToast('¡Reinicio de ventas completado exitosamente!', 'success');
                    } else if (pass !== null) {
                      appToast('Palabra incorrecta. No se borró nada.', 'warning');
                    }
                  }}
                  className="w-full py-3.5 px-4 rounded-xl font-bold bg-red-600 text-white hover:bg-red-700 transition-all text-xs border border-red-700 shadow-lg cursor-pointer flex items-center justify-center gap-2"
                >
                  <RefreshCw size={16} /> Eliminar Ventas y Reiniciar Historial
                </button>
              </div>
            </div>
          )}
          </div>
          )}

          {activeTab === 'features' && (
            <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
              {/* Header Hero Banner */}
              <div className={cn(
                "p-6 rounded-3xl border relative overflow-hidden",
                isDark ? "bg-gradient-to-br from-brand-blue/30 via-white/[0.02] to-transparent border-white/10" : "bg-gradient-to-br from-amber-500/10 via-white to-gray-50 border-gray-200"
              )}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="p-3.5 rounded-2xl bg-brand-gold/15 text-brand-gold shrink-0">
                      <Power size={26} strokeWidth={2.5} />
                    </div>
                    <div>
                      <h3 className="font-display font-black text-lg text-gray-900 dark:text-white">
                        Desconexión y Gestión de Módulos
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-xl leading-relaxed">
                        Enciende o apaga funciones según las necesidades reales de tu restaurante. Desactivar funciones que no utilices (como el <b>Monitor de Cocina</b> o el <b>Monitor en Vivo</b>) libera memoria, silencia alertas de fondo y hace que la aplicación funcione de manera más ligera, rápida y cómoda.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                    <span className="text-[11px] font-bold px-3 py-1.5 rounded-xl border bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10 text-gray-600 dark:text-gray-300">
                      {activeVisibleCount} de {visibleToggleableModules.length} activos
                    </span>
                    {disabledModules.length > 0 && (
                      <button
                        type="button"
                        onClick={handleEnableAllModules}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-gold text-brand-blue-dark hover:bg-yellow-500 transition-all cursor-pointer shadow-sm"
                        title="Activar todos los módulos nuevamente"
                      >
                        Reactivar Todos
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-black/5 dark:border-white/5 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <Zap size={14} className="text-amber-500 shrink-0" />
                  <span>
                    <b>Aislamiento real y rendimiento:</b> Los módulos apagados se ocultan de la navegación, no cargan su código en pantalla y desconectan sus escuchas en tiempo real a la base de datos.
                  </span>
                </div>
              </div>

              {/* Grid of Toggleable Modules */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleToggleableModules.map(mod => {
                  const isDisabled = disabledModules.includes(mod.id);
                  const isEnabled = !isDisabled;

                  return (
                    <div
                      key={mod.id}
                      className={cn(
                        "p-5 rounded-3xl border flex flex-col justify-between transition-all duration-200",
                        isEnabled
                          ? isDark 
                            ? "bg-white/[0.03] border-white/10 hover:border-emerald-500/30" 
                            : "bg-white border-gray-200 shadow-sm hover:border-emerald-500/30"
                          : isDark
                            ? "bg-black/30 border-dashed border-white/15"
                            : "bg-gray-100 border-dashed border-gray-300"
                      )}
                    >
                      <div>
                        {/* Top row: Icon, Category & Toggle Switch */}
                        <div className="flex items-center justify-between gap-3 mb-3">
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "p-2.5 rounded-2xl border transition-all",
                              isEnabled
                                ? "bg-emerald-500/15 border-emerald-500/25 text-emerald-700 dark:text-emerald-400"
                                : "bg-gray-200 dark:bg-white/10 border-gray-300 dark:border-white/15 text-slate-600 dark:text-slate-300"
                            )}>
                              {mod.icon}
                            </div>
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 block">
                                {mod.category}
                              </span>
                              <h4 className="font-display font-black text-sm text-gray-900 dark:text-white">
                                {mod.name}
                              </h4>
                            </div>
                          </div>

                          {/* Toggle switch */}
                          <button
                            type="button"
                            role="switch"
                            aria-checked={isEnabled}
                            onClick={() => handleToggleModule(mod.id)}
                            className={cn(
                              "switch-track relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent focus:outline-none shadow-inner",
                              isEnabled ? "bg-emerald-500 justify-end" : "bg-gray-400 dark:bg-zinc-600 justify-start"
                            )}
                            title={isEnabled ? `Apagar ${mod.name}` : `Encender ${mod.name}`}
                          >
                            <motion.span
                              layout
                              transition={{ type: "spring", stiffness: 560, damping: 29 }}
                              className="pointer-events-none inline-block h-6 w-6 rounded-full bg-white shadow-md ring-0"
                            />
                          </button>
                        </div>

                        {/* Description */}
                        <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed mb-3">
                          {mod.description}
                        </p>

                        {/* Impact and recommendation note */}
                        <div className={cn(
                          "p-3 rounded-2xl text-[11px] leading-relaxed mb-4 border",
                          isEnabled
                            ? isDark ? "bg-white/[0.03] border-white/10 text-slate-300" : "bg-gray-50 border-slate-200 text-slate-700"
                            : isDark ? "bg-amber-500/15 border-amber-500/30 text-amber-200" : "bg-amber-50 border-amber-200 text-amber-900"
                        )}>
                          {isDisabled ? (
                            <span className="flex items-start gap-1.5 font-medium">
                              <span className="shrink-0">⚡</span>
                              <span><b>Módulo desconectado:</b> Oculto de la navegación y liberado de la memoria del navegador.</span>
                            </span>
                          ) : (
                            <span className="flex items-start gap-1.5">
                              <span className="shrink-0">💡</span>
                              <span>{mod.impact}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Bottom status indicator */}
                      <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-white/10 text-[11px]">
                        <span className={cn("font-medium", isDark ? "text-slate-300" : "text-slate-600")}>Estado operativo:</span>
                        {isEnabled ? (
                          <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                            Activo y en ejecución
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-500 dark:bg-slate-400" />
                            Apagado (Modo Ligero)
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'subscription' && (
            <div className="space-y-8 animate-in fade-in zoom-in-95 duration-300">
              {/* CURRENT PLAN HEAD INSTRUCTOR */}
              <div className={cn(
                "p-6 md:p-8 rounded-[2rem] border relative overflow-hidden",
                isDark ? "bg-[#0b1221] border-brand-gold/30" : "bg-gradient-to-br from-brand-gold/10 to-amber-100/50 border-brand-gold/40"
              )}>
                <div className="absolute top-0 right-0 p-8 opacity-5">
                  <Wallet size={120} className="text-brand-gold" />
                </div>
                
                <div className="relative z-10 flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
                  <div className="w-20 h-20 rounded-2xl bg-brand-gold flex items-center justify-center shrink-0 shadow-lg shadow-brand-gold/20 text-brand-blue-dark">
                    <Star className="fill-brand-blue-dark" size={40} />
                  </div>
                  <div>
                    <h4 className="text-[10px] font-black tracking-widest text-brand-gold uppercase mb-1">Tu Suscripción Actual</h4>
                    <h2 className="text-3xl font-display font-black tracking-tight mb-2 uppercase">{currentPlan.name}</h2>
                    <p className="text-sm opacity-80 max-w-lg mb-4">
                      {currentPlan.description || 'Plan ideal para potenciar el crecimiento de tu negocio minimizando costos.'}
                    </p>
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                       <span className={cn("px-3 py-1 rounded-lg text-xs font-bold border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
                         {currentPlan.maxUsers === 999999 ? 'Usuarios Ilimitados' : `${currentPlan.maxUsers} Usuarios Máximos`}
                       </span>
                       <span className={cn("px-3 py-1 rounded-lg text-xs font-bold border", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
                         {currentPlan.maxProducts === 999999 ? 'Productos Ilimitados' : `${currentPlan.maxProducts} Productos Máximos`}
                       </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* SELLING PITCH */}
              <div className="text-center py-4">
                <h3 className="text-2xl font-display font-bold tracking-tight mb-3">Maximiza la Productividad de tu Negocio</h3>
                <p className="text-sm text-gray-500 max-w-2xl mx-auto">
                  Mejora tus márgenes, obtén control absoluto de tus inventarios, conecta pantallas de cocina y desbloquea métricas que te ayudarán a tomar mejores decisiones hoy.
                </p>
              </div>

              {/* UPGRADE TIERS */}
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {activePlans.map(plan => {
                  const isCurrent = plan.id === currentPlanId;
                  
                  return (
                    <div 
                      key={plan.id}
                      className={cn(
                         "rounded-3xl border p-6 flex flex-col relative transition-all duration-300 hover:shadow-2xl overflow-hidden",
                         plan.isPopular || plan.id === 'premium'
                           ? (isDark ? "bg-[#0b1221] border-brand-gold/40 shadow-xl" : "bg-amber-50/20 border-brand-gold/60 shadow-lg")
                           : (isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")
                      )}
                    >
                      {(plan.isPopular || plan.id === 'premium') && (
                        <div className="absolute top-0 right-0 bg-brand-gold text-brand-blue-dark px-3 py-1 rounded-bl-xl text-[9px] font-black tracking-widest uppercase flex items-center gap-1 leading-none shadow-sm font-sans z-10">
                          <span>Recomendado</span>
                        </div>
                      )}
                      
                      <div className="mb-4 mt-2">
                        <span className={cn(
                          "inline-block px-3 py-1 rounded-full text-[10px] font-black tracking-wider uppercase",
                          plan.isPopular || plan.id === 'premium'
                            ? "bg-brand-gold/15 text-brand-gold border border-brand-gold/20"
                            : "bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300"
                        )}>
                          {plan.name}
                        </span>
                      </div>

                      <div className="flex items-baseline gap-1 mb-1">
                        <span className="text-4xl font-display font-black tracking-tight">
                          {new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(plan.price)}
                        </span>
                        <span className="text-xs text-gray-500 font-semibold font-sans">/ mes</span>
                      </div>

                      <p className="text-xs text-gray-500 mb-6 border-b border-gray-100 dark:border-white/5 pb-4 leading-relaxed line-clamp-2">
                        {plan.description || "Habilita herramientas avanzadas para optimizar tus utilidades."}
                      </p>

                      {/* Público Objetivo */}
                      <div className={cn(
                        "p-4 rounded-2xl text-xs mb-5 flex flex-col gap-1 border",
                        isDark ? "bg-[#121c30] border-brand-gold/10 text-gray-300" : "bg-gradient-to-br from-amber-50 to-orange-50/30 border-brand-gold/20 text-gray-700"
                      )}>
                        <div className="flex items-center gap-1.5 font-black uppercase text-[10px] tracking-wider text-brand-gold">
                          <span>🎯 DIRIGIDO A:</span>
                        </div>
                        <p className="leading-snug font-sans font-medium">{plan.targetAudience}</p>
                      </div>

                      {/* Posibilidades vs Limitaciones */}
                      <div className="space-y-5 flex-1 mb-6">
                        {/* Posibilidades */}
                        <div>
                          <h5 className="text-[10px] font-black tracking-widest text-[#10B981] dark:text-[#34D399] uppercase mb-2 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] dark:bg-[#34D399]" />
                            Posibilidades (Lo que incluye)
                          </h5>
                          <ul className="space-y-2.5">
                            {plan.possibilities?.map((item, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-xs font-semibold text-gray-700 dark:text-gray-200">
                                <CheckCircle2 size={13} className="text-[#10B981] dark:text-[#34D399] shrink-0 mt-0.5" />
                                <span className="leading-tight">{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Limitaciones */}
                        {plan.limitations && plan.limitations.length > 0 && (
                          <div className="pt-3 border-t border-gray-100 dark:border-white/5">
                            <h5 className="text-[10px] font-black tracking-widest text-red-500 dark:text-red-400 uppercase mb-2 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500 dark:bg-red-400" />
                              Limitaciones (Restricciones)
                            </h5>
                            <ul className="space-y-2.5">
                              {plan.limitations.map((item, idx) => (
                                <li key={idx} className="flex items-start gap-2 text-xs text-gray-500 dark:text-gray-400">
                                  <ShieldAlert size={13} className="text-red-500/80 dark:text-red-400/80 shrink-0 mt-0.5" />
                                  <span className="leading-tight">{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={isCurrent || loadingPlan !== null}
                        onClick={() => handleUpgrade(plan.id)}
                        className={cn(
                          "w-full py-3.5 rounded-xl text-xs font-bold font-sans uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all duration-300 shadow bg-gradient-to-r",
                          isCurrent 
                            ? (isDark ? "bg-white/10 text-slate-300 border border-white/10 cursor-not-allowed" : "bg-gray-100 text-slate-600 border border-gray-300 cursor-not-allowed")
                            : (plan.isPopular || plan.id === 'premium'
                                ? "from-brand-gold to-amber-500 text-brand-blue-dark hover:from-white hover:to-brand-gold shadow-lg shadow-brand-gold/15"
                                : "from-brand-blue to-blue-700 text-white hover:brightness-110")
                        )}
                      >
                        {loadingPlan === plan.id ? (
                          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        ) : isCurrent ? (
                          <span className="flex items-center gap-1"><CheckCircle2 size={14}/> Plan Actual Activo</span>
                        ) : (
                          <>
                            <CreditCard size={14} />
                            <span>Adquirir / Activar</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          </motion.div>
        </div>

        {/* Footer actions */}
        <div className="mt-8 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold bg-brand-gold text-brand-blue-dark hover:bg-yellow-500 transition-colors text-sm text-center cursor-pointer"
          >
            Guardar y Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
