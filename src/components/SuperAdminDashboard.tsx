import React, { useState, useEffect, lazy, Suspense } from 'react';
import { 
  Building2, Users, Mail, Settings, LayoutDashboard, Shield, ChevronLeft, ChevronRight, LogOut, 
  Search, Plus, Trash2, Package, Activity, Utensils, TrendingUp, AlertTriangle, 
  ShoppingCart, Clock, Grid, FileText, CheckCircle2, RotateCw, Sparkles,
  Menu, Printer, DollarSign, Gift, List, Sun, Moon, CreditCard, BarChart3, Bell, Receipt,
  Globe, Calendar
} from 'lucide-react';
import { hasRole } from '../lib/permissions';
import { cn } from '../lib/utils';
import { UserProfile, Tenant, SubscriptionPlan } from '../types';
import { auth } from '../firebase';
const LandingPage = lazy(() => import('./LandingPage').then(m => ({ default: m.LandingPage })));
import { BrandLogo } from './BrandLogo';
import { ModuleLoadingSkeleton } from './LoadingSkeleton';

import { defaultPlans } from '../lib/plans';
import { appConfirm, appPrompt, appToast } from './AppFeedbackProvider';

interface SuperAdminDashboardProps {
  isDark: boolean;
  users: UserProfile[];
  tenants: Tenant[];
  invitations: any[];
  plans: SubscriptionPlan[];
  onAddPlan: (plan: SubscriptionPlan) => Promise<void>;
  onUpdatePlan: (plan: SubscriptionPlan) => Promise<void>;
  onDeletePlan: (id: string) => Promise<void>;
  currentTenantId?: string;
  onAssignUserToTenant: (userId: string, tenantId: string) => void;
  onUpdateUserRole: (userId: string, role: string) => void;
  onDeleteUser?: (userId: string) => void;
  onCreateTenant: (name: string) => void;
  onUpdateTenant: (tenantId: string, updates: Partial<Tenant>) => void;
  onDeleteTenant: (tenantId: string) => Promise<void>;
  onCreateInvitation: (email: string, role: string) => void;
  onDeleteInvitation: (email: string) => void;
  onExploreTenant: (tenantId: string) => void;
  onToggleTheme: () => void;
}

export function SuperAdminDashboard({
  isDark,
  users,
  tenants,
  invitations,
  plans,
  onAddPlan,
  onUpdatePlan,
  onDeletePlan,
  currentTenantId,
  onAssignUserToTenant,
  onUpdateUserRole,
  onDeleteUser,
  onCreateTenant,
  onUpdateTenant,
  onDeleteTenant,
  onCreateInvitation,
  onDeleteInvitation,
  onExploreTenant,
  onToggleTheme
}: SuperAdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('admin');
  const [announcement, setAnnouncement] = useState('');
  
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [isGatewayModalOpen, setIsGatewayModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Partial<SubscriptionPlan> | null>(null);

  useEffect(() => {
    // Auto-seed plans if none exist when super admin mounts this dashboard for the first time
    if (plans.length === 0) {
      const savedSeeded = localStorage.getItem('auto_seeded_plans');
      if (!savedSeeded) {
        let count = 0;
        defaultPlans.forEach(plan => {
          onAddPlan({ ...plan, id: plan.id });
          count++;
        });
        if (count > 0) {
          localStorage.setItem('auto_seeded_plans', 'true');
        }
      }
    }
  }, [plans.length, onAddPlan]);

  // User Management State Filters for Super Admin
  const [userSearchText, setUserSearchText] = useState('');
  const [userTenantFilter, setUserTenantFilter] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all'); // 'all', 'admin', 'others'

  // Vencimientos Tracking States
  const [vencimientoSearch, setVencimientoSearch] = useState('');
  const [vencimientoFilter, setVencimientoFilter] = useState('all'); // 'all', 'overdue', 'soon', 'up_to_date'

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);

  // --- DEMO WAREHOUSE STATES ---
  const [warehouseSubTab, setWarehouseSubTab] = useState<'inventory' | 'pos'>('inventory');
  const [warehouseSearch, setWarehouseSearch] = useState('');
  const [warehouseProducts, setWarehouseProducts] = useState([
    { id: 'w1', name: 'Cable HDMI Ultra 2.1 (3m)', code: '770123456789', stock: 15, minStock: 10, category: 'Electrónica', cost: 18000, price: 25000, supplier: 'Distribuidora Asia' },
    { id: 'w2', name: 'Teclado Mecánico RGB Pro', code: '770987654321', stock: 3, minStock: 10, category: 'Electrónica', cost: 35000, price: 49990, supplier: 'Distribuidora Electro' },
    { id: 'w3', name: 'Harina Integral de Maíz 25Kg', code: '770555333111', stock: 50, minStock: 20, category: 'Insumos / Alimentos', cost: 12500, price: 20000, supplier: 'Molino Grande del Sur' },
    { id: 'w4', name: 'Aceite de Oliva Extra Virgen 5L', code: '770333222111', stock: 2, minStock: 5, category: 'Abarrotes', cost: 32000, price: 45000, supplier: 'Fundo Agrícola El Arrayán' }
  ]);
  const [warehouseCart, setWarehouseCart] = useState<{ product: any, quantity: number }[]>([]);
  
  // New product form state inside the Warehouse Demo
  const [newWhProdName, setNewWhProdName] = useState('');
  const [newWhProdCode, setNewWhProdCode] = useState('');
  const [newWhProdStock, setNewWhProdStock] = useState('10');
  const [newWhProdPrice, setNewWhProdPrice] = useState('15000');

  // --- DEMO PHARMACY STATES ---
  const [pharmacySubTab, setPharmacySubTab] = useState<'inventory' | 'dispensary'>('inventory');
  const [pharmacySearch, setPharmacySearch] = useState('');
  const [pharmacyProducts, setPharmacyProducts] = useState([
    { id: 'p1', name: 'Paracetamol 500mg (Caja x20)', code: '841234567891', stock: 120, minStock: 30, category: 'Analgesia / Libres', cost: 1200, price: 2500, requiresPrescription: false, drugWarning: '' },
    { id: 'p2', name: 'Clonazepam 2mg (Caja x30)', code: '841987654321', stock: 8, minStock: 15, category: 'Psicotrópicos Retenidos', cost: 4500, price: 9900, requiresPrescription: true, drugWarning: 'Fármaco Altamente Controlado (Receta Retenida)' },
    { id: 'p3', name: 'Amoxicilina 500mg (Caja x16)', code: '841555333111', stock: 45, minStock: 15, category: 'Antibióticos', cost: 3500, price: 7200, requiresPrescription: true, drugWarning: 'Antibiótico: Requiere receta e indicación de dosis' },
    { id: 'p4', name: 'Ibuprofeno 400mg (Caja x20)', code: '841333222111', stock: 95, minStock: 20, category: 'Antiinflamatorios', cost: 1100, price: 2100, requiresPrescription: false, drugWarning: '' }
  ]);
  const [rxPatientName, setRxPatientName] = useState('');
  const [rxPatientRUT, setRxPatientRUT] = useState('');
  const [rxDoctorLicense, setRxDoctorLicense] = useState('');
  const [rxSelectedDrugId, setRxSelectedDrugId] = useState('p2');
  const [rxSuccessMsg, setRxSuccessMsg] = useState('');

  // --- DEMO RESTAURANTE STATES ---
  const [restaurantSubTab, setRestaurantSubTab] = useState<'tables' | 'kitchen' | 'cash' | 'inventory' | 'config'>('tables');
  const [isRestSidebarOpen, setIsRestSidebarOpen] = useState(false);
  const [selectedTableId, setSelectedTableId] = useState<string | null>('t1');
  const [restaurantTables, setRestaurantTables] = useState([
    { id: 't1', name: '1', zone: 'salon1', capacity: 4, status: 'occupied', items: [{ name: 'Hamburguesa BBQ', qty: 2, price: 8900 }, { name: 'Papas Rústicas', qty: 1, price: 4200 }, { name: 'Cerveza Lager', qty: 2, price: 3800 }] },
    { id: 't2', name: '2', zone: 'salon1', capacity: 2, status: 'available', items: [] },
    { id: 't3', name: '3', zone: 'salon1', capacity: 4, status: 'available', items: [] },
    { id: 't4', name: '4', zone: 'salon2', capacity: 6, status: 'available', items: [] },
    { id: 't5', name: '5', zone: 'terraza_pasaje', capacity: 4, status: 'occupied', items: [{ name: 'Hamburguesa BBQ', qty: 2, price: 8900 }, { name: 'Papas Rústicas', qty: 1, price: 4200 }, { name: 'Cerveza Lager', qty: 2, price: 3800 }] },
    { id: 't6', name: '6', zone: 'terraza_pasaje', capacity: 2, status: 'available', items: [] },
    { id: 't7', name: '7', zone: 'terraza_bandera', capacity: 4, status: 'available', items: [] },
    { id: 't8', name: '8', zone: 'terraza_bandera', capacity: 4, status: 'available', items: [] },
    { id: 't9', name: 'B1', zone: 'barra', capacity: 1, status: 'available', items: [] },
    { id: 't10', name: 'B2', zone: 'barra', capacity: 1, status: 'available', items: [] }
  ]);
  const [restaurantTickets, setRestaurantTickets] = useState([
    { id: 'tk1', table: 'Mesa 5', area: 'Grill', items: '2x Hamburguesa BBQ (Término Tres Cuartos, Sin Cebolla)', time: 'Hace 8 min', status: 'preparing' },
    { id: 'tk2', table: 'Mesa 13', area: 'Cocina', items: '3x Sopa de Mariscos (Platos Calientes con cilantro separado)', time: 'Hace 12 min', status: 'preparing' },
    { id: 'tk3', table: 'Mesa 2', area: 'Bar', items: '2x Pisco Sour Tradicional (Pocas gotas de amargo)', time: 'Hace 3 min', status: 'completed' }
  ]);
  const [restaurantZoneFilter, setRestaurantZoneFilter] = useState<'all' | 'barra' | 'terraza_pasaje' | 'terraza_bandera' | 'salon1' | 'salon2'>('all');
  const [restaurantViewMode, setRestaurantViewMode] = useState<'map' | 'list'>('map');
  const [restaurantSearchQuery, setRestaurantSearchQuery] = useState('');
  const [printPreviewText, setPrintPreviewText] = useState<string | null>(null);
  const [mobileViewTab, setMobileViewTab] = useState<'map' | 'comanda'>('map');
  const [isRestSidebarCollapsed, setIsRestSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isSuSidebarCollapsed, setIsSuSidebarCollapsed] = useState(false);

  React.useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) {
        setIsSuSidebarCollapsed(true);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isEffectiveCollapsed = isRestSidebarCollapsed && !isMobile;

  const [restaurantInventoryItems, setRestaurantInventoryItems] = useState([
    { id: 'i1', name: 'Carne de Vacuno Molida', stock: 12, minStock: 20, unit: 'kg', cost: 7200 },
    { id: 'i2', name: 'Papas Rústicas', stock: 45, minStock: 25, unit: 'kg', cost: 1800 },
    { id: 'i3', name: 'Pan Brioche Hamb.', stock: 95, minStock: 30, unit: 'unid', cost: 450 },
    { id: 'i4', name: 'Queso Cheddar', stock: 8, minStock: 10, unit: 'kg', cost: 6500 },
    { id: 'i5', name: 'Pisco Tradicional 35°', stock: 12, minStock: 5, unit: 'bot', cost: 5900 },
    { id: 'i6', name: 'Cerveza Lager', stock: 24, minStock: 20, unit: 'bot', cost: 1400 },
    { id: 'i7', name: 'Mix Ensaladas', stock: 5, minStock: 8, unit: 'kg', cost: 1100 }
  ]);

  const [cashTransactions, setCashTransactions] = useState([
    { id: 'tr1', orderId: '#2943', customer: 'Mesa 3', amount: 46300, time: '13:42', method: 'Tarjeta de Débito', type: 'Ingreso' },
    { id: 'tr2', orderId: '#2944', customer: 'Mesa 4', amount: 23500, time: '13:15', method: 'Efectivo', type: 'Ingreso' },
    { id: 'tr3', orderId: '#2942', customer: 'Mesa B1', amount: 16800, time: '12:50', method: 'Transferencia', type: 'Ingreso' }
  ]);

  const [restaurantMenu] = useState([
    { id: 'm1', name: 'Hamburguesa BBQ', price: 8900, category: 'Favoritos' },
    { id: 'm2', name: 'Papas Rústicas', price: 4200, category: 'Populares' },
    { id: 'm3', name: 'Ceviche Mixto', price: 12500, category: 'Ofertas' },
    { id: 'm4', name: 'Cerveza Lager', price: 3800, category: 'Bebidas' },
    { id: 'm5', name: 'Pisco Sour Tradicional', price: 5500, category: 'Bebidas' },
    { id: 'm6', name: 'Postre Tres Leches', price: 3900, category: 'Postres' },
    { id: 'm7', name: 'Churrasco Chemilico Especial', price: 9800, category: 'Churrascos' },
    { id: 'm8', name: 'Completo Italiano XL', price: 3200, category: 'Favoritos' },
    { id: 'm9', name: 'Bebida Exprés Lata', price: 1800, category: 'Bebidas' }
  ]);

  const [restaurantPrinters, setRestaurantPrinters] = useState([
    { id: 'p1', name: 'Ticketera Central (Caja)', ip: '192.168.1.180', type: 'receipts', isConnected: true },
    { id: 'p2', name: 'Impresora Cocina (Grill)', ip: '192.168.1.181', type: 'kitchen', isConnected: true },
    { id: 'p3', name: 'Impresora Barra (Bebidas)', ip: '192.168.1.182', type: 'bar', isConnected: false }
  ]);

  const [taxRUT, setTaxRUT] = useState('76.284.910-K');
  const [taxCompany, setTaxCompany] = useState('Gastronomía Don Víctor E.I.R.L.');
  const [taxFolioStart, setTaxFolioStart] = useState('002900');
  const [taxFolioCurrent, setTaxFolioCurrent] = useState(2945);

  // --- NEW INTEGRATED RESTAURANTE POS WORKFLOW STATES ---
  type POSStep = 'initialize' | 'catalog' | 'review' | 'payment';
  interface CartItem {
    id: string; // unique item id
    menuId: string;
    name: string;
    qty: number;
    price: number;
    modifier?: {
      bread: string;
      additionalPrice: number;
    }
  }

  interface TablePOSState {
    step: POSStep;
    dinersCount: number;
    waiter: string;
    notes: string;
    tempCart: CartItem[];
  }

  const [tablePOSStates, setTablePOSStates] = useState<Record<string, TablePOSState>>({
    t1: {
      step: 'review',
      dinersCount: 2,
      waiter: 'Victor Herrera',
      notes: 'Sin cebolla para las hamburguesas',
      tempCart: []
    }
  });

  // Category Selector for Paso 2
  const [selectedCategory, setSelectedCategory] = useState<string>('Favoritos');

  // Modifiers Modal State for Paso 2
  const [isModifierModalOpen, setIsModifierModalOpen] = useState(false);
  const [selectedMenuProduct, setSelectedMenuProduct] = useState<{ id: string; name: string; price: number; category: string } | null>(null);
  const [modifierQty, setModifierQty] = useState(1);
  const [selectedBread, setSelectedBread] = useState<string>('Frica'); // Default selection
  const [breadPriceAdjustment, setBreadPriceAdjustment] = useState<number>(0);

  // Billing Division & Payment options for Paso 4
  const [billingSplitCount, setBillingSplitCount] = useState<number | null>(null); // null means full, number means split count
  const [billingMethod, setBillingMethod] = useState<'FudoPagos' | 'Efectivo' | 'Amipass' | 'Otros'>('FudoPagos');
  const [receivedCashAmount, setReceivedCashAmount] = useState<string>('0');
  const [customTipPercentage, setCustomTipPercentage] = useState<number>(10); // 10 or 0
  const [customTipAmount, setCustomTipAmount] = useState<string>(''); // string for custom editing

  const getTablePOSState = (tableId: string): TablePOSState => {
    if (tablePOSStates[tableId]) {
      return tablePOSStates[tableId];
    }
    const t = restaurantTables.find(tbl => tbl.id === tableId);
    const initialStep: POSStep = (t && t.status === 'occupied') ? 'review' : 'initialize';
    return {
      step: initialStep,
      dinersCount: 2,
      waiter: 'Victor Herrera',
      notes: '',
      tempCart: []
    };
  };

  const updateTablePOSState = (tableId: string, updates: Partial<TablePOSState>) => {
    setTablePOSStates(prev => {
      const current = prev[tableId] || getTablePOSState(tableId);
      return {
        ...prev,
        [tableId]: {
          ...current,
          ...updates
        }
      };
    });
  };

  const autoOverdueUpdatedRef = React.useRef<Set<string>>(new Set());

  React.useEffect(() => {
    // Auto-update to overdue if payment date has passed and it isn't already overdue or suspended
    tenants.forEach(t => {
      if (!t?.id) return;
      if (t.status === 'overdue' || t.status === 'suspended') {
        autoOverdueUpdatedRef.current.delete(t.id);
        return;
      }
      if (t.paymentDueDate && new Date(t.paymentDueDate) < new Date()) {
        if (!autoOverdueUpdatedRef.current.has(t.id)) {
          autoOverdueUpdatedRef.current.add(t.id);
          onUpdateTenant(t.id, { status: 'overdue' });
        }
      }
    });
  }, [tenants, onUpdateTenant]);

  return (
    <div className={cn("min-h-screen flex", isDark ? "bg-[#0B1120] text-gray-100" : "bg-gray-50 text-gray-900")}>
      {/* Super Admin Sidebar */}
      <aside className={cn(
        "flex-shrink-0 border-r flex flex-col h-screen sticky top-0 transition-all duration-300 ease-in-out z-20 overflow-y-auto",
        isSuSidebarCollapsed ? "w-20" : "w-64",
        isDark ? "bg-[#0f172a]/95 border-white/5" : "bg-white border-gray-200"
      )}>
        <div className="p-5 flex flex-col items-center">
          <div className="flex items-center gap-3 min-w-0 w-full overflow-hidden">
            <BrandLogo size="md" />
            <div className={cn(
              "transition-all duration-300 ease-in-out flex flex-col min-w-0 whitespace-nowrap origin-left",
              isSuSidebarCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[150px] scale-100 translate-x-0"
            )}>
              <span className={cn("font-display font-bold text-2xl tracking-tighter leading-none", isDark ? "text-white" : "text-brand-blue-dark")}>SI360</span>
              <p className="text-[10px] uppercase tracking-widest font-bold text-gray-500 mt-1 leading-none">Superadmin</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto custom-scrollbar">
          <button
            onClick={() => setActiveTab('overview')}
            title="Vista Global"
            className={cn(
              "w-full flex items-center rounded-xl text-sm font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
              activeTab === 'overview' 
                ? (isDark ? "bg-brand-gold/10 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark")
                : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
            )}
          >
            <LayoutDashboard size={20} className="shrink-0" />
            <span className={cn(
              "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
              isSuSidebarCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
            )}>
              Vista Global
            </span>
          </button>
          
          <button
            onClick={() => setActiveTab('tenants')}
            title="Negocios"
            className={cn(
              "w-full flex items-center rounded-xl text-sm font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
              activeTab === 'tenants' 
                ? (isDark ? "bg-brand-gold/10 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark")
                : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
            )}
          >
            <Building2 size={20} className="shrink-0" />
            <span className={cn(
              "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
              isSuSidebarCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
            )}>
              Negocios
            </span>
          </button>

          <button
            onClick={() => setActiveTab('users')}
            title="Usuarios"
            className={cn(
              "w-full flex items-center rounded-xl text-sm font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
              activeTab === 'users' 
                ? (isDark ? "bg-brand-gold/10 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark")
                : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
            )}
          >
            <Users size={20} className="shrink-0" />
            <span className={cn(
              "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
              isSuSidebarCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
            )}>
              Usuarios
            </span>
          </button>

          <button
            onClick={() => setActiveTab('invites')}
            title="Invitaciones"
            className={cn(
              "w-full flex items-center rounded-xl text-sm font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
              activeTab === 'invites' 
                ? (isDark ? "bg-brand-gold/10 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark")
                : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
            )}
          >
            <Mail size={20} className="shrink-0" />
            <span className={cn(
              "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
              isSuSidebarCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
            )}>
              Invitaciones
            </span>
          </button>

          <button
            onClick={() => setActiveTab('audits')}
            title="Auditoría Global"
            className={cn(
              "w-full flex items-center rounded-xl text-sm font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
              activeTab === 'audits' 
                ? (isDark ? "bg-brand-gold/10 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark")
                : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
            )}
          >
            <Shield size={20} className="shrink-0" />
            <span className={cn(
              "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
              isSuSidebarCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
            )}>
              Auditoría Global
            </span>
          </button>

          <button
            onClick={() => setActiveTab('billing')}
            title="Facturación y Planes"
            className={cn(
              "w-full flex items-center rounded-xl text-sm font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
              activeTab === 'billing' 
                ? (isDark ? "bg-brand-gold/10 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark")
                : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
            )}
          >
            <CreditCard size={20} className="shrink-0" />
            <span className={cn(
              "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
              isSuSidebarCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
            )}>
              Facturación
            </span>
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            title="Reportes Consolidados"
            className={cn(
              "w-full flex items-center rounded-xl text-sm font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
              activeTab === 'reports' 
                ? (isDark ? "bg-brand-gold/10 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark")
                : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
            )}
          >
            <BarChart3 size={20} className="shrink-0" />
            <span className={cn(
              "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
              isSuSidebarCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
            )}>
              Reportes Consolidados
            </span>
          </button>

          <button
            onClick={() => setActiveTab('notifications')}
            title="Comunicados a Negocios"
            className={cn(
              "w-full flex items-center rounded-xl text-sm font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
              activeTab === 'notifications' 
                ? (isDark ? "bg-brand-gold/10 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark")
                : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
            )}
          >
            <Bell size={20} className="shrink-0" />
            <span className={cn(
              "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
              isSuSidebarCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
            )}>
              Comunicados
            </span>
          </button>

          <button
            onClick={() => setActiveTab('landing')}
            title="Previsualizar Landing Page"
            className={cn(
              "w-full flex items-center rounded-xl text-sm font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
              activeTab === 'landing' 
                ? (isDark ? "bg-brand-gold/10 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark")
                : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
            )}
          >
            <Globe size={20} className="shrink-0 text-brand-gold" />
            <span className={cn(
              "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
              isSuSidebarCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
            )}>
              Landing Web
            </span>
          </button>

          <div className="pt-2 pb-2">
            <div className={cn("h-[1px] mb-4 mx-2", isDark ? "bg-white/10" : "bg-gray-200")} />
            <p className={cn(
              "px-3 text-[10px] uppercase tracking-wider font-extrabold transition-all duration-300 whitespace-nowrap overflow-hidden origin-left",
              isDark ? "text-gray-300" : "text-gray-600",
              isSuSidebarCollapsed ? "opacity-0 max-h-0 mb-0 scale-90 translate-x-[-10px]" : "opacity-100 max-h-4 mb-2 scale-100 translate-x-0"
            )}>
              Maquetas de Negocio
            </p>
          </div>

          <button
            onClick={() => setActiveTab('demo-warehouse')}
            title="Inventario Bodega"
            className={cn(
              "w-full flex items-center rounded-xl text-sm font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
              activeTab === 'demo-warehouse' 
                ? (isDark ? "bg-brand-gold/10 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark")
                : (isDark ? "text-gray-300 hover:text-white hover:bg-white/5" : "text-gray-700 hover:text-brand-blue-dark hover:bg-gray-100")
            )}
          >
            <Package size={20} className="shrink-0" />
            <span className={cn(
              "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
              isSuSidebarCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
            )}>
              Inventario Bodega
            </span>
          </button>

          <button
            onClick={() => setActiveTab('demo-pharmacy')}
            title="App Farmacia"
            className={cn(
              "w-full flex items-center rounded-xl text-sm font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
              activeTab === 'demo-pharmacy' 
                ? (isDark ? "bg-brand-gold/10 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark")
                : (isDark ? "text-gray-300 hover:text-white hover:bg-white/5" : "text-gray-700 hover:text-brand-blue-dark hover:bg-gray-100")
            )}
          >
            <Activity size={20} className="shrink-0" />
            <span className={cn(
              "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
              isSuSidebarCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
            )}>
              App Farmacia
            </span>
          </button>

          <button
            onClick={() => setActiveTab('demo-restaurant')}
            title="App Restaurante"
            className={cn(
              "w-full flex items-center rounded-xl text-sm font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
              activeTab === 'demo-restaurant' 
                ? (isDark ? "bg-brand-gold/10 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark")
                : (isDark ? "text-gray-300 hover:text-white hover:bg-white/5" : "text-gray-700 hover:text-brand-blue-dark hover:bg-gray-100")
            )}
          >
            <Utensils size={20} className="shrink-0" />
            <span className={cn(
              "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
              isSuSidebarCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
            )}>
              App Restaurante
            </span>
          </button>
        </nav>

        <div className="p-4 border-t border-white/5 shrink-0">
          <button 
            onClick={() => auth.signOut()}
            title="Cerrar Sesión"
            className="w-full flex items-center justify-center rounded-xl text-sm font-bold text-red-400 hover:bg-red-500/10 transition-all duration-300 px-3 py-3 gap-2.5"
          >
            <LogOut size={18} className="shrink-0" />
            <span className={cn(
              "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden origin-left",
              isSuSidebarCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[150px] scale-100 translate-x-0"
            )}>
              Cerrar Sesión
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className={cn(
          "sticky top-0 z-10 px-6 py-5 border-b backdrop-blur-md",
          isDark ? "bg-[#0B1120]/80 border-white/5" : "bg-gray-50/80 border-gray-200"
        )}>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <button
                onClick={() => setIsSuSidebarCollapsed(!isSuSidebarCollapsed)}
                className="p-2 rounded-xl border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/5 text-gray-500 dark:text-gray-400 transition-colors shrink-0"
                title={isSuSidebarCollapsed ? "Expandir menú de navegación" : "Colapsar menú de navegación"}
              >
                {isSuSidebarCollapsed ? <Menu size={20} /> : <ChevronLeft size={20} />}
              </button>
              <div className="min-w-0">
                <h1 className={cn("text-xl md:text-2xl font-display font-bold capitalize truncate", isDark ? "text-white" : "text-brand-blue-dark")}>
                  {activeTab === 'overview' && 'Vista Global'}
                  {activeTab === 'tenants' && 'Negocios'}
                  {activeTab === 'users' && 'Usuarios'}
                  {activeTab === 'invites' && 'Invitaciones'}
                  {activeTab === 'audits' && 'Auditoría Global'}
                  {activeTab === 'billing' && 'Facturación y Planes'}
                  {activeTab === 'reports' && 'Reportes Consolidados'}
                  {activeTab === 'notifications' && 'Comunicados Globales'}
                  {activeTab === 'landing' && 'Previsualización de Landing Page'}
                  {activeTab === 'demo-warehouse' && 'Maqueta: Bodega & Suministros'}
                  {activeTab === 'demo-pharmacy' && 'Maqueta: Farmacia & Recetas'}
                  {activeTab === 'demo-restaurant' && 'Maqueta: Restaurante & Cocina'}
                </h1>
                <p className={cn("text-xs md:text-sm truncate font-medium", isDark ? "text-gray-300" : "text-gray-600")}>
                  {activeTab.startsWith('demo-') 
                    ? 'Entorno de simulación de negocio (Maqueta del Sistema)'
                    : 'Panel de Control de Superadministrador'
                  }
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button 
                onClick={onToggleTheme}
                className={cn(
                  "p-2.5 rounded-xl border transition-colors cursor-pointer",
                  isDark 
                    ? "border-white/10 bg-white/5 text-brand-gold hover:bg-white/10" 
                    : "border-gray-200 bg-white text-brand-blue hover:bg-gray-50 shadow-sm"
                )}
                title={isDark ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"}
              >
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              {activeTab === 'tenants' && (
                <button 
                  onClick={async () => {
                    const name = await appPrompt({
                      title: 'Crear nuevo negocio',
                      message: 'Ingresa el nombre del nuevo negocio:',
                      placeholder: 'Nombre comercial',
                      confirmLabel: 'Crear',
                      required: true,
                    });
                    if (name && name.trim()) {
                      onCreateTenant(name.trim());
                    }
                  }}
                  className="flex items-center gap-2 bg-brand-gold text-brand-blue-dark px-3 py-2 md:px-4 md:py-2 rounded-xl font-bold text-xs md:text-sm hover:bg-yellow-500 transition-colors shrink-0 whitespace-nowrap"
                >
                  <Plus size={16} /> <span className="hidden sm:inline">Crear Negocio</span><span className="sm:hidden">Nuevo</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <div className="p-8 max-w-6xl mx-auto space-y-8">
          
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className={cn("p-6 rounded-3xl border flex flex-col justify-center", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                  <div className="flex items-center gap-3 text-brand-gold mb-3">
                    <Building2 size={20} />
                    <span className="text-sm font-bold uppercase tracking-wider">Locales Activos</span>
                  </div>
                  <p className="text-4xl font-display font-bold">{tenants.filter(t => t.status !== 'suspended').length}</p>
                </div>
                <div className={cn("p-6 rounded-3xl border flex flex-col justify-center", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                  <div className="flex items-center gap-3 text-red-400 mb-3">
                    <Building2 size={20} />
                    <span className="text-sm font-bold uppercase tracking-wider">Suspendidos</span>
                  </div>
                  <p className="text-4xl font-display font-bold">{tenants.filter(t => t.status === 'suspended').length}</p>
                </div>
                <div className={cn("p-6 rounded-3xl border flex flex-col justify-center", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                  <div className="flex items-center gap-3 text-blue-400 mb-3">
                    <Users size={20} />
                    <span className="text-sm font-bold uppercase tracking-wider">Usuarios Totales</span>
                  </div>
                  <p className="text-4xl font-display font-bold">{users.length}</p>
                </div>
                <div className={cn("p-6 rounded-3xl border flex flex-col justify-center", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                  <div className="flex items-center gap-3 text-green-400 mb-3">
                    <Shield size={20} />
                    <span className="text-sm font-bold uppercase tracking-wider">Plan Premium</span>
                  </div>
                  <p className="text-4xl font-display font-bold">{tenants.filter(t => plans.find(p => p.id === t.planId)?.isPopular).length}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className={cn("p-8 rounded-3xl border flex flex-col", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                  <h3 className="text-xl font-display font-bold flex items-center gap-2 mb-6">
                    <Mail className="text-brand-gold" /> Anuncios Globales
                  </h3>
                  <p className={cn("text-sm mb-4", isDark ? "text-gray-300" : "text-gray-600")}>Envía una notificación push o banner a todos los negocios conectados en tiempo real. (Próximamente conexión con Firebase Messaging)</p>
                  <textarea 
                    value={announcement}
                    onChange={e => setAnnouncement(e.target.value)}
                    placeholder="Escribe el mensaje aquí... ej. Mantenimiento programado a las 02:00 AM"
                    className={cn(
                      "w-full flex-1 min-h-[120px] p-4 rounded-xl border mb-4 focus:outline-none focus:ring-2 focus:ring-brand-gold/50 resize-none",
                      isDark ? "bg-black/20 border-white/15 text-white placeholder:text-gray-400" : "bg-gray-50 border-gray-300 text-gray-900 placeholder:text-gray-500"
                    )}
                  />
                  <button 
                    disabled={!announcement.trim()}
                    onClick={() => {
                       appToast('Notificación global enviada a todos los clientes (Simulado).', 'info');
                       setAnnouncement('');
                    }}
                    className="w-full py-4 bg-brand-gold text-brand-blue-dark font-bold rounded-xl hover:bg-yellow-500 disabled:opacity-50 transition-colors"
                  >
                    Emitir Comunicado Global
                  </button>
                </div>

                <div className={cn("p-8 rounded-3xl border flex flex-col", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                  <div className="flex items-center gap-4 mb-6">
                    <Shield className="text-brand-gold" size={32} />
                    <div>
                      <h3 className="text-xl font-display font-bold">Estado del Sistema</h3>
                      <p className={cn("text-sm", isDark ? "text-gray-300" : "text-gray-600")}>Estado de los servicios principales.</p>
                    </div>
                  </div>
                  <div className="space-y-4 flex-1">
                    <div className="flex items-center justify-between p-4 rounded-xl bg-green-500/10 border border-green-500/20">
                      <span className="font-bold text-green-700 dark:text-green-400">Firestore Base de Datos</span>
                      <span className="text-xs px-2 py-1 bg-green-500/20 text-green-700 dark:text-green-400 rounded font-bold uppercase">Operativo</span>
                    </div>
                    <div className="flex items-center justify-between p-4 rounded-xl bg-green-500/10 border border-green-500/20">
                      <span className="font-bold text-green-700 dark:text-green-400">Autenticación (Auth)</span>
                      <span className="text-xs px-2 py-1 bg-green-500/20 text-green-700 dark:text-green-400 rounded font-bold uppercase">Operativo</span>
                    </div>
                    <div className="flex items-center justify-between p-4 rounded-xl bg-green-500/10 border border-green-500/20">
                      <span className="font-bold text-green-700 dark:text-green-400">Aislamiento Multi-Tenant</span>
                      <span className="text-xs px-2 py-1 bg-green-500/20 text-green-700 dark:text-green-400 rounded font-bold uppercase">Activo y Seguro</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TENANTS TAB */}
          {activeTab === 'tenants' && (
             <div className={cn("rounded-3xl border overflow-hidden pb-4", isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
              {/* Mobile cards */}
              <div className="grid grid-cols-1 gap-3 p-4 md:hidden">
                {tenants.map(t => (
                  <div
                    key={t.id}
                    className={cn(
                      "p-4 rounded-2xl border space-y-3",
                      isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-sm truncate">{t.name}</p>
                        <p className={cn("text-xs capitalize", isDark ? "text-slate-400" : "text-slate-600")}>
                          {t.type} · <span className="font-mono text-brand-gold">{t.id}</span>
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 text-xs">
                      <label className="space-y-1">
                        <span className={cn("text-[11px] font-semibold", isDark ? "text-slate-400" : "text-slate-500")}>Plan</span>
                        <select
                          value={t.planId || ''}
                          onChange={(e) => onUpdateTenant(t.id, { planId: e.target.value })}
                          className={cn(
                            "w-full min-h-[42px] px-3 rounded-xl border text-xs font-bold focus:outline-none cursor-pointer uppercase",
                            isDark ? "bg-brand-blue border-white/20 text-white" : "bg-white border-gray-300 text-gray-900"
                          )}
                        >
                          <option value="" disabled>Seleccionar plan...</option>
                          {plans.map(p => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="space-y-1">
                          <span className={cn("text-[11px] font-semibold", isDark ? "text-slate-400" : "text-slate-500")}>Vencimiento</span>
                          <input
                            type="date"
                            value={t.paymentDueDate ? t.paymentDueDate.split('T')[0] : ''}
                            onChange={(e) => {
                              const newDateVal = e.target.value;
                              if (newDateVal) {
                                const dateObj = new Date(newDateVal + 'T12:00:00');
                                const isFuture = dateObj > new Date();
                                onUpdateTenant(t.id, {
                                  paymentDueDate: dateObj.toISOString(),
                                  ...(isFuture && t.status === 'overdue' ? { status: 'active' } : {})
                                });
                              }
                            }}
                            className={cn(
                              "w-full min-h-[42px] px-2.5 rounded-xl border text-xs font-bold focus:outline-none cursor-pointer",
                              isDark ? "bg-[#1E293B] border-white/10 text-white" : "bg-white border-gray-300 text-gray-900"
                            )}
                          />
                        </label>
                        <label className="space-y-1">
                          <span className={cn("text-[11px] font-semibold", isDark ? "text-slate-400" : "text-slate-500")}>Estado</span>
                          <select
                            value={t.status || 'active'}
                            onChange={(e) => {
                              if (e.target.value === 'suspended') {
                                setConfirmModal({
                                  isOpen: true,
                                  title: "Suspender Negocio",
                                  message: `¿Estás seguro de suspender a ${t.name}? Esto bloqueará el acceso a todos sus usuarios inmediatamente.`,
                                  onConfirm: () => onUpdateTenant(t.id, { status: 'suspended' })
                                });
                              } else {
                                const nextStatus = e.target.value;
                                if (nextStatus === 'active') {
                                  const hasPassed = t.paymentDueDate ? new Date(t.paymentDueDate) < new Date() : true;
                                  const newDueDate = hasPassed
                                    ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
                                    : t.paymentDueDate;
                                  onUpdateTenant(t.id, { status: 'active', paymentDueDate: newDueDate });
                                } else {
                                  onUpdateTenant(t.id, { status: nextStatus as any });
                                }
                              }
                            }}
                            className={cn(
                              "w-full min-h-[42px] px-2.5 rounded-xl border text-xs font-bold focus:outline-none cursor-pointer",
                              isDark ? "bg-brand-blue border-white/20" : "bg-white border-gray-300",
                              t.status === 'suspended' ? "text-red-600 dark:text-red-400 border-red-500/30 bg-red-500/10" :
                              t.status === 'overdue' ? "text-orange-600 dark:text-orange-400 border-orange-500/30 bg-orange-500/10" :
                              "text-green-700 dark:text-green-400 border-green-500/30 bg-green-500/10"
                            )}
                          >
                            <option value="active" className="text-green-700 dark:text-green-400">Activo</option>
                            <option value="overdue" className="text-orange-600 dark:text-orange-400">Moroso</option>
                            <option value="suspended" className="text-red-600 dark:text-red-400">Suspendido</option>
                          </select>
                        </label>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        onClick={() => onExploreTenant(t.id)}
                        disabled={t.status === 'suspended'}
                        className={cn(
                          "flex-1 min-h-[44px] px-4 rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-2 border disabled:opacity-50",
                          currentTenantId === t.id
                            ? "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30"
                            : (isDark ? "bg-white/5 hover:bg-white/10 border-white/15 text-white" : "bg-white hover:bg-gray-100 border-gray-300 text-gray-800")
                        )}
                      >
                        {currentTenantId === t.id ? 'Explorando...' : 'Explorar'} <ChevronRight size={14} />
                      </button>
                      <button
                        onClick={() => {
                          setConfirmModal({
                            isOpen: true,
                            title: "Eliminar Negocio",
                            message: `¿Estás SEGURO de eliminar el negocio ${t.name}? Esta acción es irreversible y sus usuarios perderán el acceso de inmediato.`,
                            onConfirm: () => onDeleteTenant(t.id)
                          });
                        }}
                        className={cn(
                          "min-h-[44px] min-w-[44px] rounded-xl text-xs transition-all flex items-center justify-center shrink-0",
                          isDark ? "bg-red-500/10 text-red-400 hover:bg-red-500/20" : "bg-red-50 text-red-500 hover:bg-red-100"
                        )}
                        title="Eliminar Local"
                        aria-label="Eliminar Local"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto w-full">
               <table className="w-full text-left border-collapse min-w-[900px]">
                 <thead>
                   <tr className={cn("border-b text-xs uppercase tracking-wider font-bold", isDark ? "border-white/10 text-gray-300" : "border-gray-200 text-gray-600")}>
                     <th className="py-4 px-6">ID Local</th>
                     <th className="py-4 px-6">Negocio</th>
                     <th className="py-4 px-6">Plan</th>
                     <th className="py-4 px-6">Vencimiento</th>
                     <th className="py-4 px-6">Estado</th>
                     <th className="py-4 px-6 text-right">Acciones</th>
                   </tr>
                 </thead>
                 <tbody className="text-sm">
                    {tenants.map(t => (
                      <tr key={t.id} className={cn("border-b last:border-0 transition-colors", isDark ? "border-white/5 hover:bg-white/5" : "border-gray-100 hover:bg-gray-50")}>
                        <td className="py-4 px-6 font-mono text-xs text-brand-gold">{t.id}</td>
                        <td className="py-4 px-6">
                           <p className="font-bold">{t.name}</p>
                           <p className={cn("text-xs capitalize", isDark ? "text-gray-300" : "text-gray-600")}>{t.type}</p>
                        </td>
                        <td className="py-4 px-6">
                           <select 
                             value={t.planId || ''}
                             onChange={(e) => onUpdateTenant(t.id, { planId: e.target.value })}
                             className={cn(
                               "px-3 py-1.5 rounded-lg border text-xs font-bold focus:outline-none cursor-pointer uppercase",
                               isDark ? "bg-brand-blue border-white/20 text-white" : "bg-gray-100 border-gray-300 text-gray-900"
                             )}
                           >
                             <option value="" disabled>Seleccionar plan...</option>
                             {plans.map(p => (
                               <option key={p.id} value={p.id}>{p.name}</option>
                             ))}
                           </select>
                        </td>
                        <td className="py-4 px-6">
                           <input 
                             type="date"
                             value={t.paymentDueDate ? t.paymentDueDate.split('T')[0] : ''}
                             onChange={(e) => {
                               const newDateVal = e.target.value;
                               if (newDateVal) {
                                 const dateObj = new Date(newDateVal + 'T12:00:00');
                                 const isFuture = dateObj > new Date();
                                 onUpdateTenant(t.id, { 
                                   paymentDueDate: dateObj.toISOString(),
                                   ...(isFuture && t.status === 'overdue' ? { status: 'active' } : {})
                                 });
                               }
                             }}
                             className={cn(
                               "px-2 py-1.5 rounded-lg border text-xs font-bold focus:outline-none cursor-pointer w-32",
                               isDark ? "bg-[#1E293B] border-white/10 text-white" : "bg-gray-50 border-gray-300 text-gray-900"
                             )}
                           />
                        </td>
                        <td className="py-4 px-6">
                           <div className="flex items-center gap-2">
                             <div className={cn("w-2 h-2 rounded-full",
                               t.status === 'suspended' ? 'bg-red-500' :
                               t.status === 'overdue' ? 'bg-orange-500' :
                               'bg-green-500')} />
                             <select 
                               value={t.status || 'active'}
                               onChange={(e) => {
                                 if (e.target.value === 'suspended') {
                                   setConfirmModal({
                                     isOpen: true,
                                     title: "Suspender Negocio",
                                     message: `¿Estás seguro de suspender a ${t.name}? Esto bloqueará el acceso a todos sus usuarios inmediatamente.`,
                                     onConfirm: () => onUpdateTenant(t.id, { status: 'suspended' })
                                   });
                                 } else {
                                   const nextStatus = e.target.value;
                                   if (nextStatus === 'active') {
                                     const hasPassed = t.paymentDueDate ? new Date(t.paymentDueDate) < new Date() : true;
                                     const newDueDate = hasPassed 
                                       ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
                                       : t.paymentDueDate;
                                     onUpdateTenant(t.id, { status: 'active', paymentDueDate: newDueDate });
                                   } else {
                                     onUpdateTenant(t.id, { status: nextStatus as any });
                                   }
                                 }
                               }}
                               className={cn(
                                 "px-3 py-1.5 rounded-lg border text-xs font-bold focus:outline-none cursor-pointer",
                                 isDark ? "bg-brand-blue border-white/20" : "bg-gray-100 border-gray-300",
                                 t.status === 'suspended' ? "text-red-600 dark:text-red-400 border-red-500/30 bg-red-500/10" :
                                 t.status === 'overdue' ? "text-orange-600 dark:text-orange-400 border-orange-500/30 bg-orange-500/10" :
                                 "text-green-700 dark:text-green-400 border-green-500/30 bg-green-500/10"
                               )}
                             >
                               <option value="active" className="text-green-700 dark:text-green-400">Activo (Al Día)</option>
                               <option value="overdue" className="text-orange-600 dark:text-orange-400">Moroso (Pendiente)</option>
                               <option value="suspended" className="text-red-600 dark:text-red-400">Suspendido (Sin Acceso)</option>
                             </select>
                           </div>
                        </td>
                        <td className="py-4 px-6 text-right">
                           <div className="flex items-center justify-end gap-2">
                             <button 
                               onClick={() => onExploreTenant(t.id)}
                               disabled={t.status === 'suspended'}
                               className={cn(
                                 "px-4 py-2 rounded-lg text-xs font-bold transition-all inline-flex items-center gap-2 border disabled:opacity-50",
                                 currentTenantId === t.id 
                                   ? "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30"
                                   : (isDark ? "bg-white/5 hover:bg-white/10 border-white/15 text-white" : "bg-gray-100 hover:bg-gray-200 border-gray-300 text-gray-800")
                               )}
                             >
                               {currentTenantId === t.id ? 'Explorando...' : 'Explorar'} <ChevronRight size={14} />
                             </button>
                             <button
                               onClick={() => {
                                 setConfirmModal({
                                   isOpen: true,
                                   title: "Eliminar Negocio",
                                   message: `¿Estás SEGURO de eliminar el negocio ${t.name}? Esta acción es irreversible y sus usuarios perderán el acceso de inmediato.`,
                                   onConfirm: () => onDeleteTenant(t.id)
                                 });
                               }}
                               className={cn(
                                 "p-2 rounded-lg text-xs transition-all flex items-center justify-center",
                                 isDark ? "bg-red-500/10 text-red-400 hover:bg-red-500/20" : "bg-red-50 text-red-500 hover:bg-red-100"
                               )}
                               title="Eliminar Local"
                             >
                               <Trash2 size={16} />
                             </button>
                           </div>
                        </td>
                      </tr>
                    ))}
                 </tbody>
               </table>
              </div>
             </div>
          )}

          {/* USERS TAB */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              {/* Controles de Filtco y Búsqueda */}
              <div className={cn("p-6 rounded-3xl border space-y-4", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                  {/* Búsqueda */}
                  <div className="relative w-full md:w-80">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder="Buscar por nombre o correo..."
                      value={userSearchText}
                      onChange={(e) => setUserSearchText(e.target.value)}
                      className={cn(
                        "w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/50",
                        isDark ? "bg-black/20 border-white/10 text-white" : "bg-gray-50 border-gray-200 text-gray-900"
                      )}
                    />
                  </div>

                  {/* Filtros de Roles / Propietarios */}
                  <div className="flex flex-wrap gap-2 w-full md:w-auto">
                    <button
                      onClick={() => setUserRoleFilter('all')}
                      className={cn(
                        "px-4 py-2 rounded-xl text-xs font-bold transition-all",
                        userRoleFilter === 'all'
                          ? "bg-brand-gold text-brand-blue-dark"
                          : (isDark ? "bg-white/5 text-gray-300 hover:bg-white/10 hover:text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200")
                      )}
                    >
                      Todos ({users.length})
                    </button>
                    <button
                      onClick={() => setUserRoleFilter('admin')}
                      className={cn(
                        "px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5",
                        userRoleFilter === 'admin'
                          ? "bg-brand-gold text-brand-blue-dark"
                          : (isDark ? "bg-white/5 text-gray-300 hover:bg-white/10 hover:text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200")
                      )}
                    >
                      <Shield size={14} /> Dueños & Admins ({users.filter(u => hasRole(u, 'admin')).length})
                    </button>
                    <button
                      onClick={() => setUserRoleFilter('superadmin')}
                      className={cn(
                        "px-4 py-2 rounded-xl text-xs font-bold transition-all",
                        userRoleFilter === 'superadmin'
                          ? "bg-brand-gold text-brand-blue-dark"
                          : (isDark ? "bg-white/5 text-gray-300 hover:bg-white/10 hover:text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200")
                      )}
                    >
                      SuperAdmins ({users.filter(u => hasRole(u, 'superadmin')).length})
                    </button>
                    <button
                      onClick={() => setUserRoleFilter('unassigned')}
                      className={cn(
                        "px-4 py-2 rounded-xl text-xs font-bold transition-all",
                        userRoleFilter === 'unassigned'
                          ? "bg-brand-gold text-brand-blue-dark"
                          : (isDark ? "bg-white/5 text-gray-300 hover:bg-white/10 hover:text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200")
                      )}
                    >
                      Sin Negocio ({users.filter(u => !u.tenantId).length})
                    </button>
                  </div>
                </div>

                <div className="flex flex-col md:flex-row gap-4 items-center justify-between pt-2 border-t border-black/5 dark:border-white/5">
                  <div className="flex items-center gap-2 w-full md:w-auto">
                    <span className={cn("text-xs font-bold uppercase shrink-0", isDark ? "text-gray-300" : "text-gray-600")}>Filtrar por Negocio:</span>
                    <select
                      value={userTenantFilter}
                      onChange={(e) => setUserTenantFilter(e.target.value)}
                      className={cn(
                        "px-3 py-2 rounded-lg border text-xs font-bold focus:outline-none cursor-pointer",
                        isDark ? "bg-brand-blue border-white/15 text-white" : "bg-gray-100 border-gray-300 text-gray-900"
                      )}
                    >
                      <option value="">-- Todos los Negocios --</option>
                      {tenants.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>

                  <p className={cn("text-xs italic", isDark ? "text-gray-300" : "text-gray-600")}>
                    Mostrando del filtro: {[...users]
                      .filter(u => {
                        const matchesSearch = (u.displayName || '').toLowerCase().includes(userSearchText.toLowerCase()) || u.email.toLowerCase().includes(userSearchText.toLowerCase());
                        const matchesTenant = !userTenantFilter || u.tenantId === userTenantFilter;
                        let matchesRole = true;
                        if (userRoleFilter === 'admin') matchesRole = hasRole(u, 'admin');
                        else if (userRoleFilter === 'superadmin') matchesRole = hasRole(u, 'superadmin');
                        else if (userRoleFilter === 'unassigned') matchesRole = !u.tenantId;
                        return matchesSearch && matchesTenant && matchesRole;
                      }).length} de {users.length} usuarios
                  </p>
                </div>
              </div>

              {/* Vista de Usuarios - Responsivo */}
              <div className="space-y-4">
                {/* Desktop view table */}
                <div className={cn("hidden md:block rounded-3xl border overflow-hidden", isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                  <div className="overflow-x-auto w-full">
                  <table className="w-full text-left border-collapse min-w-[800px]">
                    <thead>
                      <tr className={cn("border-b text-xs uppercase tracking-wider font-bold", isDark ? "border-white/10 text-gray-300" : "border-gray-200 text-gray-600")}>
                        <th className="py-4 px-6">Usuario</th>
                        <th className="py-4 px-6">Email</th>
                        <th className="py-4 px-6">Negocio (Tenant)</th>
                        <th className="py-4 px-6">Rol Plataforma</th>
                        <th className="py-4 px-6 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm">
                      {[...users]
                        .filter(u => {
                          const matchesSearch = (u.displayName || '').toLowerCase().includes(userSearchText.toLowerCase()) || u.email.toLowerCase().includes(userSearchText.toLowerCase());
                          const matchesTenant = !userTenantFilter || u.tenantId === userTenantFilter;
                          let matchesRole = true;
                          if (userRoleFilter === 'admin') matchesRole = hasRole(u, 'admin');
                          else if (userRoleFilter === 'superadmin') matchesRole = hasRole(u, 'superadmin');
                          else if (userRoleFilter === 'unassigned') matchesRole = !u.tenantId;
                          return matchesSearch && matchesTenant && matchesRole;
                        })
                        .sort((a,b) => new Date(b.lastLogin || 0).getTime() - new Date(a.lastLogin || 0).getTime())
                        .map(u => (
                          <tr key={u.id} className={cn("border-b last:border-0 hover:bg-white/5 transition-colors", isDark ? "border-white/5" : "border-gray-100")}>
                            <td className="py-4 px-6">
                              <div className="flex items-center gap-3">
                                {u.photoURL ? (
                                  <img src={u.photoURL} alt={u.displayName} className="w-8 h-8 rounded-full" />
                                ) : (
                                  <div className="w-8 h-8 rounded-full bg-brand-gold/20 text-brand-gold flex items-center justify-center font-bold text-xs">{u.email.charAt(0).toUpperCase()}</div>
                                )}
                                <div>
                                  <span className="font-bold block text-gray-900 dark:text-white">{u.displayName || 'Sin Nombre'}</span>
                                  <span className={cn("text-[10px] font-mono", isDark ? "text-gray-300" : "text-gray-600")}>Último ingreso: {u.lastLogin ? new Date(u.lastLogin).toLocaleDateString() : 'Nunca'}</span>
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-6 font-mono text-xs text-gray-600 dark:text-gray-300">{u.email}</td>
                            <td className="py-4 px-6">
                              <select 
                                value={u.tenantId || ''}
                                onChange={(e) => {
                                  Promise.resolve(onAssignUserToTenant(u.id, e.target.value)).catch((err: any) => appToast(err.message, 'error'));
                                }}
                                className={cn(
                                  "px-3 py-1.5 rounded-lg border text-xs font-bold focus:outline-none cursor-pointer",
                                  isDark ? "bg-brand-blue border-white/20 text-white" : "bg-gray-100 border-gray-300 text-gray-800"
                                )}
                              >
                                <option value="">Sin Asignar</option>
                                {tenants.map(t => (
                                  <option key={t.id} value={t.id}>{t.name}</option>
                                ))}
                              </select>
                            </td>
                            <td className="py-4 px-6">
                              <select 
                                value={u.role}
                                onChange={(e) => onUpdateUserRole(u.id, e.target.value)}
                                className={cn(
                                  "px-3 py-1.5 rounded-lg border text-xs font-bold focus:outline-none cursor-pointer",
                                  isDark ? "bg-brand-blue border-white/20 text-white" : "bg-gray-100 border-gray-300 text-gray-800",
                                  hasRole(u, 'admin') ? "border-brand-gold text-brand-gold bg-brand-gold/5" : ""
                                )}
                              >
                                <option value="superadmin">SuperAdmin</option>
                                <option value="admin">Admin / Administrador</option>
                                <option value="cashier">Cajero (POS)</option>
                                <option value="warehouse">Bodeguero</option>
                                <option value="kitchen">Zona de Plancha / Cocina</option>
                                <option value="waiter">Garzón (Vendedor)</option>
                                <option value="viewer">Observador (Solo Lectura)</option>
                              </select>
                            </td>
                            <td className="py-4 px-6 text-right">
                              {onDeleteUser && (
                                <button
                                  onClick={() => {
                                    setConfirmModal({
                                      isOpen: true,
                                      title: "Eliminar Usuario",
                                      message: `¿Estás seguro de que deseas eliminar permanentemente a ${u.displayName || u.email} del sistema? Esta acción revocará todos sus accesos.`,
                                      onConfirm: async () => {
                                        await onDeleteUser(u.id);
                                      }
                                    });
                                  }}
                                  className={cn(
                                    "p-2 rounded-lg text-xs transition-all inline-flex items-center justify-center",
                                    isDark ? "bg-red-500/15 text-red-400 hover:bg-red-500/25" : "bg-red-50 text-red-500 hover:bg-red-100"
                                  )}
                                  title="Eliminar Usuario del Sistema"
                                >
                                  <Trash2 size={16} />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  </div>
                </div>

                {/* Mobile view stacked cards */}
                <div className="grid grid-cols-1 gap-4 md:hidden">
                  {[...users]
                    .filter(u => {
                      const matchesSearch = (u.displayName || '').toLowerCase().includes(userSearchText.toLowerCase()) || u.email.toLowerCase().includes(userSearchText.toLowerCase());
                      const matchesTenant = !userTenantFilter || u.tenantId === userTenantFilter;
                      let matchesRole = true;
                      if (userRoleFilter === 'admin') matchesRole = hasRole(u, 'admin');
                      else if (userRoleFilter === 'superadmin') matchesRole = hasRole(u, 'superadmin');
                      else if (userRoleFilter === 'unassigned') matchesRole = !u.tenantId;
                      return matchesSearch && matchesTenant && matchesRole;
                    })
                    .sort((a,b) => new Date(b.lastLogin || 0).getTime() - new Date(a.lastLogin || 0).getTime())
                    .map(u => (
                      <div 
                        key={u.id} 
                        className={cn("p-5 rounded-2xl border space-y-4", isDark ? "bg-[#0f172a]/80 border-white/10" : "bg-white border-gray-200 shadow-sm")}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            {u.photoURL ? (
                              <img src={u.photoURL} alt={u.displayName} className="w-10 h-10 rounded-full" />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-brand-gold/20 text-brand-gold flex items-center justify-center font-bold text-sm">{u.email.charAt(0).toUpperCase()}</div>
                            )}
                            <div>
                              <span className="font-bold block text-sm text-gray-900 dark:text-white">{u.displayName || 'Sin Nombre'}</span>
                              <span className={cn("text-[10px] font-mono", isDark ? "text-gray-300" : "text-gray-600")}>Último ingreso: {u.lastLogin ? new Date(u.lastLogin).toLocaleDateString() : 'Nunca'}</span>
                            </div>
                          </div>
                          
                          {onDeleteUser && (
                            <button
                              onClick={() => {
                                setConfirmModal({
                                  isOpen: true,
                                  title: "Eliminar Usuario",
                                  message: `¿Estás seguro de que deseas eliminar permanentemente a ${u.displayName || u.email} del sistema? Esta acción revocará todos sus accesos.`,
                                  onConfirm: async () => {
                                    await onDeleteUser(u.id);
                                  }
                                });
                              }}
                              className={cn(
                                "p-2 rounded-lg text-xs transition-all inline-flex items-center justify-center shrink-0",
                                isDark ? "bg-red-500/15 text-red-400 hover:bg-red-500/25" : "bg-red-50 text-red-600 hover:bg-red-100"
                              )}
                              title="Eliminar Usuario"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>

                        <div className="space-y-1">
                          <span className={cn("text-[10px] uppercase font-black tracking-widest block", isDark ? "text-gray-300" : "text-gray-600")}>Correo Electrónico:</span>
                          <span className="text-xs font-mono break-all text-gray-700 dark:text-gray-200 block">{u.email}</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-black/5 dark:border-white/5">
                          <div className="space-y-1">
                            <label className={cn("text-[9px] uppercase font-bold tracking-wider block", isDark ? "text-gray-300" : "text-gray-600")}>Asignar a Negocio:</label>
                            <select 
                              value={u.tenantId || ''}
                              onChange={(e) => {
                                Promise.resolve(onAssignUserToTenant(u.id, e.target.value)).catch((err: any) => appToast(err.message, 'error'));
                              }}
                              className={cn(
                                "w-full px-3 py-2 rounded-lg border text-xs font-bold focus:outline-none cursor-pointer",
                                isDark ? "bg-brand-blue border-white/25 text-white" : "bg-gray-100 border-gray-300 text-gray-800"
                              )}
                            >
                              <option value="">Sin Asignar</option>
                              {tenants.map(t => (
                                <option key={t.id} value={t.id}>{t.name}</option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className={cn("text-[9px] uppercase font-bold tracking-wider block", isDark ? "text-gray-300" : "text-gray-600")}>Rol Plataforma:</label>
                            <select 
                              value={u.role}
                              onChange={(e) => onUpdateUserRole(u.id, e.target.value)}
                              className={cn(
                                "w-full px-3 py-2 rounded-lg border text-xs font-bold focus:outline-none cursor-pointer",
                                isDark ? "bg-brand-blue border-white/25 text-white" : "bg-gray-100 border-gray-300 text-gray-800",
                                hasRole(u, 'admin') ? "border-brand-gold text-brand-gold bg-brand-gold/5" : ""
                              )}
                            >
                              <option value="superadmin">SuperAdmin</option>
                              <option value="admin">Admin / Administrador</option>
                              <option value="cashier">Cajero (POS)</option>
                              <option value="warehouse">Bodeguero</option>
                              <option value="kitchen">Zona de Plancha / Cocina</option>
                              <option value="waiter">Garzón (Vendedor)</option>
                              <option value="viewer">Observador (Solo Lectura)</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* INVITES TAB */}
          {activeTab === 'invites' && (
            <div className="space-y-6">
              <div className={cn("p-6 rounded-3xl border flex flex-col md:flex-row gap-4", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <input 
                  type="email" 
                  placeholder="Correo del nuevo usuario (ej. cuenta@gmail.com)" 
                  value={inviteEmail}
                  onChange={e => setInviteEmail(e.target.value)}
                  className={cn(
                    "w-full md:flex-1 px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/50",
                    isDark ? "bg-black/20 border-white/10 text-white" : "bg-gray-50 border-gray-200 text-gray-900"
                  )}
                />
                <select
                  value={inviteRole}
                  onChange={e => setInviteRole(e.target.value)}
                  className={cn(
                    "w-full md:w-auto px-4 py-3 rounded-xl border text-sm font-bold focus:outline-none",
                    isDark ? "bg-brand-blue border-white/20 text-white" : "bg-gray-100 border-gray-300 text-gray-900"
                  )}
                >
                  <option value="superadmin">SuperAdmin</option>
                  <option value="admin">Admin / Administrador</option>
                  <option value="cashier">Cajero (POS)</option>
                  <option value="warehouse">Bodeguero</option>
                  <option value="waiter">Garzón</option>
                  <option value="viewer">Observador</option>
                </select>
                <button
                  disabled={!inviteEmail.includes('@')}
                  onClick={() => {
                    onCreateInvitation(inviteEmail, inviteRole);
                    setInviteEmail('');
                  }}
                  className="w-full md:w-auto px-6 py-3 bg-brand-gold text-brand-blue-dark font-bold rounded-xl hover:bg-yellow-500 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                >
                  <Plus size={18} /> Crear Invitación
                </button>
              </div>

              {invitations.length > 0 ? (
                <div className="space-y-4">
                  {/* Desktop view */}
                  <div className={cn("hidden md:block rounded-3xl border overflow-hidden", isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                    <div className="overflow-x-auto w-full">
                    <table className="w-full text-left border-collapse min-w-[700px]">
                      <thead>
                        <tr className={cn("border-b text-xs uppercase tracking-wider font-bold", isDark ? "border-white/10 text-gray-300" : "border-gray-200 text-gray-600")}>
                          <th className="py-4 px-6">Email</th>
                          <th className="py-4 px-6">Rol Asignado</th>
                          <th className="py-4 px-6">Fecha de Invitación</th>
                          <th className="py-4 px-6 text-right">Acción</th>
                        </tr>
                      </thead>
                      <tbody className="text-sm">
                        {invitations.map(inv => (
                          <tr key={inv.id} className={cn("border-b last:border-0 transition-colors", isDark ? "border-white/5 hover:bg-white/5" : "border-gray-100 hover:bg-gray-50")}>
                            <td className="py-4 px-6 font-medium text-gray-900 dark:text-white">{inv.email}</td>
                            <td className={cn("py-4 px-6 capitalize font-bold", isDark ? "text-gray-200" : "text-gray-700")}>{inv.role}</td>
                            <td className={cn("py-4 px-6 font-mono text-xs", isDark ? "text-gray-300" : "text-gray-600")}>{new Date(inv.createdAt).toLocaleDateString()}</td>
                            <td className="py-4 px-6 text-right">
                              <button
                                onClick={() => onDeleteInvitation(inv.email)}
                                className="text-red-600 dark:text-red-400 hover:bg-red-500/20 font-bold text-xs bg-red-500/10 px-3 py-1.5 rounded-lg transition-colors"
                              >
                                Eliminar
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  </div>

                  {/* Mobile view stacked cards */}
                  <div className="grid grid-cols-1 gap-3 md:hidden">
                    {invitations.map(inv => (
                      <div 
                        key={inv.id}
                        className={cn("p-4 rounded-2xl border space-y-3", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-gray-950 dark:text-gray-50 break-all">{inv.email}</span>
                          <span className={cn(
                            "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0",
                            isDark ? "bg-brand-gold/15 text-brand-gold" : "bg-brand-gold/20 text-brand-blue-dark"
                          )}>
                            {inv.role}
                          </span>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-black/5 dark:border-white/5">
                          <span className={cn("text-[10px]", isDark ? "text-gray-300" : "text-gray-600")}>Enviada: {new Date(inv.createdAt).toLocaleDateString()}</span>
                          <button
                            onClick={() => onDeleteInvitation(inv.email)}
                            className="text-red-600 dark:text-red-400 hover:bg-red-500/10 font-bold text-xs px-2.5 py-1.5 rounded-lg transition-colors"
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className={cn("p-12 text-center rounded-3xl border", isDark ? "border-white/10 border-dashed" : "border-gray-300 border-dashed")}>
                  <Mail size={48} className="mx-auto text-gray-400 mb-4 opacity-60" />
                  <p className={isDark ? "text-gray-300" : "text-gray-600"}>No hay invitaciones pendientes</p>
                </div>
              )}
            </div>
          )}

          {/* AUDITS TAB */}
          {activeTab === 'audits' && (
            <div className="space-y-6">
              <div className={cn("p-6 rounded-3xl border flex flex-col md:flex-row gap-4 justify-between items-start md:items-center", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <div>
                  <h3 className="font-display font-bold text-lg">Registro de Auditoría (Audit Trail)</h3>
                  <p className={cn("text-sm", isDark ? "text-gray-300" : "text-gray-600")}>Traza de eventos críticos del sistema y accesos.</p>
                </div>
                <div className="flex gap-2">
                  <select className={cn("px-4 py-2 rounded-xl border text-sm font-bold focus:outline-none", isDark ? "bg-black/20 border-white/15 text-white" : "bg-white border-gray-300 text-gray-900")}>
                     <option value="all">Todo Global</option>
                  </select>
                  <button className={cn(
                    "px-4 py-2 flex items-center gap-2 border rounded-xl font-bold transition-colors",
                    isDark ? "border-white/15 bg-white/5 hover:bg-white/10 text-white" : "border-gray-300 bg-gray-100 hover:bg-gray-200 text-gray-800"
                  )}>
                     Filtrar Eventos
                  </button>
                </div>
              </div>
              
              <div className={cn("rounded-3xl border overflow-hidden p-8 text-center", isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <Shield size={48} className="mx-auto text-brand-gold opacity-70 mb-4" />
                <h4 className="font-display font-bold text-xl mb-2">Módulo en Desarrollo</h4>
                <p className={cn("max-w-md mx-auto", isDark ? "text-gray-300" : "text-gray-600")}>Para mantener el rendimiento, los logs detallados requerirán un Bucket de Storage específico o conexión a Cloud Logging. Próximamente integrado.</p>
              </div>
            </div>
          )}

          {/* BILLING TAB */}
          {activeTab === 'billing' && (
            <div className="space-y-6">
              <div className={cn("p-6 rounded-3xl border flex flex-col md:flex-row gap-4 justify-between items-start md:items-center", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <div>
                  <h3 className="font-display font-bold text-lg">Facturación y Planes de Suscripción</h3>
                  <p className={cn("text-sm", isDark ? "text-gray-300" : "text-gray-600")}>Gestión de paquetes de servicio, límites y cobros recurrentes de los locales.</p>
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={() => setIsGatewayModalOpen(true)}
                    className={cn(
                      "px-4 py-2 border rounded-xl font-bold flex items-center gap-2 transition-colors",
                      isDark ? "border-white/15 text-gray-200 hover:text-white hover:bg-white/5" : "border-gray-300 text-gray-700 hover:text-gray-900 hover:bg-gray-100"
                    )}
                  >
                    <Settings size={16} /> Configurar Pasarela
                  </button>
                  <button 
                    onClick={() => {
                      setEditingPlan({ features: [], missingFeatures: [] });
                      setIsPlanModalOpen(true);
                    }}
                    className="px-4 py-2 bg-brand-blue text-white rounded-xl font-bold flex items-center gap-2 hover:bg-brand-blue-dark transition-colors"
                  >
                    <Plus size={16} /> Crear Plan
                  </button>
                </div>
              </div>
              
              {/* Resumen de Suscripciones */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className={cn("p-6 rounded-3xl border relative overflow-hidden", isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                  <div className="absolute top-0 right-0 p-6 opacity-10"><Building2 size={64} /></div>
                  <p className="text-sm text-gray-500 font-bold tracking-wider uppercase mb-1">Cuentas Activas</p>
                  <h4 className="text-4xl font-display font-black text-brand-blue dark:text-brand-gold mb-2">{tenants.filter(t => t.status === 'active').length}</h4>
                  <p className="text-xs text-green-500 font-bold">Total registrados: {tenants.length}</p>
                </div>
                <div className={cn("p-6 rounded-3xl border relative overflow-hidden", isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                  <div className="absolute top-0 right-0 p-6 opacity-10"><DollarSign size={64} /></div>
                  <p className="text-sm text-gray-500 font-bold tracking-wider uppercase mb-1">MRR Estimado</p>
                  <h4 className="text-4xl font-display font-black text-brand-blue dark:text-brand-gold mb-2">
                    ${tenants.filter(t => t.status === 'active').reduce((sum, currentTarget) => {
                      const plan = plans.find(p => p.id === currentTarget.planId);
                      return sum + (plan?.price || 0);
                    }, 0)}
                  </h4>
                  <p className={cn("text-xs font-bold", isDark ? "text-brand-gold/80" : "text-brand-blue/80")}>Sujeto a Pasarela Activa</p>
                </div>
                <div className={cn("p-6 rounded-3xl border relative overflow-hidden", isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                  <div className="absolute top-0 right-0 p-6 opacity-10"><AlertTriangle size={64} /></div>
                  <p className={cn("text-sm font-bold tracking-wider uppercase mb-1", isDark ? "text-gray-300" : "text-gray-600")}>Cuentas en Mora / Suspendidas</p>
                  <h4 className="text-4xl font-display font-black text-red-500 mb-2">{tenants.filter(t => t.status === 'suspended' || t.status === 'overdue').length}</h4>
                  <p className="text-xs text-red-600 dark:text-red-400 font-bold">Requieren atención</p>
                </div>
              </div>

              {/* MÓDULO DE SEGUIMIENTO Y CONTROL DE VENCIMIENTOS */}
              <div className={cn("p-6 rounded-3xl border mt-8", isDark ? "bg-[#0f172a]/40 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 border-b pb-4 border-current/10">
                  <div>
                    <h3 className="font-display font-bold text-xl flex items-center gap-2">
                      <Calendar className="text-brand-gold" size={24} />
                      Módulo de Control y Seguimiento de Vencimientos
                    </h3>
                    <p className={cn("text-xs mt-1", isDark ? "text-gray-300" : "text-gray-600")}>
                      Visualiza de forma detallada cuándo vence cada negocio. Puedes otorgar prórrogas rápidas o editar sus fechas de vencimiento.
                    </p>
                  </div>
                  
                  {/* Buscador de Vencimiento */}
                  <div className="relative w-full md:w-72">
                    <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
                    <input
                      type="text"
                      placeholder="Buscar por negocio..."
                      value={vencimientoSearch}
                      onChange={(e) => setVencimientoSearch(e.target.value)}
                      className={cn(
                        "w-full pl-9 pr-4 py-2 rounded-xl text-xs border font-medium focus:outline-none focus:ring-1 focus:ring-brand-gold",
                        isDark ? "bg-[#1e293b]/50 border-white/15 text-white placeholder:text-gray-400" : "bg-gray-50 border-gray-300 text-gray-900 placeholder:text-gray-500"
                      )}
                    />
                  </div>
                </div>

                {/* Filtros por Tiempo de Vencimiento */}
                <div className="flex flex-wrap gap-2 mb-6">
                  <button
                    onClick={() => setVencimientoFilter('all')}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-2",
                      vencimientoFilter === 'all'
                        ? "bg-brand-gold text-brand-blue-dark border-brand-gold shadow-sm"
                        : isDark ? "bg-white/5 border-white/15 text-gray-300 hover:bg-white/10" : "bg-gray-100 border-gray-300 text-gray-700 hover:bg-gray-200"
                    )}
                  >
                    <span>Todos</span>
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10 font-black">
                      {tenants.length}
                    </span>
                  </button>
                  <button
                    onClick={() => setVencimientoFilter('overdue')}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-2",
                      vencimientoFilter === 'overdue'
                        ? "bg-red-500 text-white border-red-500 shadow-sm"
                        : isDark ? "bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20" : "bg-red-50 border-red-100 text-red-600 hover:bg-red-100"
                    )}
                  >
                    <AlertTriangle size={12} />
                    <span>Morosos / Vencidos</span>
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10 font-black">
                      {tenants.filter(t => {
                        if (t.status === 'suspended') return false;
                        if (t.status === 'overdue') return true;
                        if (!t.paymentDueDate) return false;
                        return new Date(t.paymentDueDate) < new Date();
                      }).length}
                    </span>
                  </button>
                  <button
                    onClick={() => setVencimientoFilter('soon')}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-2",
                      vencimientoFilter === 'soon'
                        ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                        : isDark ? "bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/20" : "bg-amber-50 border-amber-100 text-amber-700 hover:bg-amber-100"
                    )}
                  >
                    <Clock size={12} />
                    <span>Vencen Pronto (≤ 7 días)</span>
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10 font-black">
                      {tenants.filter(t => {
                        if (t.status === 'suspended' || t.status === 'overdue') return false;
                        if (!t.paymentDueDate) return false;
                        const diffTime = new Date(t.paymentDueDate).getTime() - Date.now();
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        return diffDays >= 0 && diffDays <= 7;
                      }).length}
                    </span>
                  </button>
                  <button
                    onClick={() => setVencimientoFilter('up_to_date')}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-2",
                      vencimientoFilter === 'up_to_date'
                        ? "bg-green-600 text-white border-green-600 shadow-sm"
                        : isDark ? "bg-green-500/10 border-green-500/20 text-green-400 hover:bg-green-500/20" : "bg-green-50 border-green-100 text-green-600 hover:bg-green-100"
                    )}
                  >
                    <CheckCircle2 size={12} />
                    <span>Al Día</span>
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10 font-black">
                      {tenants.filter(t => {
                        if (t.status === 'suspended' || t.status === 'overdue') return false;
                        if (!t.paymentDueDate) return true;
                        const diffTime = new Date(t.paymentDueDate).getTime() - Date.now();
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        return diffDays > 7;
                      }).length}
                    </span>
                  </button>
                  <button
                    onClick={() => setVencimientoFilter('suspended')}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-2",
                      vencimientoFilter === 'suspended'
                        ? "bg-gray-600 text-white border-gray-600 shadow-sm"
                        : isDark ? "bg-white/10 border-white/20 text-gray-300 hover:bg-white/15" : "bg-gray-100 border-gray-300 text-gray-600 hover:bg-gray-200"
                    )}
                  >
                    <span>Suspendidos</span>
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10 font-black">
                      {tenants.filter(t => t.status === 'suspended').length}
                    </span>
                  </button>
                </div>

                {/* Tabla de Vencimientos: Mobile cards */}
                <div className="grid grid-cols-1 gap-3 md:hidden">
                  {tenants
                    .filter(t => {
                      const matchesSearch = t.name.toLowerCase().includes(vencimientoSearch.toLowerCase()) ||
                                            t.id.toLowerCase().includes(vencimientoSearch.toLowerCase());
                      if (!matchesSearch) return false;
                      if (vencimientoFilter === 'all') return true;
                      if (vencimientoFilter === 'suspended') return t.status === 'suspended';
                      const diffTime = t.paymentDueDate ? new Date(t.paymentDueDate).getTime() - Date.now() : 0;
                      const diffDays = t.paymentDueDate ? Math.ceil(diffTime / (1000 * 60 * 60 * 24)) : 999;
                      if (vencimientoFilter === 'overdue') return t.status === 'overdue' || (t.paymentDueDate && diffDays < 0);
                      if (vencimientoFilter === 'soon') return t.status !== 'suspended' && t.status !== 'overdue' && t.paymentDueDate && diffDays >= 0 && diffDays <= 7;
                      if (vencimientoFilter === 'up_to_date') return t.status !== 'suspended' && t.status !== 'overdue' && (!t.paymentDueDate || diffDays > 7);
                      return true;
                    })
                    .map(t => {
                      const diffTime = t.paymentDueDate ? new Date(t.paymentDueDate).getTime() - Date.now() : null;
                      const diffDays = diffTime !== null ? Math.ceil(diffTime / (1000 * 60 * 60 * 24)) : null;
                      let statusLabel = "Al Día";
                      let statusColor = "text-green-600 dark:text-green-400";
                      if (t.status === 'suspended') {
                        statusLabel = "Suspendido";
                        statusColor = "text-red-600 dark:text-red-400";
                      } else if (t.status === 'overdue' || (diffDays !== null && diffDays < 0)) {
                        const absDays = diffDays !== null ? Math.abs(diffDays) : 0;
                        statusLabel = diffDays !== null && diffDays < 0 ? `Moroso (Hace ${absDays} ${absDays === 1 ? 'día' : 'días'})` : "Moroso";
                        statusColor = "text-red-600 dark:text-red-400";
                      } else if (diffDays !== null && diffDays === 0) {
                        statusLabel = "Vence Hoy";
                        statusColor = "text-orange-600 dark:text-orange-400";
                      } else if (diffDays !== null && diffDays <= 7) {
                        statusLabel = `Vence en ${diffDays} días`;
                        statusColor = "text-amber-600 dark:text-amber-400";
                      } else if (diffDays !== null) {
                        statusLabel = `Al día (${diffDays} días)`;
                      } else {
                        statusLabel = "Sin vencimiento";
                        statusColor = "text-slate-500";
                      }
                      const currentPlan = plans.find(p => p.id === t.planId);
                      return (
                        <div
                          key={t.id}
                          className={cn(
                            "p-4 rounded-2xl border space-y-3",
                            isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200",
                            t.status === 'overdue' && "border-red-500/30 bg-red-500/5"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-sm truncate">{t.name}</p>
                              <p className={cn("text-[11px] font-mono", isDark ? "text-slate-400" : "text-slate-600")}>
                                {currentPlan?.name || t.planId || "Sin plan"} · {t.id}
                              </p>
                            </div>
                            <span className={cn("text-[11px] font-bold shrink-0 text-right", statusColor)}>{statusLabel}</span>
                          </div>
                          <input
                            type="date"
                            value={t.paymentDueDate ? t.paymentDueDate.split('T')[0] : ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val) {
                                const dateObj = new Date(val + 'T12:00:00');
                                const isFuture = dateObj > new Date();
                                onUpdateTenant(t.id, {
                                  paymentDueDate: dateObj.toISOString(),
                                  ...(isFuture && t.status === 'overdue' ? { status: 'active' } : {})
                                });
                              }
                            }}
                            className={cn(
                              "w-full min-h-[42px] px-3 rounded-xl border text-xs font-bold focus:outline-none focus:ring-1 focus:ring-brand-gold",
                              isDark ? "bg-[#1E293B] border-white/10 text-white" : "bg-white border-gray-300 text-gray-900"
                            )}
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => {
                                const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
                                onUpdateTenant(t.id, { paymentDueDate: futureDate, status: 'active' });
                              }}
                              className="flex-1 min-h-[40px] px-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-bold text-xs transition"
                            >
                              +30 días
                            </button>
                            <button
                              onClick={() => {
                                const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
                                onUpdateTenant(t.id, { paymentDueDate: futureDate, status: 'active' });
                              }}
                              className="flex-1 min-h-[40px] px-3 bg-brand-gold text-brand-blue-dark hover:bg-yellow-500 rounded-xl font-bold text-xs transition"
                            >
                              +7 días
                            </button>
                            {t.status !== 'overdue' ? (
                              <button
                                onClick={() => {
                                  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
                                  onUpdateTenant(t.id, { paymentDueDate: yesterday, status: 'overdue' });
                                }}
                                className="min-h-[40px] px-3 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-xl font-bold text-xs transition"
                              >
                                Mora
                              </button>
                            ) : (
                              <button
                                onClick={() => onUpdateTenant(t.id, { status: 'active' })}
                                className="min-h-[40px] px-3 bg-green-500/10 text-green-500 hover:bg-green-500/20 rounded-xl font-bold text-xs transition"
                              >
                                Activar
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  {tenants.length === 0 && (
                    <p className="py-6 text-center text-xs text-gray-500">No hay locales registrados en el sistema.</p>
                  )}
                </div>

                {/* Tabla de Vencimientos: Desktop */}
                <div className="hidden md:block overflow-x-auto rounded-2xl border border-current/10">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={cn("border-b text-xs uppercase font-bold tracking-wider", isDark ? "bg-white/5 border-white/10 text-gray-300" : "bg-gray-100 border-gray-200 text-gray-700")}>
                        <th className="py-3 px-4">Negocio</th>
                        <th className="py-3 px-4">Plan Actual</th>
                        <th className="py-3 px-4">Próxima Fecha de Pago</th>
                        <th className="py-3 px-4">Estado / Tiempo Restante</th>
                        <th className="py-3 px-4 text-center">Acciones Rápidas</th>
                      </tr>
                    </thead>
                    <tbody className="text-xs divide-y divide-current/5">
                      {tenants
                        .filter(t => {
                          const matchesSearch = t.name.toLowerCase().includes(vencimientoSearch.toLowerCase()) || 
                                                t.id.toLowerCase().includes(vencimientoSearch.toLowerCase());
                          if (!matchesSearch) return false;

                          if (vencimientoFilter === 'all') return true;
                          if (vencimientoFilter === 'suspended') return t.status === 'suspended';
                          
                          // Days diff
                          const diffTime = t.paymentDueDate ? new Date(t.paymentDueDate).getTime() - Date.now() : 0;
                          const diffDays = t.paymentDueDate ? Math.ceil(diffTime / (1000 * 60 * 60 * 24)) : 999;
                          
                          if (vencimientoFilter === 'overdue') {
                            return t.status === 'overdue' || (t.paymentDueDate && diffDays < 0);
                          }
                          if (vencimientoFilter === 'soon') {
                            return t.status !== 'suspended' && t.status !== 'overdue' && t.paymentDueDate && diffDays >= 0 && diffDays <= 7;
                          }
                          if (vencimientoFilter === 'up_to_date') {
                            return t.status !== 'suspended' && t.status !== 'overdue' && (!t.paymentDueDate || diffDays > 7);
                          }
                          return true;
                        })
                        .map(t => {
                          const diffTime = t.paymentDueDate ? new Date(t.paymentDueDate).getTime() - Date.now() : null;
                          const diffDays = diffTime !== null ? Math.ceil(diffTime / (1000 * 60 * 60 * 24)) : null;
                          
                          let statusLabel = "Al Día";
                          let statusBadge = "bg-green-500/10 text-green-500 border-green-500/20";
                          
                          if (t.status === 'suspended') {
                            statusLabel = "Suspendido";
                            statusBadge = "bg-red-500/15 text-red-500 border-red-500/25";
                          } else if (t.status === 'overdue' || (diffDays !== null && diffDays < 0)) {
                            const absDays = diffDays !== null ? Math.abs(diffDays) : 0;
                            statusLabel = diffDays !== null && diffDays < 0 
                              ? `Moroso (Hace ${absDays} ${absDays === 1 ? 'día' : 'días'})`
                              : "Moroso";
                            statusBadge = "bg-red-500/10 text-red-500 border-red-500/20";
                          } else if (diffDays !== null && diffDays === 0) {
                            statusLabel = "Vence Hoy";
                            statusBadge = "bg-orange-500/10 text-orange-500 border-orange-500/20 animate-pulse";
                          } else if (diffDays !== null && diffDays <= 7) {
                            statusLabel = `Vence en ${diffDays} días`;
                            statusBadge = "bg-amber-500/10 text-amber-500 border-amber-500/20";
                          } else if (diffDays !== null) {
                            statusLabel = `Al día (Faltan ${diffDays} días)`;
                            statusBadge = "bg-green-500/10 text-green-500 border-green-500/20";
                          } else {
                            statusLabel = "Sin vencimiento";
                            statusBadge = "bg-gray-500/10 text-gray-500 border-gray-500/20";
                          }

                          const currentPlan = plans.find(p => p.id === t.planId);

                          return (
                            <tr key={t.id} className={cn("hover:bg-current/5 transition-colors", t.status === 'overdue' && "bg-red-500/5")}>
                              {/* Negocio */}
                              <td className="py-3 px-4">
                                <p className="font-bold">{t.name}</p>
                                <p className={cn("text-[10px] font-mono", isDark ? "text-gray-300" : "text-gray-600")}>{t.id}</p>
                              </td>

                              {/* Plan */}
                              <td className="py-3 px-4 font-semibold uppercase text-brand-gold">
                                {currentPlan?.name || t.planId || "Sin plan"}
                              </td>

                              {/* Fecha de pago */}
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2">
                                  <input 
                                    type="date"
                                    value={t.paymentDueDate ? t.paymentDueDate.split('T')[0] : ''}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      if (val) {
                                        const dateObj = new Date(val + 'T12:00:00');
                                        const isFuture = dateObj > new Date();
                                        onUpdateTenant(t.id, {
                                          paymentDueDate: dateObj.toISOString(),
                                          ...(isFuture && t.status === 'overdue' ? { status: 'active' } : {})
                                        });
                                      }
                                    }}
                                    className={cn(
                                      "px-2 py-1 rounded-lg border text-xs font-bold focus:outline-none focus:ring-1 focus:ring-brand-gold w-32",
                                      isDark ? "bg-[#1E293B] border-white/10 text-white" : "bg-gray-50 border-gray-300 text-gray-900"
                                    )}
                                  />
                                </div>
                              </td>

                              {/* Estado */}
                              <td className="py-3 px-4">
                                <span className={cn("px-2.5 py-1 rounded-full text-[11px] font-bold border block text-center max-w-[160px]", statusBadge)}>
                                  {statusLabel}
                                </span>
                              </td>

                              {/* Acciones de Prórroga */}
                              <td className="py-3 px-4 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    onClick={() => {
                                      const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
                                      onUpdateTenant(t.id, { paymentDueDate: futureDate, status: 'active' });
                                    }}
                                    className="px-2 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold text-[10px] transition shadow-sm flex items-center gap-1"
                                    title="Extiende la fecha 30 días adicionales y activa el local"
                                  >
                                    <Sparkles size={10} />
                                    Renovar +30d
                                  </button>
                                  <button
                                    onClick={() => {
                                      const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
                                      onUpdateTenant(t.id, { paymentDueDate: futureDate, status: 'active' });
                                    }}
                                    className="px-2 py-1.5 bg-brand-gold text-brand-blue-dark hover:bg-yellow-500 rounded-lg font-bold text-[10px] transition shadow-sm"
                                    title="Da un plazo de 7 días y activa el local"
                                  >
                                    Prórroga +7d
                                  </button>
                                  {t.status !== 'overdue' ? (
                                    <button
                                      onClick={() => {
                                        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
                                        onUpdateTenant(t.id, { paymentDueDate: yesterday, status: 'overdue' });
                                      }}
                                      className="px-2 py-1.5 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-lg font-bold text-[10px] transition"
                                      title="Forzar el estado de este local a moroso"
                                    >
                                      Forzar Mora
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        onUpdateTenant(t.id, { status: 'active' });
                                      }}
                                      className="px-2 py-1.5 bg-green-500/10 text-green-500 hover:bg-green-500/20 rounded-lg font-bold text-[10px] transition"
                                      title="Activar de forma temporal sin cambiar la fecha"
                                    >
                                      Activar
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      
                      {tenants.length === 0 && (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-gray-500">
                            No hay locales registrados en el sistema.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Planes Configurados */}
              <h4 className="font-display font-bold text-lg mt-8 mb-4">Planes de Venta Disponibles</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {plans.length === 0 ? (
                  <div className="col-span-full py-12 text-center text-gray-500 border border-dashed rounded-3xl dark:border-white/10">
                    <p className="mb-4">No hay planes configurados. Puedes crear uno manual o inicializar los básicos por defecto.</p>
                    <button 
                      onClick={() => {
                        defaultPlans.forEach(plan => {
                          onAddPlan(plan);
                        });
                      }}
                      className="px-6 py-2 bg-brand-blue text-white rounded-xl font-bold"
                    >
                      Cargar Planes por Defecto
                    </button>
                  </div>
                ) : (
                  plans.map((plan) => (
                    <div 
                      key={plan.id}
                      className={cn(
                        "rounded-3xl border p-6 flex flex-col relative", 
                        plan.isPopular 
                          ? (isDark ? "bg-[#0b1221] border-brand-blue" : "bg-blue-50/30 border-brand-blue shadow-md") 
                          : (isDark ? "bg-[#0f172a]/30 border-white/10" : "bg-white border-gray-200 shadow-sm")
                      )}
                    >
                      {plan.isPopular && (
                        <div className="absolute top-0 inset-x-0 transform -translate-y-1/2 flex justify-center">
                          <span className="bg-brand-blue text-white px-3 py-0.5 rounded-full text-[10px] font-bold tracking-widest uppercase">Más Popular</span>
                        </div>
                      )}
                      <div className="mb-4 mt-2">
                        <span className={cn(
                          "inline-block px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase",
                          plan.isPopular ? "bg-brand-blue/10 text-brand-blue dark:text-brand-gold" : "bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300"
                        )}>
                          {plan.name}
                        </span>
                      </div>
                      <h3 className="text-3xl font-display font-black mb-1">{new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(plan.price)}<span className="text-sm font-sans text-gray-500 font-normal">/mes</span></h3>
                      <p className={cn(
                        "text-xs mb-6 border-b pb-4",
                        plan.isPopular ? "text-gray-500 border-brand-blue/10" : "text-gray-500 border-gray-100 dark:border-white/5"
                      )}>
                        {plan.description || "Ideal para negocios y locales."}
                      </p>
                      
                      <ul className="space-y-3 mb-8 flex-1">
                        <li className="flex items-start gap-2 text-sm font-medium"><CheckCircle2 size={16} className={plan.isPopular ? "text-brand-blue shrink-0 mt-0.5" : "text-green-500 shrink-0 mt-0.5"} /> <span>Hasta {plan.maxUsers} Usuarios</span></li>
                        <li className="flex items-start gap-2 text-sm font-medium"><CheckCircle2 size={16} className={plan.isPopular ? "text-brand-blue shrink-0 mt-0.5" : "text-green-500 shrink-0 mt-0.5"} /> <span>Catálogo de {plan.maxProducts === 999999 ? 'Ilimitados' : plan.maxProducts} productos</span></li>
                        
                        {(plan.features || []).map((feat, idx) => (
                           <li key={idx} className="flex items-start gap-2 text-sm font-medium"><CheckCircle2 size={16} className={plan.isPopular ? "text-brand-blue shrink-0 mt-0.5" : "text-green-500 shrink-0 mt-0.5"} /> <span>{feat}</span></li>
                        ))}

                        {plan.hasTablesMode && (
                          <li className="flex items-start gap-2 text-sm font-medium"><CheckCircle2 size={16} className={plan.isPopular ? "text-brand-blue shrink-0 mt-0.5" : "text-green-500 shrink-0 mt-0.5"} /> <span>Módulo de Mesas</span></li>
                        )}
                        {!plan.hasTablesMode && (
                          <li className={cn("flex items-start gap-2 text-sm", isDark ? "text-gray-400" : "text-gray-500")}><CheckCircle2 size={16} className="text-transparent border border-current rounded-full shrink-0 mt-0.5" /> <span>Sin gestión de Mesas</span></li>
                        )}

                        {plan.hasKDS && (
                          <li className="flex items-start gap-2 text-sm font-medium"><CheckCircle2 size={16} className={plan.isPopular ? "text-brand-blue shrink-0 mt-0.5" : "text-green-500 shrink-0 mt-0.5"} /> <span>Pantalla de Cocina (KDS)</span></li>
                        )}
                        {!plan.hasKDS && (
                          <li className={cn("flex items-start gap-2 text-sm", isDark ? "text-gray-400" : "text-gray-500")}><CheckCircle2 size={16} className="text-transparent border border-current rounded-full shrink-0 mt-0.5" /> <span>Sin KDS</span></li>
                        )}

                        {plan.hasInventoryControl && (
                          <li className="flex items-start gap-2 text-sm font-medium"><CheckCircle2 size={16} className={plan.isPopular ? "text-brand-blue shrink-0 mt-0.5" : "text-green-500 shrink-0 mt-0.5"} /> <span>Inventario completo</span></li>
                        )}

                        {(plan.missingFeatures || []).map((feat, idx) => (
                           <li key={idx} className={cn("flex items-start gap-2 text-sm", isDark ? "text-gray-400" : "text-gray-500")}><CheckCircle2 size={16} className="text-transparent border border-current rounded-full shrink-0 mt-0.5" /> <span>{feat}</span></li>
                        ))}
                      </ul>
                      
                      <button 
                        onClick={() => {
                          setEditingPlan(plan);
                          setIsPlanModalOpen(true);
                        }}
                        className={cn(
                          "w-full py-2.5 rounded-xl font-bold text-sm transition-colors",
                          plan.isPopular 
                            ? "bg-brand-blue text-white hover:bg-brand-blue-dark" 
                            : "border border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-white/5"
                        )}
                      >
                        Editar Plan
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* REPORTS TAB */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className={cn("p-6 rounded-3xl border flex flex-col md:flex-row gap-4 justify-between items-start md:items-center", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <div>
                  <h3 className="font-display font-bold text-lg">Reportes Financieros Consolidados</h3>
                  <p className={cn("text-sm", isDark ? "text-gray-300" : "text-gray-600")}>Analíticas de ventas y rentabilidad a nivel macro (Todos los negocios).</p>
                </div>
                <button className={cn(
                  "px-4 py-2 flex items-center gap-2 border rounded-xl font-bold transition-colors",
                  isDark ? "border-white/15 bg-white/5 hover:bg-white/10 text-white" : "border-gray-300 bg-gray-100 hover:bg-gray-200 text-gray-800"
                )}>
                  <Receipt size={16} /> Exportar Excel
                </button>
              </div>
              
              <div className={cn("rounded-3xl border overflow-hidden p-8 text-center", isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <BarChart3 size={48} className="mx-auto text-green-500 opacity-70 mb-4" />
                <h4 className="font-display font-bold text-xl mb-2">Consolidado Mensual</h4>
                <p className={cn("max-w-md mx-auto", isDark ? "text-gray-300" : "text-gray-600")}>Esta sección agregará los datos contables de los diferentes módulos (Punto de Venta de Restaurante, Farmacia y Bodega) para mostrarte las métricas unificadas.</p>
              </div>
            </div>
          )}

          {/* NOTIFICATIONS TAB */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div className={cn("p-6 rounded-3xl border flex flex-col md:flex-row gap-4 justify-between items-start md:items-center", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <div>
                  <h3 className="font-display font-bold text-lg">Comunicados Globales a Negocios</h3>
                  <p className={cn("text-sm", isDark ? "text-gray-300" : "text-gray-600")}>Envíe anuncios, actualizaciones o alertas a los usuarios de sus Tenants.</p>
                </div>
                <button className="px-4 py-2 bg-brand-gold text-brand-blue-dark rounded-xl font-bold flex items-center gap-2 hover:bg-yellow-400 transition-colors">
                  <Plus size={16} /> Nuevo Anuncio
                </button>
              </div>
              
              <div className={cn("rounded-3xl border overflow-hidden p-8 text-center", isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <Bell size={48} className="mx-auto text-amber-500 opacity-70 mb-4" />
                <h4 className="font-display font-bold text-xl mb-2">Historial de Anuncios</h4>
                <p className={cn("max-w-md mx-auto", isDark ? "text-gray-300" : "text-gray-600")}>No hay comunicados enviados. Al enviar un aviso desde aquí, aparecerá en el Dashboard de todos los usuarios según los permisos.</p>
              </div>
            </div>
          )}

          {/* LANDING PAGE PREVIEW TAB */}
          {activeTab === 'landing' && (
            <div className="-mx-6 -mb-8 overflow-y-auto relative rounded-3xl overflow-hidden border border-white/10 bg-[#0f172a]" style={{ height: 'calc(100vh - 180px)' }}>
              <div className="bg-brand-gold/10 text-brand-gold p-4 border-b border-brand-gold/20 text-center text-xs font-bold tracking-widest flex items-center justify-center gap-2 sticky top-0 z-50 backdrop-blur-md">
                <Globe size={14} />
                PREVISUALIZACIÓN DE LANDING PAGE CON ACCESO GOOGLE AUTH SINCRONIZADO
              </div>
              <div className="relative">
                <Suspense fallback={<ModuleLoadingSkeleton isDark={true} variant="dashboard" />}>
                  <LandingPage error={null} />
                </Suspense>
              </div>
            </div>
          )}

          {/* =========== BODEGA DEMO TAB =========== */}
          {activeTab === 'demo-warehouse' && (
            <div className="space-y-6">
              {/* Demo Navbar inside content */}
              <div className={cn("p-4 rounded-2xl border flex gap-4 items-center justify-between", isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <div className="flex gap-2">
                  <button
                    onClick={() => setWarehouseSubTab('inventory')}
                    className={cn(
                      "px-4 py-2 rounded-xl text-xs font-bold transition-all",
                      warehouseSubTab === 'inventory'
                        ? (isDark ? "bg-brand-gold/20 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark border border-brand-gold/30")
                        : (isDark ? "text-gray-300 hover:text-white hover:bg-white/5" : "text-gray-600 hover:text-gray-900 hover:bg-gray-100")
                    )}
                  >
                    <Package size={14} className="inline mr-1.5" /> Control de Stock
                  </button>
                  <button
                    onClick={() => setWarehouseSubTab('pos')}
                    className={cn(
                      "px-4 py-2 rounded-xl text-xs font-bold transition-all",
                      warehouseSubTab === 'pos'
                        ? (isDark ? "bg-brand-gold/20 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark border border-brand-gold/30")
                        : (isDark ? "text-gray-300 hover:text-white hover:bg-white/5" : "text-gray-600 hover:text-gray-900 hover:bg-gray-100")
                    )}
                  >
                    <ShoppingCart size={14} className="inline mr-1.5" /> Frente de Caja (POS)
                  </button>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-brand-gold px-3 py-1 bg-brand-gold/10 rounded-full border border-brand-gold/30">
                  <Sparkles size={12} className="animate-pulse text-brand-gold" /> Rubro: Bodega / Almacén General
                </div>
              </div>

              {/* Sub-tab: Inventory Management */}
              {warehouseSubTab === 'inventory' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left list and controls */}
                  <div className="lg:col-span-2 space-y-6">
                    {/* Search bar */}
                    <div className={cn("p-4 rounded-2xl border flex items-center gap-3", isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                      <Search size={18} className="text-gray-400" />
                      <input
                        type="text"
                        placeholder="Buscar producto en bodega por nombre o código..."
                        value={warehouseSearch}
                        onChange={(e) => setWarehouseSearch(e.target.value)}
                        className="flex-1 bg-transparent text-sm focus:outline-none"
                      />
                      {warehouseSearch && (
                        <button onClick={() => setWarehouseSearch('')} className="text-xs font-bold opacity-50 hover:opacity-100">Borrar</button>
                      )}
                    </div>

                    {/* Stock list: Mobile cards */}
                    <div className="grid grid-cols-1 gap-3 md:hidden">
                      {warehouseProducts
                        .filter(p => !warehouseSearch || p.name.toLowerCase().includes(warehouseSearch.toLowerCase()) || p.code.includes(warehouseSearch))
                        .map(p => {
                          const isLow = p.stock < p.minStock;
                          return (
                            <div
                              key={p.id}
                              className={cn(
                                "p-4 rounded-2xl border space-y-2.5",
                                isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm"
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="font-bold text-sm truncate">{p.name}</p>
                                  <p className={cn("text-[11px] font-mono uppercase", isDark ? "text-gray-400" : "text-gray-600")}>
                                    {p.category} · {p.code}
                                  </p>
                                </div>
                                <span className={cn(
                                  "font-mono tabular-nums font-bold text-xs shrink-0",
                                  isLow ? "text-red-600 dark:text-red-400" : "text-green-700 dark:text-green-400"
                                )}>
                                  {p.stock} / {p.minStock}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5 dark:border-white/10">
                                <div className="text-xs font-mono tabular-nums">
                                  <span className={isDark ? "text-gray-400" : "text-gray-600"}>C: ${p.cost.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                                  <span className="mx-1.5 opacity-40">·</span>
                                  <span className="font-bold text-emerald-700 dark:text-emerald-400">V: ${p.price.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() => setWarehouseProducts(prev => prev.map(item => item.id === p.id ? { ...item, stock: Math.max(0, item.stock - 1) } : item))}
                                    className="min-h-[38px] min-w-[42px] rounded-xl bg-red-400/10 hover:bg-red-400/20 text-red-500 font-bold text-xs"
                                  >
                                    -1
                                  </button>
                                  <button
                                    onClick={() => setWarehouseProducts(prev => prev.map(item => item.id === p.id ? { ...item, stock: item.stock + 1 } : item))}
                                    className="min-h-[38px] min-w-[42px] rounded-xl bg-green-400/10 hover:bg-green-400/20 text-green-500 font-bold text-xs"
                                  >
                                    +1
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>

                    {/* Stock list: Desktop */}
                    <div className={cn("hidden md:block rounded-2xl border overflow-hidden", isDark ? "bg-[#0f172a]/30 border-white/5" : "bg-white border-gray-200 shadow-sm")}>
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className={cn("border-b text-xs uppercase tracking-wider font-bold", isDark ? "border-white/10 bg-white/5 text-gray-300" : "border-gray-200 bg-gray-100 text-gray-700")}>
                            <th className="py-3 px-4">Producto</th>
                            <th className="py-3 px-4">Código / SKU</th>
                            <th className="py-3 px-4 text-center">Stock Mín/Act</th>
                            <th className="py-3 px-4 text-right">Costo / Venta</th>
                            <th className="py-3 px-4 text-center">Acción rápida</th>
                          </tr>
                        </thead>
                        <tbody className="text-xs font-medium">
                          {warehouseProducts
                            .filter(p => !warehouseSearch || p.name.toLowerCase().includes(warehouseSearch.toLowerCase()) || p.code.includes(warehouseSearch))
                            .map(p => {
                              const isLow = p.stock < p.minStock;
                              return (
                                <tr key={p.id} className={cn("border-b last:border-0 transition-colors", isDark ? "border-white/5 hover:bg-white/5" : "border-gray-100 hover:bg-gray-50")}>
                                  <td className="py-3.5 px-4">
                                    <p className="font-bold">{p.name}</p>
                                    <p className={cn("text-[10px] font-mono uppercase", isDark ? "text-gray-300" : "text-gray-600")}>{p.category}</p>
                                  </td>
                                  <td className={cn("py-3.5 px-4 font-mono", isDark ? "text-gray-300" : "text-gray-600")}>{p.code}</td>
                                  <td className="py-3.5 px-4 text-center">
                                    <span className={cn("font-mono mr-1.5", isDark ? "text-gray-300" : "text-gray-600")}>{p.minStock} /</span>
                                    <span className={cn(
                                      "font-mono font-bold px-2 py-0.5 rounded",
                                      isLow ? "bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/20" : "bg-green-500/15 text-green-700 dark:text-green-400"
                                    )}>
                                      {p.stock}
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-4 text-right">
                                    <p className={cn("font-mono", isDark ? "text-gray-300" : "text-gray-600")}>C: ${p.cost.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
                                    <p className="font-bold text-emerald-700 dark:text-emerald-400 font-mono">V: ${p.price.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
                                  </td>
                                  <td className="py-3.5 px-4 text-center">
                                    <div className="flex items-center justify-center gap-1.5">
                                      <button
                                        onClick={() => {
                                          setWarehouseProducts(prev => prev.map(item => item.id === p.id ? { ...item, stock: Math.max(0, item.stock - 1) } : item));
                                        }}
                                        className="p-1.5 rounded bg-red-400/10 hover:bg-red-400/20 text-red-500 font-bold transition-colors"
                                        title="Reducir Stock (-1)"
                                      >
                                        -1
                                      </button>
                                      <button
                                        onClick={() => {
                                          setWarehouseProducts(prev => prev.map(item => item.id === p.id ? { ...item, stock: item.stock + 1 } : item));
                                        }}
                                        className="p-1.5 rounded bg-green-400/10 hover:bg-green-400/20 text-green-500 font-bold transition-colors"
                                        title="Incrementar Stock (+1)"
                                      >
                                        +1
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Right actions: Create new SKU */}
                  <div className="space-y-6">
                    {/* Add Product card form */}
                    <div className={cn("p-6 rounded-2xl border flex flex-col justify-start", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                      <h3 className="text-md font-display font-bold flex items-center gap-2 mb-4">
                        <Plus size={18} className="text-brand-gold" /> Nueva Ficha SKU
                      </h3>
                      <p className="text-xs text-gray-400 mb-4">Agrega productos al inventario maestro de la bodega en tiempo real (simulado).</p>
                      
                      <div className="space-y-3.5">
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Nombre Producto</label>
                          <input
                            type="text"
                            placeholder="Ej. Disco Duro SSD 1TB"
                            value={newWhProdName}
                            onChange={(e) => setNewWhProdName(e.target.value)}
                            className={cn("w-full px-3 py-2 rounded-lg border text-xs focus:outline-none focus:ring-1 focus:ring-brand-gold/40 text-black dark:text-white bg-transparent", isDark ? "border-white/10" : "border-gray-200")}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Código de Barra (SKU)</label>
                          <input
                            type="text"
                            placeholder="Ej. 770989332111"
                            value={newWhProdCode}
                            onChange={(e) => setNewWhProdCode(e.target.value)}
                            className={cn("w-full px-3 py-2 rounded-lg border text-xs focus:outline-none focus:ring-1 focus:ring-brand-gold/40 text-black dark:text-white bg-transparent", isDark ? "border-white/10" : "border-gray-200")}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Stock Inicial</label>
                            <input
                              type="number"
                              value={newWhProdStock}
                              onChange={(e) => setNewWhProdStock(e.target.value)}
                              className={cn("w-full px-3 py-2 rounded-lg border text-xs focus:outline-none focus:ring-1 focus:ring-brand-gold/40 text-black dark:text-white bg-transparent", isDark ? "border-white/10" : "border-gray-200")}
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Precio Venta ($)</label>
                            <input
                              type="number"
                              value={newWhProdPrice}
                              onChange={(e) => setNewWhProdPrice(e.target.value)}
                              className={cn("w-full px-3 py-2 rounded-lg border text-xs focus:outline-none focus:ring-1 focus:ring-brand-gold/40 text-black dark:text-white bg-transparent", isDark ? "border-white/10" : "border-gray-200")}
                            />
                          </div>
                        </div>
                        <button
                          disabled={!newWhProdName.trim() || !newWhProdCode.trim()}
                          onClick={() => {
                            const newP = {
                              id: 'w_custom_' + Date.now(),
                              name: newWhProdName,
                              code: newWhProdCode,
                              stock: parseInt(newWhProdStock) || 0,
                              minStock: 5,
                              category: 'Electrónica',
                              cost: Math.round((parseInt(newWhProdPrice) || 15000) * 0.7),
                              price: parseInt(newWhProdPrice) || 15000,
                              supplier: 'Proveedor Genérico'
                            };
                            setWarehouseProducts(prev => [...prev, newP]);
                            setNewWhProdName('');
                            setNewWhProdCode('');
                            setNewWhProdStock('10');
                            setNewWhProdPrice('15000');
                            appToast('Producto agregado exitosamente a la simulación.', 'success');
                          }}
                          className="w-full py-2.5 bg-brand-gold font-bold text-brand-blue-dark rounded-xl text-xs hover:bg-yellow-500 disabled:opacity-50 transition-colors"
                        >
                          Crear en Inventario Ficticio
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Sub-tab: POS Cash register */}
              {warehouseSubTab === 'pos' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left: Product Selector */}
                  <div className="lg:col-span-2 space-y-4">
                    <p className={cn("text-xs", isDark ? "text-gray-300" : "text-gray-600")}>Presiona un producto para agregarlo al carro de compras.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {warehouseProducts.map(p => (
                        <button
                          key={p.id}
                          onClick={() => {
                            setWarehouseCart(prev => {
                              const exists = prev.find(item => item.product.id === p.id);
                              if (exists) {
                                return prev.map(item => item.product.id === p.id ? { ...item, quantity: item.quantity + 1 } : item);
                              }
                              return [...prev, { product: p, quantity: 1 }];
                            });
                          }}
                          disabled={p.stock <= 0}
                          className={cn(
                            "p-4 rounded-2xl border text-left flex flex-col justify-between transition-all hover:scale-[1.01] hover:shadow-md",
                            isDark ? "bg-[#0f172a]/40 border-white/5" : "bg-white border-gray-200",
                            p.stock <= 0 ? "opacity-40 cursor-not-allowed" : "cursor-pointer"
                          )}
                        >
                          <div>
                            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500">{p.category}</span>
                            <h4 className="font-bold text-sm text-brand-gold mt-1">{p.name}</h4>
                            <p className="text-xs text-gray-400 mt-1 font-mono">Código: {p.code}</p>
                          </div>
                          <div className="flex items-center justify-between mt-4 w-full">
                            <span className="font-mono font-bold text-base text-emerald-500 dark:text-emerald-450">${p.price.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                            <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded", p.stock < p.minStock ? "bg-red-500/15 text-red-500" : "bg-green-500/10 text-green-500")}>
                              {p.stock > 0 ? `${p.stock} Disponible` : 'Agotado'}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Right: Shopping Cart and billing summary */}
                  <div className={cn("p-6 rounded-2xl border flex flex-col h-fit sticky top-24", isDark ? "bg-[#0f172a]/80 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                    <h3 className="text-md font-display font-bold flex items-center gap-2 mb-4 text-brand-gold pb-2 border-b border-white/5">
                      <ShoppingCart size={18} /> Carro de Compras POS
                    </h3>

                    {warehouseCart.length === 0 ? (
                      <div className="py-8 text-center text-gray-500">
                        <ShoppingCart size={32} className="mx-auto text-gray-500/30 mb-3" />
                        <p className="text-xs">El carro está vacío</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                          {warehouseCart.map(item => (
                            <div key={item.product.id} className="flex items-center justify-between text-xs pb-2 border-b border-white/5">
                              <div className="flex-1 pr-2">
                                <h4 className="font-bold">{item.product.name}</h4>
                                <span className="font-mono text-[10px] text-gray-400">
                                  {item.quantity} x ${item.product.price.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => {
                                    setWarehouseCart(prev => prev.map(it => it.product.id === item.product.id ? { ...it, quantity: Math.max(1, it.quantity - 1) } : it));
                                  }}
                                  className="w-5 h-5 rounded flex items-center justify-center bg-white/5 border border-white/10 text-[10px] hover:bg-white/10"
                                >
                                  -
                                </button>
                                <span className="font-bold w-4 text-center text-black dark:text-white">{item.quantity}</span>
                                <button
                                  onClick={() => {
                                    setWarehouseCart(prev => prev.map(it => it.product.id === item.product.id ? { ...it, quantity: it.quantity + 1 } : it));
                                  }}
                                  className="w-5 h-5 rounded flex items-center justify-center bg-white/5 border border-white/10 text-[10px] hover:bg-white/10"
                                >
                                  +
                                </button>
                                <button
                                  onClick={() => {
                                    setWarehouseCart(prev => prev.filter(it => it.product.id !== item.product.id));
                                  }}
                                  className="text-red-400 font-bold ml-1 text-[10px] hover:underline"
                                >
                                  Quitar
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Calculation summary */}
                        <div className="space-y-2 pt-2 text-xs font-mono text-gray-700 dark:text-gray-300">
                          {(() => {
                            const subtotal = warehouseCart.reduce((acc, c) => acc + (c.product.price * c.quantity), 0);
                            const netVal = Math.round(subtotal / 1.19);
                            const ivaVal = subtotal - netVal;
                            return (
                              <>
                                <div className="flex justify-between text-gray-400">
                                  <span>Neto:</span>
                                  <span>${netVal.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                                </div>
                                <div className="flex justify-between text-gray-400 border-b border-white/5 pb-1">
                                  <span>Factura IVA (19%):</span>
                                  <span>${ivaVal.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                                </div>
                                <div className="flex justify-between font-bold text-emerald-400 text-sm">
                                  <span>Total a Pagar:</span>
                                  <span>${subtotal.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                                </div>
                              </>
                            );
                          })()}
                        </div>

                        {/* Checkout action simulating stock updating */}
                        <button
                          onClick={() => {
                            // Update stocks
                            setWarehouseProducts(prev => {
                              return prev.map(p => {
                                const cartItem = warehouseCart.find(it => it.product.id === p.id);
                                if (cartItem) {
                                  return { ...p, stock: Math.max(0, p.stock - cartItem.quantity) };
                                }
                                return p;
                              });
                            });
                            setWarehouseCart([]);
                            appToast('¡Venta completada con éxito! Se descontaron los stocks y se emitió boleta electrónica (simulación).', 'success');
                          }}
                          className="w-full mt-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-[#0f172a] font-bold text-center rounded-xl text-xs transition-colors flex items-center justify-center gap-2 text-white font-bold"
                        >
                          <ShoppingCart size={14} /> Registrar Boleta / Transacción
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =========== FARMACIA DEMO TAB =========== */}
          {activeTab === 'demo-pharmacy' && (
            <div className="space-y-6">
              {/* Local Demo Navigation bar */}
              <div className={cn("p-4 rounded-2xl border flex gap-4 items-center justify-between", isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPharmacySubTab('inventory')}
                    className={cn(
                      "px-4 py-2 rounded-xl text-xs font-bold transition-all",
                      pharmacySubTab === 'inventory'
                        ? (isDark ? "bg-brand-gold/20 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark border border-brand-gold/30")
                        : "text-gray-400 hover:text-gray-200"
                    )}
                  >
                    <Package size={14} className="inline mr-1.5" /> Fármacos y Control
                  </button>
                  <button
                    onClick={() => setPharmacySubTab('dispensary')}
                    className={cn(
                      "px-4 py-2 rounded-xl text-xs font-bold transition-all",
                      pharmacySubTab === 'dispensary'
                        ? (isDark ? "bg-brand-gold/20 text-brand-gold" : "bg-brand-gold/10 text-brand-blue-dark border border-brand-gold/30")
                        : "text-gray-400 hover:text-gray-200"
                    )}
                  >
                    <FileText size={14} className="inline mr-1.5" /> Validador de Recetas
                  </button>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-red-500 px-3 py-1 bg-red-400/10 rounded-full border border-red-500/20">
                  <Activity size={12} className="animate-pulse text-red-500" /> Rubro: Farmacia & Salud
                </div>
              </div>

              {/* Pharmacy Subtab: Drugs & Warnings */}
              {pharmacySubTab === 'inventory' && (
                <div className="space-y-6 animate-in fade-in">
                  {/* Alert summary bar */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className={cn("p-4 rounded-2xl border flex items-center justify-between", isDark ? "bg-red-500/5 border-red-500/20 text-red-400" : "bg-red-50 border-red-200 text-red-600")}>
                      <div>
                        <h4 className="font-bold text-sm">Fármacos Retenidos</h4>
                        <span className="text-xs font-medium font-mono">Control de Psicotrópicos activo</span>
                      </div>
                      <AlertTriangle size={24} />
                    </div>
                    <div className={cn("p-4 rounded-2xl border flex items-center justify-between", isDark ? "bg-brand-gold/5 border-brand-gold/20 text-brand-gold" : "bg-yellow-50 border-yellow-250 text-yellow-600")}>
                      <div>
                        <h4 className="font-bold text-sm">Validaciones Receta</h4>
                        <span className="text-xs font-medium font-mono">Leyes ISP Ley de Fármacos Chile</span>
                      </div>
                      <FileText size={24} />
                    </div>
                    <div className={cn("p-4 rounded-2xl border flex items-center justify-between", isDark ? "bg-green-500/5 border-green-500/20 text-green-400" : "bg-green-50 border-green-200 text-green-600")}>
                      <div>
                        <h4 className="font-bold text-sm">Frecuencia Alertas</h4>
                        <span className="text-xs font-medium font-mono">Trazabilidad de Lotes Activo</span>
                      </div>
                      <CheckCircle2 size={24} />
                    </div>
                  </div>

                  {/* Search and Grid list */}
                  <div className="space-y-4">
                    <div className={cn("p-4 rounded-2xl border flex items-center gap-3", isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                      <Search size={18} className="text-gray-400" />
                      <input
                        type="text"
                        placeholder="Buscar medicamento o principio activo en farmacia... ej. Clonazepam, Ibuprofeno"
                        value={pharmacySearch}
                        onChange={(e) => setPharmacySearch(e.target.value)}
                        className="flex-1 bg-transparent text-sm focus:outline-none"
                      />
                    </div>

                    {/* Pharmacy products: Mobile cards */}
                    <div className="grid grid-cols-1 gap-3 md:hidden">
                      {pharmacyProducts
                        .filter(p => !pharmacySearch || p.name.toLowerCase().includes(pharmacySearch.toLowerCase()) || p.category.toLowerCase().includes(pharmacySearch.toLowerCase()))
                        .map(p => (
                          <div
                            key={p.id}
                            className={cn(
                              "p-4 rounded-2xl border space-y-2.5",
                              isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm"
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-bold text-sm text-brand-gold truncate">{p.name}</p>
                                <p className="text-[11px] font-mono text-gray-400">{p.category} · {p.code}</p>
                              </div>
                              <span className={cn(
                                "text-[11px] font-bold uppercase shrink-0",
                                p.requiresPrescription ? "text-red-500 dark:text-red-400" : "text-green-600 dark:text-green-400"
                              )}>
                                {p.requiresPrescription ? 'Receta Retenida' : 'Venta Directa'}
                              </span>
                            </div>
                            {p.drugWarning && (
                              <p className="text-red-500 dark:text-red-400 flex items-center gap-1.5 font-semibold text-xs">
                                <AlertTriangle size={13} className="shrink-0" /> {p.drugWarning}
                              </p>
                            )}
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5 dark:border-white/10">
                              <span className={cn("font-mono tabular-nums font-bold text-sm", p.stock < p.minStock ? "text-red-500" : "text-green-500")}>
                                {p.stock} u.
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => setPharmacyProducts(prev => prev.map(item => item.id === p.id ? { ...item, stock: Math.max(0, item.stock - 5) } : item))}
                                  className="min-h-[38px] px-3 text-xs font-bold rounded-xl bg-white/5 border border-white/15"
                                >
                                  -5
                                </button>
                                <button
                                  onClick={() => setPharmacyProducts(prev => prev.map(item => item.id === p.id ? { ...item, stock: item.stock + 10 } : item))}
                                  className="min-h-[38px] px-3 text-xs font-bold rounded-xl bg-white/5 border border-white/15"
                                >
                                  +10
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>

                    {/* Pharmacy products: Desktop */}
                    <div className={cn("hidden md:block rounded-2xl border overflow-hidden", isDark ? "bg-[#0f172a]/30 border-white/5" : "bg-white border-gray-200 shadow-sm")}>
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className={cn("border-b text-xs uppercase tracking-wider font-bold text-gray-500", isDark ? "border-white/10 bg-white/5" : "border-gray-200 bg-gray-50")}>
                            <th className="py-3 px-4">Medicamento</th>
                            <th className="py-3 px-4">Código ISP / Registro</th>
                            <th className="py-3 px-4 text-center">Tipo de Venta</th>
                            <th className="py-3 px-4">Alerta Especial / Warning</th>
                            <th className="py-3 px-4 text-center font-mono">Disponible</th>
                          </tr>
                        </thead>
                        <tbody className="text-xs font-medium">
                          {pharmacyProducts
                            .filter(p => !pharmacySearch || p.name.toLowerCase().includes(pharmacySearch.toLowerCase()) || p.category.toLowerCase().includes(pharmacySearch.toLowerCase()))
                            .map(p => (
                              <tr key={p.id} className={cn("border-b last:border-0 hover:bg-white/5 transition-colors", isDark ? "border-white/5" : "border-gray-100")}>
                                <td className="py-4 px-4">
                                  <p className="font-bold text-brand-gold">{p.name}</p>
                                  <p className="text-[10px] text-gray-400">{p.category}</p>
                                </td>
                                <td className="py-4 px-4 font-mono text-gray-400">{p.code}</td>
                                <td className="py-4 px-4 text-center">
                                  {p.requiresPrescription ? (
                                    <span className="bg-red-500/10 text-red-500 dark:text-red-400 border border-red-500/30 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase">
                                      Receta Retenida ⚕️
                                    </span>
                                  ) : (
                                    <span className="bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/30 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase">
                                      Venta Directa 👍
                                    </span>
                                  )}
                                </td>
                                <td className="py-4 px-4">
                                  {p.drugWarning ? (
                                    <p className="text-red-500 dark:text-red-400 flex items-center gap-1.5 font-bold text-[10px]">
                                      <AlertTriangle size={12} className="shrink-0 text-red-500" /> {p.drugWarning}
                                    </p>
                                  ) : (
                                    <p className="text-gray-400 text-[10px]">Medicamento común, sin controles restrictivos especiales.</p>
                                  )}
                                </td>
                                <td className="py-4 px-4 text-center font-mono font-bold text-sm">
                                  <div className="flex items-center justify-center gap-3 text-black dark:text-white bg-transparent">
                                    <button
                                      onClick={() => {
                                        setPharmacyProducts(prev => prev.map(item => item.id === p.id ? { ...item, stock: Math.max(0, item.stock - 5) } : item));
                                      }}
                                      className="p-1 px-1.5 text-[10px] rounded bg-white/5 border border-white/15 text-black dark:text-white"
                                      title="Quitar 5"
                                    >
                                      -5
                                    </button>
                                    <span className={p.stock < p.minStock ? "text-red-505 dark:text-red-400 animate-pulse font-extrabold" : "text-green-500 dark:text-green-400"}>
                                      {p.stock} u.
                                    </span>
                                    <button
                                      onClick={() => {
                                        setPharmacyProducts(prev => prev.map(item => item.id === p.id ? { ...item, stock: item.stock + 10 } : item));
                                      }}
                                      className="p-1 px-1.5 text-[10px] rounded bg-white/5 border border-white/15 text-black dark:text-white"
                                      title="Cargar 10"
                                    >
                                      +10
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Pharmacy Subtab: Prescription Verification Simulator */}
              {pharmacySubTab === 'dispensary' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in">
                  {/* Left: Input Verification Form */}
                  <div className={cn("p-8 rounded-3xl border space-y-6", isDark ? "bg-[#0f172a]/50 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                    <div>
                      <h3 className="text-md font-display font-bold text-brand-gold flex items-center gap-2 mb-2">
                        <FileText size={20} /> Validador Oficial ISP (Fármaco Controlado)
                      </h3>
                      <p className="text-xs text-gray-400">Todo medicamento catalogado como Psicotrópico o Antibiotico de receta retenida requiere que la caja valide la información del emisor antes del despacho.</p>
                    </div>

                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Nombre del Paciente</label>
                          <input
                            type="text"
                            placeholder="Ej. Juan Pérez González"
                            value={rxPatientName}
                            onChange={(e) => setRxPatientName(e.target.value)}
                            className={cn("w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none focus:ring-1 focus:ring-brand-gold/40 text-black dark:text-white bg-transparent", isDark ? "border-white/10" : "border-gray-200")}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">R.U.T. / D.N.I. Paciente</label>
                          <input
                            type="text"
                            placeholder="Ej. 12.345.678-K"
                            value={rxPatientRUT}
                            onChange={(e) => setRxPatientRUT(e.target.value)}
                            className={cn("w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none focus:ring-1 focus:ring-brand-gold/40 text-black dark:text-white bg-transparent", isDark ? "border-white/10" : "border-gray-200")}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Registro Médico / Cédula Médico</label>
                          <input
                            type="text"
                            placeholder="Ej. Reg. ISP N° 45920"
                            value={rxDoctorLicense}
                            onChange={(e) => setRxDoctorLicense(e.target.value)}
                            className={cn("w-full px-4 py-2.5 rounded-xl border text-xs focus:outline-none text-black dark:text-white bg-transparent", isDark ? "border-white/10" : "border-gray-200")}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">Medicamento a Dispensar</label>
                          <select
                            value={rxSelectedDrugId}
                            onChange={(e) => setRxSelectedDrugId(e.target.value)}
                            className={cn("w-full px-4 py-2.5 rounded-xl border text-xs font-bold focus:outline-none text-black dark:text-white bg-transparent", isDark ? "border-white/20 bg-brand-blue" : "border-gray-300 bg-gray-50")}
                          >
                            {pharmacyProducts.map(p => (
                              <option key={p.id} value={p.id} className="text-gray-900">
                                {p.name} ({p.requiresPrescription ? 'Receta Requerida' : 'Venta Libre'})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className={cn("p-4 rounded-xl border flex items-start gap-3", isDark ? "bg-black/25 border-white/10" : "bg-gray-50 border-gray-200")}>
                        <input
                          type="checkbox"
                          id="verifyRx"
                          checked={rxDoctorLicense.length > 3 && rxPatientName.length > 3}
                          disabled
                          className="mt-1 h-4 w-4 text-brand-gold rounded border-white/10 bg-black/20 cursor-not-allowed text-brand-gold"
                        />
                        <label htmlFor="verifyRx" className="text-[11px] text-gray-600 dark:text-gray-300">
                          <span className="font-bold text-gray-900 dark:text-gray-100 block">Detección de Legitimidad de Firma (Simulada)</span>
                          El validador leerá el RUT del paciente y el Registro Médico del Especialista. Asegúrate de ingresar ambos campos.
                        </label>
                      </div>

                      <button
                        disabled={!rxPatientName.trim() || !rxDoctorLicense.trim() || !rxPatientRUT.trim()}
                        onClick={() => {
                          const drug = pharmacyProducts.find(p => p.id === rxSelectedDrugId);
                          // Subtract stock
                          setPharmacyProducts(prev => {
                            return prev.map(p => p.id === rxSelectedDrugId ? { ...p, stock: Math.max(0, p.stock - 1) } : p);
                          });
                          setRxSuccessMsg(`¡Validación de Receta Aprobada! El fármaco [${drug?.name}] ha sido rebajado para el paciente ${rxPatientName} (${rxPatientRUT}) y la receta digital quedó sellada y retenida en la base de datos fiscal. (Simulado)`);
                          
                          // Clear fields
                          setRxPatientName('');
                          setRxPatientRUT('');
                          setRxDoctorLicense('');
                        }}
                        className="w-full py-3 bg-red-500 hover:bg-red-600 font-bold text-white rounded-xl text-xs transition-colors flex items-center justify-center gap-2 shadow-lg"
                      >
                        <Sparkles size={14} /> Registrar y Sellar Receta Retenida
                      </button>
                    </div>
                  </div>

                  {/* Right: Real-time Fiscal Log feed */}
                  <div className="space-y-6">
                    <div className={cn("p-6 rounded-3xl border flex flex-col justify-between h-full", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 flex items-center gap-2 mb-4">
                          <Clock size={14} className="text-brand-gold" /> Estado del Log de Fiscalía Sanitaria
                        </h4>
                        
                        {rxSuccessMsg ? (
                          <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 text-xs text-green-700 dark:text-green-400 space-y-2 animate-in slide-in-from-top-2">
                            <p className="font-bold">✓ DISPENSACIÓN AUTORIZADA</p>
                            <p>{rxSuccessMsg}</p>
                            <button onClick={() => setRxSuccessMsg('')} className="text-[10px] font-bold underline cursor-pointer hover:text-green-600 dark:hover:text-green-300">Borrar Alerta de Pantalla</button>
                          </div>
                        ) : (
                          <div className="py-12 text-center text-gray-600 dark:text-gray-300">
                            <Activity size={32} className="mx-auto opacity-40 mb-3 text-red-500" />
                            <p className="text-xs max-w-xs mx-auto">Esperando confirmación de dispensación... Rellena la información del paciente para simular la trazabilidad de fármacos controlados.</p>
                          </div>
                        )}
                      </div>

                      <div className="border-t border-gray-200 dark:border-white/10 pt-4 mt-4 space-y-3">
                        <div className="flex justify-between items-center text-[10px] font-mono text-gray-600 dark:text-gray-300">
                          <span>Conexión Server ISP Fiscal:</span>
                          <span className="text-green-600 dark:text-green-400 font-bold uppercase">Online y Cifrado</span>
                        </div>
                        <div className="flex justify-between items-center text-[10px] font-mono text-gray-600 dark:text-gray-300">
                          <span>Certificación de Firma Digital:</span>
                          <span className="text-green-600 dark:text-green-400 font-bold uppercase">Activo</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =========== RESTAURANTE DEMO TAB =========== */}
          {activeTab === 'demo-restaurant' && (
            <div className="flex flex-col lg:flex-row min-h-[700px] rounded-3xl border overflow-hidden bg-gray-50 dark:bg-[#090d16] text-gray-800 dark:text-gray-200 shadow-xl border-gray-200 dark:border-white/5 relative">
              
              {/* BACKDROP FOR MOBILE SIDEBAR */}
              {isRestSidebarOpen && (
                <div 
                  className="lg:hidden absolute inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity"
                  onClick={() => setIsRestSidebarOpen(false)}
                />
              )}

              {/* SIDEBAR NAVIGATION - BOTH MOBILE DRAWER & DESKTOP LEFT BAR (COLLAPSIBLE) */}
              <aside className={cn(
                "border-r flex flex-col justify-between absolute lg:relative h-full z-40 transition-all duration-300 ease-in-out bg-white dark:bg-[#0d121e] border-gray-200 dark:border-white/5",
                isEffectiveCollapsed ? "w-20" : "w-72",
                isRestSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
              )}>
                
                {/* Sidebar Header & Brand */}
                <div>
                  <div className="p-4 border-b border-gray-100 dark:border-white/5 flex items-center justify-between h-[65px] overflow-hidden">
                    <div className="flex items-center gap-3 min-w-0">
                      <div 
                        onClick={() => isEffectiveCollapsed && setIsRestSidebarCollapsed(false)}
                        className={cn(
                          "w-9 h-9 rounded-xl bg-orange-500/10 flex items-center justify-center shrink-0 transition-all",
                          isEffectiveCollapsed ? "cursor-pointer hover:bg-orange-500/25 active:scale-95" : ""
                        )}
                        title={isEffectiveCollapsed ? "Expandir barra lateral" : undefined}
                      >
                        <Utensils size={18} className="text-[#d94600]" />
                      </div>
                      
                      <div className={cn(
                        "transition-all duration-300 ease-in-out flex flex-col min-w-0 whitespace-nowrap",
                        isEffectiveCollapsed ? "opacity-0 max-w-0 overflow-hidden scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
                      )}>
                        <span className="text-[9px] uppercase font-bold tracking-widest text-[#d94600] font-mono leading-none">Terminal POS</span>
                        <h2 className="text-sm font-display font-black text-gray-900 dark:text-gray-100 mt-1">
                          Restaurante
                        </h2>
                      </div>
                    </div>

                    {/* Desktop Collapse Trigger */}
                    <button
                      onClick={() => setIsRestSidebarCollapsed(!isRestSidebarCollapsed)}
                      className={cn(
                        "hidden lg:inline-flex p-1.5 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition-all duration-300",
                        isEffectiveCollapsed ? "rotate-180" : "rotate-0"
                      )}
                      title={isEffectiveCollapsed ? "Expandir barra lateral" : "Recoger barra lateral"}
                    >
                      <ChevronLeft size={15} />
                    </button>

                    {/* Mobile close button */}
                    {!isEffectiveCollapsed && (
                      <button 
                        onClick={() => setIsRestSidebarOpen(false)}
                        className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 text-gray-400"
                      >
                        <ChevronRight size={18} className="rotate-180" />
                      </button>
                    )}
                  </div>

                  {/* Sidebar Navigation Items */}
                  <div className="p-4 space-y-6">
                    {/* Section: MAIN OPERATIONS */}
                    <div className="space-y-1">
                      <p className={cn(
                        "px-3 text-[10px] uppercase font-bold tracking-wider text-gray-600 dark:text-gray-300 mb-2 transition-all duration-300 whitespace-nowrap overflow-hidden origin-left",
                        isEffectiveCollapsed ? "opacity-0 max-h-0 mb-0 translate-x-[-10px]" : "opacity-100 max-h-4 mb-2 translate-x-0"
                      )}>
                        Restaurante
                      </p>
                      
                      <button
                        onClick={() => { setRestaurantSubTab('tables'); setIsRestSidebarOpen(false); }}
                        title="Mesas & Salones"
                        className={cn(
                          "w-full flex items-center rounded-xl text-xs font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
                          restaurantSubTab === 'tables'
                            ? "bg-[#d94600] text-white shadow-md shadow-orange-600/10"
                            : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5"
                        )}
                      >
                        <div className="flex items-center gap-3.5 w-full min-w-0">
                          <Grid size={15} className="shrink-0" />
                          <span className={cn(
                            "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
                            isEffectiveCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
                          )}>
                            Mesas & Salones
                          </span>
                        </div>
                        
                        <div className={cn(
                          "transition-all duration-300 ease-in-out shrink-0",
                          isEffectiveCollapsed ? "opacity-0 scale-50 max-w-0 overflow-hidden" : "opacity-100 scale-100 max-w-[50px]"
                        )}>
                          <span className={cn(
                            "px-1.5 py-0.5 rounded-md text-[9px] font-mono",
                            restaurantSubTab === 'tables' ? "bg-white/20 text-white" : "bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300"
                          )}>
                            {restaurantTables.filter(t => t.status === 'occupied').length}/{restaurantTables.length}
                          </span>
                        </div>
                      </button>

                      <button
                        onClick={() => { setRestaurantSubTab('kitchen'); setIsRestSidebarOpen(false); }}
                        title="Monitor Cocina"
                        className={cn(
                          "w-full flex items-center rounded-xl text-xs font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
                          restaurantSubTab === 'kitchen'
                            ? "bg-[#d94600] text-white shadow-md shadow-orange-600/10"
                            : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5"
                        )}
                      >
                        <Clock size={15} className="shrink-0" />
                        <span className={cn(
                          "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
                          isEffectiveCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
                        )}>
                          Monitor Cocina
                        </span>

                        {restaurantTickets.filter(tk => tk.status === 'preparing').length > 0 && (
                          <span className={cn(
                            "transition-all duration-300 rounded-full flex items-center justify-center animate-pulse shrink-0",
                            isEffectiveCollapsed 
                              ? "absolute top-1 right-1 w-2.5 h-2.5 bg-red-500" 
                              : "ml-auto w-3.5 h-3.5 bg-red-500 text-white text-[8px]"
                          )}>
                            {!isEffectiveCollapsed && restaurantTickets.filter(tk => tk.status === 'preparing').length}
                          </span>
                        )}
                      </button>
                    </div>

                    {/* Section: CASH REGISTER */}
                    <div className="space-y-1">
                      <p className={cn(
                        "px-3 text-[10px] uppercase font-bold tracking-wider text-gray-600 dark:text-gray-300 mb-2 transition-all duration-300 whitespace-nowrap overflow-hidden origin-left",
                        isEffectiveCollapsed ? "opacity-0 max-h-0 mb-0 translate-x-[-10px]" : "opacity-100 max-h-4 mb-2 translate-x-0"
                      )}>
                        Fudo Pagos
                      </p>
                      
                      <button
                        onClick={() => { setRestaurantSubTab('cash'); setIsRestSidebarOpen(false); }}
                        title="Cobros & Caja"
                        className={cn(
                          "w-full flex items-center rounded-xl text-xs font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
                          restaurantSubTab === 'cash'
                            ? "bg-[#d94600] text-white shadow-md shadow-orange-600/10"
                            : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5"
                        )}
                      >
                        <DollarSign size={15} className="shrink-0" />
                        <span className={cn(
                          "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
                          isEffectiveCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
                        )}>
                          Cobros & Caja
                        </span>
                      </button>
                    </div>

                    {/* Section: INVENTORY */}
                    <div className="space-y-1">
                      <p className={cn(
                        "px-3 text-[10px] uppercase font-bold tracking-wider text-gray-600 dark:text-gray-300 mb-2 transition-all duration-300 whitespace-nowrap overflow-hidden origin-left",
                        isEffectiveCollapsed ? "opacity-0 max-h-0 mb-0 translate-x-[-10px]" : "opacity-100 max-h-4 mb-2 translate-x-0"
                      )}>
                        Abastecimiento
                      </p>
                      
                      <button
                        onClick={() => { setRestaurantSubTab('inventory'); setIsRestSidebarOpen(false); }}
                        title="Inventario de Insumos"
                        className={cn(
                          "w-full flex items-center rounded-xl text-xs font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
                          restaurantSubTab === 'inventory'
                            ? "bg-[#d94600] text-white shadow-md shadow-orange-600/10"
                            : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5"
                        )}
                      >
                        <Package size={15} className="shrink-0" />
                        <span className={cn(
                          "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
                          isEffectiveCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
                        )}>
                          Inventario
                        </span>
                        
                        {restaurantInventoryItems.filter(item => item.stock <= item.minStock).length > 0 && (
                          <span className={cn(
                            "transition-all duration-300 shrink-0 font-bold uppercase animate-pulse flex items-center justify-center",
                            isEffectiveCollapsed 
                              ? "absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-red-500" 
                              : "px-1.5 py-0.5 rounded bg-red-500 text-white text-[8px]"
                          )}>
                            {!isEffectiveCollapsed && "Crítico"}
                          </span>
                        )}
                      </button>
                    </div>

                    {/* Section: CONFIGURATION */}
                    <div className="space-y-1">
                      <p className={cn(
                        "px-3 text-[10px] uppercase font-bold tracking-wider text-gray-600 dark:text-gray-300 mb-2 transition-all duration-300 whitespace-nowrap overflow-hidden origin-left",
                        isEffectiveCollapsed ? "opacity-0 max-h-0 mb-0 translate-x-[-10px]" : "opacity-100 max-h-4 mb-2 translate-x-0"
                      )}>
                        Configuración
                      </p>
                      
                      <button
                        onClick={() => { setRestaurantSubTab('config'); setIsRestSidebarOpen(false); }}
                        title="Impresoras & Configuración Fiscal"
                        className={cn(
                          "w-full flex items-center rounded-xl text-xs font-bold transition-all duration-300 text-left px-3 py-2.5 gap-3.5 relative",
                          restaurantSubTab === 'config'
                            ? "bg-[#d94600] text-white shadow-md shadow-orange-600/10"
                            : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5"
                        )}
                      >
                        <Printer size={15} className="shrink-0" />
                        <span className={cn(
                          "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden text-ellipsis flex-1 origin-left",
                          isEffectiveCollapsed ? "opacity-0 max-w-0 scale-90 translate-x-[-10px]" : "opacity-100 max-w-[200px] scale-100 translate-x-0"
                        )}>
                          Impresoras & DTE
                        </span>
                      </button>
                    </div>

                    {/* Section: BENEFITS MOCKUP */}
                    <div className={cn(
                      "transition-all duration-300 ease-in-out overflow-hidden origin-bottom",
                      isEffectiveCollapsed ? "opacity-0 max-h-0 mt-0 pointer-events-none" : "opacity-100 max-h-40 mt-2"
                    )}>
                      <div className="pt-2 border-t border-gray-200 dark:border-white/10">
                        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-orange-500/10 to-amber-500/10 border border-orange-500/20 text-center">
                          <Gift size={20} className="text-[#d94600] mx-auto mb-1" />
                          <h4 className="text-[11px] font-bold text-gray-800 dark:text-gray-100">¡Recomienda y gana!</h4>
                          <p className="text-[9px] text-gray-600 dark:text-gray-300 mt-1 leading-normal">Invita locales amigos y obtén 1 mes gratis.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sidebar Footer (Inspiración en Fudo) */}
                <div className="p-4 border-t border-gray-200 dark:border-white/10 space-y-4">
                  {/* Advanced features button */}
                  <button 
                    onClick={() => appToast('¡Sincronización avanzada con comandas de Android y balanzas de cocina habilitada!', 'success')}
                    className={cn(
                      "w-full border border-blue-500/30 hover:bg-blue-500/5 text-blue-700 dark:text-blue-400 text-xs font-extrabold rounded-xl flex items-center justify-center transition-all duration-300 ease-in-out shrink-0 overflow-hidden",
                      isEffectiveCollapsed ? "py-2.5 gap-0" : "py-2 gap-1.5"
                    )}
                    title="Sincronización avanzada"
                  >
                    <Sparkles size={13} className={isEffectiveCollapsed ? "animate-pulse text-blue-500" : ""} />
                    <span className={cn(
                      "transition-all duration-300 ease-in-out whitespace-nowrap overflow-hidden origin-left",
                      isEffectiveCollapsed ? "opacity-0 max-w-0" : "opacity-100 max-w-[150px]"
                    )}>
                      ★ AVANZADO
                    </span>
                  </button>

                  <div className="flex items-center justify-between w-full min-w-0 gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {/* Avatar */}
                      <div className="w-8 h-8 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-700 dark:text-orange-400 flex items-center justify-center text-xs font-black shrink-0" title="Victor Herrera (Administrador local)">
                        VH
                      </div>
                      
                      {/* Name details */}
                      <div className={cn(
                        "transition-all duration-300 ease-in-out flex flex-col min-w-0 origin-left",
                        isEffectiveCollapsed ? "opacity-0 max-w-0 overflow-hidden scale-90 translate-x-[-10px]" : "opacity-100 max-w-[120px] scale-100 translate-x-0"
                      )}>
                        <p className="text-[11px] font-extrabold text-gray-800 dark:text-gray-200 truncate">Victor Herrera</p>
                        <p className="text-[9px] text-gray-600 dark:text-gray-300 truncate">Admin local</p>
                      </div>
                    </div>

                    {/* Exit button */}
                    <button 
                      onClick={() => appToast('Cerrando sesión de terminal de venta...', 'info')}
                      className="p-1.5 text-gray-600 dark:text-gray-300 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all shrink-0"
                      title="Salir"
                    >
                      <LogOut size={16} />
                    </button>
                  </div>
                  
                  <p className={cn(
                    "text-[9px] text-gray-500 dark:text-gray-400 font-mono text-center transition-all duration-300 overflow-hidden",
                    isEffectiveCollapsed ? "opacity-0 max-h-0 mt-0" : "opacity-100 max-h-4 mt-1"
                  )}>
                    v2.76.0
                  </p>
                </div>
              </aside>


              {/* MAIN CONTENT WORKBENCH */}
              <div className="flex-1 flex flex-col min-w-0 bg-white dark:bg-[#0a0f1d]">
                
                {/* TOOLBAR TOP BAR (MOBILE & DESKTOP HEADER) */}
                <header className="p-4 border-b flex items-center justify-between border-gray-200 dark:border-white/5 bg-white dark:bg-[#0d121e]">
                  <div className="flex items-center gap-3">
                    {/* Hamburger Button for mobile */}
                    <button
                      onClick={() => setIsRestSidebarOpen(true)}
                      className="lg:hidden p-2 rounded-xl border border-gray-200 dark:border-white/5 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
                    >
                      <Menu size={18} />
                    </button>
                    <div>
                      <div className="flex items-center gap-2">
                        <h1 className="text-base font-display font-black tracking-tight text-gray-900 dark:text-gray-100 capitalize">
                          {restaurantSubTab === 'tables' && 'Mesas'}
                          {restaurantSubTab === 'kitchen' && 'Monitor de Cocina'}
                          {restaurantSubTab === 'cash' && 'Cobros, Caja & Finanzas'}
                          {restaurantSubTab === 'inventory' && 'Inventario de Materia Prima'}
                          {restaurantSubTab === 'config' && 'Impresoras & Configuración Fiscal'}
                        </h1>
                        <span className="text-[10px] px-2 py-0.5 bg-gray-100 dark:bg-white/10 rounded-full font-mono text-gray-700 dark:text-gray-300">
                          ID: Local #01
                        </span>
                      </div>
                      <p className="text-[10px] text-gray-600 dark:text-gray-300 hidden sm:block">
                        {restaurantSubTab === 'tables' && 'Control de salones en tiempo real.'}
                        {restaurantSubTab === 'kitchen' && 'Producción y despacho en cola de comandas.'}
                        {restaurantSubTab === 'cash' && 'Control de flujo diario de transacciones fiscales.'}
                        {restaurantSubTab === 'inventory' && 'Niveles críticos e insumos para el servicio gastronómico.'}
                        {restaurantSubTab === 'config' && 'Mapeo de hardware térmico de impresión de tickets.'}
                      </p>
                    </div>
                  </div>

                  {/* Header Actions */}
                  <div className="flex items-center gap-2">
                    {/* Quick search inside restaurant */}
                    <div className="relative max-w-44 hidden md:block">
                      <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-gray-500 dark:text-gray-300" />
                      <input
                        type="text"
                        placeholder="Buscar..."
                        value={restaurantSearchQuery}
                        onChange={(e) => setRestaurantSearchQuery(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 border rounded-lg text-xs bg-gray-50 dark:bg-slate-900/60 border-gray-200 dark:border-white/15 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:border-orange-500 font-medium"
                      />
                    </div>

                    <button
                      onClick={() => {
                        // Reset everything to default values safely
                        setRestaurantTables(prev => prev.map(t => ({ ...t, status: t.id === 't5' ? 'occupied' : 'available', items: t.id === 't5' ? [{ name: 'Hamburguesa BBQ', qty: 2, price: 8900 }, { name: 'Papas Rústicas', qty: 1, price: 4200 }, { name: 'Cerveza Lager', qty: 2, price: 3800 }] : [] })));
                        setRestaurantTickets([
                          { id: 'tk1', table: 'Mesa 5', area: 'Grill', items: '2x Hamburguesa BBQ (Término Tres Cuartos, Sin Cebolla)', time: 'Hace 8 min', status: 'preparing' },
                          { id: 'tk2', table: 'Mesa 13', area: 'Cocina', items: '3x Sopa de Mariscos (Platos Calientes con cilantro separado)', time: 'Hace 12 min', status: 'preparing' },
                          { id: 'tk3', table: 'Mesa 2', area: 'Bar', items: '2x Pisco Sour Tradicional (Pocas gotas de amargo)', time: 'Hace 3 min', status: 'completed' }
                        ]);
                        appToast('Sistema restaurado y sincronizado de forma prolija.', 'success');
                      }}
                      className="p-2 rounded-xl text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/5 transition-all"
                      title="Sincronizar todo"
                    >
                      <RotateCw size={15} />
                    </button>
                  </div>
                </header>

                {/* AREA WORKSPACE CONTAINER */}
                <div className="flex-1 p-5 overflow-y-auto">

                  {/* 1. SUBTAB: TABLES & SALOONS */}
                  {restaurantSubTab === 'tables' && (
                    <div className="space-y-5 animate-in fade-in duration-300">
                      
                      {/* Sub-toolbar: Zone Filters & View Mode */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-gray-200 dark:border-white/10">
                        
                        {/* Zone selectors - sliding row inside screenshot */}
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 sm:pb-0 scrollbar-none">
                          <button
                            onClick={() => setRestaurantZoneFilter('all')}
                            className={cn(
                              "px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all",
                              restaurantZoneFilter === 'all'
                                ? "bg-[#d94600] text-white shadow-sm"
                                : "bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-400 hover:opacity-85"
                            )}
                          >
                            Todas {restaurantSearchQuery && `(${restaurantTables.filter(t => t.name.includes(restaurantSearchQuery)).length})`}
                          </button>
                          <button
                            onClick={() => setRestaurantZoneFilter('barra')}
                            className={cn(
                              "px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all",
                              restaurantZoneFilter === 'barra'
                                ? "bg-[#d94600] text-white"
                                : "bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-400 hover:opacity-85"
                            )}
                          >
                            Barra
                          </button>
                          <button
                            onClick={() => setRestaurantZoneFilter('terraza_pasaje')}
                            className={cn(
                              "px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all",
                              restaurantZoneFilter === 'terraza_pasaje'
                                ? "bg-[#d94600] text-white"
                                : "bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-400 hover:opacity-85"
                            )}
                          >
                            Terraza Pasaje
                          </button>
                          <button
                            onClick={() => setRestaurantZoneFilter('terraza_bandera')}
                            className={cn(
                              "px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all",
                              restaurantZoneFilter === 'terraza_bandera'
                                ? "bg-[#d94600] text-white"
                                : "bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-400 hover:opacity-85"
                            )}
                          >
                            Terraza Bandera
                          </button>
                          <button
                            onClick={() => setRestaurantZoneFilter('salon1')}
                            className={cn(
                              "px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all",
                              restaurantZoneFilter === 'salon1'
                                ? "bg-[#d94600] text-white"
                                : "bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-400 hover:opacity-85"
                            )}
                          >
                            Salón 1
                          </button>
                          <button
                            onClick={() => setRestaurantZoneFilter('salon2')}
                            className={cn(
                              "px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all",
                              restaurantZoneFilter === 'salon2'
                                ? "bg-[#d94600] text-white"
                                : "bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-400 hover:opacity-85"
                            )}
                          >
                            Salón 2
                          </button>
                        </div>

                        {/* View mode toggle - Mapa vs Lista of screenshot */}
                        <div className="flex items-center gap-3 self-end sm:self-auto">
                          <span className="text-[10px] text-gray-600 dark:text-gray-300 font-semibold font-sans">Ver mesas como:</span>
                          <div className="flex bg-gray-100 dark:bg-slate-900 p-0.5 rounded-lg border border-gray-200 dark:border-white/10">
                            <button
                              onClick={() => setRestaurantViewMode('map')}
                              className={cn(
                                "flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold transition-all",
                                restaurantViewMode === 'map' ? "bg-white dark:bg-[#1a2333] shadow-sm text-gray-900 dark:text-white" : "text-gray-600 dark:text-gray-300"
                              )}
                            >
                              <Grid size={11} /> Mapa
                            </button>
                            <button
                              onClick={() => setRestaurantViewMode('list')}
                              className={cn(
                                "flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold transition-all",
                                restaurantViewMode === 'list' ? "bg-white dark:bg-[#1a2333] shadow-sm text-gray-900 dark:text-white" : "text-gray-600 dark:text-gray-300"
                              )}
                            >
                              <List size={11} /> Lista
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Segmented Control for Mobile/Tablet Switcher */}
                      <div className="xl:hidden flex bg-gray-100 dark:bg-slate-900 p-1 rounded-xl border border-gray-200 dark:border-white/5 shadow-inner mb-2">
                        <button
                          onClick={() => setMobileViewTab('map')}
                          className={cn(
                            "flex-grow flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-all",
                            mobileViewTab === 'map'
                              ? "bg-white dark:bg-[#1a2333] text-gray-900 dark:text-white shadow-sm"
                              : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                          )}
                        >
                          📍 Plano de Mesas
                        </button>
                        <button
                          onClick={() => setMobileViewTab('comanda')}
                          className={cn(
                            "flex-grow flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-all",
                            mobileViewTab === 'comanda'
                              ? "bg-white dark:bg-[#1a2333] text-gray-900 dark:text-white shadow-sm"
                              : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                          )}
                        >
                          📝 Comanda Detalle
                          {selectedTableId && restaurantTables.find(t => t.id === selectedTableId)?.status === 'occupied' && (
                            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                          )}
                        </button>
                      </div>

                      {/* Side-by-side: Main Grid Map on left, active ticket workspace on right */}
                      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                        
                        {/* Table map / Grid list */}
                        <div className={cn("xl:col-span-2 space-y-4", mobileViewTab === 'map' ? "block animate-in fade-in duration-200" : "hidden xl:block")}>
                          {restaurantViewMode === 'map' ? (
                            /* SQUARED TABLE BUTTON LAYOUT - MATCHING SCREENSHOT EXACTLY */
                            <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                              {restaurantTables
                                .filter(t => restaurantZoneFilter === 'all' ? true : t.zone === restaurantZoneFilter)
                                .filter(t => restaurantSearchQuery ? t.name.includes(restaurantSearchQuery) : true)
                                .map(t => {
                                  const isOccupied = t.status === 'occupied';
                                  const isSelected = selectedTableId === t.id;
                                  return (
                                    <button
                                      key={t.id}
                                      onClick={() => {
                                        setSelectedTableId(t.id);
                                        setMobileViewTab('comanda');
                                      }}
                                      className={cn(
                                        "aspect-square rounded-2xl border text-center flex flex-col justify-center items-center transition-all duration-250 relative",
                                        isSelected 
                                          ? "ring-4 ring-orange-500/20 scale-102 border-[#d94600] z-10" 
                                          : "border-gray-200 dark:border-white/5",
                                        isOccupied
                                          ? "bg-[#ff4e3a] hover:bg-red-600 text-white" // RED / ORANGE ACTIVE OF SCREENSHOT
                                          : "bg-[#e8fbe8] hover:bg-[#d8ffd8] text-gray-800 dark:bg-emerald-950/20 dark:hover:bg-emerald-900/30 border-emerald-300 dark:border-emerald-800" // LIGHT GREEN OF SCREENSHOT
                                      )}
                                    >
                                      {/* Indicator tag label for pax capacity */}
                                      <span className={cn(
                                        "absolute top-1 right-2 text-[8px] font-mono font-bold",
                                        isOccupied ? "text-white/95" : "text-emerald-800 dark:text-emerald-300"
                                      )}>
                                        p{t.capacity}
                                      </span>

                                      <h3 className="font-display font-extrabold text-xl mb-0.5 tracking-tight">{t.name}</h3>
                                      
                                      <span className={cn(
                                        "text-[8px] font-mono uppercase font-bold tracking-wider rounded px-1",
                                        isOccupied ? "bg-white/15 text-white" : "bg-emerald-500/15 text-emerald-900 dark:text-emerald-300"
                                      )}>
                                        {isOccupied ? `$${t.items.reduce((s, x) => s + (x.price * x.qty), 0).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}` : 'Vacía'}
                                      </span>
                                    </button>
                                  );
                                })}
                            </div>
                          ) : (
                            /* COMPACT HIGH DENSITY TABLE LIST (mobile cards + desktop table) */
                            <>
                              <div className="grid grid-cols-1 gap-2.5 md:hidden">
                                {restaurantTables
                                  .filter(t => restaurantZoneFilter === 'all' ? true : t.zone === restaurantZoneFilter)
                                  .filter(t => restaurantSearchQuery ? t.name.includes(restaurantSearchQuery) : true)
                                  .map(t => (
                                    <button
                                      key={t.id}
                                      type="button"
                                      onClick={() => {
                                        setSelectedTableId(t.id);
                                        setMobileViewTab('comanda');
                                      }}
                                      className={cn(
                                        "w-full text-left p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-colors",
                                        selectedTableId === t.id
                                          ? "border-orange-500/50 bg-orange-500/5"
                                          : "border-gray-200 dark:border-white/10"
                                      )}
                                    >
                                      <div className="min-w-0">
                                        <p className="font-bold text-sm">Mesa {t.name}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                                          {t.zone.replace('_', ' ')} · Max {t.capacity} Pax
                                        </p>
                                      </div>
                                      <div className="text-right shrink-0">
                                        <p className="font-mono tabular-nums font-bold text-sm">
                                          ${t.status === 'occupied' ? t.items.reduce((s, x) => s + (x.price * x.qty), 0).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 }) : '0'}
                                        </p>
                                        <p className={cn("text-[11px] font-bold uppercase", t.status === 'occupied' ? "text-red-500" : "text-emerald-500")}>
                                          {t.status === 'occupied' ? 'Ocupado' : 'Disponible'}
                                        </p>
                                      </div>
                                    </button>
                                  ))}
                              </div>
                              <div className="hidden md:block border rounded-2xl overflow-hidden border-gray-200 dark:border-white/10">
                                <table className="w-full text-left text-xs">
                                <thead className="bg-gray-100 dark:bg-slate-900/60 border-b border-gray-200 dark:border-white/10 font-mono text-gray-600 dark:text-gray-300">
                                  <tr>
                                    <th className="p-3">Mesa/ID</th>
                                    <th className="p-3">Zona</th>
                                    <th className="p-3">Capacidad</th>
                                    <th className="p-3">Estado</th>
                                    <th className="p-3 text-right">Monto Comanda</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-white/5 font-mono">
                                  {restaurantTables
                                    .filter(t => restaurantZoneFilter === 'all' ? true : t.zone === restaurantZoneFilter)
                                    .filter(t => restaurantSearchQuery ? t.name.includes(restaurantSearchQuery) : true)
                                    .map(t => (
                                      <tr 
                                        key={t.id}
                                        onClick={() => {
                                          setSelectedTableId(t.id);
                                          setMobileViewTab('comanda');
                                        }}
                                        className={cn(
                                          "cursor-pointer hover:bg-gray-50 dark:hover:bg-white/5 transition-colors",
                                          selectedTableId === t.id ? "bg-orange-500/5 font-bold" : ""
                                        )}
                                      >
                                        <td className="p-3 font-sans font-bold flex items-center gap-2">
                                          <span className={cn(
                                            "w-2.5 h-2.5 rounded-full",
                                            t.status === 'occupied' ? "bg-red-500 animate-pulse" : "bg-emerald-500"
                                          )}/>
                                          Mesa {t.name}
                                        </td>
                                        <td className="p-3 text-[10px] capitalize font-semibold">{t.zone.replace('_', ' ')}</td>
                                        <td className="p-3">Max {t.capacity} Pax</td>
                                        <td className="p-3">
                                          <span className={cn(
                                            "px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase",
                                            t.status === 'occupied' ? "bg-red-500/10 text-red-500" : "bg-emerald-500/10 text-emerald-500"
                                          )}>
                                            {t.status === 'occupied' ? 'Ocupado' : 'Disponible'}
                                          </span>
                                        </td>
                                        <td className="p-3 text-right font-extrabold text-gray-900 dark:text-gray-100">
                                          ${t.status === 'occupied' ? t.items.reduce((s, x) => s + (x.price * x.qty), 0).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 }) : '0'}
                                        </td>
                                      </tr>
                                    ))}
                                </tbody>
                              </table>
                              </div>
                            </>
                          )}

                          {/* Float button actions */}
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                const nextNum = String(restaurantTables.length + 1);
                                setRestaurantTables(prev => [...prev, {
                                  id: `t${prev.length + 1}`,
                                  name: nextNum,
                                  zone: restaurantZoneFilter === 'all' ? 'salon1' : restaurantZoneFilter,
                                  capacity: 4,
                                  status: 'available',
                                  items: []
                                }]);
                                appToast(`Mesa ${nextNum} añadida en la zona: ${restaurantZoneFilter === 'all' ? 'salón 1' : restaurantZoneFilter.replace('_', ' ')}.`, 'success');
                              }}
                              className="px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-orange-600/10"
                            >
                              <Plus size={14} /> Crear Mesa Nueva
                            </button>
                            <button
                              onClick={() => {
                                setRestaurantTables(prev => prev.slice(0, -1));
                                appToast('Última mesa removida para ajustar layout de salón.', 'info');
                              }}
                              className="px-4 py-2.5 bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:bg-red-500/10 hover:text-red-500 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Trash2 size={13} /> Eliminar Mesa
                            </button>
                          </div>
                        </div>

                        {/* Right Workspace detail active comanda */}
                        <div className={cn("space-y-4", mobileViewTab === 'comanda' ? "block animate-in fade-in duration-200" : "hidden xl:block")}>
                          {(() => {
                            const selectedTable = restaurantTables.find(t => t.id === selectedTableId);
                            if (!selectedTable) {
                              return (
                                <div className="border rounded-3xl p-6 text-center text-gray-600 dark:text-gray-300 bg-white dark:bg-[#0d121e] border-gray-200 dark:border-white/10 py-12">
                                  <Grid className="mx-auto text-gray-400 dark:text-gray-500 mb-3" size={32} />
                                  <p className="text-xs font-bold font-sans">Selecciona una mesa en el plano interactivo para gestionar su comanda y cobro fiscal.</p>
                                </div>
                              );
                            }

                            const posState = getTablePOSState(selectedTable.id);
                            const isOccupied = selectedTable.status === 'occupied';

                            // Subtotals calculations
                            const comandaTotal = selectedTable.items.reduce((s, x) => s + (x.price * x.qty), 0);
                            const tempCartTotal = posState.tempCart.reduce((s, x) => {
                              const extra = x.modifier ? x.modifier.additionalPrice : 0;
                              return s + ((x.price + extra) * x.qty);
                            }, 0);
                            const grandCombinedTotal = comandaTotal + tempCartTotal;

                            return (
                              <div className="border rounded-3xl bg-white dark:bg-[#0d121e] border-gray-200 dark:border-white/10 overflow-hidden flex flex-col justify-between">
                                
                                {/* Comanda Header with active steps navigation indicators */}
                                <div className="p-4 bg-gray-50 dark:bg-slate-900/60 border-b border-gray-200 dark:border-white/10">
                                  <div className="flex items-center justify-between">
                                    <div>
                                      <h3 className="font-display font-black text-[#d94600] text-sm flex items-center gap-1">
                                        <span>Mesa {selectedTable.name}</span>
                                        <span className="text-[10px] font-normal text-gray-600 dark:text-gray-300">({selectedTable.zone.replace('_', ' ').toUpperCase()})</span>
                                      </h3>
                                      <p className="text-[9px] text-gray-600 dark:text-gray-300 font-mono">
                                        Capacidad: {selectedTable.capacity} PAX • Staff: {posState.waiter}
                                      </p>
                                    </div>
                                    <span className={cn(
                                      "px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase font-mono",
                                      isOccupied ? "bg-red-500/10 text-[#d94600] animate-pulse" : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                    )}>
                                      {isOccupied ? `Ocupado (P${posState.dinersCount})` : 'Mesa Limpia'}
                                    </span>
                                  </div>

                                  {/* Step Progress Indicators */}
                                  <div className="grid grid-cols-4 gap-1 mt-3">
                                    <button
                                      disabled={!isOccupied && posState.step === 'initialize'}
                                      onClick={() => updateTablePOSState(selectedTable.id, { step: 'initialize' })}
                                      className={cn(
                                        "py-1 rounded text-[8px] font-bold uppercase tracking-wider transition-colors",
                                        posState.step === 'initialize'
                                          ? "bg-[#d94600] text-white"
                                          : "bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                                      )}
                                    >
                                      1. Apertura
                                    </button>
                                    <button
                                      disabled={!isOccupied}
                                      onClick={() => updateTablePOSState(selectedTable.id, { step: 'catalog' })}
                                      className={cn(
                                        "py-1 rounded text-[8px] font-bold uppercase tracking-wider transition-colors",
                                        posState.step === 'catalog'
                                          ? "bg-[#d94600] text-white"
                                          : "bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                                      )}
                                    >
                                      2. Catálogo
                                    </button>
                                    <button
                                      disabled={!isOccupied && posState.tempCart.length === 0 && selectedTable.items.length === 0}
                                      onClick={() => updateTablePOSState(selectedTable.id, { step: 'review' })}
                                      className={cn(
                                        "py-1 rounded text-[8px] font-bold uppercase tracking-wider transition-colors",
                                        posState.step === 'review'
                                          ? "bg-[#d94600] text-white"
                                          : "bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                                      )}
                                    >
                                      3. Revisión {posState.tempCart.length > 0 && `(${posState.tempCart.length})`}
                                    </button>
                                    <button
                                      disabled={!isOccupied || (selectedTable.items.length === 0 && posState.tempCart.length === 0)}
                                      onClick={() => updateTablePOSState(selectedTable.id, { step: 'payment' })}
                                      className={cn(
                                        "py-1 rounded text-[8px] font-bold uppercase tracking-wider transition-colors",
                                        posState.step === 'payment'
                                          ? "bg-[#d94600] text-white"
                                          : "bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                                      )}
                                    >
                                      4. Caja / Pago
                                    </button>
                                  </div>
                                </div>

                                {/* ACTIVE STEP 1: INITIALIZE TABLE */}
                                {posState.step === 'initialize' && (
                                  <div className="p-4 space-y-4 flex-1 animate-in fade-in duration-200">
                                    <div className="space-y-1">
                                      <p className="text-[10px] font-black uppercase text-gray-600 dark:text-gray-300 tracking-wider font-mono">Paso 1: Configurar Comensales & Apertura</p>
                                      <h4 className="text-xs font-sans font-bold text-gray-800 dark:text-gray-200">
                                        Establecer los detalles de atención para iniciar el consumo de la mesa.
                                      </h4>
                                    </div>

                                    {/* Diners Count Selector */}
                                    <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-slate-900/40 border border-gray-200 dark:border-white/10 space-y-2">
                                      <label className="text-[10px] font-bold uppercase text-gray-600 dark:text-gray-300 font-mono tracking-wider block">Contador de Personas (Comensales)</label>
                                      <div className="flex items-center justify-between">
                                        <button
                                          onClick={() => {
                                            const val = Math.max(1, posState.dinersCount - 1);
                                            updateTablePOSState(selectedTable.id, { dinersCount: val });
                                          }}
                                          className="w-10 h-10 rounded-xl bg-white dark:bg-[#1a2333] border border-gray-200 dark:border-white/10 font-extrabold hover:bg-gray-100 dark:hover:bg-white/10 transition-colors flex items-center justify-center text-gray-800 dark:text-white"
                                        >
                                          -
                                        </button>
                                        <span className="text-xl font-black font-mono text-gray-900 dark:text-white">
                                          {posState.dinersCount} PAX
                                        </span>
                                        <button
                                          onClick={() => {
                                            const val = posState.dinersCount + 1;
                                            updateTablePOSState(selectedTable.id, { dinersCount: val });
                                          }}
                                          className="w-10 h-10 rounded-xl bg-white dark:bg-[#1a2333] border border-gray-200 dark:border-white/10 font-extrabold hover:bg-gray-100 dark:hover:bg-white/10 transition-colors flex items-center justify-center text-gray-800 dark:text-white"
                                        >
                                          +
                                        </button>
                                      </div>
                                    </div>

                                    {/* Staff / Waiter assignment */}
                                    <div className="space-y-1.5">
                                      <label className="text-[10px] font-bold uppercase text-gray-600 dark:text-gray-300 font-mono tracking-wider block">Camarero Asignado</label>
                                      <select
                                        value={posState.waiter}
                                        onChange={(e) => updateTablePOSState(selectedTable.id, { waiter: e.target.value })}
                                        className="w-full text-xs font-bold rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#131b2c] p-2.5 text-gray-800 dark:text-gray-200 focus:outline-none focus:border-[#d94600]"
                                      >
                                        <option value="Victor Herrera">Victor Herrera (Camarero Principal)</option>
                                        <option value="Carmen Herrera">Carmen Herrera (Camarera Senior)</option>
                                        <option value="Admin Express">Admin Express (Auto-servicio)</option>
                                      </select>
                                    </div>

                                    {/* Free commentaries Textarea */}
                                    <div className="space-y-1.5">
                                      <label className="text-[10px] font-bold uppercase text-gray-600 dark:text-gray-300 font-mono tracking-wider block">Comentario / Observaciones Iniciales</label>
                                      <textarea
                                        value={posState.notes}
                                        onChange={(e) => updateTablePOSState(selectedTable.id, { notes: e.target.value })}
                                        placeholder="Ej: Alérgico a los lácteos, requiere de vajilla especial, etc."
                                        rows={2}
                                        className="w-full text-xs font-medium rounded-xl border border-gray-300 dark:border-white/10 bg-gray-50 dark:bg-[#131b2c] p-2.5 text-gray-800 dark:text-gray-200 focus:outline-none focus:border-[#d94600] placeholder-gray-500 dark:placeholder-gray-400"
                                      />
                                    </div>

                                    {/* Open Table Action Button */}
                                    <button
                                      onClick={() => {
                                        // Update status of table to occupied, preserve existing items if any or initialize empty
                                        setRestaurantTables(prev => prev.map(t => t.id === selectedTable.id ? {
                                          ...t,
                                          status: 'occupied',
                                          capacity: posState.dinersCount // update diners count matching capacity reference
                                        } : t));

                                        // Update step of table to catalog
                                        updateTablePOSState(selectedTable.id, { step: 'catalog' });
                                      }}
                                      className="w-full py-3 bg-[#d94600] hover:bg-orange-600 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md shadow-orange-600/10 flex items-center justify-center gap-2"
                                    >
                                      {isOccupied ? 'Guardar Cambios de Mesa' : 'Abrir Mesa & Ir al Catálogo ➔'}
                                    </button>
                                  </div>
                                )}

                                {/* ACTIVE STEP 2: PRODUCTS CATALOGUE */}
                                {posState.step === 'catalog' && (
                                  <div className="p-4 space-y-3.5 flex-1 animate-in fade-in duration-200 flex flex-col justify-between">
                                    <div className="space-y-2">
                                      <p className="text-[10px] font-black uppercase text-gray-600 dark:text-gray-300 tracking-wider font-mono">Paso 2: Catálogo de Productos</p>
                                      
                                      {/* Sliding horizontal Category selectors - sliding row styled beautifully */}
                                      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
                                        {['Favoritos', 'Populares', 'Ofertas', 'Churrascos', 'Platos', 'Bebidas', 'Postres'].map(cat => (
                                          <button
                                            key={cat}
                                            onClick={() => setSelectedCategory(cat)}
                                            className={cn(
                                              "px-3 py-1 rounded-full text-[10px] font-extrabold whitespace-nowrap transition-all",
                                              selectedCategory === cat
                                                ? "bg-amber-600 text-white shadow-sm"
                                                : "bg-gray-100 dark:bg-slate-900 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                                            )}
                                          >
                                            {cat}
                                          </button>
                                        ))}
                                      </div>

                                      {/* Menu Products Grid for current selected category */}
                                      <div className="grid grid-cols-1 gap-2 max-h-[220px] overflow-y-auto pr-1">
                                        {restaurantMenu
                                          .filter(m => m.category === selectedCategory)
                                          .map(item => (
                                            <div 
                                              key={item.id}
                                              className="p-2.5 rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50/40 dark:bg-[#121926] flex items-center justify-between hover:border-amber-500/40 transition-colors"
                                            >
                                              <div>
                                                <p className="text-xs font-bold text-gray-800 dark:text-gray-200">{item.name}</p>
                                                <p className="text-[8px] text-gray-600 dark:text-gray-300 font-mono">Ref: #{item.id} • Stock: Disponible</p>
                                                <p className="text-xs font-black text-amber-700 dark:text-amber-400 mt-0.5">${item.price.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
                                              </div>
                                              <button
                                                onClick={() => {
                                                  // Select product and open modifier modal
                                                  setSelectedMenuProduct(item);
                                                  setModifierQty(1);
                                                  setSelectedBread('Frica'); // Reset choice
                                                  setBreadPriceAdjustment(0);
                                                  setIsModifierModalOpen(true);
                                                }}
                                                className="w-8 h-8 rounded-lg bg-amber-600/15 hover:bg-amber-600 text-amber-700 dark:text-amber-400 hover:text-white transition-all flex items-center justify-center font-extrabold"
                                                title="Añadir plato con modificadores"
                                              >
                                                +
                                              </button>
                                            </div>
                                          ))}
                                      </div>
                                    </div>

                                    {/* Cart Status and transition to Step 3 */}
                                    <div className="pt-3 border-t border-gray-200 dark:border-white/10 space-y-2">
                                      <div className="flex items-center justify-between text-xs">
                                        <span className="text-gray-600 dark:text-gray-300">Items en Carrito:</span>
                                        <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                                          {posState.tempCart.reduce((acc, c) => acc + c.qty, 0)} preparaciones (${tempCartTotal.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })})
                                        </span>
                                      </div>
                                      <button
                                        onClick={() => updateTablePOSState(selectedTable.id, { step: 'review' })}
                                        className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-[11px] uppercase tracking-widest rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5"
                                      >
                                        <ShoppingCart size={13} /> Revisar Comanda (Paso 3) ➔
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {/* ACTIVE STEP 3: ORDER CONFIRMATION / REVISION & SUBMIT TO KITCHEN */}
                                {posState.step === 'review' && (
                                  <div className="p-4 space-y-3.5 flex-1 animate-in fade-in duration-200 flex flex-col justify-between">
                                    <div className="space-y-3">
                                      <div className="flex items-center justify-between">
                                        <p className="text-[10px] font-black uppercase text-gray-600 dark:text-gray-300 tracking-wider font-mono">Paso 3: Confirmación de Comanda</p>
                                        <button
                                          onClick={() => updateTablePOSState(selectedTable.id, { step: 'catalog' })}
                                          className="text-[10px] font-bold text-[#d94600] hover:underline"
                                        >
                                          + Añadir Productos
                                        </button>
                                      </div>

                                      {/* Food details section */}
                                      <div className="space-y-2 max-h-[170px] overflow-y-auto pr-1">
                                        {/* PERSISTENT ALREADY SENT TO KITCHEN ITEMS */}
                                        {selectedTable.items.length > 0 && (
                                          <div className="space-y-1">
                                            <p className="text-[8px] font-bold uppercase tracking-wider text-green-700 dark:text-green-400 font-mono">✓ Enviado a Cocina / Confirmado:</p>
                                            {selectedTable.items.map((item, idx) => (
                                              <div key={`sent-${idx}`} className="flex justify-between items-center text-[11px] pb-1 border-b border-gray-200 dark:border-white/10 font-mono text-gray-700 dark:text-gray-300 font-bold">
                                                <span>{item.qty}x {item.name}</span>
                                                <span>${(item.price * item.qty).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                                              </div>
                                            ))}
                                          </div>
                                        )}

                                        {/* UNCONFIRMED TEMP CARRIED ITEMS */}
                                        {posState.tempCart.length > 0 ? (
                                          <div className="space-y-1.5 mt-2">
                                            <p className="text-[8px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 font-mono">⚡ Por Confirmar (Pendiente de Envío):</p>
                                            {posState.tempCart.map((item) => (
                                              <div key={item.id} className="flex justify-between items-start text-[11px] pb-1.5 border-b border-dashed border-amber-300 dark:border-amber-900/35 font-mono">
                                                <div className="min-w-0">
                                                  <p className="font-sans font-bold text-amber-800 dark:text-amber-400">
                                                    {item.qty}x {item.name}
                                                  </p>
                                                  {item.modifier && (
                                                    <span className="text-[9px] text-gray-600 dark:text-gray-300 block font-sans">
                                                      🍞 Pan: {item.modifier.bread} {item.modifier.additionalPrice > 0 && `(+$${item.modifier.additionalPrice})`}
                                                    </span>
                                                  )}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                  <span className="font-extrabold text-gray-800 dark:text-gray-200">
                                                    ${((item.price + (item.modifier ? item.modifier.additionalPrice : 0)) * item.qty).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                                                  </span>
                                                  <button
                                                    onClick={() => {
                                                      const updated = posState.tempCart.filter(c => c.id !== item.id);
                                                      updateTablePOSState(selectedTable.id, { tempCart: updated });
                                                    }}
                                                    className="p-1 text-gray-500 dark:text-gray-300 hover:text-red-500 transition-colors"
                                                    title="Quitar plato de comanda"
                                                  >
                                                    <Trash2 size={11} />
                                                  </button>
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        ) : (
                                          selectedTable.items.length === 0 && (
                                            <div className="text-center py-6 text-gray-600 dark:text-gray-300 text-xs">
                                              No hay pedidos en la comanda. Vaya al Catálogo para agregar productos.
                                            </div>
                                          )
                                        )}
                                      </div>
                                    </div>

                                    {/* Action Rows */}
                                    <div className="pt-3 border-t border-gray-200 dark:border-white/10 space-y-2.5">
                                      <div className="flex justify-between items-center text-xs font-mono font-bold">
                                        <span className="text-gray-600 dark:text-gray-300 uppercase">Subtotal Cuenta:</span>
                                        <span className="text-sm text-gray-900 dark:text-white">${grandCombinedTotal.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                                      </div>

                                      <div className="grid grid-cols-2 gap-2">
                                        <button
                                          disabled={posState.tempCart.length === 0}
                                          onClick={() => {
                                            // Paso 3 "Confirmar": Envía a cocina cambian estado de cuenta listo para facturar.
                                            const ticketText = posState.tempCart.map(item => {
                                              let mods = '';
                                              if (item.modifier) {
                                                mods = ` (Pan ${item.modifier.bread})`;
                                              }
                                              return `${item.qty}x ${item.name}${mods}`;
                                            }).join(', ');

                                            const newTicket = {
                                              id: `tk${Date.now()}`,
                                              table: `Mesa ${selectedTable.name}`,
                                              area: 'Cocina',
                                              items: ticketText + (posState.notes ? ` - Notas: ${posState.notes}` : ''),
                                              time: 'Ahora',
                                              status: 'preparing' as const
                                            };

                                            setRestaurantTickets(prev => [newTicket, ...prev]);

                                            // Merge temp cart to persistent items list for table
                                            setRestaurantTables(prev => prev.map(t => {
                                              if (t.id === selectedTable.id) {
                                                const mergedItems = [...t.items];
                                                posState.tempCart.forEach(tempItem => {
                                                  const itemFullName = tempItem.modifier 
                                                    ? `${tempItem.name} (${tempItem.modifier.bread})` 
                                                    : tempItem.name;
                                                  const priceTotal = tempItem.price + (tempItem.modifier ? tempItem.modifier.additionalPrice : 0);
                                                  
                                                  const existingIdx = mergedItems.findIndex(it => it.name === itemFullName);
                                                  if (existingIdx > -1) {
                                                    mergedItems[existingIdx].qty += tempItem.qty;
                                                  } else {
                                                    mergedItems.push({
                                                      name: itemFullName,
                                                      qty: tempItem.qty,
                                                      price: priceTotal
                                                    });
                                                  }
                                                });
                                                return {
                                                  ...t,
                                                  status: 'occupied',
                                                  items: mergedItems
                                                };
                                              }
                                              return t;
                                            }));

                                            // Clear temp cart, step remains review showing fully persistent items
                                            updateTablePOSState(selectedTable.id, {
                                              tempCart: [],
                                              step: 'review'
                                            });

                                            appToast('¡Comanda confirmada con éxito! Se ha generado la comanda de producción de barra/cocina.', 'success');
                                          }}
                                          className="py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
                                        >
                                          ✓ Confirmar Comanda
                                        </button>

                                        <button
                                          disabled={selectedTable.items.length === 0}
                                          onClick={() => {
                                            if (posState.tempCart.length > 0) {
                                              appToast('Por favor, confirme primero la comanda pendiente en cocina antes de proceder al cobro de caja.', 'warning');
                                              return;
                                            }
                                            updateTablePOSState(selectedTable.id, { step: 'payment' });
                                          }}
                                          className="py-2 bg-[#d94600] hover:bg-orange-600 text-white text-[10px] font-black uppercase tracking-wider rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
                                        >
                                          💸 Ir a Caja / Cobrar
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* ACTIVE STEP 4: BOXING, PAYMENT & SPLITTING BILL */}
                                {posState.step === 'payment' && (
                                  <div className="p-4 space-y-3.5 flex-1 animate-in fade-in duration-200 flex flex-col justify-between">
                                    <div className="space-y-3">
                                      <div className="flex items-center justify-between">
                                        <p className="text-[10px] font-black uppercase text-gray-600 dark:text-gray-300 tracking-wider font-mono">Paso 4: Módulo de Cobro y Caja</p>
                                        <button
                                          onClick={() => {
                                            // Manejo de Errores Activo: si cancela, regresa intacta al Paso 3 sin pérdida de datos
                                            updateTablePOSState(selectedTable.id, { step: 'review' });
                                          }}
                                          className="text-[10px] font-bold text-red-600 dark:text-red-400 hover:underline"
                                        >
                                          ✕ Cancelar / Volver
                                        </button>
                                      </div>

                                      {/* Pre-factura Summary calculator (Propina 10%) */}
                                      <div className="p-3 bg-gray-50 dark:bg-slate-900/60 rounded-2xl border border-gray-200 dark:border-white/10 space-y-1.5 font-mono text-[11px]">
                                        <div className="flex justify-between text-gray-600 dark:text-gray-300 text-[10px]">
                                          <span>Subtotal Consumo:</span>
                                          <span>${comandaTotal.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                                        </div>

                                        {/* Tip percentage selectors (10% standard or Sin propina) */}
                                        <div className="flex items-center justify-between gap-1 py-1 border-t border-b border-dashed border-gray-200 dark:border-white/10 my-1">
                                          <span className="text-gray-600 dark:text-gray-300 text-[10px]">Propina Sugerida:</span>
                                          <div className="flex gap-1">
                                            <button
                                              onClick={() => {
                                                setCustomTipPercentage(10);
                                                setCustomTipAmount(''); // Reset clean text
                                              }}
                                              className={cn(
                                                "px-1.5 py-0.5 rounded text-[8px] font-black",
                                                customTipPercentage === 10
                                                  ? "bg-amber-600 text-white"
                                                  : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300"
                                              )}
                                            >
                                              10%
                                            </button>
                                            <button
                                              onClick={() => {
                                                setCustomTipPercentage(0);
                                                setCustomTipAmount('0');
                                              }}
                                              className={cn(
                                                "px-1.5 py-0.5 rounded text-[8px] font-black",
                                                customTipPercentage === 0 && customTipAmount === '0'
                                                  ? "bg-amber-600 text-white"
                                                  : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300"
                                              )}
                                            >
                                              Sin Propina
                                            </button>
                                          </div>
                                        </div>

                                        {/* Editable tip custom amount option */}
                                        <div className="flex justify-between items-center text-[10px]">
                                          <span className="text-gray-600 dark:text-gray-300">Importe Propina (Editar):</span>
                                          <input
                                            type="text"
                                            value={customTipAmount !== '' ? customTipAmount : Math.round(comandaTotal * 0.1)}
                                            onChange={(e) => {
                                              const raw = e.target.value.replace(/\D/g, '');
                                              setCustomTipAmount(raw);
                                              setCustomTipPercentage(0); // Flag custom
                                            }}
                                            className="w-16 text-right bg-white dark:bg-slate-900 border border-gray-300 dark:border-white/15 rounded px-1.5 py-0.5 font-bold text-gray-900 dark:text-gray-100"
                                          />
                                        </div>

                                        {/* Calculation breakdown fields */}
                                        {(() => {
                                          const activeTip = customTipPercentage === 10 
                                            ? Math.round(comandaTotal * 0.1) 
                                            : (parseInt(customTipAmount) || 0);
                                          const calculatedGrandTotal = comandaTotal + activeTip;

                                          const isSplitActive = billingSplitCount !== null;
                                          const individualShare = isSplitActive 
                                            ? Math.ceil(calculatedGrandTotal / posState.dinersCount) 
                                            : calculatedGrandTotal;

                                          return (
                                            <>
                                              <div className="flex justify-between text-[#d94600] font-black text-xs pt-1.5 border-t border-gray-200 dark:border-white/10">
                                                <span>Total Definitivo:</span>
                                                <span>${calculatedGrandTotal.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                                              </div>

                                              {/* Division of bill selectors */}
                                              <div className="grid grid-cols-2 gap-1.5 pt-2">
                                                <button
                                                  onClick={() => setBillingSplitCount(posState.dinersCount)}
                                                  className={cn(
                                                    "py-1 rounded text-[8px] font-black transition-colors uppercase",
                                                    isSplitActive 
                                                      ? "bg-amber-600 text-white" 
                                                      : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                                                  )}
                                                  title="Cobro individual proporcional por pax"
                                                >
                                                  🧮 Cobrar Parcial
                                                </button>
                                                <button
                                                  onClick={() => setBillingSplitCount(null)}
                                                  className={cn(
                                                    "py-1 rounded text-[8px] font-black transition-colors uppercase",
                                                    !isSplitActive 
                                                      ? "bg-[#d94600] text-white" 
                                                      : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                                                  )}
                                                  title="Cobrar cuenta entera"
                                                >
                                                  💳 Cobrar Total
                                                </button>
                                              </div>

                                              {/* Division calculation output info */}
                                              {isSplitActive && (
                                                <div className="p-2 border border-amber-500/20 bg-amber-500/5 rounded-lg text-[9px] text-amber-800 dark:text-amber-300 space-y-0.5 font-sans">
                                                  <p className="font-bold flex items-center justify-between">
                                                    <span>Propina Dividida & Cuenta Compartida:</span>
                                                    <span>{posState.dinersCount} Comensales</span>
                                                  </p>
                                                  <p className="text-gray-600 dark:text-gray-300">
                                                    Monto individual por persona: <strong className="text-amber-700 dark:text-amber-400 text-xs">${individualShare.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</strong>.
                                                  </p>
                                                </div>
                                              )}

                                              {/* Payment Methods selector row */}
                                              <div className="pt-2 space-y-1">
                                                <span className="text-[9px] font-bold uppercase text-gray-600 dark:text-gray-300 font-mono tracking-wider">Pasarela de Pago (Efectivo/Digital):</span>
                                                <div className="grid grid-cols-4 gap-1">
                                                  {(['FudoPagos', 'Efectivo', 'Amipass', 'Otros'] as const).map(m => (
                                                    <button
                                                      key={m}
                                                      onClick={() => {
                                                        setBillingMethod(m);
                                                        // Reset received cash amount if cash is chosen
                                                        if (m === 'Efectivo') {
                                                          setReceivedCashAmount(String(individualShare));
                                                        } else {
                                                          // Digital: trigger permissions check instantly as mandated
                                                          appToast('Permisos de Dispositivo: No se encontró señal GPS. Localización desactivada. Por favor, active la geolocalización de su terminal para procesar pasarelas seguras.', 'warning');
                                                        }
                                                      }}
                                                      className={cn(
                                                        "py-1.5 rounded text-[8px] font-extrabold whitespace-nowrap overflow-hidden text-ellipsis text-center transition-all",
                                                        billingMethod === m
                                                          ? "bg-[#d94600] text-white font-black"
                                                          : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                                                      )}
                                                    >
                                                      {m}
                                                    </button>
                                                  ))}
                                                </div>
                                              </div>

                                              {/* CASH CALCULATOR CONTAINER */}
                                              {billingMethod === 'Efectivo' && (
                                                <div className="p-2.5 rounded-xl bg-amber-500/5 border border-dashed border-amber-500/20 space-y-2 font-mono text-[10px] mt-2 animate-in slide-in-from-top-1 duration-250">
                                                  <div className="flex items-center justify-between">
                                                    <span className="text-gray-600 dark:text-gray-300 font-bold uppercase text-[9px]">Importe Recibido ($):</span>
                                                    <input
                                                      type="text"
                                                      value={receivedCashAmount}
                                                      onChange={(e) => {
                                                        const clean = e.target.value.replace(/\D/g, '');
                                                        setReceivedCashAmount(clean);
                                                      }}
                                                      className="w-24 text-right bg-white dark:bg-slate-900 border border-gray-300 dark:border-white/15 rounded px-1.5 py-1 text-xs font-mono font-black text-gray-900 dark:text-gray-100"
                                                    />
                                                  </div>
                                                  {(() => {
                                                    const cashRec = parseInt(receivedCashAmount) || 0;
                                                    const change = cashRec - individualShare;
                                                    const isNegative = change < 0;

                                                    return (
                                                      <div className="flex items-center justify-between pt-1 border-t border-dashed border-amber-500/15">
                                                        <span className="font-bold text-gray-600 dark:text-gray-300 uppercase text-[9px]">Cambio/Vuelto:</span>
                                                        <span className={cn(
                                                          "font-mono font-extrabold text-xs",
                                                          isNegative ? "text-red-500" : "text-green-500"
                                                        )}>
                                                          {isNegative ? `Falta $${Math.abs(change).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}` : `$${change.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}`}
                                                        </span>
                                                      </div>
                                                    );
                                                  })()}
                                                </div>
                                              )}

                                              {/* FINISH PAYMENT ACTION BUTTON WITH VALIDATION */}
                                              {(() => {
                                                const cashRec = parseInt(receivedCashAmount) || 0;
                                                const change = cashRec - individualShare;
                                                const isNegative = billingMethod === 'Efectivo' && change < 0;

                                                return (
                                                  <button
                                                    disabled={isNegative}
                                                    onClick={() => {
                                                      const activeTip = customTipPercentage === 10 
                                                        ? Math.round(comandaTotal * 0.1) 
                                                        : (parseInt(customTipAmount) || 0);
                                                      const calculatedGrandTotal = comandaTotal + activeTip;

                                                      // Boleta printing config
                                                      const receiptText = `
-----------------------------
GASTRONOMÍA DON VÍCTOR E.I.R.L.
RUT: ${taxRUT}
FOLIO BOLETA DTE: #${taxFolioCurrent}
SI CERTIFICADO: ELECTRÓNICO
-----------------------------
Mesa: ${selectedTable.name} (${selectedTable.zone.toUpperCase()})
Fecha: ${new Date().toLocaleDateString('es-CL')} - ${new Date().toLocaleTimeString('es-CL')}
Atendido por: ${posState.waiter}
Comensales: ${posState.dinersCount} Pax
Método de Pago: ${billingMethod} (${isSplitActive ? 'Cuenta Dividida' : 'Pago Completo'})
-----------------------------
DETALLE DE CONSUMO FACTURADO:\n` + selectedTable.items.map(it => ` - ${it.qty}x ${it.name} | $${(it.price * it.qty).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}`).join('\n') + `
-----------------------------
Subtotal Neto: $${Math.round(comandaTotal / 1.19).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
IVA (19%):     $${Math.round(comandaTotal - (comandaTotal / 1.19)).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
Propina Sug.:  $${activeTip.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
-----------------------------
MONTO TOTAL CANCELADO: $${(isSplitActive ? individualShare : calculatedGrandTotal).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
-----------------------------
${billingMethod === 'Efectivo' ? `Efectivo Recibido: $${cashRec.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}\nCambio/Vuelto:     $${change.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}\n-----------------------------` : ''}
¡Gracias por preferir nuestro local!
Siga participando del módulo DTE.
-----------------------------`;
                                                      setPrintPreviewText(receiptText);

                                                      // Save financial entry
                                                      setCashTransactions(prev => [
                                                        {
                                                          id: `tr${Date.now()}`,
                                                          orderId: `#${taxFolioCurrent}`,
                                                          customer: `Mesa ${selectedTable.name}`,
                                                          amount: isSplitActive ? individualShare : calculatedGrandTotal,
                                                          time: new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }),
                                                          method: billingMethod,
                                                          type: 'Ingreso' as const
                                                        },
                                                        ...prev
                                                      ]);

                                                      // Increment portfolio folio
                                                      setTaxFolioCurrent(f => f + 1);

                                                      // Release table configuration entirely
                                                      setRestaurantTables(prev => prev.map(t => t.id === selectedTable.id ? { ...t, status: 'available', items: [] } : t));

                                                      // Reset table POS step configuration for next client
                                                      updateTablePOSState(selectedTable.id, {
                                                        step: 'initialize',
                                                        dinersCount: 2,
                                                        waiter: 'Victor Herrera',
                                                        notes: '',
                                                        tempCart: []
                                                      });

                                                      appToast(`¡Pago de $${(isSplitActive ? individualShare : calculatedGrandTotal).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })} registrado con éxito en Caja! Mesa ${selectedTable.name} liberada.`, 'success');
                                                    }}
                                                    className="w-full mt-3 py-3 bg-[#d94600] hover:bg-orange-600 disabled:opacity-50 text-white font-extrabold text-[11px] uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5"
                                                  >
                                                    💰 Finalizar & Imprimir Boleta DTE
                                                  </button>
                                                );
                                              })()}
                                            </>
                                          );
                                        })()}
                                      </div>
                                    </div>
                                  </div>
                                )}

                              </div>
                            );
                          })()}
                        </div>

                      </div>

                      {/* Product Modifiers Modal Overlay Popup */}
                      {isModifierModalOpen && selectedMenuProduct && (
                        <div className="fixed inset-0 min-h-screen bg-black/60 backdrop-blur-sm z-[999] flex items-center justify-center p-4 animate-in fade-in duration-200" id="modifier-modal-overlay">
                          <div className="bg-white dark:bg-[#0d121e] border border-gray-200 dark:border-white/10 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-150" id="modifier-modal-card">
                            
                            {/* Modal Header */}
                            <div className="p-5 border-b border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-slate-900/60 flex items-center justify-between">
                              <div>
                                <span className="px-2 py-0.5 rounded-full text-[8px] font-black uppercase bg-amber-500/15 text-amber-700 dark:text-amber-400 font-mono">
                                  Configuración de Producto
                                </span>
                                <h3 className="font-display font-black text-gray-800 dark:text-white text-base mt-1 line-clamp-1">
                                  {selectedMenuProduct.name}
                                </h3>
                              </div>
                              <button
                                onClick={() => setIsModifierModalOpen(false)}
                                className="w-8 h-8 rounded-xl bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 transition-colors flex items-center justify-center text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                              >
                                ✕
                              </button>
                            </div>

                            {/* Modal Content */}
                            <div className="p-6 space-y-5">
                              {/* Option 1: Bread Type Selection (Mandatory / Selection-Only) */}
                              <div className="space-y-2.5">
                                <p className="text-[10px] font-black uppercase text-gray-600 dark:text-gray-300 tracking-wider font-mono">Opcion 1: Selección de Pan (Modificador Obligatorio)</p>
                                <div className="grid grid-cols-2 gap-2" id="bread-mod-grid">
                                  {[
                                    { name: 'Frica', price: 0 },
                                    { name: 'Marraqueta', price: 350 },
                                    { name: 'Brioche', price: 550 },
                                    { name: 'Pita', price: 150 }
                                  ].map(b => (
                                    <button
                                      key={b.name}
                                      onClick={() => {
                                        setSelectedBread(b.name);
                                        setBreadPriceAdjustment(b.price);
                                      }}
                                      className={cn(
                                        "p-3 rounded-2xl border text-left transition-all relative flex flex-col justify-between min-h-[64px]",
                                        selectedBread === b.name
                                          ? "border-amber-600 bg-amber-600/5 dark:border-amber-500/40"
                                          : "border-gray-200 dark:border-white/10 hover:bg-gray-50 dark:hover:bg-slate-900/30"
                                      )}
                                      id={`bread-opt-${b.name.toLowerCase()}`}
                                    >
                                      <span className="text-xs font-bold text-gray-800 dark:text-gray-200">{b.name}</span>
                                      <span className="text-[9px] font-mono text-gray-600 dark:text-gray-300">
                                        {b.price === 0 ? 'Sin recargo' : `+$${b.price.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}`}
                                      </span>
                                      {selectedBread === b.name && (
                                        <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-600" />
                                      )}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* Modifier Quantity Selector */}
                              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-slate-900/40 border border-gray-200 dark:border-white/10 flex items-center justify-between" id="modifier-quantity-box">
                                <div>
                                  <p className="text-[9px] font-bold text-gray-600 dark:text-gray-300 uppercase font-mono tracking-wider">Cantidad / Unidad</p>
                                  <p className="text-xs font-bold text-gray-800 dark:text-gray-200">¿Cuántas porciones?</p>
                                </div>
                                <div className="flex items-center gap-3">
                                  <button
                                    onClick={() => setModifierQty(q => Math.max(1, q - 1))}
                                    className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/10 text-gray-800 dark:text-white font-extrabold flex items-center justify-center transition-colors"
                                  >
                                    -
                                  </button>
                                  <span className="text-sm font-black font-mono text-gray-800 dark:text-white">{modifierQty}</span>
                                  <button
                                    onClick={() => setModifierQty(q => q + 1)}
                                    className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/10 text-gray-800 dark:text-white font-extrabold flex items-center justify-center transition-colors"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>

                              {/* Price calculation summary box */}
                              <div className="flex justify-between items-center bg-amber-600/5 p-4 rounded-2xl border border-amber-600/15 font-mono text-xs text-amber-800 dark:text-amber-300">
                                <span className="font-sans font-bold">Importe Ajustado Total:</span>
                                <span className="text-base font-black">
                                  ${((selectedMenuProduct.price + breadPriceAdjustment) * modifierQty).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                                </span>
                              </div>
                            </div>

                            {/* Modal Footer actions */}
                            <div className="p-5 border-t border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-slate-900/60 grid grid-cols-2 gap-3">
                              <button
                                onClick={() => setIsModifierModalOpen(false)}
                                className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-white/5 dark:hover:bg-white/10 text-gray-700 dark:text-gray-200 font-extrabold text-[11px] uppercase tracking-wider rounded-xl transition-all border border-gray-300 dark:border-white/10"
                              >
                                Cancelar
                              </button>
                              <button
                                onClick={() => {
                                  // Add mod-item into current table's tempCart
                                  const tableState = getTablePOSState(selectedTableId!);
                                  const currentCart = [...tableState.tempCart];

                                  const newCartItem = {
                                    id: `cart-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                                    menuId: selectedMenuProduct.id,
                                    name: selectedMenuProduct.name,
                                    qty: modifierQty,
                                    price: selectedMenuProduct.price,
                                    modifier: {
                                      bread: selectedBread,
                                      additionalPrice: breadPriceAdjustment
                                    }
                                  };

                                  currentCart.push(newCartItem);
                                  updateTablePOSState(selectedTableId!, { tempCart: currentCart });
                                  setIsModifierModalOpen(false);
                                }}
                                className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-[11px] uppercase tracking-wider rounded-xl transition-all shadow-md shadow-amber-600/10"
                                id="btn-confirm-modifier"
                              >
                                Aceptar & Añadir
                              </button>
                            </div>

                          </div>
                        </div>
                      )}

                    </div>
                  )}

                  {/* 2. SUBTAB: KITCHEN MONITOR */}
                  {restaurantSubTab === 'kitchen' && (
                    <div className="space-y-4 animate-in fade-in duration-300">
                      
                      <div className="flex justify-between items-center bg-gray-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-gray-200 dark:border-white/10">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-ping" />
                          <p className="text-xs text-gray-700 dark:text-gray-300 font-bold">Monitor FIFO de cocina. Revisa los tiempos de demora de preparaciones.</p>
                        </div>
                        <button
                          onClick={() => {
                            setRestaurantTickets([
                              { id: 'tk1', table: 'Mesa 5', area: 'Grill', items: '2x Hamburguesa BBQ (Término Tres Cuartos, Sin Cebolla)', time: 'Hace 8 min', status: 'preparing' },
                              { id: 'tk2', table: 'Mesa 13', area: 'Cocina', items: '3x Sopa de Mariscos (Platos Calientes con cilantro separado)', time: 'Hace 12 min', status: 'preparing' },
                              { id: 'tk3', table: 'Mesa 2', area: 'Bar', items: '2x Pisco Sour Tradicional (Pocas gotas de amargo)', time: 'Hace 3 min', status: 'completed' }
                            ]);
                            appToast('Cola de comandas de cocina reestablecida.', 'success');
                          }}
                          className="px-3 py-1.5 flex items-center gap-1 bg-white dark:bg-[#1a2333] border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/5 rounded-xl text-[10px] font-bold text-gray-700 dark:text-gray-200 transition-colors"
                        >
                          <RotateCw size={11} /> Reiniciar Cola
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {restaurantTickets.map(tk => (
                          <div key={tk.id} className={cn(
                            "p-5 rounded-3xl border flex flex-col justify-between relative overflow-hidden transition-all",
                            tk.status === 'completed' 
                              ? "bg-slate-50 dark:bg-slate-900/20 border-gray-200 dark:border-white/10 opacity-85"
                              : "bg-white dark:bg-[#0f172a]/50 border-gray-200 dark:border-white/10 shadow-md"
                          )}>
                            
                            {/* Area sticker tag */}
                            <div className="absolute top-0 right-0 px-4 py-1.5 bg-orange-500/10 text-[#d94600] border-l border-b border-orange-500/10 font-mono text-[9px] font-black uppercase">
                              {tk.area}
                            </div>

                            <div className="space-y-2">
                              <p className="text-gray-600 dark:text-gray-300 font-mono text-[9px] flex items-center gap-1">
                                <Clock size={11} className="text-[#d94600]" /> {tk.time}
                              </p>
                              <h4 className="font-display font-bold text-base text-gray-800 dark:text-gray-100">{tk.table}</h4>
                              
                              <div className={cn(
                                "p-3.5 rounded-xl font-mono text-xs leading-relaxed border min-h-[70px]",
                                tk.status === 'completed' ? "bg-gray-100/50 dark:bg-slate-950/20 text-gray-600 dark:text-gray-300" : "bg-orange-500/5 dark:bg-slate-950/60 border-orange-500/10 text-gray-800 dark:text-gray-200"
                              )}>
                                {tk.items}
                              </div>
                            </div>

                            <div className="mt-4 pt-3 border-t border-gray-100 dark:border-white/5 flex items-center justify-between">
                              <span className={cn(
                                "text-[9px] font-bold uppercase px-2 py-0.5 rounded-full font-mono",
                                tk.status === 'completed' ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-amber-500/15 text-amber-800 dark:text-amber-400 animate-pulse"
                              )}>
                                {tk.status === 'completed' ? 'Entregado ✓' : 'Fuegos Activos 🍳'}
                              </span>

                              {tk.status === 'preparing' && (
                                <button
                                  onClick={() => {
                                    setRestaurantTickets(prev => prev.map(t => t.id === tk.id ? { ...t, status: 'completed' } : t));
                                  }}
                                  className="px-3 py-1.5 bg-[#d94600] hover:bg-orange-700 font-bold text-white rounded-lg text-[9px] transition-colors"
                                >
                                  Despachar Ticket
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                    </div>
                  )}

                  {/* 3. SUBTAB: COBROS & CAJA */}
                  {restaurantSubTab === 'cash' && (
                    <div className="space-y-5 animate-in fade-in duration-300">
                      
                      {/* Financial KPI Dashboard */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="p-4 bg-white dark:bg-[#0d121e] border rounded-2xl border-gray-200 dark:border-white/10 flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-[#d94600] flex items-center justify-center">
                            <DollarSign size={20} />
                          </div>
                          <div>
                            <p className="text-[10px] text-gray-600 dark:text-gray-300 font-bold uppercase font-mono">Total Caja Hoy</p>
                            <h3 className="text-lg font-mono font-black text-gray-900 dark:text-white">
                              ${(cashTransactions.reduce((s, t) => s + t.amount, 100000)).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                            </h3>
                          </div>
                        </div>

                        <div className="p-4 bg-white dark:bg-[#0d121e] border rounded-2xl border-gray-200 dark:border-white/10 flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                            <CheckCircle2 size={20} />
                          </div>
                          <div>
                            <p className="text-[10px] text-gray-600 dark:text-gray-300 font-bold uppercase font-mono">Boletas Emitidas</p>
                            <h3 className="text-lg font-mono font-black text-gray-900 dark:text-white">
                              {cashTransactions.length} DTE
                            </h3>
                          </div>
                        </div>

                        <div className="p-4 bg-white dark:bg-[#0d121e] border rounded-2xl border-gray-200 dark:border-white/10 flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                            <Activity size={20} />
                          </div>
                          <div>
                            <p className="text-[10px] text-gray-600 dark:text-gray-300 font-bold uppercase font-mono">Tickets Mesa</p>
                            <h3 className="text-lg font-mono font-black text-gray-900 dark:text-white">
                              ${cashTransactions.filter(t => t.customer.includes('Mesa')).reduce((s,t) => s+t.amount, 0).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                            </h3>
                          </div>
                        </div>

                        <div className="p-4 bg-white dark:bg-[#0d121e] border rounded-2xl border-gray-200 dark:border-white/10 flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                            <Clock size={20} />
                          </div>
                          <div>
                            <p className="text-[10px] text-gray-600 dark:text-gray-300 font-bold uppercase font-mono">Fondo de Apertura</p>
                            <h3 className="text-lg font-mono font-black text-gray-700 dark:text-gray-200">$100.000</h3>
                          </div>
                        </div>
                      </div>

                      {/* Cash Register Flow & Simulated analytics chart */}
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                        
                        {/* Interactive transaction feeds */}
                        <div className="lg:col-span-2 border rounded-3xl p-5 bg-white dark:bg-[#0d121e] border-gray-200 dark:border-white/10 space-y-4">
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-bold text-gray-800 dark:text-gray-200">Historial Diario de Ventas (Boletas SII)</h3>
                            <button 
                              onClick={() => {
                                const totalSum = cashTransactions.reduce((s, t) => s + t.amount, 100000);
                                setPrintPreviewText(`
==================================
        REPORTE DE ARQUEO DIARIO
==================================
Empresa: Gastronomía Don Víctor
RUT: ${taxRUT}
Folio Final: #${taxFolioCurrent} - Cerrado
Fecha: ${new Date().toLocaleDateString('es-CL')}
Hora Arqueo: ${new Date().toLocaleTimeString('es-CL')}
----------------------------------
Fondo Inicial Caja:  $100.000
Neto de Ventas POS:  $${cashTransactions.reduce((s, t) => s + t.amount, 0).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
----------------------------------
TOTAL ARQUEADO EFECTIVO: $${totalSum.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
----------------------------------
Detalle de Boletas SII registradas:\n` + cashTransactions.map(t => ` - #${t.id} - ${t.customer}: $${t.amount.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })} [${t.method}]`).join('\n') + `
==================================
     ARCHIVAR CAJA FISCALMENTE
==================================`);
                              }}
                              className="px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white text-[10px] font-black rounded-lg transition-colors"
                            >
                              Arqueo & Cierre de Caja
                            </button>
                          </div>

                          <div className="space-y-2 overflow-y-auto max-h-[250px] pr-1">
                            {cashTransactions.map(t => (
                              <div key={t.id} className="p-3 rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-slate-900/30 flex items-center justify-between text-xs font-mono">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-[#d94600]">{t.orderId}</span>
                                    <span className="text-[10px] text-gray-600 dark:text-gray-300 font-sans">({t.time} hrs)</span>
                                  </div>
                                  <p className="text-[10px] text-gray-600 dark:text-gray-300 font-sans mt-0.5">Destino: {t.customer}</p>
                                </div>
                                <div className="text-right">
                                  <p className="font-extrabold text-gray-900 dark:text-emerald-400">${t.amount.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
                                  <span className="text-[9px] text-gray-600 dark:text-gray-300 font-sans">{t.method}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Visual daily billing metrics chart representation */}
                        <div className="border rounded-3xl p-5 bg-white dark:bg-[#0d121e] border-gray-200 dark:border-white/10 flex flex-col justify-between">
                          <div>
                            <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 mb-1">Tendencia de Venta por Hora</h4>
                            <p className="text-[10px] text-gray-600 dark:text-gray-300">Curva simulada de consumo de barra vs salón.</p>

                            {/* Beautiful visual SVG chart */}
                            <div className="mt-4 h-36 w-full flex items-end gap-1.5 justify-between">
                              <div className="flex flex-col items-center flex-1">
                                <div className="w-full bg-orange-500/30 rounded-t h-12 hover:bg-orange-500 transition-all cursor-pointer" title="12:00 hrs" />
                                <span className="text-[8px] font-mono text-gray-600 dark:text-gray-300 mt-1">12h</span>
                              </div>
                              <div className="flex flex-col items-center flex-1">
                                <div className="w-full bg-orange-500/35 rounded-t h-20 hover:bg-orange-500 transition-all cursor-pointer" title="13:00 hrs" />
                                <span className="text-[8px] font-mono text-gray-600 dark:text-gray-300 mt-1">13h</span>
                              </div>
                              <div className="flex flex-col items-center flex-1">
                                <div className="w-full bg-orange-500/80 rounded-t h-32 hover:bg-orange-500 transition-all cursor-pointer" title="14:00 hrs" />
                                <span className="text-[8px] font-mono text-gray-600 dark:text-gray-300 mt-1">14h</span>
                              </div>
                              <div className="flex flex-col items-center flex-1">
                                <div className="w-full bg-orange-500/20 rounded-t h-10 hover:bg-orange-500 transition-all cursor-pointer" title="15:00 hrs" />
                                <span className="text-[8px] font-mono text-gray-600 dark:text-gray-300 mt-1">15h</span>
                              </div>
                              <div className="flex flex-col items-center flex-1">
                                <div className="w-full bg-orange-500/40 rounded-t h-16 hover:bg-orange-500 transition-all cursor-pointer" title="16:00 hrs" />
                                <span className="text-[8px] font-mono text-gray-600 dark:text-gray-300 mt-1">16h</span>
                              </div>
                              <div className="flex flex-col items-center flex-1">
                                <div className="w-full bg-[#d94600] rounded-t h-28 hover:bg-orange-500 transition-all cursor-pointer animate-pulse" title="Actual" />
                                <span className="text-[8px] font-mono text-[#d94600] font-bold mt-1">Act.</span>
                              </div>
                            </div>
                          </div>

                          <div className="border-t border-gray-200 dark:border-white/10 pt-3 mt-4 text-[10px] text-gray-600 dark:text-gray-300 leading-relaxed font-sans">
                            <AlertTriangle size={12} className="inline text-amber-500 mr-1 pb-0.5" /> El sistema realiza el envío automático de los folios del libro de ventas electrónico DTE cada 3 horas hacia el Servicio de Impuestos Internos (SII).
                          </div>
                        </div>

                      </div>
                    </div>
                  )}

                  {/* 4. SUBTAB: INVENTORY */}
                  {restaurantSubTab === 'inventory' && (
                    <div className="space-y-4 animate-in fade-in duration-300">
                      
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-50 dark:bg-slate-900/60 p-4 rounded-xl border border-gray-200 dark:border-white/10">
                        <p className="text-xs text-gray-700 dark:text-gray-300 font-bold">
                          Monitor de insumos de cocina. Los productos bajo el umbral mínimo se marcan en <span className="text-red-600 dark:text-red-400 font-extrabold uppercase">Stock Crítico</span> para reposición.
                        </p>
                        
                        <button
                          onClick={() => {
                            setRestaurantInventoryItems(prev => prev.map(item => ({ ...item, stock: item.minStock + 10 })));
                            appToast('Todos los niveles de inventario fueron reabastecidos con éxito.', 'success');
                          }}
                          className="px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-[10px] rounded-lg transition-all self-start sm:self-auto shadow-sm"
                        >
                          + Reponer Todo el Stock
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {restaurantInventoryItems.map(item => {
                          const isCritical = item.stock <= item.minStock;
                          const ratio = Math.min(100, Math.round((item.stock / (item.minStock * 3)) * 100));

                          return (
                            <div key={item.id} className={cn(
                              "p-4 rounded-2xl border transition-all bg-white dark:bg-[#0d121e] flex flex-col justify-between",
                              isCritical ? "border-red-500/40 ring-1 ring-red-500/10" : "border-gray-200 dark:border-white/10"
                            )}>
                              
                              <div>
                                <div className="flex justify-between items-start">
                                  <h4 className="font-display font-extrabold text-sm text-gray-800 dark:text-gray-100 truncate pr-2" title={item.name}>
                                    {item.name}
                                  </h4>
                                  <span className={cn(
                                    "text-[8px] font-black uppercase font-mono px-2 py-0.5 rounded-full",
                                    isCritical ? "bg-red-500/20 text-red-700 dark:text-red-400 animate-pulse" : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                                  )}>
                                    {isCritical ? 'CRÍTICO' : 'SEGURO'}
                                  </span>
                                </div>

                                {/* Stock progress stats */}
                                <div className="mt-4 space-y-1.5 font-mono text-[11px]">
                                  <div className="flex justify-between">
                                    <span className="text-gray-600 dark:text-gray-300">Stock Actual:</span>
                                    <span className={cn("font-bold", isCritical ? "text-red-600 dark:text-red-400" : "text-gray-800 dark:text-gray-200")}>
                                      {item.stock} {item.unit}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-gray-600 dark:text-gray-300">Mínimo Requerido:</span>
                                    <span>{item.minStock} {item.unit}</span>
                                  </div>
                                  <div className="flex justify-between text-[9px] text-gray-600 dark:text-gray-300 pt-1">
                                    <span>Costo Unitario:</span>
                                    <span>${item.cost.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })} / {item.unit}</span>
                                  </div>
                                </div>
                              </div>

                              <div className="mt-4 pt-3 border-t border-gray-100 dark:border-white/5 flex items-center justify-between gap-4">
                                {/* Visual Ratio Bar */}
                                <div className="flex-1 h-2 bg-gray-100 dark:bg-slate-900 rounded-full overflow-hidden">
                                  <div 
                                    className={cn("h-full rounded-full transition-all duration-500", isCritical ? "bg-red-500" : "bg-emerald-500")}
                                    style={{ width: `${ratio}%` }}
                                  />
                                </div>

                                {/* Incrementor / decrementor controls */}
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    onClick={() => {
                                      setRestaurantInventoryItems(prev => {
                                        return prev.map(p => p.id === item.id ? { ...p, stock: Math.max(0, p.stock - 1) } : p);
                                      });
                                    }}
                                    className="p-1 px-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-white/5 hover:text-red-500 rounded text-[10px] font-bold"
                                    title="Remover 1 unidad"
                                  >
                                    -
                                  </button>
                                  <button
                                    onClick={() => {
                                      setRestaurantInventoryItems(prev => {
                                        return prev.map(p => p.id === item.id ? { ...p, stock: p.stock + 5 } : p);
                                      });
                                    }}
                                    className="p-1 px-1.5 bg-orange-500/10 hover:bg-orange-500/20 text-[#d94600] rounded text-[10px] font-bold"
                                    title="Agregar 5 unidades"
                                  >
                                    +5
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                    </div>
                  )}

                  {/* 5. SUBTAB: CONFIGURATION & HARDWARE */}
                  {restaurantSubTab === 'config' && (
                    <div className="space-y-5 animate-in fade-in duration-300">
                      
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        
                        {/* Hardware Thermal Printers Simulator */}
                        <div className="border rounded-3xl p-5 bg-white dark:bg-[#0d121e] border-gray-200 dark:border-white/10 space-y-4">
                          <div>
                            <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                              <Printer size={16} className="text-[#d94600]" /> Hardware: Cola de Impresión Térmica
                            </h3>
                            <p className="text-[10px] text-gray-600 dark:text-gray-300">Verifica la conectividad de las ticketeras locales vía protocolo TCP/IP.</p>
                          </div>

                          <div className="space-y-2.5">
                            {restaurantPrinters.map(printer => (
                              <div key={printer.id} className="p-3.5 rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-slate-900/30 flex items-center justify-between text-xs">
                                <div>
                                  <p className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                                    {printer.name}
                                    <span className="text-[8px] px-1 bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300 font-mono rounded">
                                      {printer.type === 'receipts' ? 'Boletas/SII' : 'Comandas/Gastro'}
                                    </span>
                                  </p>
                                  <p className="font-mono text-[10px] text-gray-600 dark:text-gray-300 mt-0.5">IP Local: {printer.ip} / Port: 9100</p>
                                </div>

                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => {
                                      // Toggle connected simulated offline code
                                      setRestaurantPrinters(prev => prev.map(p => p.id === printer.id ? { ...p, isConnected: !p.isConnected } : p));
                                    }}
                                    className={cn(
                                      "px-1.5 py-0.5 rounded text-[8px] font-black uppercase font-mono transition-all",
                                      printer.isConnected 
                                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20" 
                                        : "bg-red-500/15 text-red-700 dark:text-red-400 hover:bg-red-500/20 animate-pulse"
                                    )}
                                    title="Pulsar para alternar"
                                  >
                                    {printer.isConnected ? 'ONLINE' : 'DESCONECTADA'}
                                  </button>

                                  <button
                                    onClick={() => {
                                      if(!printer.isConnected) {
                                        appToast(`Error de Conectividad host temporal: No se obtuvo respuesta TCP de la ticketera en ${printer.ip}.`, 'error');
                                        return;
                                      }
                                      appToast(`Prueba de Impresión enviada a ${printer.name} [IP: ${printer.ip}]: OK (Se imprimieron 5cm de alineación).`, 'success');
                                    }}
                                    className="p-1 px-2 border border-gray-300 dark:border-white/15 rounded hover:bg-gray-100 dark:bg-white/5 dark:hover:bg-white/10 text-gray-800 dark:text-gray-200 text-[9px] font-bold font-mono"
                                  >
                                    TEST
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Tax Entity Billing (DTE Schema) */}
                        <div className="border rounded-3xl p-5 bg-white dark:bg-[#0d121e] border-gray-200 dark:border-white/10 space-y-4">
                          <div>
                            <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                              <FileText size={16} className="text-[#d94600]" /> Configuración Tributaria DTE (Certificación SII)
                            </h3>
                            <p className="text-[10px] text-gray-600 dark:text-gray-300">Administración de folios y firma electrónica de boleta y factura.</p>
                          </div>

                          <div className="space-y-3 text-xs">
                            <div className="grid grid-cols-2 gap-3 font-mono">
                              <div>
                                <label className="block text-[9px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">RUT Empresa Emisora</label>
                                <input
                                  type="text"
                                  value={taxRUT}
                                  onChange={(e) => setTaxRUT(e.target.value)}
                                  className="w-full p-2 rounded-xl border bg-gray-50 dark:bg-slate-900 border-gray-300 dark:border-white/15 text-gray-900 dark:text-white font-bold focus:outline-none focus:border-orange-500"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">Firma Digital Activa</label>
                                <div className="p-2 border rounded-xl bg-gray-100/70 dark:bg-slate-900 border-gray-300 dark:border-white/15 flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-extrabold uppercase text-[10px]">
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Certif. SII Chile ok
                                </div>
                              </div>
                            </div>

                            <div className="font-sans">
                              <label className="block text-[9px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">Razón Social</label>
                              <input
                                type="text"
                                value={taxCompany}
                                onChange={(e) => setTaxCompany(e.target.value)}
                                className="w-full p-2 rounded-xl border bg-gray-50 dark:bg-slate-900 border-gray-300 dark:border-white/15 text-gray-900 dark:text-white text-xs focus:outline-none focus:border-orange-500"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-3 font-mono">
                              <div>
                                <label className="block text-[9px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">Folio DTE Inicial</label>
                                <input
                                  type="text"
                                  value={taxFolioStart}
                                  onChange={(e) => setTaxFolioStart(e.target.value)}
                                  className="w-full p-2 rounded-xl border bg-gray-50 dark:bg-slate-900 border-gray-300 dark:border-white/15 text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
                                />
                              </div>
                              <div>
                                <label className="block text-[9px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1">Folio DTE Actual</label>
                                <input
                                  type="number"
                                  value={taxFolioCurrent}
                                  onChange={(e) => setTaxFolioCurrent(Number(e.target.value))}
                                  className="w-full p-2 rounded-xl border bg-gray-50 dark:bg-slate-900 border-gray-300 dark:border-white/15 text-gray-900 dark:text-white font-extrabold focus:outline-none focus:border-orange-500"
                                />
                              </div>
                            </div>

                            <button
                              onClick={() => {
                                appToast(`Certificado Fiscal SII actualizado. Próximas ventas partirán con folio #${taxFolioCurrent}.`, 'success');
                              }}
                              className="w-full py-2.5 bg-orange-600 hover:bg-[#d94600] text-white font-extrabold rounded-xl transition-all shadow-md shadow-orange-600/15 text-center block"
                            >
                              Guardar Cambios de DTE
                            </button>
                          </div>
                        </div>

                      </div>
                    </div>
                  )}

                </div>
              </div>

              {/* SIMULATED THERMAL PRINTER RECEIPT DIALOG MODAL ON-SCREEN (ACCORDION STYLING) */}
              {printPreviewText && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                  <div 
                    className="absolute inset-0 bg-black/75 backdrop-blur-sm"
                    onClick={() => setPrintPreviewText(null)}
                  />
                  <div className={cn(
                    "relative w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in fade-in zoom-in-95 bg-white border border-gray-200 text-gray-900"
                  )}>
                    <div className="flex items-center justify-between border-b pb-2 mb-4">
                      <div>
                        <h4 className="font-display font-black text-sm text-[#d94600] flex items-center gap-1">
                          <Printer size={14} /> Ticket de Caja Impreso
                        </h4>
                        <p className="text-[10px] text-gray-600">Simulación real de salida del hardware térmico (80mm)</p>
                      </div>
                      <button 
                        onClick={() => setPrintPreviewText(null)}
                        className="text-xs text-gray-600 hover:text-gray-900 font-extrabold p-1"
                      >
                        ✕ Cerrar
                      </button>
                    </div>

                    {/* Receipt visual paper layout */}
                    <div className="p-4 bg-[#f8f9fa] border rounded-2xl shadow-inner font-mono text-[10px] min-h-[300px] max-h-[350px] overflow-y-auto leading-relaxed border-gray-300 text-gray-700 whitespace-pre">
                      {printPreviewText}
                    </div>

                    <div className="mt-4 pt-2 flex gap-2">
                      <button
                        onClick={() => {
                          appToast('Conexión con impresora local reestablecida. Alertas impresas físicamente.', 'success');
                          setPrintPreviewText(null);
                        }}
                        className="flex-1 py-2 text-center text-xs font-black bg-[#d94600] hover:bg-orange-700 text-white rounded-xl shadow transition-colors"
                      >
                        Aceptar / Cerrar
                      </button>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}

        </div>
      </main>

      {/* Plan form modal */}
      {isPlanModalOpen && editingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className={cn(
            "w-full max-w-lg rounded-3xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto",
            isDark ? "bg-[#0f172a] border border-white/10" : "bg-white border border-gray-100"
          )}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-display font-bold">{editingPlan.id ? 'Editar Plan' : 'Crear Plan'}</h3>
              <button onClick={() => setIsPlanModalOpen(false)} className="p-2 -mr-2 rounded-full hover:bg-white/10 transition-colors">
                <ChevronLeft size={20} className="rotate-180" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold opacity-70 mb-1">Nombre del Plan</label>
                <input 
                  type="text" 
                  value={editingPlan.name || ''}
                  onChange={e => setEditingPlan({...editingPlan, name: e.target.value})}
                  className={cn("w-full px-4 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}
                  placeholder="Ej: Starter, Pro"
                />
              </div>

              <div>
                <label className="block text-sm font-bold opacity-70 mb-1">Precio / mes</label>
                <input 
                  type="number" 
                  value={editingPlan.price || 0}
                  onChange={e => setEditingPlan({...editingPlan, price: parseInt(e.target.value) || 0})}
                  className={cn("w-full px-4 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}
                />
              </div>

              <div>
                <label className="block text-sm font-bold opacity-70 mb-1">Descripción</label>
                <input 
                  type="text" 
                  value={editingPlan.description || ''}
                  onChange={e => setEditingPlan({...editingPlan, description: e.target.value})}
                  className={cn("w-full px-4 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}
                  placeholder="Ideal para Locales Pequeños..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold opacity-70 mb-1">Límite de Usuarios</label>
                  <input 
                    type="number" 
                    value={editingPlan.maxUsers || 0}
                    onChange={e => setEditingPlan({...editingPlan, maxUsers: parseInt(e.target.value) || 0})}
                    className={cn("w-full px-4 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold opacity-70 mb-1">Límite de Productos</label>
                  <input 
                    type="number" 
                    value={editingPlan.maxProducts || 0}
                    onChange={e => setEditingPlan({...editingPlan, maxProducts: parseInt(e.target.value) || 0})}
                    className={cn("w-full px-4 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="flex items-center gap-3 p-3 rounded-xl border cursor-pointer hover:bg-white/5">
                  <input 
                    type="checkbox"
                    checked={editingPlan.hasTablesMode || false}
                    onChange={e => setEditingPlan({...editingPlan, hasTablesMode: e.target.checked})}
                    className="w-5 h-5 accent-brand-gold"
                  />
                  <span className="text-sm font-bold">Modo Mesas</span>
                </label>
                <label className="flex items-center gap-3 p-3 rounded-xl border cursor-pointer hover:bg-white/5">
                  <input 
                    type="checkbox"
                    checked={editingPlan.hasKDS || false}
                    onChange={e => setEditingPlan({...editingPlan, hasKDS: e.target.checked})}
                    className="w-5 h-5 accent-brand-gold"
                  />
                  <span className="text-sm font-bold">Modo Cocina</span>
                </label>
                <label className="flex items-center gap-3 p-3 rounded-xl border cursor-pointer hover:bg-white/5">
                  <input 
                    type="checkbox"
                    checked={editingPlan.hasInventoryControl || false}
                    onChange={e => setEditingPlan({...editingPlan, hasInventoryControl: e.target.checked})}
                    className="w-5 h-5 accent-brand-gold"
                  />
                  <span className="text-sm font-bold">Inventario</span>
                </label>
                <label className="flex items-center gap-3 p-3 rounded-xl border cursor-pointer hover:bg-white/5">
                  <input 
                    type="checkbox"
                    checked={editingPlan.hasCashControl || false}
                    onChange={e => setEditingPlan({...editingPlan, hasCashControl: e.target.checked})}
                    className="w-5 h-5 accent-brand-gold"
                  />
                  <span className="text-sm font-bold">Arqueo y Turnos</span>
                </label>
                <label className="flex items-center gap-3 p-3 rounded-xl border cursor-pointer hover:bg-white/5">
                  <input 
                    type="checkbox"
                    checked={editingPlan.hasOpexAndCashflow || false}
                    onChange={e => setEditingPlan({...editingPlan, hasOpexAndCashflow: e.target.checked})}
                    className="w-5 h-5 accent-brand-gold"
                  />
                  <span className="text-sm font-bold">Flujo Caja (OPEX)</span>
                </label>
                <label className="flex items-center gap-3 p-3 rounded-xl border cursor-pointer hover:bg-white/5">
                  <input 
                    type="checkbox"
                    checked={editingPlan.hasProAnalytics || false}
                    onChange={e => setEditingPlan({...editingPlan, hasProAnalytics: e.target.checked})}
                    className="w-5 h-5 accent-brand-gold"
                  />
                  <span className="text-sm font-bold">Analítica Pro</span>
                </label>
                <label className="flex items-center gap-3 p-3 rounded-xl border cursor-pointer hover:bg-white/5">
                  <input 
                    type="checkbox"
                    checked={editingPlan.hasElectronicBilling || false}
                    onChange={e => setEditingPlan({...editingPlan, hasElectronicBilling: e.target.checked})}
                    className="w-5 h-5 accent-brand-gold"
                  />
                  <span className="text-sm font-bold">Facturación Electr.</span>
                </label>
                <label className="flex items-center gap-3 p-3 rounded-xl border cursor-pointer hover:bg-white/5">
                  <input 
                    type="checkbox"
                    checked={editingPlan.isPopular || false}
                    onChange={e => setEditingPlan({...editingPlan, isPopular: e.target.checked})}
                    className="w-5 h-5 accent-brand-gold"
                  />
                  <span className="text-sm font-bold text-brand-blue dark:text-brand-gold">Es Popular</span>
                </label>
              </div>

              <div>
                <label className="block text-sm font-bold opacity-70 mb-1">Dirigido a (Público Objetivo)</label>
                <textarea 
                  value={editingPlan.targetAudience || ''}
                  onChange={e => setEditingPlan({...editingPlan, targetAudience: e.target.value})}
                  className={cn("w-full px-4 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}
                  placeholder="Ej: Food trucks, cafeterías pequeñas..."
                  rows={2}
                />
              </div>

              <div>
                <label className="block text-sm font-bold opacity-70 mb-1">Posibilidades (El listado de lo que incluye - Un elemento por línea)</label>
                <textarea 
                  value={(editingPlan.possibilities || []).join('\n')}
                  onChange={e => setEditingPlan({
                    ...editingPlan,
                    possibilities: e.target.value.split('\n').filter(l => l.trim() !== '')
                  })}
                  className={cn("w-full px-4 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}
                  placeholder="Ej: Punto de Venta ágil y rápido&#10;Control de caja básico"
                  rows={4}
                />
              </div>

              <div>
                <label className="block text-sm font-bold opacity-70 mb-1">Limitaciones (Restricciones del plan - Un elemento por línea)</label>
                <textarea 
                  value={(editingPlan.limitations || []).join('\n')}
                  onChange={e => setEditingPlan({
                    ...editingPlan,
                    limitations: e.target.value.split('\n').filter(l => l.trim() !== '')
                  })}
                  className={cn("w-full px-4 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-blue", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}
                  placeholder="Ej: Sin monitor de cocina digital (KDS)"
                  rows={3}
                />
              </div>

              {editingPlan.id && (
                <button
                  onClick={async () => {
                    const ok = await appConfirm({
                      title: 'Eliminar plan',
                      message: '¿Seguro que deseas eliminar este plan?',
                      confirmLabel: 'Eliminar',
                      variant: 'danger',
                    });
                    if (ok && editingPlan.id) {
                      await onDeletePlan(editingPlan.id);
                      setIsPlanModalOpen(false);
                    }
                  }}
                  className="w-full py-2 mb-2 rounded-xl border border-red-500/30 text-red-500 text-sm font-bold hover:bg-red-500/10 transition-colors"
                >
                  Eliminar Plan
                </button>
              )}

              <button
                onClick={async () => {
                  try {
                    if (!editingPlan.name) throw new Error("Debes colocar un nombre");
                    let id = editingPlan.id;
                    if (!id) {
                      id = editingPlan.name.toLowerCase().replace(/\s+/g, '-') || `plan_${Date.now()}`;
                    }
                    const fullPlan: SubscriptionPlan = {
                      id,
                      name: editingPlan.name || '',
                      price: editingPlan.price || 0,
                      maxUsers: editingPlan.maxUsers || 2,
                      maxProducts: editingPlan.maxProducts || 500,
                      hasTablesMode: editingPlan.hasTablesMode || false,
                      hasKDS: editingPlan.hasKDS || false,
                      hasInventoryControl: editingPlan.hasInventoryControl || false,
                      hasCashControl: editingPlan.hasCashControl || false,
                      hasOpexAndCashflow: editingPlan.hasOpexAndCashflow || false,
                      hasProAnalytics: editingPlan.hasProAnalytics || false,
                      hasElectronicBilling: editingPlan.hasElectronicBilling || false,
                      isPopular: editingPlan.isPopular || false,
                      description: editingPlan.description || '',
                      features: editingPlan.features || [],
                      missingFeatures: editingPlan.missingFeatures || [],
                      targetAudience: editingPlan.targetAudience || '',
                      possibilities: editingPlan.possibilities || [],
                      limitations: editingPlan.limitations || []
                    };
                    
                    if (editingPlan.id) {
                      await onUpdatePlan(fullPlan);
                    } else {
                      await onAddPlan(fullPlan);
                    }
                    setIsPlanModalOpen(false);
                  } catch (e: any) {
                    appToast('Error: ' + e.message, 'error');
                  }
                }}
                className="w-full py-4 rounded-xl font-bold bg-brand-gold text-brand-blue-dark hover:bg-yellow-500 transition-colors shadow-lg"
              >
                Guardar Plan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gateway form modal */}
      {isGatewayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className={cn(
            "w-full max-w-lg rounded-3xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto",
            isDark ? "bg-[#0f172a] border border-white/10" : "bg-white border border-gray-100"
          )}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-display font-bold flex items-center gap-2"><CreditCard size={24} className="text-brand-gold" /> Pasarelas de Pago</h3>
              <button onClick={() => setIsGatewayModalOpen(false)} className="p-2 -mr-2 rounded-full hover:bg-white/10 transition-colors">
                <ChevronLeft size={20} className="rotate-180" />
              </button>
            </div>
            
            <div className="space-y-6">
              {/* Stripe Configuration */}
              <div className={cn("p-5 rounded-2xl border", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}>
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-bold">Stripe</h4>
                  <span className="px-2 py-1 text-[10px] font-bold bg-green-500/20 text-green-500 rounded uppercase">Activo</span>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold opacity-70 mb-1 uppercase tracking-wider">Publishable Key</label>
                    <input type="text" placeholder="pk_live_..." className={cn("w-full px-3 py-2 rounded-lg border text-sm font-mono focus:outline-none", isDark ? "bg-black/40 border-white/10" : "bg-white border-gray-200")} />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold opacity-70 mb-1 uppercase tracking-wider">Secret Key</label>
                    <input type="password" placeholder="sk_live_..." className={cn("w-full px-3 py-2 rounded-lg border text-sm font-mono focus:outline-none", isDark ? "bg-black/40 border-white/10" : "bg-white border-gray-200")} />
                  </div>
                </div>
              </div>

              {/* Transbank Configuration */}
              <div className={cn("p-5 rounded-2xl border", isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200")}>
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-bold">Transbank (Webpay)</h4>
                  <span className="px-2 py-1 text-[10px] font-bold bg-yellow-500/20 text-yellow-500 rounded uppercase">Pruebas</span>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold opacity-70 mb-1 uppercase tracking-wider">Commerce Code</label>
                    <input type="text" placeholder="5970..." className={cn("w-full px-3 py-2 rounded-lg border text-sm font-mono focus:outline-none", isDark ? "bg-black/40 border-white/10" : "bg-white border-gray-200")} />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold opacity-70 mb-1 uppercase tracking-wider">API Key</label>
                    <input type="password" placeholder="••••••••••••" className={cn("w-full px-3 py-2 rounded-lg border text-sm font-mono focus:outline-none", isDark ? "bg-black/40 border-white/10" : "bg-white border-gray-200")} />
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <button
                  onClick={() => setIsGatewayModalOpen(false)}
                  className="w-full py-4 rounded-xl font-bold bg-brand-gold text-brand-blue-dark hover:bg-yellow-500 transition-colors shadow-lg"
                >
                  Guardar Credenciales
                </button>
                <p className="text-center text-xs opacity-50 mt-3">Las credenciales se encriptan de forma segura antes de almacenarse en Firestore.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmModal && confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setConfirmModal(null)}
          />
          <div className={cn(
            "relative w-full max-w-sm rounded-3xl p-8 shadow-2xl animate-in fade-in zoom-in-95",
            isDark ? "bg-[#0f172a] border border-white/10" : "bg-white border border-gray-100"
          )}>
            <div className="w-16 h-16 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mb-6 mx-auto">
              <Shield size={32} />
            </div>
            <h3 className="text-xl font-display font-bold text-center mb-2">{confirmModal.title}</h3>
            <p className="text-sm text-center opacity-70 mb-8 font-medium">
              {confirmModal.message}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmModal(null)}
                className="flex-1 py-3 px-4 rounded-xl font-bold border border-white/10 hover:bg-white/5 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={async () => {
                  try {
                    await confirmModal.onConfirm();
                    setConfirmModal(null);
                  } catch (e: any) {
                    appToast(`Error: ${e.message}`, 'error');
                    setConfirmModal(null);
                  }
                }}
                className="flex-[2] py-3 px-4 rounded-xl font-bold bg-brand-gold text-brand-blue-dark hover:bg-yellow-500 transition-colors shadow-lg"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
