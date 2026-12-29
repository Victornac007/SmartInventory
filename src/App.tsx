/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef, useCallback, Suspense, lazy } from 'react';
import { appToast, appConfirm, appPrompt } from './components/AppFeedbackProvider';
import { 
  LayoutDashboard, Briefcase, Gift, 
  Package, 
  Truck, 
  Plus, 
  Search, 
  MoreHorizontal, 
  Settings, ShieldAlert, 
  Sun, 
  Moon, 
  MessageCircle, 
  MoreVertical,
  Filter,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  AlertCircle,
  RotateCcw,
  CheckCircle2,
  Trash2,
  Edit2,
  X,
  History,
  Tags,
  Minus,
  Zap,
  Users,
  Eye,
  Barcode,
  Keyboard,
  GripVertical,
  ShoppingCart,
  Receipt,
  CreditCard,
  Banknote,
  Printer,
  Wallet,
  DollarSign,
  Download,
  TrendingUp,
  BellRing,
  Shield,
  Menu,
  BookOpen,
  Coffee,
  ClipboardList,
  Utensils,
  Store,
  Activity,
  Info,
  Clock,
  UserCheck,
  Wifi,
  WifiOff,
  LogOut,
  Globe,
  Maximize,
  Minimize,
  MonitorSmartphone,
  MonitorPlay,
  Send,
  MessageSquare,
  SlidersHorizontal,
  Scale,
  Camera,
  PackagePlus
} from 'lucide-react';
const LandingPage = lazy(() => import('./components/LandingPage').then(m => ({ default: m.LandingPage })));
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Cell,
  PieChart,
  Pie,
  LineChart,
  Line,
  Legend,
  CartesianGrid
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { Product, Category, Supplier, StockMovement, ProductType, Theme, MovementType, CartItem, CostHistoryEntry, Table, Order, OrderItem, Permission, DEFAULT_ROLE_PERMISSIONS, RecipeItem, PrintJob, AgreementTransaction, Sale } from './types';
import { SearchBar } from './components/Inventory/SearchBar';
import { AuthGuard } from './components/AuthGuard';
import { BrandLogo } from './components/BrandLogo';
import {
  ModuleLoadingSkeleton,
  FullScreenSkeleton,
  ModalLoadingSkeleton,
  getSkeletonVariantForModule,
  type SkeletonVariant,
} from './components/LoadingSkeleton';
import { useGenieMotion } from './lib/genieMotion';
import { applyThemeWithTransition, installThemeOriginTracker } from './lib/themeTransition';
import {
  type ColorPaletteId,
  applyColorPaletteToDocument,
  getStoredColorPalette,
  resolveColorPalette,
  getStoredAmbientLight,
  applyAmbientLightToDocument,
} from './lib/colorPalettes';
import { EmptyState } from './components/EmptyState';
import { TenantOnboardingWizard } from './components/TenantOnboardingWizard';
import { CreateTenantModal } from './components/CreateTenantModal';
import { ProductImagePicker } from './components/ProductImagePicker';
import { buildEscPosReceiptData, resolveReceiptConfig } from './lib/receiptLayout';
import { encodeLogoToEscPosRasterBase64 } from './lib/storeLogo';
import { ReceiptTemplateView } from './components/ReceiptTemplateView';
import { PosItemOptionsModal } from './components/PosItemOptionsModal';
import { PosSendOrderModal } from './components/PosSendOrderModal';
import { PosPendingOrdersModal } from './components/PosPendingOrdersModal';
import {
  buildCartLineKey,
  calculateOrderDispatchDelta,
  cartItemsToOrderItems,
  countUnsentCartUnits,
  formatElapsedSince,
  formatSaleQuantity,
  getCartItemKey,
  getCartItemUnitPrice,
  getModifiersSignature,
  isWeightProduct,
  mergeCartItem,
  orderItemsToCartItems,
  productHasVariants,
  resolveProductRoutingAreas,
  stripUndefinedFields,
} from './lib/posCartHelpers';
const TablesView = lazy(() => import('./components/TablesView').then(m => ({ default: m.TablesView })));
const MostradorView = lazy(() => import('./components/MostradorView').then(m => ({ default: m.MostradorView })));
const MonitorView = lazy(() => import('./components/MonitorView').then(m => ({ default: m.MonitorView })));

const getTimeSafe = (dateStr?: string | null) => {
  if (!dateStr) return 0;
  const t = new Date(dateStr).getTime();
  return isNaN(t) ? 0 : t;
};

const OrderModal = lazy(() => import('./components/OrderModal').then(m => ({ default: m.OrderModal })));
const MenuView = lazy(() => import('./components/MenuView').then(m => ({ default: m.MenuView })));
const KitchenView = lazy(() => import('./components/KitchenView').then(m => ({ default: m.KitchenView })));
const KitchenTicketModal = lazy(() => import('./components/KitchenTicketModal').then(m => ({ default: m.KitchenTicketModal })));
const PrinterSettings = lazy(() => import('./components/PrinterSettings').then(m => ({ default: m.PrinterSettings })));
const UserSettingsModal = lazy(() => import('./components/UserSettingsModal').then(m => ({ default: m.UserSettingsModal })));
const UserPermissionsModal = lazy(() => import('./components/UserPermissionsModal').then(m => ({ default: m.UserPermissionsModal })));
import { hasPermission, hasRole } from './lib/permissions';
import { useFirebaseSync } from './hooks/useFirebaseSync';
import { auth } from './firebase';
import { SubscriptionPaywall } from './components/SubscriptionPaywall';
const FinanceView = lazy(() => import('./components/FinanceView').then(m => ({ default: m.FinanceView })));
const DashboardFinanceOverview = lazy(() => import('./components/DashboardFinanceOverview').then(m => ({ default: m.DashboardFinanceOverview })));
const POSCashRegisterModal = lazy(() => import('./components/POSCashRegisterModal').then(m => ({ default: m.POSCashRegisterModal })));
const PaymentModal = lazy(() => import('./components/PaymentModal').then(m => ({ default: m.PaymentModal })));
const CustomersView = lazy(() => import('./components/CustomersView').then(m => ({ default: m.CustomersView })));
const DigitalSignageAdmin = lazy(() => import('./components/DigitalSignageAdmin').then(m => ({ default: m.DigitalSignageAdmin })));
const DigitalSignageViewer = lazy(() => import('./components/DigitalSignageViewer').then(m => ({ default: m.DigitalSignageViewer })));
const AgreementsView = lazy(() => import('./components/AgreementsView'));
const LoyaltyCampaignsView = lazy(() => import('./components/LoyaltyCampaignsView').then(m => ({ default: m.LoyaltyCampaignsView })));
const PublicMenuView = lazy(() => import('./components/PublicMenuView').then(m => ({ default: m.PublicMenuView })));
const PublicRewardsView = lazy(() => import('./components/PublicRewardsView').then(m => ({ default: m.PublicRewardsView })));
import { loadQzTray, isQzActive, withQzTimeout, withCrossTabPrintLock } from './services/printService';
import { useBarcodeScanner, playBarcodeBeep } from './hooks/useBarcodeScanner';
import type { CameraScanResult } from './components/CameraBarcodeScannerModal';
const CameraBarcodeScannerModal = lazy(() =>
  import('./components/CameraBarcodeScannerModal').then(m => ({ default: m.CameraBarcodeScannerModal }))
);
const InvoiceImportModal = lazy(() =>
  import('./components/InvoiceImportModal').then(m => ({ default: m.InvoiceImportModal }))
);
const CatalogImporterModal = lazy(() =>
  import('./components/CatalogImporterModal').then(m => ({ default: m.CatalogImporterModal }))
);
import { hasStarterCatalogForType } from './lib/starterCatalogs';

const SuperAdminDashboard = lazy(() => import('./components/SuperAdminDashboard').then(m => ({ default: m.SuperAdminDashboard })));
const AuditLogsView = lazy(() => import('./components/AuditLogsView').then(m => ({ default: m.AuditLogsView })));
import { PaginationWrapper } from './components/PaginationWrapper';

function ModuleLoadingFallback({ isDark, variant = 'dashboard' }: { isDark?: boolean; variant?: SkeletonVariant }) {
  return <ModuleLoadingSkeleton isDark={isDark} variant={variant} />;
}

export default function App() {
  const {
    isOffline,
    quotaExceeded,
    user,
    currentUserProfile,
    users,
    accessLogs = [],
    auditLogs = [],
    updateUserRole,
    updateUserPermissions,
    updateUserRolesAndPermissions,
    updateUserProfile,
    deleteUser,
    loading,
    authError,
    products,
    categories,
    suppliers,
    movements: stockMovements,
    sales,
    tables,
    orders,
    storeSettings,
    storeSettingsLoaded,
    hasTenant,
    currentTenant,
    cashSessions,
    cashTransactions,
    operatingExpenses,
    invitations,
    createInvitation,
    deleteInvitation,
    createTenant,
    assignTenantOwner,
    joinTenant,
    updateTenant,
    deleteTenant,
    tenants,
    assignUserToTenant,
    updateStoreSettings,
    addProduct,
    updateProduct,
    deleteProduct,
    addCategory,
    updateCategory,
    deleteCategory,
    bulkImportStarterItems,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    addMovement,
    processSaleTransaction,
    addSale,
    addTable,
    updateTable,
    deleteTable,
    addOrder,
    updateOrder,
    addCashSession,
    updateCashSession,
    addCashTransaction,
    updateCashTransaction,
    deleteCashTransaction,
    addOperatingExpense,
    deleteOperatingExpense,
    customers,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    companyAgreements,
    agreementTransactions,
    addCompanyAgreement,
    updateCompanyAgreement,
    deleteCompanyAgreement,
    addAgreementTransaction,
    deleteAgreementTransaction,
    processAgreementCharge,
    loyaltyCampaigns,
    addLoyaltyCampaign,
    updateLoyaltyCampaign,
    deleteLoyaltyCampaign,
    currentPlan,
    plans,
    addPlan,
    updatePlan,
    deletePlan,
    resetSalesData,
    printJobs = [],
    addPrintJob,
    claimPrintJob,
    updatePrintJob,
    deletePrintJob,
    displayScreens,
    addDisplayScreen,
    updateDisplayScreen,
    deleteDisplayScreen,
  } = useFirebaseSync();

  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  }, [categories]);

  const disabledModules = useMemo(() => storeSettings?.disabledModules || [], [storeSettings?.disabledModules]);
  const isModuleEnabled = useCallback((moduleId: string) => !disabledModules.includes(moduleId), [disabledModules]);

  const [isExploring, setIsExploring] = useState(false);
  const [displayViewerId, setDisplayViewerId] = useState<string | null>(() => new URLSearchParams(window.location.search).get('display'));
  const [publicMenuId] = useState<string | null>(() => new URLSearchParams(window.location.search).get('carta'));
  const [publicMenuTable] = useState<string | null>(() => new URLSearchParams(window.location.search).get('mesa'));
  const [publicRewardsId] = useState<string | null>(() => new URLSearchParams(window.location.search).get('recompensas'));

  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('theme') as Theme;
      if (savedTheme === 'light' || savedTheme === 'dark') {
        return savedTheme;
      }
    }
    return 'light'; // Default to light mode
  });


  const [navigationStyle, setNavigationStyle] = useState<'fixed' | 'collapsible' | 'top'>(() => {
    if (typeof window !== 'undefined') {
      const savedNavigationStyle = localStorage.getItem('navigationStyle') as 'fixed' | 'collapsible' | 'top';
      if (savedNavigationStyle === 'fixed' || savedNavigationStyle === 'collapsible' || savedNavigationStyle === 'top') {
        return savedNavigationStyle;
      }
    }
    return 'fixed';
  });

  const [showUserSettingsModal, setShowUserSettingsModal] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);
  const [selectedUserPermissions, setSelectedUserPermissions] = useState<string | null>(null);

  useEffect(() => {
    if (!isDrawerOpen && !isMobileMoreOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isMobileMoreOpen) setIsMobileMoreOpen(false);
        if (isDrawerOpen) setIsDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDrawerOpen, isMobileMoreOpen]);

  useEffect(() => {
    let lastShownAt = 0;
    const handlePermError = (ev: Event) => {
      const nowMs = Date.now();
      if (nowMs - lastShownAt < 4000) return;
      lastShownAt = nowMs;
      const detail = (ev as CustomEvent)?.detail;
      const op = detail?.operationType;
      if (op === 'create' || op === 'update' || op === 'delete' || op === 'write') {
        appToast('Permisos insuficientes para guardar este cambio. Verifica el rol del usuario o recarga la app.', 'error');
      }
    };
    window.addEventListener('firestore-permission-error', handlePermError);
    return () => window.removeEventListener('firestore-permission-error', handlePermError);
  }, []);


  useEffect(() => {
    if (currentUserProfile?.theme) {
      setTheme(currentUserProfile.theme);
      localStorage.setItem('theme', currentUserProfile.theme);
    } else if (currentTenant?.type === 'restaurant' && !localStorage.getItem('theme')) {
      setTheme('light');
      localStorage.setItem('theme', 'light');
    }
  }, [currentUserProfile?.theme, currentTenant?.type]);

  useEffect(() => {
    if (currentUserProfile?.navigationStyle) {
      setNavigationStyle(currentUserProfile.navigationStyle);
      localStorage.setItem('navigationStyle', currentUserProfile.navigationStyle);
    }
  }, [currentUserProfile?.navigationStyle]);

  useEffect(() => {
    installThemeOriginTracker();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('navigationStyle', navigationStyle);
  }, [navigationStyle]);

  const updateNavigationStyle = (style: 'fixed' | 'collapsible' | 'top') => {
    setNavigationStyle(style);
    if (user && updateUserProfile) {
      updateUserProfile({ navigationStyle: style }).catch(err => {
        console.error("Error setting navigationStyle persistent in Firestore: ", err);
      });
    }
  };

  const [colorPalette, setColorPalette] = useState<ColorPaletteId>(() => getStoredColorPalette());

  useEffect(() => {
    if (storeSettings?.colorPalette) {
      const next = resolveColorPalette(storeSettings.colorPalette);
      setColorPalette(next);
      applyColorPaletteToDocument(next);
    }
  }, [storeSettings?.colorPalette]);

  useEffect(() => {
    applyColorPaletteToDocument(colorPalette);
  }, [colorPalette]);

  const updateColorPalette = (nextPalette: ColorPaletteId) => {
    const safePalette = resolveColorPalette(nextPalette);
    setColorPalette(safePalette);
    applyColorPaletteToDocument(safePalette);
    if (updateStoreSettings && (isAdmin || isSuperAdmin)) {
      updateStoreSettings({ colorPalette: safePalette }).catch(err => {
        console.error("Error saving colorPalette in Firestore: ", err);
      });
    }
  };
  const [ambientLight, setAmbientLight] = useState<boolean>(() => getStoredAmbientLight());

  useEffect(() => {
    applyAmbientLightToDocument(ambientLight);
  }, [ambientLight]);

  const toggleAmbientLight = () => {
    setAmbientLight((prev) => {
      const next = !prev;
      applyAmbientLightToDocument(next);
      return next;
    });
  };
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const [activeModule, setActiveModule] = useState<'dashboard' | 'inventory' | 'suppliers' | 'users' | 'pos' | 'finances' | 'tables' | 'kitchen' | 'menu' | 'mostrador' | 'monitor' | 'printers' | 'customers' | 'agreements' | 'landing_preview' | 'auditLogs' | 'loyalty' | 'signage'>('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterSupplier, setFilterSupplier] = useState<string>('all');
  
  // Modals
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyProduct, setHistoryProduct] = useState<Product | null>(null);
  const [historyTab, setHistoryTab] = useState<'stock' | 'cost'>('stock');
  const [productVariants, setProductVariants] = useState<{name: string, priceModifier?: number}[]>([]);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [groupOrderQuantities, setGroupOrderQuantities] = useState<Record<string, number>>({});
  const [showCategoriesModal, setShowCategoriesModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [quickCountMode, setQuickCountMode] = useState(false);
  
  // Users state
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<string>('waiter');

  // POS State
  const [cart, setCart] = useState<CartItem[]>([]);

  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const base = item.product.price || 0;
      const mods = item.modifiers?.reduce((s, m) => s + (m.priceModifier || 0), 0) || 0;
      return sum + (base + mods) * item.quantity;
    }, 0);
  }, [cart]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentModalCustomerId, setPaymentModalCustomerId] = useState<string | null>(null);
  const [paymentModalMethod, setPaymentModalMethod] = useState<string | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [lastReceiptSnapshot, setLastReceiptSnapshot] = useState<{
    items: CartItem[];
    total: number;
    tipAmount: number;
    billingType: 'boleta' | 'factura' | 'exenta';
    paymentMethod: string;
    ticketNumber: number;
    date: string;
    customerData: { taxId?: string; name?: string; address?: string; activity?: string; email?: string; documentId?: string };
  } | null>(null);
  const [showPOSCashRegisterModal, setShowPOSCashRegisterModal] = useState(false);

  const paymentMethodsList = useMemo(() => {
    return storeSettings?.paymentMethods && storeSettings.paymentMethods.length > 0
      ? storeSettings.paymentMethods
      : ['Efectivo', 'Transferencia', 'Tarjeta', 'Amipass', 'Eden Red', 'Sodexo', 'Junaeb'];
  }, [storeSettings?.paymentMethods]);

  const [paymentMethod, setPaymentMethod] = useState<string>('Efectivo');

  useEffect(() => {
    if (storeSettings && storeSettings.currencyDecimals !== undefined) {
      (window as any).appCurrencyDecimals = storeSettings.currencyDecimals;
    }
  }, [storeSettings?.currencyDecimals]);

  useEffect(() => {
    if (paymentMethodsList.length > 0 && !paymentMethodsList.includes(paymentMethod)) {
      setPaymentMethod(paymentMethodsList[0]);
    }
  }, [paymentMethodsList, paymentMethod]);

  const [tipAmount, setTipAmount] = useState<number>(0);
  const [ticketNumber, setTicketNumber] = useState(1);

  // Synchronize ticket number dynamically with the highest ticket number in the database
  useEffect(() => {
    if (sales) {
      const maxNo = sales.reduce((max, s) => Math.max(max, s.ticketNumber || 0), 0);
      setTicketNumber(maxNo + 1);
    }
  }, [sales]);

  const [billingType, setBillingType] = useState<'boleta' | 'factura' | 'exenta'>('boleta');
  const [customerData, setCustomerData] = useState({ taxId: '', name: '', address: '', activity: '', email: '' });

  // Tables Module State
  const [showTableModal, setShowTableModal] = useState(false);
  const [editingTable, setEditingTable] = useState<Table | null>(null);
  const [activeTableForOrder, setActiveTableForOrder] = useState<{table: Table, order?: Order} | null>(null);

  const [pendingMergedOrders, setPendingMergedOrders] = useState<Order[]>([]);

  // POS Variant/Notes & Send-to-Preparation State
  const [activePosOrder, setActivePosOrder] = useState<{ order: Order; table?: Table } | null>(null);
  const [posOptionsModal, setPosOptionsModal] = useState<{
    isOpen: boolean;
    product: Product | null;
    mode: 'add' | 'edit';
    editingLineKey?: string;
    initialQuantity?: number;
    initialModifiers?: CartItem['modifiers'];
    initialNotes?: string;
  }>({ isOpen: false, product: null, mode: 'add' });
  const [showPosSendOrderModal, setShowPosSendOrderModal] = useState(false);
  const [showPosPendingOrdersModal, setShowPosPendingOrdersModal] = useState(false);

  const openPosOrdersCount = useMemo(
    () => orders.filter(o => o.status !== 'paid' && o.items && o.items.length > 0).length,
    [orders]
  );

  const posOrderItemsPreview = useMemo(
    () => cartItemsToOrderItems(cart, products),
    [cart, products]
  );

  const posDeltaItemsToSend = useMemo(() => {
    if (!activePosOrder) return posOrderItemsPreview;
    return calculateOrderDispatchDelta(posOrderItemsPreview, activePosOrder.order.items);
  }, [activePosOrder, posOrderItemsPreview]);

  const posUnsentUnitsCount = useMemo(
    () => countUnsentCartUnits(cart),
    [cart]
  );

  const handlePosProductSelect = useCallback((product: Product, forceOptions = false) => {
    if (forceOptions || productHasVariants(product) || isWeightProduct(product)) {
      setPosOptionsModal({
        isOpen: true,
        product,
        mode: 'add',
        initialQuantity: isWeightProduct(product) ? 0.25 : 1,
        initialModifiers: [],
        initialNotes: '',
      });
      return;
    }
    setCart(prev => mergeCartItem(prev, { product, quantity: 1 }));
  }, []);

  const handlePosEditCartLine = useCallback((item: CartItem) => {
    setPosOptionsModal({
      isOpen: true,
      product: item.product,
      mode: 'edit',
      editingLineKey: getCartItemKey(item),
      initialQuantity: item.quantity,
      initialModifiers: item.modifiers || [],
      initialNotes: item.notes || '',
    });
  }, []);

  const handleMergeAndPay = (tablesToMerge: Table[], ordersToMerge: Order[]) => {
    // Combine items for cart without prematurely marking orders as paid before payment confirms
    const newCartItems: CartItem[] = [];
    ordersToMerge.forEach(order => {
      order.items.forEach(item => {
        const p = products.find(prod => prod.id === item.productId);
        if (p) {
          newCartItems.push({
            product: p,
            quantity: item.quantity,
            notes: item.notes,
            modifiers: item.modifiers
          });
        }
      });
    });
    
    setPendingMergedOrders(ordersToMerge);
    setCart(newCartItems);
    setShowPaymentModal(true);
    showToast(`Unificando ${ordersToMerge.length} cuentas...`, 'info');
  };

  const [kitchenOrdersToPrint, setKitchenOrdersToPrint] = useState<{order: Order, tableName: string, area?: string, printerName?: string, items?: OrderItem[]}[]>([]);

  // Toast notifications system
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' | 'info' }>({ show: false, message: '', type: 'success' });
  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast(prev => prev.message === message ? { ...prev, show: false } : prev);
    }, 4000);
  }, []);

  const [isCloudPrintServer, setIsCloudPrintServer] = useState(() => {
    return localStorage.getItem('isCloudPrintServer') === 'true';
  });

  // Track processed cloud print jobs to avoid redundant modal triggering
  const processedPrintJobIdsRef = useRef<Set<string>>(new Set());
  const printStationIdRef = useRef<string>(`station_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const lastPrintDispatchRef = useRef<{ fingerprint: string; at: number } | null>(null);

  const hasRecentlyPrintedJob = (jobId: string): boolean => {
    try {
      const raw = localStorage.getItem('si360_printed_jobs_v1');
      if (!raw) return false;
      const list: { id: string; at: number }[] = JSON.parse(raw);
      const cutoff = Date.now() - 15 * 60 * 1000;
      return list.some(entry => entry.id === jobId && entry.at > cutoff);
    } catch {
      return false;
    }
  };

  const markJobLocallyPrinted = (jobId: string) => {
    try {
      const raw = localStorage.getItem('si360_printed_jobs_v1');
      const list: { id: string; at: number }[] = raw ? JSON.parse(raw) : [];
      const cutoff = Date.now() - 15 * 60 * 1000;
      const filtered = list.filter(entry => entry.at > cutoff && entry.id !== jobId);
      filtered.unshift({ id: jobId, at: Date.now() });
      localStorage.setItem('si360_printed_jobs_v1', JSON.stringify(filtered.slice(0, 100)));
    } catch {}
  };

  const acquireCrossTabLock = (lockId: string): boolean => {
    try {
      const key = `si360_qz_lock_${lockId}`;
      const existingRaw = localStorage.getItem(key);
      const nowMs = Date.now();
      if (existingRaw) {
        const parsed = JSON.parse(existingRaw);
        if (parsed?.owner !== printStationIdRef.current && nowMs - (parsed?.at || 0) < 30000) {
          return false;
        }
      }
      localStorage.setItem(key, JSON.stringify({ owner: printStationIdRef.current, at: nowMs }));
      return true;
    } catch {
      return true;
    }
  };

  // Listen for local changes to the print server setting
  useEffect(() => {
    const handleSettingsChange = () => {
      setIsCloudPrintServer(localStorage.getItem('isCloudPrintServer') === 'true');
    };
    window.addEventListener('cloudPrintServerSettingsChanged', handleSettingsChange);
    return () => window.removeEventListener('cloudPrintServerSettingsChanged', handleSettingsChange);
  }, []);

  // Printer settings
  const [showPrinterSettings, setShowPrinterSettings] = useState(false);
  const [printerStatus, setPrinterStatus] = useState<'disconnected' | 'connected' | 'error'>('disconnected');
  const qzPrintMutexRef = useRef<Promise<any>>(Promise.resolve());
  const storeSettingsRef = useRef(storeSettings);
  storeSettingsRef.current = storeSettings;

  const ensureQzConnected = async (): Promise<boolean> => {
    const qz = await loadQzTray();
    if (!(window as any).__qzSecurityConfigured) {
      qz.security.setCertificatePromise((resolve) => {
        resolve("");
      });
      qz.security.setSignaturePromise(() => {
        return (resolve) => {
          resolve("");
        };
      });
      (window as any).__qzSecurityConfigured = true;
    }

    if (!qz.websocket.isActive()) {
      try {
        await withQzTimeout(qz.websocket.connect({ retries: 1, delay: 0 } as any), 5000, 'connect');
        setPrinterStatus('connected');
      } catch (connErr) {
        console.warn('[QZ Background] Could not connect to QZ Tray on demand:', connErr);
        return false;
      }
    }
    return qz.websocket.isActive();
  };

  const resolvePrinterForJob = async (job: PrintJob): Promise<string | undefined> => {
    const payload = job.payload;
    const area = payload?.area;

    const isInvalidName = (name?: string | null) => {
      if (!name || !name.trim()) return true;
      const normalized = name.trim().toLowerCase();
      return (
        normalized === 'browser-fallback' ||
        normalized === 'navegador' ||
        normalized === 'caja fallback' ||
        normalized === 'caja' ||
        normalized === 'desconocida'
      );
    };

    let printerName: string | undefined = undefined;
    const candidateFromJob = job.printers?.[0];
    const candidateFromPayload = payload?.printerName;

    if (!isInvalidName(candidateFromJob)) {
      printerName = candidateFromJob!.trim();
    } else if (!isInvalidName(candidateFromPayload)) {
      printerName = candidateFromPayload!.trim();
    }

    if (!printerName) {
      const configuredPrinters = storeSettings?.printSettings?.printers || [];
      if (job.type === 'receipt' && !isInvalidName(storeSettings?.printSettings?.cashierPrinterName)) {
        printerName = storeSettings!.printSettings!.cashierPrinterName!.trim();
      }
      if (!printerName && area) {
        const byArea = configuredPrinters.find(p => !isInvalidName(p.name) && p.areas?.includes(area));
        if (byArea) printerName = byArea.name.trim();
      }
      if (!printerName) {
        const byGeneral = configuredPrinters.find(
          p => !isInvalidName(p.name) && (p.areas?.includes('general') || p.areas?.includes('kitchen'))
        );
        if (byGeneral) printerName = byGeneral.name.trim();
      }
      if (!printerName) {
        const firstValid = configuredPrinters.find(p => !isInvalidName(p.name));
        if (firstValid) printerName = firstValid.name.trim();
      }
    }

    if (!printerName) {
      const legacyCandidates = [
        job.type === 'receipt' ? storeSettings?.printSettings?.cashierPrinterName : undefined,
        job.type === 'receipt' ? storeSettings?.printSettings?.printerMapping?.cashier : undefined,
        storeSettings?.printSettings?.printerMapping?.kitchen,
        storeSettings?.printSettings?.kitchenPrinterIp,
        storeSettings?.printSettings?.cashierPrinterName,
        storeSettings?.printSettings?.printerMapping?.cashier
      ];
      const foundLegacy = legacyCandidates.find(c => !isInvalidName(c));
      if (foundLegacy) printerName = foundLegacy.trim();
    }

    if (!printerName && isQzActive()) {
      const qz = await loadQzTray();
      try {
        const defaultPrinter = await withQzTimeout(qz.printers.getDefault(), 3000, 'getDefault');
        if (defaultPrinter && String(defaultPrinter).trim()) {
          printerName = String(defaultPrinter).trim();
        }
      } catch {
        try {
          const allPrinters = await withQzTimeout(qz.printers.find(), 3000, 'findPrinters');
          if (Array.isArray(allPrinters) && allPrinters.length > 0) {
            printerName = String(allPrinters[0]).trim();
          } else if (typeof allPrinters === 'string' && String(allPrinters).trim()) {
            printerName = String(allPrinters).trim();
          }
        } catch (findErr) {
          console.warn('[QZ Background] Could not detect OS printers via QZ Tray:', findErr);
        }
      }
    }

    return printerName;
  };

  const getAreaDisplayNameForTicket = (area?: string): string => {
    if (!area) return 'COCINA';
    const customAreaObj = storeSettings?.kitchenAreas?.find(
      (ka: any) => ka.id === area || ka.name?.toLowerCase() === area.toLowerCase()
    );
    if (customAreaObj) return customAreaObj.name.toUpperCase();
    const defaults: Record<string, string> = {
      general: 'COCINA GENERAL',
      kitchen: 'COCINA',
      grill: 'PLANCHA / PARRILLA',
      plancha: 'PLANCHA',
      bar: 'BAR / BEBIDAS',
      sushi: 'SUSHI',
      caja: 'CAJA'
    };
    return (defaults[area] || area).toUpperCase();
  };

  const buildEscPosDataForJob = async (job: PrintJob): Promise<any[]> => {
    const payload = job.payload;
    if (!payload || !payload.order) return [];
    const order = payload.order;
    const tableName = payload.tableName || 'Mesa';
    const area = payload.area;
    let data: any[] = [];

    if (job.type === 'kitchen_ticket') {
      const displayArea = getAreaDisplayNameForTicket(area);
      const customHeader = storeSettings?.printSettings?.kitchenHeaderText?.trim();
      const headerTitle =
        !customHeader || customHeader.toUpperCase() === 'COMANDA COCINA'
          ? `COMANDA ${displayArea}`
          : `${customHeader} - ${displayArea}`;
      const orderNumStr = order.orderNumber ? `#${order.orderNumber}` : `#${String(order.id).slice(-4).toUpperCase()}`;
      const modeLabel = order.serviceMode === 'delivery' ? 'DELIVERY' : order.serviceMode === 'pickup' ? 'PARA RETIRAR' : '';

      data = [
        '\x1B\x40', // Init
        '\x1B\x61\x01', // Center
        headerTitle + '\n',
        `SECCION: ${displayArea}\n`,
        '----------------\n',
        `PEDIDO: ${orderNumStr}\n`,
        `MESA: ${tableName}\n`,
        ...(modeLabel ? [`MODALIDAD: ${modeLabel}\n`] : []),
        ...(order.scheduledTime ? [`HORA ENTREGA: ${order.scheduledTime}\n`] : []),
        ...(order.deliveryAddress ? [`DIR: ${order.deliveryAddress}\n`] : []),
        ...(order.contactPhone ? [`TEL: ${order.contactPhone}\n`] : []),
        `${new Date(order.updatedAt).toLocaleString()}\n`,
        '----------------\n\n',
        '\x1B\x61\x00', // Left aligned
      ];

      const itemsToPrint = payload.items && payload.items.length > 0 ? payload.items : order.items;
      itemsToPrint.forEach((item: any) => {
        data.push(`[${item.quantity}] ${item.name}\n`);
        if (item.modifiers) {
          item.modifiers.forEach((m: any) => data.push(`  + ${m.optionName}\n`));
        }
        if (item.notes) {
          data.push(`  Nota: ${item.notes}\n`);
        }
        data.push('\n');
      });

      const footer = storeSettings?.printSettings?.kitchenFooterText || '-- FIN DE COMANDA --';
      data.push('\x1B\x61\x01', footer + '\n', '\n\n\n\n\n', '\x1D\x56\x00');
    } else if (job.type === 'receipt') {
      const latestSettings = storeSettingsRef.current;
      const orderNumStr = order.orderNumber ? `#${String(order.orderNumber).padStart(5, '0')}` : `#${String(order.id).slice(-5).toUpperCase()}`;
      const modeLabel = order.serviceMode === 'delivery' ? 'DELIVERY' : order.serviceMode === 'pickup' ? 'PARA RETIRAR' : undefined;
      const itemsToPrint = payload.items && payload.items.length > 0 ? payload.items : order.items;
      const mappedItems = itemsToPrint.map((item: any) => {
        const modsPrice = item.modifiers?.reduce((s: number, m: any) => s + (m.priceModifier || 0), 0) || 0;
        const catalogProd = products.find(p => p.id === item.productId);
        return {
          quantity: item.quantity,
          name: item.name,
          unitPrice: (item.price || 0) + modsPrice,
          saleByWeight: Boolean(item.saleByWeight ?? catalogProd?.saleByWeight),
          modifiers: item.modifiers,
          notes: item.notes,
        };
      });
      const cartTotal = mappedItems.reduce((sum: number, item: any) => sum + item.unitPrice * item.quantity, 0);
      const billingTypeFromPayload = (payload as any).billingType as 'boleta' | 'factura' | 'exenta' | undefined;
      const docPrefix =
        payload.area === 'Boleta'
          ? billingTypeFromPayload === 'factura'
            ? 'FACTURA'
            : billingTypeFromPayload === 'exenta'
              ? 'DOC. EXENTO'
              : 'BOLETA'
          : 'PEDIDO';

      const resolvedLogoCfg = resolveReceiptConfig(latestSettings?.printSettings, latestSettings);
      const logoEscPosBase64 =
        resolvedLogoCfg.showLogo && latestSettings?.logoUrl
          ? await encodeLogoToEscPosRasterBase64(latestSettings.logoUrl, {
              paperSize: resolvedLogoCfg.paperSize,
              logoSize: resolvedLogoCfg.logoSize,
            })
          : null;

      data = buildEscPosReceiptData({
        printSettings: latestSettings?.printSettings,
        storeSettings: latestSettings,
        title: latestSettings?.printSettings?.receiptHeaderText || latestSettings?.legalName || 'PRECUENTA',
        ticketLabel: `${docPrefix} ${orderNumStr}`,
        dateStr: new Date().toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }),
        tableName: tableName || undefined,
        serviceModeLabel: modeLabel,
        scheduledTime: order.scheduledTime,
        deliveryAddress: order.deliveryAddress,
        contactPhone: order.contactPhone,
        paymentMethod: (payload as any).paymentMethod,
        customerData: (payload as any).customerData,
        items: mappedItems,
        total: cartTotal,
        logoEscPosBase64,
      });
    }

    return data;
  };

  const recordPrinterLog = (
    areaLabel: string,
    printerName: string,
    success: boolean,
    errorMsg?: string,
    meta?: { orderNumber?: string | number; tableName?: string; itemCount?: number; dispatchId?: string; blockedDuplicate?: boolean }
  ) => {
    try {
      const logsString = localStorage.getItem('printerLogs') || '[]';
      let logs = [];
      try { logs = JSON.parse(logsString); } catch(e) {}
      logs.unshift({
        timestamp: new Date().toISOString(),
        area: areaLabel,
        printerName,
        success,
        ...(errorMsg ? { errorMsg } : {}),
        ...(meta || {})
      });
      localStorage.setItem('printerLogs', JSON.stringify(logs.slice(0, 30)));
      window.dispatchEvent(new Event('printerLogUpdated'));
    } catch(e) {}
  };

  // Imprime un lote de comandas (ej. Cocina + Plancha) de forma atómica y serializada:
  // - Si varias secciones van a la MISMA impresora física, las envía en UN SOLO stream con corte automático (\x1D\x56\x00) entre cada sección.
  //   Así QZ Tray pide confirmación una sola vez y la impresora imprime y corta ambos tickets sin perder ninguno ni bloquear el puerto.
  // - Si van a impresoras distintas, las envía secuencialmente con pausa de estabilización y timeout.
  const printJobsBatchSilently = async (jobs: PrintJob[]): Promise<Set<string>> => {
    const runTask = async (): Promise<Set<string>> => {
      const printedIds = new Set<string>();
      if (!jobs || jobs.length === 0) return printedIds;

      const freshJobs = jobs.filter(j => {
        if (hasRecentlyPrintedJob(j.id)) {
          printedIds.add(j.id);
          return false;
        }
        return true;
      });
      if (freshJobs.length === 0) return printedIds;

      const connected = await ensureQzConnected();
      if (!connected) return printedIds;

      // Agrupar trabajos por impresora física destino
      const byPrinter = new Map<string, { printerName: string; jobs: PrintJob[]; combinedData: any[] }>();

      for (const job of freshJobs) {
        const printerName = await resolvePrinterForJob(job);
        if (!printerName) {
          recordPrinterLog(getAreaDisplayNameForTicket(job.payload?.area), 'Sin impresora', false, 'No se encontró impresora configurada', {
            orderNumber: job.payload?.order?.orderNumber,
            tableName: job.payload?.tableName,
            itemCount: job.payload?.items?.length,
            dispatchId: job.id
          });
          continue;
        }
        const jobData = await buildEscPosDataForJob(job);
        if (jobData.length === 0) continue;

        if (!byPrinter.has(printerName)) {
          byPrinter.set(printerName, { printerName, jobs: [], combinedData: [] });
        }
        const group = byPrinter.get(printerName)!;
        group.jobs.push(job);
        group.combinedData.push(...jobData);
      }

      const qz = await loadQzTray();
      const printerGroups = Array.from(byPrinter.values());
      for (let i = 0; i < printerGroups.length; i++) {
        const group = printerGroups[i];
        const isIP = /^(\d{1,3}\.){3}\d{1,3}$/.test(group.printerName);
        const config = qz.configs.create(isIP ? { host: group.printerName, port: 9100 } : group.printerName);
        const areasLabel = group.jobs.map(j => getAreaDisplayNameForTicket(j.payload?.area)).join(' + ');
        const firstJob = group.jobs[0];

        try {
          console.log(`[QZ Batch] Imprimiendo ${group.jobs.length} sección(es) (${areasLabel}) en ${group.printerName}...`);
          await withQzTimeout(qz.print(config, group.combinedData), 25000, `print:${group.printerName}`);
          group.jobs.forEach(j => {
            printedIds.add(j.id);
            markJobLocallyPrinted(j.id);
          });
          recordPrinterLog(areasLabel, group.printerName, true, undefined, {
            orderNumber: firstJob?.payload?.order?.orderNumber,
            tableName: firstJob?.payload?.tableName,
            itemCount: group.jobs.reduce((acc, j) => acc + (j.payload?.items?.length || 0), 0),
            dispatchId: group.jobs.map(j => j.id.slice(-5)).join(',')
          });
        } catch (err: any) {
          console.error(`[QZ Batch] Error al imprimir lote en ${group.printerName}:`, err);
          recordPrinterLog(areasLabel, group.printerName, false, err?.message || String(err), {
            orderNumber: firstJob?.payload?.order?.orderNumber,
            tableName: firstJob?.payload?.tableName,
            itemCount: group.jobs.reduce((acc, j) => acc + (j.payload?.items?.length || 0), 0),
            dispatchId: group.jobs.map(j => j.id.slice(-5)).join(',')
          });
        }

        // Pequeña pausa si hay otra impresora física distinta en el mismo pedido
        if (i < printerGroups.length - 1) {
          await new Promise(r => setTimeout(r, 300));
        }
      }

      return printedIds;
    };

    const nextPromise = qzPrintMutexRef.current.then(runTask, runTask);
    qzPrintMutexRef.current = nextPromise.catch(() => new Set<string>());
    return nextPromise;
  };

  const printJobSilently = async (job: PrintJob): Promise<boolean> => {
    const printedIds = await printJobsBatchSilently([job]);
    return printedIds.has(job.id);
  };

  // Heartbeat para detectar si hay más de una pestaña activa imprimiendo en la misma PC
  useEffect(() => {
    if (!isModuleEnabled('printers') || !(isCloudPrintServer || printerStatus === 'connected')) return;
    const stationId = printStationIdRef.current;
    const beat = () => {
      try {
        const raw = localStorage.getItem('si360_active_print_tabs_v1');
        const map: Record<string, number> = raw ? JSON.parse(raw) : {};
        const nowMs = Date.now();
        const cleaned: Record<string, number> = {};
        Object.entries(map).forEach(([k, ts]) => {
          if (nowMs - ts < 12000) cleaned[k] = ts;
        });
        cleaned[stationId] = nowMs;
        localStorage.setItem('si360_active_print_tabs_v1', JSON.stringify(cleaned));
      } catch {}
    };
    beat();
    const interval = setInterval(beat, 4000);
    return () => {
      clearInterval(interval);
      try {
        const raw = localStorage.getItem('si360_active_print_tabs_v1');
        if (raw) {
          const map = JSON.parse(raw);
          delete map[stationId];
          localStorage.setItem('si360_active_print_tabs_v1', JSON.stringify(map));
        }
      } catch {}
    };
  }, [isCloudPrintServer, printerStatus, isModuleEnabled]);

  // Monitor cloud print jobs in real-time with atomic Firestore transaction claim so two devices/tabs NEVER print the same job twice
  useEffect(() => {
    if (!(isCloudPrintServer || printerStatus === 'connected' || isQzActive()) || !isModuleEnabled('printers') || !printJobs || printJobs.length === 0) return;

    const pendingJobs = printJobs.filter(
      job =>
        job.status === 'pending' &&
        !processedPrintJobIdsRef.current.has(job.id) &&
        !hasRecentlyPrintedJob(job.id)
    );
    if (pendingJobs.length === 0) return;

    pendingJobs.forEach(j => processedPrintJobIdsRef.current.add(j.id));

    const processJobs = async () => {
      const claimedJobs: PrintJob[] = [];
      for (const job of pendingJobs) {
        const claimed = await withCrossTabPrintLock(job.id, printStationIdRef.current, () =>
          claimPrintJob(job.id, printStationIdRef.current)
        );
        if (claimed) {
          claimedJobs.push(job);
        }
      }

      if (claimedJobs.length === 0) return;

      // Imprimir todas las secciones reclamadas en un solo lote atómico
      const printedIds = await printJobsBatchSilently(claimedJobs);

      for (const job of claimedJobs) {
        if (printedIds.has(job.id)) {
          deletePrintJob(job.id);
        } else {
          const payload = job.payload;
          if (payload && payload.order) {
            setKitchenOrdersToPrint(prev => {
              if (prev.some(p => (p as any).printJobId === job.id)) return prev;
              return [...prev, {
                order: payload.order,
                tableName: payload.tableName || 'Mesa',
                area: job.type === 'receipt' ? 'Precuenta' : payload.area,
                printerName: job.type === 'receipt'
                  ? (storeSettings?.printSettings?.cashierPrinterName || 'Caja fallback')
                  : payload.printerName,
                items: payload.items || payload.order.items,
                printJobId: job.id
              } as any];
            });
          } else {
            deletePrintJob(job.id);
          }
        }
      }
    };

    processJobs();
  }, [isCloudPrintServer, printerStatus, printJobs, storeSettings?.printSettings]);

  const dispatchKitchenTicketsForOrder = (
    updatedOrder: Order,
    tableNameSnapshot: string,
    itemsToPrint: OrderItem[],
    targetAreaFilter?: string
  ) => {
    if (itemsToPrint.length === 0) {
      showToast("Pedido guardado.", "info");
      return;
    }

    const fingerprint = `${updatedOrder.id}|${targetAreaFilter || 'all'}|${itemsToPrint
      .map(it => `${it.productId}:${it.quantity}:${it.notes || ''}:${resolveProductRoutingAreas(it.productId, products, it.routingArea, it.routingArea2).join('+')}`)
      .sort()
      .join(';')}`;
    const nowMs = Date.now();
    if (
      lastPrintDispatchRef.current &&
      lastPrintDispatchRef.current.fingerprint === fingerprint &&
      nowMs - lastPrintDispatchRef.current.at < 4000
    ) {
      recordPrinterLog('Duplicado Bloqueado', 'Sistema', true, 'Envío repetido bloqueado automáticamente (< 4s)', {
        orderNumber: updatedOrder.orderNumber,
        tableName: tableNameSnapshot,
        itemCount: itemsToPrint.length,
        blockedDuplicate: true
      });
      showToast("Pedido guardado (envío duplicado prevenido).", "info");
      return;
    }
    lastPrintDispatchRef.current = { fingerprint, at: nowMs };

    const jobsMap = new Map<string, { printerName: string | undefined; area: string; items: OrderItem[] }>();
    const configuredPrinters = storeSettings.printSettings?.printers || [];

    itemsToPrint.forEach(item => {
      const allItemAreas = resolveProductRoutingAreas(item.productId, products, item.routingArea, item.routingArea2);
      const effectiveAreas = targetAreaFilter
        ? allItemAreas.filter(a => a === targetAreaFilter)
        : allItemAreas;

      effectiveAreas.forEach(itemArea => {
        let matchedPrinter = configuredPrinters.find(p => p.name?.trim() && p.areas?.includes(itemArea));

        if (!matchedPrinter && configuredPrinters.length > 0) {
          matchedPrinter =
            configuredPrinters.find(p => p.name?.trim() && (p.areas?.includes('general') || p.areas?.includes('kitchen'))) ||
            configuredPrinters.find(p => p.name?.trim());
        }

        const targetPrinterName =
          matchedPrinter?.name?.trim() ||
          storeSettings.printSettings?.printerMapping?.kitchen?.trim() ||
          storeSettings.printSettings?.kitchenPrinterIp?.trim() ||
          storeSettings.printSettings?.cashierPrinterName?.trim() ||
          storeSettings.printSettings?.printerMapping?.cashier?.trim();

        const key = itemArea;
        if (!jobsMap.has(key)) {
          jobsMap.set(key, {
            printerName: targetPrinterName,
            area: itemArea,
            items: []
          });
        }

        const job = jobsMap.get(key)!;
        const alreadyAdded = job.items.some(existing =>
          existing.productId === item.productId &&
          existing.notes === item.notes &&
          JSON.stringify(existing.modifiers) === JSON.stringify(item.modifiers)
        );
        if (!alreadyAdded) {
          job.items.push(item);
        }
      });
    });

    const createdJobs: { job: PrintJob; jobVal: { printerName: string | undefined; area: string; items: OrderItem[] } }[] = [];

    jobsMap.forEach((jobVal) => {
      const job: PrintJob = {
        id: `pj_${Date.now()}_${jobVal.area}_${Math.random().toString(36).substring(2, 7)}`,
        type: 'kitchen_ticket',
        printers: jobVal.printerName ? [jobVal.printerName] : [],
        dispatchKey: fingerprint,
        payload: {
          order: updatedOrder,
          tableName: tableNameSnapshot,
          area: jobVal.area,
          printerName: jobVal.printerName || '',
          items: jobVal.items
        },
        status: 'pending',
        createdAt: new Date().toISOString()
      };
      processedPrintJobIdsRef.current.add(job.id);
      createdJobs.push({ job, jobVal });
    });

    const sectionNames = createdJobs.map(c => getAreaDisplayNameForTicket(c.jobVal.area)).join(' + ');
    showToast(`Comanda enviada a ${sectionNames || 'preparación'}`, "success");

    (async () => {
      const isLocalPrintHost = isCloudPrintServer || printerStatus === 'connected' || isQzActive();
      if (!isLocalPrintHost) {
        createdJobs.forEach(({ job }) => addPrintJob(job));
        return;
      }

      const allBatchJobs = createdJobs.map(c => c.job);
      const printedIds = await printJobsBatchSilently(allBatchJobs);
      const unprinted = createdJobs.filter(c => !printedIds.has(c.job.id));

      if (unprinted.length > 0) {
        const combinedJobId = unprinted.map(u => u.job.id).join('_');
        setKitchenOrdersToPrint(prev => {
          if (prev.some(p => (p as any).printJobId === combinedJobId)) return prev;
          return [...prev, {
            order: updatedOrder,
            tableName: tableNameSnapshot,
            area: unprinted.map(u => u.jobVal.area).join(' + '),
            printerName: unprinted[0].jobVal.printerName,
            items: unprinted.flatMap(u => u.jobVal.items),
            sections: unprinted.map(u => u.jobVal),
            printJobId: combinedJobId,
            printJobIds: unprinted.map(u => u.job.id)
          } as any];
        });
      }
    })();
  };

  const handlePosConfirmSendToPrep = (payload: {
    label: string;
    serviceMode: 'counter' | 'pickup' | 'delivery';
    scheduledTime?: string;
    deliveryAddress?: string;
    contactPhone?: string;
    forceReprintAll?: boolean;
  }) => {
    if (cart.length === 0) return;

    const nowIso = new Date().toISOString();
    const rawOrderItems = cartItemsToOrderItems(cart, products);
    const previousItems = activePosOrder?.order.items || [];
    const itemsToPrint = payload.forceReprintAll
      ? rawOrderItems.map(i => ({ ...i }))
      : activePosOrder
        ? calculateOrderDispatchDelta(rawOrderItems, previousItems)
        : rawOrderItems.map(i => ({ ...i }));

    const printedItems: OrderItem[] = rawOrderItems.map(item => ({
      ...item,
      printedQty: item.quantity,
    }));

    const isUpdating = Boolean(activePosOrder?.order);
    let tableId = activePosOrder?.order.tableId || activePosOrder?.table?.id || '';
    let tableNameSnapshot = payload.label;
    let tableObjToSave: Table | null = null;

    if (!isUpdating) {
      tableId = `takeaway_pos_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      tableObjToSave = stripUndefinedFields<Table>({
        id: tableId,
        name: payload.label,
        isTakeaway: true,
        x: 0,
        y: 0,
        serviceMode: payload.serviceMode,
        scheduledTime: payload.scheduledTime,
        deliveryAddress: payload.deliveryAddress,
        contactPhone: payload.contactPhone,
      });
    } else if (activePosOrder?.table) {
      tableObjToSave = stripUndefinedFields<Table>({
        ...activePosOrder.table,
        name: payload.label,
        serviceMode: payload.serviceMode,
        scheduledTime: payload.scheduledTime,
        deliveryAddress: payload.deliveryAddress,
        contactPhone: payload.contactPhone,
      });
    }

    const existingNumbers = orders.map(o => o.orderNumber || 0).filter(n => n > 0);
    const nextOrderNumber = activePosOrder?.order.orderNumber || (existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 1);

    const orderToPersist: Order = stripUndefinedFields<Order>({
      ...(activePosOrder?.order || {}),
      id: activePosOrder?.order.id || `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      tableId,
      waiterId: activePosOrder?.order.waiterId || currentUserProfile?.id || 'caja',
      customerId: paymentModalCustomerId || activePosOrder?.order.customerId,
      customerName: payload.label,
      items: printedItems,
      status: activePosOrder?.order.status === 'preparing' || activePosOrder?.order.status === 'delivered'
        ? activePosOrder.order.status
        : 'pending',
      createdAt: activePosOrder?.order.createdAt || nowIso,
      updatedAt: nowIso,
      orderNumber: nextOrderNumber,
      serviceMode: payload.serviceMode,
      scheduledTime: payload.scheduledTime,
      deliveryAddress: payload.deliveryAddress,
      contactPhone: payload.contactPhone,
    });

    // Clear POS immediately so cashier can serve the next customer without waiting
    setShowPosSendOrderModal(false);
    setCart([]);
    setActivePosOrder(null);
    setPaymentModalCustomerId(null);
    setPaymentModalMethod(null);
    setTipAmount(0);

    // Persist table + order and dispatch routed tickets in the background
    if (tableObjToSave) {
      if (isUpdating) {
        void updateTable(tableObjToSave);
      } else {
        void addTable(tableObjToSave);
      }
    }

    if (isUpdating) {
      void updateOrder(orderToPersist).catch(err => {
        console.warn('Error updating POS order:', err);
        appToast('No se pudo actualizar la orden en el servidor.', 'error');
      });
    } else {
      void addOrder(orderToPersist);
    }

    if (itemsToPrint.length > 0) {
      dispatchKitchenTicketsForOrder(orderToPersist, tableNameSnapshot, itemsToPrint);
    } else {
      appToast(`Orden #${nextOrderNumber} actualizada`, 'success');
    }
  };

  // Auto-connect to QZ Tray on startup when printers module is enabled (dynamically loaded)
  useEffect(() => {
    if (!storeSettingsLoaded || !isModuleEnabled('printers')) return;
    const autoConnectQZ = async () => {
      try {
        const qz = await loadQzTray();
        qz.security.setCertificatePromise((resolve) => resolve(""));
        qz.security.setSignaturePromise(() => (resolve) => resolve(""));
        
        if (!qz.websocket.isActive()) {
          await qz.websocket.connect({
            host: 'localhost',
            secure: true,
            keepAlive: 60,
            retries: 1, // Minimize retries on startup for speed
            delay: 1
          });
        }
        setPrinterStatus('connected');
        console.log("Automatically connected to QZ Tray on startup!");
      } catch (err) {
        console.warn("Could not auto-connect to QZ Tray on startup:", err);
        setPrinterStatus('disconnected');
      }
    };
    autoConnectQZ();
  }, [storeSettingsLoaded, isModuleEnabled]);

  const openCashDrawer = async () => {
    if (storeSettings?.printSettings?.cashierOpenDrawer && storeSettings?.printSettings?.cashierPrinterName) {
      if (isQzActive()) {
        try {
          const qz = await loadQzTray();
          const printerName = storeSettings.printSettings.cashierPrinterName;
          const isIP = /^(\d{1,3}\.){3}\d{1,3}$/.test(printerName);
          const config = qz.configs.create(isIP ? { host: printerName, port: 9100 } : printerName);
          // ESC p m t1 t2 command to open drawer: ESC p 0 25 250
          await qz.print(config, ['\x1B\x70\x00\x19\xFA']);
          console.log("Cash drawer opened successfully via QZ Tray");
        } catch (err) {
          console.error("Failed to open cash drawer:", err);
        }
      } else {
        console.warn("Cannot open cash drawer: QZ Tray is not connected");
      }
    }
  };

  const triggerBrowserReceiptPrint = () => {
    const closeAfterPrint = () => {
      window.removeEventListener('afterprint', closeAfterPrint);
      setShowPrintModal(false);
      setLastReceiptSnapshot(null);
    };
    window.addEventListener('afterprint', closeAfterPrint, { once: true });
    window.print();
  };

  // Keep-Alive for TCP/IP printers
  useEffect(() => {
    if (!storeSettings?.printSettings?.networkKeepAlive || printerStatus !== 'connected') return;

    const intervalId = setInterval(async () => {
      try {
        if (!isQzActive()) return;
        const qz = await loadQzTray();
        const ips = storeSettings.printSettings?.printers
          ?.map(p => p.name)
          .filter(n => typeof n === 'string' && /^(\d{1,3}\.){3}\d{1,3}$/.test(n)) || [];
        
        const uniqueIps = Array.from(new Set(ips));
        
        for (const ip of uniqueIps) {
          try {
            const config = qz.configs.create({ host: ip, port: 9100 });
            await qz.print(config, ['\x00']);
          } catch (e) {
            console.error(`Keep-alive failed for ${ip}`, e);
          }
        }
      } catch (err) {
        console.error('Keep-alive ping error', err);
      }
    }, 30000); // Send ping every 30 seconds

    return () => clearInterval(intervalId);
  }, [storeSettings?.printSettings?.networkKeepAlive, storeSettings?.printSettings?.printers, printerStatus]);

  const [modalCost, setModalCost] = useState<number>(0);
  const [modalPrice, setModalPrice] = useState<number>(0);
  const [selectedRecipeItems, setSelectedRecipeItems] = useState<RecipeItem[]>([]);
  const [modalDestType, setModalDestType] = useState<string>('insumo');
  const [modalSaleByWeight, setModalSaleByWeight] = useState(false);
  const [modalImageUrl, setModalImageUrl] = useState<string | undefined>(undefined);
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  useEffect(() => {
    if (showProductModal) {
      setModalCost(editingProduct?.cost || 0);
      setModalPrice(editingProduct?.price || 0);
      setSelectedRecipeItems(editingProduct?.recipe || []);
      setModalDestType(editingProduct?.type || 'insumo');
      setModalSaleByWeight(Boolean(editingProduct?.saleByWeight));
      setModalImageUrl(editingProduct?.imageUrl);
      setShowNewCategoryInput(false);
      setNewCategoryName('');

      const variantsGroup = editingProduct?.modifierGroups?.find(g => g.name === 'Variantes simples');
      setProductVariants(variantsGroup ? variantsGroup.options : []);
    }
  }, [editingProduct, showProductModal]);

  const [scannedBarcodePending, setScannedBarcodePending] = useState<string | null>(null);
  const [scannerFlash, setScannerFlash] = useState(false);
  const [cameraScannerOpen, setCameraScannerOpen] = useState(false);
  const [cameraScannerEverOpened, setCameraScannerEverOpened] = useState(false);
  const [cameraScannerMode, setCameraScannerMode] = useState<'pos' | 'inventory' | 'fill'>('pos');
  const [invoiceImportOpen, setInvoiceImportOpen] = useState(false);
  const [invoiceImportEverOpened, setInvoiceImportEverOpened] = useState(false);
  const openInvoiceImport = useCallback(() => {
    setInvoiceImportEverOpened(true);
    setInvoiceImportOpen(true);
  }, []);
  const [catalogImporterOpen, setCatalogImporterOpen] = useState(false);
  const [catalogImporterEverOpened, setCatalogImporterEverOpened] = useState(false);
  const openCatalogImporter = useCallback(() => {
    setCatalogImporterEverOpened(true);
    setCatalogImporterOpen(true);
  }, []);
  const barcodeInputRef = useRef<HTMLInputElement | null>(null);
  const openCameraScanner = useCallback((mode: 'pos' | 'inventory' | 'fill') => {
    setCameraScannerMode(mode);
    setCameraScannerEverOpened(true);
    setCameraScannerOpen(true);
  }, []);
  const handleCameraBarcodeDetect = useCallback((rawBarcode: string): CameraScanResult => {
    const barcode = rawBarcode.trim();
    const product = products.find(
      p => p.barcode?.trim().toLowerCase() === barcode.toLowerCase() || p.id === barcode
    );

    if (cameraScannerMode === 'fill') {
      if (barcodeInputRef.current) {
        barcodeInputRef.current.value = barcode;
      }
      setScannedBarcodePending(barcode);
      return {
        matched: true,
        title: 'Código capturado',
        subtitle: barcode,
        closeModal: true,
      };
    }

    if (cameraScannerMode === 'pos') {
      if (!product) {
        return {
          matched: false,
          title: 'Producto no encontrado',
          subtitle: `Código: ${barcode}`,
        };
      }
      const needsModal = productHasVariants(product) || isWeightProduct(product);
      const formattedPrice = new Intl.NumberFormat('es-CL', {
        style: 'currency',
        currency: 'CLP',
        maximumFractionDigits: storeSettings?.currencyDecimals ?? 0,
      }).format(product.price ?? 0);
      handlePosProductSelect(product);
      setScannerFlash(true);
      setTimeout(() => setScannerFlash(false), 380);
      return {
        matched: true,
        title: product.name,
        subtitle: needsModal ? 'Selecciona peso o variante' : `${formattedPrice} · Agregado`,
        closeModal: needsModal,
      };
    }

    // Inventory lookup mode
    setScannerFlash(true);
    setTimeout(() => setScannerFlash(false), 450);
    if (product) {
      setEditingProduct(product);
      setShowProductModal(true);
      return {
        matched: true,
        title: product.name,
        subtitle: 'Abriendo ficha del producto',
        closeModal: true,
      };
    }
    setScannedBarcodePending(barcode);
    setEditingProduct(null);
    setShowProductModal(true);
    return {
      matched: false,
      title: 'Código nuevo',
      subtitle: 'Abriendo registro de producto',
      closeModal: true,
    };
  }, [cameraScannerMode, products, storeSettings?.currencyDecimals, handlePosProductSelect]);
  const [dialogState, setDialogState] = useState<{
    isOpen: boolean;
    type: 'confirm' | 'error';
    title: string;
    message: string;
    onConfirm?: () => void;
  }>({ isOpen: false, type: 'confirm', title: '', message: '' });

  // Button-origin Genie animations for inline modals
  const productGenie = useGenieMotion(showProductModal);
  const supplierGenie = useGenieMotion(showSupplierModal);
  const historyGenie = useGenieMotion(showHistoryModal && Boolean(historyProduct));
  const whatsAppGenie = useGenieMotion(showWhatsAppModal);
  const categoriesGenie = useGenieMotion(showCategoriesModal);
  const printGenie = useGenieMotion(showPrintModal);
  const dialogGenie = useGenieMotion(dialogState.isOpen);

  // Non-blocking directional transition + shimmer reveal overlay on module switches
  const [isModuleSkeletonVisible, setIsModuleSkeletonVisible] = useState(false);
  const [moduleSkeletonOpacity, setModuleSkeletonOpacity] = useState(0);
  const [tabDirection, setTabDirection] = useState<1 | -1 | 0>(0);
  const prevActiveModuleRef = useRef<string>(activeModule);
  const mainContentScrollRef = useRef<HTMLDivElement | null>(null);
  const hasMountedModuleRef = useRef(false);
  useEffect(() => {
    if (!hasMountedModuleRef.current) {
      hasMountedModuleRef.current = true;
      prevActiveModuleRef.current = activeModule;
      return;
    }

    const prevMod = prevActiveModuleRef.current;
    prevActiveModuleRef.current = activeModule;

    // Reset viewport scroll position when changing tabs
    if (mainContentScrollRef.current) {
      mainContentScrollRef.current.scrollTo({ top: 0 });
    }

    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setTabDirection(0);
      setIsModuleSkeletonVisible(false);
      setModuleSkeletonOpacity(0);
      return;
    }

    const moduleSequence = [
      'dashboard', 'pos', 'tables', 'mostrador', 'monitor', 'kitchen',
      'menu', 'inventory', 'suppliers', 'customers', 'agreements',
      'loyalty', 'finances', 'printers', 'signage', 'auditLogs', 'users', 'landing_preview'
    ];
    const prevIdx = moduleSequence.indexOf(prevMod);
    const nextIdx = moduleSequence.indexOf(activeModule);
    if (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) {
      setTabDirection(nextIdx > prevIdx ? 1 : -1);
    } else {
      setTabDirection(0);
    }

    const isFastOpView =
      activeModule === 'pos' ||
      activeModule === 'tables' ||
      activeModule === 'mostrador' ||
      activeModule === 'kitchen' ||
      activeModule === 'monitor';

    // Show a brief non-blocking shimmer overlay while the new tab mounts ONCE underneath
    setIsModuleSkeletonVisible(true);
    setModuleSkeletonOpacity(0.92);
    let fadeRaf2 = 0;
    const fadeRaf1 = window.requestAnimationFrame(() => {
      fadeRaf2 = window.requestAnimationFrame(() => {
        setModuleSkeletonOpacity(0);
      });
    });
    const timer = window.setTimeout(() => {
      setIsModuleSkeletonVisible(false);
    }, isFastOpView ? 180 : 240);

    return () => {
      window.cancelAnimationFrame(fadeRaf1);
      if (fadeRaf2) window.cancelAnimationFrame(fadeRaf2);
      window.clearTimeout(timer);
    };
  }, [activeModule]);

  const DEFAULT_DASHBOARD_LAYOUT = ['stats', 'finance_overview', 'trend', 'critical', 'cost_alerts', 'expiry_alerts', 'scanner'];
  const [dashboardLayout, setDashboardLayout] = useState<string[]>(DEFAULT_DASHBOARD_LAYOUT);

  const [cameFromLandingPreselection] = useState<boolean>(() => {
    try {
      const preselected = localStorage.getItem('si360_preselected_business_type');
      return preselected === 'restaurant' || preselected === 'pharmacy' || preselected === 'generic';
    } catch {
      return false;
    }
  });
  const [preselectedBusinessType] = useState<'generic' | 'pharmacy' | 'restaurant'>(() => {
    try {
      const preselected = localStorage.getItem('si360_preselected_business_type');
      if (preselected === 'restaurant' || preselected === 'pharmacy' || preselected === 'generic') {
        return preselected;
      }
    } catch {}
    return 'generic';
  });
  const [showCreateTenantModal, setShowCreateTenantModal] = useState<boolean>(false);

  useEffect(() => {
    if (currentUserProfile?.dashboardLayout && currentUserProfile.dashboardLayout.length > 0) {
      // Merge with default to ensure all widgets are present
      const savedLayout = [...currentUserProfile.dashboardLayout];
      const missing = DEFAULT_DASHBOARD_LAYOUT.filter(id => !savedLayout.includes(id));
      if (missing.includes('finance_overview')) {
        const statsIdx = savedLayout.indexOf('stats');
        const insertIdx = statsIdx >= 0 ? statsIdx + 1 : 0;
        savedLayout.splice(insertIdx, 0, 'finance_overview');
      }
      const remainingMissing = missing.filter(id => id !== 'finance_overview');
      setDashboardLayout([...savedLayout, ...remainingMissing]);
    }
  }, [currentUserProfile?.dashboardLayout]);

  const onDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const onDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if(isReadOnly) return;
    const sourceId = e.dataTransfer.getData('text/plain');
    if (sourceId && sourceId !== targetId) {
      const newLayout = [...dashboardLayout];
      const sourceIndex = newLayout.indexOf(sourceId);
      const targetIndex = newLayout.indexOf(targetId);
      newLayout.splice(sourceIndex, 1);
      newLayout.splice(targetIndex, 0, sourceId);
      setDashboardLayout(newLayout);
      updateUserProfile({ dashboardLayout: newLayout });
    }
  };

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (activeModule === 'inventory' && isModuleEnabled('inventory')) {
        const hasCritical = products.some(p => p.currentStock < p.minStock);
        if (hasCritical) {
          e.preventDefault();
          e.returnValue = ''; // Standard way to show prompt
          return '';
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [activeModule, isModuleEnabled, products]);

  // Firebase syncs everything automatically
  
  useBarcodeScanner((barcode) => {
    if (cameraScannerOpen || invoiceImportOpen || catalogImporterOpen || showProductModal || showHistoryModal || showCategoriesModal || showSupplierModal || dialogState.isOpen || showWhatsAppModal) {
       return;
    }
    setScannerFlash(true);
    setTimeout(() => setScannerFlash(false), 500);
    // Beep sound (singleton AudioContext)
    playBarcodeBeep();

    const product = products.find(p => p.barcode === barcode || p.id === barcode);
    if (activeModule === 'pos') {
      if (product) {
        handlePosProductSelect(product);
      } else {
        setDialogState({
          isOpen: true,
          type: 'error',
          title: 'Producto No Encontrado',
          message: 'No se ha encontrado ningún producto con ese código de barras en el inventario.',
        });
      }
      return;
    }

    if (product) {
      setEditingProduct(product);
      setShowProductModal(true);
    } else {
      setScannedBarcodePending(barcode);
      setEditingProduct(null);
      setShowProductModal(true);
    }
  });


  // --- CRUD Logic ---
  const handleSaveProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isReadOnly || isSaving) return;
    setIsSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      const newStockValue = Number(formData.get('currentStock'));
      
      let categoryId = formData.get('categoryId') as string;
      let supplierId = formData.get('supplierId') as string;

      if (!categoryId) {
        const existingGen = categories.find(c => c.name.toLowerCase() === 'general' || c.id === 'cat_general');
        if (existingGen) {
          categoryId = existingGen.id;
        } else {
          const newGenId = 'cat_general';
          try {
            await addCategory({ id: newGenId, name: 'General' });
            categoryId = newGenId;
          } catch (err) {
            categoryId = 'cat_general';
          }
        }
      } else if (categoryId === 'CREATE_NEW') {
        const newCatName = formData.get('newCategoryName') as string;
        if (!newCatName || !newCatName.trim()) {
          setDialogState({
            isOpen: true,
            type: 'error',
            title: 'Nombre de Categoría Requerido',
            message: 'Debe ingresar un nombre válido para la nueva categoría que desea crear.',
          });
          return;
        }
        const newCatId = `cat_${Date.now()}`;
        try {
          await addCategory({ id: newCatId, name: newCatName.trim() });
          categoryId = newCatId;
        } catch (err) {
          setDialogState({
            isOpen: true,
            type: 'error',
            title: 'Error al Crear Categoría',
            message: 'Hubo un problema al crear la categoría de forma automática en el servidor.',
          });
          return;
        }
      }

      if (!supplierId) {
        const existingSup = suppliers.find(s => s.name.toLowerCase() === 'general' || s.id === 'sup_general');
        if (existingSup) {
          supplierId = existingSup.id;
        } else {
          const newSupId = 'sup_general';
          try {
            await addSupplier({ 
              id: newSupId, 
              name: 'General', 
              contactName: 'Administrador', 
              phone: '000000000'
            });
            supplierId = newSupId;
          } catch (err) {
            supplierId = 'sup_general';
          }
        }
      }

      const newCost = Number(formData.get('cost') || 0);
      const newPrice = Number(formData.get('price') || 0);

      const destType = (formData.get('destination') as string);
      const reqPresc = formData.get('requiresPrescription') === 'on';
      const routingArea = formData.get('routingArea') as Product['routingArea'];
      const routingArea2 = (formData.get('routingArea2') as string) || undefined;
      const activeIngredient = formData.get('activeIngredient') as string;
      const laboratory = formData.get('laboratory') as string;
      const presentation = formData.get('presentation') as string;

      const trimmedName = (formData.get('name') as string).trim();
      if (!trimmedName) {
        setDialogState({
          isOpen: true,
          type: 'error',
          title: 'Nombre Inválido',
          message: 'El nombre del producto no puede estar vacío.'
        });
        return;
      }

      // Check duplicate name
      if (!editingProduct && products.some(p => p.name.toLowerCase() === trimmedName.toLowerCase())) {
        setDialogState({
          isOpen: true,
          type: 'error',
          title: 'Producto Duplicado',
          message: 'Ya existe un producto con este nombre exacto.'
        });
        return;
      }

      let updatedModifierGroups = editingProduct?.modifierGroups || [];
      const validVariants = productVariants.filter(v => v.name.trim() !== '');
      updatedModifierGroups = updatedModifierGroups.filter(g => g.name !== 'Variantes simples');
      
      if (validVariants.length > 0) {
        updatedModifierGroups.push({
          id: `mg_var_${Date.now()}`,
          name: 'Variantes simples',
          isRequired: false,
          allowMultiple: false,
          options: validVariants
        });
      }

      const newProduct: Product = {
        id: editingProduct?.id || `p${Date.now()}`,
        name: trimmedName,
        categoryId,
        type: destType ? (destType as ProductType) : (formData.get('type') as ProductType),
        unit: formData.get('unit') as string,
        minStock: Number(formData.get('minStock')),
        currentStock: newStockValue,
        supplierId,
        barcode: (formData.get('barcode') as string) || undefined,
        cost: newCost,
        price: newPrice,
        recipe: modalDestType === 'final' ? selectedRecipeItems : undefined,
        modifierGroups: updatedModifierGroups.length > 0 ? updatedModifierGroups : undefined,
        costHistory: editingProduct?.costHistory || [],
        requiresPrescription: reqPresc,
        activeIngredient,
        laboratory,
        presentation,
        routingArea,
        routingArea2,
        saleByWeight: modalSaleByWeight,
        ...(modalImageUrl
          ? { imageUrl: modalImageUrl }
          : editingProduct?.imageUrl
            ? { imageUrl: '' }
            : {})
      };

      const previousCost = editingProduct?.cost || 0;
      const previousPrice = editingProduct?.price || 0;
      if (newCost !== previousCost || newPrice !== previousPrice) {
        const historyEntry: CostHistoryEntry = {
          date: new Date().toISOString(),
          previousCost: previousCost,
          newCost: newCost,
          previousPrice: previousPrice,
          newPrice: newPrice
        };
        newProduct.costHistory = [...(newProduct.costHistory || []), historyEntry];
      }

      // Record movement if stock changed
      const previousStock = editingProduct?.currentStock || 0;
      if (newStockValue !== previousStock) {
        const difference = newStockValue - previousStock;
        const movement: StockMovement = {
          id: `m${Date.now()}`,
          productId: newProduct.id,
          date: new Date().toISOString(),
          type: difference > 0 ? 'In' : 'Out',
          quantity: Math.abs(difference),
          previousStock,
          newStock: newStockValue,
          note: editingProduct ? 'Ajuste manual desde edición' : 'Stock inicial (Registro)',
          batchNumber: (formData.get('batchNumber') as string) || undefined,
          expiryDate: (formData.get('expiryDate') as string) || undefined
        };
        await addMovement(movement);
      }

      if (editingProduct) {
        await updateProduct(editingProduct.id, newProduct);
        setScannedBarcodePending(null);
        setShowProductModal(false);
        setEditingProduct(null);
      } else {
        await addProduct(newProduct);
        setScannedBarcodePending(null);
        setShowProductModal(false);
        setEditingProduct(null);
      }
    } catch(err: any) {
      appToast(err.message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProduct = (id: string) => {
    if (isReadOnly) return;
    setDialogState({
      isOpen: true,
      type: 'confirm',
      title: 'Eliminar Producto',
      message: '¿Está seguro de eliminar este producto? Esta acción no se puede deshacer.',
      onConfirm: () => {
        deleteProduct(id);
        setDialogState(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleQuickStockChange = (product: Product, amount: number) => {
    if (isReadOnly) return;
    const newStock = Math.max(0, product.currentStock + amount);
    if (newStock === product.currentStock) return;

    updateProduct(product.id, { currentStock: newStock });
    
    const movementType: MovementType = amount > 0 ? 'Adjustment' : 'Adjustment';
    const note = amount > 0 ? 'Conteo rápido: Ingreso manual' : 'Conteo rápido: Egreso manual';
    
    addMovement({
      id: `m${Date.now()}`,
      productId: product.id,
      date: new Date().toISOString(),
      type: movementType,
      quantity: Math.abs(amount),
      previousStock: product.currentStock,
      newStock: newStock,
      note
    });
  };

  const handleSaveSupplier = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isReadOnly || isSaving) return;
    setIsSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      const newSupplier: Supplier = {
        id: editingSupplier?.id || `sup${Date.now()}`,
        name: (formData.get('name') as string).trim(),
        contactName: formData.get('contactName') as string,
        phone: formData.get('phone') as string,
      };

      if (!newSupplier.name) {
          setDialogState({
            isOpen: true,
            type: 'error',
            title: 'Nombre de proveedor requerido',
            message: 'El nombre del proveedor no puede estar vacío.'
          });
          return;
      }

      if (editingSupplier) {
        await updateSupplier(editingSupplier.id, newSupplier);
      } else {
        await addSupplier(newSupplier);
      }
      setShowSupplierModal(false);
      setEditingSupplier(null);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSupplier = (id: string) => {
    if (isReadOnly) return;
    // Check if supplier has products
    const hasProducts = products.some(p => p.supplierId === id);
    if (hasProducts) {
      setDialogState({
        isOpen: true,
        type: 'error',
        title: 'Acción Denegada',
        message: 'No se puede eliminar un proveedor que tiene productos asociados.',
      });
      return;
    }
    setDialogState({
      isOpen: true,
      type: 'confirm',
      title: 'Eliminar Proveedor',
      message: '¿Está seguro de eliminar este proveedor? Esta acción no se puede deshacer.',
      onConfirm: () => {
        deleteSupplier(id);
        setDialogState(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const handleSaveCategory = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isReadOnly || isSaving) return;
    setIsSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      const name = (formData.get('name') as string).trim();
      if (!name) return; // Prevent empty names
      // Prevent duplicate exact names
      if (!editingCategory && categories.some(cat => cat.name.toLowerCase() === name.toLowerCase())) {
          setDialogState({
              isOpen: true,
              type: 'error',
              title: 'Categoría Duplicada',
              message: 'Ya existe una categoría con este nombre exacto.'
          });
          return;
      }
      if (editingCategory) {
        await updateCategory(editingCategory.id, { ...editingCategory, name });
        setEditingCategory(null);
      } else {
        await addCategory({ id: `cat${Date.now()}`, name });
      }
      e.currentTarget.reset();
    } finally {
      setIsSaving(false);
    }
  };

  const updateOrderStatus = (orderId: string, status: Order['status']) => {
    const order = orders.find(o => o.id === orderId);
    if (order) {
      void updateOrder({ ...order, status, updatedAt: new Date().toISOString() }).catch(err => {
        console.warn('Error updating order status:', err);
      });
    }
  };

  const handleMoveCategoryUp = (id: string) => {
    const idx = sortedCategories.findIndex(c => c.id === id);
    if (idx > 0) {
      const prev = sortedCategories[idx - 1];
      const curr = sortedCategories[idx];
      updateCategory(curr.id, { sortOrder: prev.sortOrder || idx - 1 });
      updateCategory(prev.id, { sortOrder: curr.sortOrder || idx });
    }
  };

  const handleMoveCategoryDown = (id: string) => {
    const idx = sortedCategories.findIndex(c => c.id === id);
    if (idx < sortedCategories.length - 1) {
      const next = sortedCategories[idx + 1];
      const curr = sortedCategories[idx];
      updateCategory(curr.id, { sortOrder: next.sortOrder || idx + 1 });
      updateCategory(next.id, { sortOrder: curr.sortOrder || idx });
    }
  };

  const handleDeleteCategory = (id: string) => {
    if (isReadOnly) return;
    if (products.some(p => p.categoryId === id)) {
      setDialogState({
        isOpen: true,
        type: 'error',
        title: 'Acción Denegada',
        message: 'No se puede eliminar una categoría que tiene productos o insumos asociados.',
      });
      return;
    }
    setDialogState({
      isOpen: true,
      type: 'confirm',
      title: 'Eliminar Categoría',
      message: '¿Está seguro de eliminar esta categoría? Esta acción no se puede deshacer.',
      onConfirm: () => {
        deleteCategory(id);
        setDialogState(prev => ({ ...prev, isOpen: false }));
      }
    });
  };

  const filteredProducts = useMemo(() => {
    if (activeModule !== 'inventory' || !isModuleEnabled('inventory')) return [];
    const supplierMap = new Map<string, string>();
    suppliers.forEach(s => supplierMap.set(s.id, s.name));
    const lowerSearch = searchTerm.toLowerCase();
    return products.filter(p => {
      const supplierName = supplierMap.get(p.supplierId) || '';
      const matchesSearch = !lowerSearch || `${p.name} ${supplierName}`.toLowerCase().includes(lowerSearch);
      const matchesCategory = filterCategory === 'all' || p.categoryId === filterCategory;
      const matchesType = filterType === 'all' || p.type === filterType;
      const matchesSupplier = filterSupplier === 'all' || p.supplierId === filterSupplier;
      return matchesSearch && matchesCategory && matchesType && matchesSupplier;
    });
  }, [activeModule, isModuleEnabled, products, suppliers, searchTerm, filterCategory, filterType, filterSupplier]);

  const productSalesCount = useMemo(() => {
    if (sales.length === 0 || (!isModuleEnabled('pos') && !isModuleEnabled('tables') && !isModuleEnabled('mostrador'))) {
      return {};
    }
    const counts: Record<string, number> = {};
    sales.forEach(sale => {
      sale.items.forEach(item => {
         counts[item.productId] = (counts[item.productId] || 0) + item.quantity;
      });
    });
    return counts;
  }, [sales, isModuleEnabled]);

  const [posCategoryFilter, setPosCategoryFilter] = useState<string>('all');

  const posCategories = useMemo(() => {
    if (activeModule !== 'pos' || !isModuleEnabled('pos')) return [];
    const activeCatIds = new Set(
      products
        .filter(p => currentTenant?.type !== 'restaurant' || p.type !== 'insumo')
        .map(p => p.categoryId)
        .filter(Boolean)
    );
    return sortedCategories.filter(c => activeCatIds.has(c.id));
  }, [activeModule, isModuleEnabled, products, currentTenant?.type, sortedCategories]);

  const posFilteredProducts = useMemo(() => {
    if (activeModule !== 'pos' || !isModuleEnabled('pos')) return [];
    const q = searchTerm.trim().toLowerCase();
    return products
      .filter(p => !q || p.name.toLowerCase().includes(q) || p.barcode === searchTerm)
      .filter(p => currentTenant?.type !== 'restaurant' || p.type !== 'insumo')
      .filter(p => posCategoryFilter === 'all' || p.categoryId === posCategoryFilter)
      .sort((a, b) => (productSalesCount[b.id] || 0) - (productSalesCount[a.id] || 0))
      .slice(0, posCategoryFilter === 'all' && !q ? 48 : 80);
  }, [activeModule, isModuleEnabled, products, searchTerm, currentTenant?.type, productSalesCount, posCategoryFilter]);

  const [trendFilterType, setTrendFilterType] = useState<'all' | 'category' | 'supplier' | 'product'>('all');
  const [trendFilterValue, setTrendFilterValue] = useState<string>('all');

  const trendData = useMemo(() => {
    if (activeModule !== 'dashboard' || !isModuleEnabled('dashboard')) return [];
    let filteredMovements = stockMovements;
    if (trendFilterType !== 'all' && trendFilterValue !== 'all') {
      filteredMovements = filteredMovements.filter(m => {
        const product = products.find(p => p.id === m.productId);
        if (!product) return false;
        
        if (trendFilterType === 'category') return product.categoryId === trendFilterValue;
        if (trendFilterType === 'supplier') return product.supplierId === trendFilterValue;
        if (trendFilterType === 'product') return product.id === trendFilterValue;
        return true;
      });
    }

    const dateMap: Record<string, { date: string, Ingresos: number, Egresos: number }> = {};
    const today = new Date();
    today.setHours(0,0,0,0);
    
    // Generate dates for the last 30 days
    for (let i = 29; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const dStr = d.toISOString().split('T')[0];
        dateMap[dStr] = { date: dStr.split('-').slice(1).join('/'), Ingresos: 0, Egresos: 0, _rawDate: dStr } as any; 
    }

    filteredMovements.forEach(m => {
      const parsedDate = new Date(m.date);
      const dStr = m.date.substring(0, 10); // get YYYY-MM-DD reliably assuming it's valid ISO

      if (dateMap[dStr]) {
          if (m.type === 'In' || (m.type === 'Adjustment' && m.newStock > m.previousStock)) {
              dateMap[dStr].Ingresos += Math.abs(m.quantity);
          } else if (m.type === 'Out' || (m.type === 'Adjustment' && m.newStock < m.previousStock)) {
              dateMap[dStr].Egresos += Math.abs(m.quantity);
          }
      } else {
        // if movement was today or before, check if string matches
        const dStrFromDate = isNaN(parsedDate.getTime()) ? m.date.split('T')[0] : parsedDate.toISOString().split('T')[0];
        if (dateMap[dStrFromDate]) {
          if (m.type === 'In' || (m.type === 'Adjustment' && m.newStock > m.previousStock)) {
              dateMap[dStrFromDate].Ingresos += Math.abs(m.quantity);
          } else if (m.type === 'Out' || (m.type === 'Adjustment' && m.newStock < m.previousStock)) {
              dateMap[dStrFromDate].Egresos += Math.abs(m.quantity);
          }
        }
      }
    });

    return Object.values(dateMap).sort((a: any, b: any) => a._rawDate.localeCompare(b._rawDate));
  }, [activeModule, isModuleEnabled, stockMovements, products, trendFilterType, trendFilterValue]);

  const criticalProducts = useMemo(() => {
    if (activeModule !== 'dashboard' && activeModule !== 'inventory' && !showWhatsAppModal) return [];
    if (!isModuleEnabled('dashboard') && !isModuleEnabled('inventory')) return [];
    return products.filter(p => p.currentStock < p.minStock);
  }, [activeModule, showWhatsAppModal, products, isModuleEnabled]);

  const criticalProductsBySupplier = useMemo(() => {
    if (criticalProducts.length === 0 || !isModuleEnabled('suppliers')) return [];
    const suppliersMap = new Map<string, { supplier: Supplier, products: Product[] }>();
    criticalProducts.forEach(p => {
      const supplier = suppliers.find(s => s.id === p.supplierId);
      if (supplier) {
        if (!suppliersMap.has(supplier.id)) {
          suppliersMap.set(supplier.id, { supplier, products: [] });
        }
        suppliersMap.get(supplier.id)!.products.push(p);
      }
    });
    return Array.from(suppliersMap.values());
  }, [criticalProducts, suppliers, isModuleEnabled]);

  const historyStockMovements = useMemo(() => {
    if (!historyProduct) return [];
    return stockMovements
      .filter(m => m.productId === historyProduct.id)
      .sort((a, b) => getTimeSafe(b.date) - getTimeSafe(a.date));
  }, [stockMovements, historyProduct]);

  const historyProductCosts = useMemo(() => {
    if (!historyProduct?.costHistory) return [];
    return [...historyProduct.costHistory].sort((a, b) => getTimeSafe(b.date) - getTimeSafe(a.date));
  }, [historyProduct]);

  const sortedSales = useMemo(() => {
    if (sales.length === 0 || (activeModule !== 'dashboard' && activeModule !== 'pos' && !showPOSCashRegisterModal)) {
      return [];
    }
    return [...sales].sort((a,b) => getTimeSafe(b.date) - getTimeSafe(a.date));
  }, [sales, activeModule, showPOSCashRegisterModal]);

  const handleSendGroupOrder = () => {
    criticalProductsBySupplier.forEach(({ supplier, products }, index) => {
      const text = products.map(p => {
        const orderAmount = groupOrderQuantities[p.id] ?? Math.max(0, (p.minStock * 2) - p.currentStock);
        return `- ${p.name}: ${orderAmount} ${p.unit}`;
      }).join('\n');
      const waText = encodeURIComponent(`Hola ${supplier.contactName}, de parte de SI360 Inventario, necesitamos el siguiente pedido:\n${text}\nGracias.`);
      const url = `https://wa.me/${supplier.phone.replace('+', '')}?text=${waText}`;
      setTimeout(() => {
        window.open(url, '_blank');
      }, index * 800);
    });
    setShowWhatsAppModal(false);
  };

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    applyThemeWithTransition(nextTheme, () => {
      setTheme(nextTheme);
    });
    if (user && updateUserProfile) {
      updateUserProfile({ theme: nextTheme }).catch(err => {
        console.error("Error updating theme persistence in Firestore: ", err);
      });
    }
  };

  const getWhatsAppLink = (product: Product) => {
    const supplier = suppliers.find(s => s.id === product.supplierId);
    if (!supplier) return '';
    const neededAmount = Math.max(0, (product.minStock * 2) - product.currentStock); // Order to double min stock
    const text = encodeURIComponent(`Hola ${supplier.contactName}, de parte de SI360 Inventario, necesitamos: ${product.name} - ${neededAmount} ${product.unit}. Gracias.`);
    return `https://wa.me/${supplier.phone.replace('+', '')}?text=${text}`;
  };

  const chartData = useMemo(() => {
    if (activeModule !== 'dashboard' || !isModuleEnabled('dashboard')) return [];
    return [...products]
      .filter(p => p.type !== 'service')
      .sort((a, b) => {
        const isCritA = a.currentStock < a.minStock ? 0 : 1;
        const isCritB = b.currentStock < b.minStock ? 0 : 1;
        if (isCritA !== isCritB) return isCritA - isCritB;
        const ratioA = a.minStock > 0 ? a.currentStock / a.minStock : 1;
        const ratioB = b.minStock > 0 ? b.currentStock / b.minStock : 1;
        return ratioA - ratioB;
      })
      .slice(0, 15)
      .map(p => ({
        name: p.name.length > 15 ? p.name.substring(0, 15) + '...' : p.name,
        actual: p.currentStock,
        minimo: p.minStock,
        status: p.currentStock < p.minStock ? 'Critico' : 'Normal'
      }));
  }, [activeModule, isModuleEnabled, products]);

  const pieData = useMemo(() => {
    if (activeModule !== 'dashboard' || !isModuleEnabled('dashboard')) return [];
    return [
      { name: 'Crítico', value: criticalProducts.length, color: '#EF4444' },
      { name: 'Óptimo', value: Math.max(0, products.length - criticalProducts.length), color: theme === 'dark' ? '#FFB800' : '#10B981' },
    ];
  }, [activeModule, isModuleEnabled, products.length, criticalProducts.length, theme]);

  const salesChartData = useMemo(() => {
    if (activeModule !== 'dashboard' || !isModuleEnabled('dashboard')) return [];
    const dataMap: Record<string, number> = {};
    const today = new Date();
    today.setHours(0,0,0,0);
    for (let i = 13; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const dStr = d.toISOString().split('T')[0];
        dataMap[dStr] = 0;
    }
    sales.forEach(s => {
      const parsedDate = new Date(s.date);
      const dStr = isNaN(parsedDate.getTime()) ? s.date.split('T')[0] : parsedDate.toISOString().split('T')[0];
      if (dataMap[dStr] !== undefined) {
        dataMap[dStr] += s.netAmount;
      }
    });
    return Object.keys(dataMap).sort().map(date => ({
      date: date.split('-').slice(1).join('/'),
      Ventas: dataMap[date]
    }));
  }, [activeModule, isModuleEnabled, sales]);

  // --- Render Helpers ---
  const isDark = theme === 'dark';
  
  // --- Role Based Access Control ---
  const role = currentUserProfile?.role || 'readonly';
  const isSuperAdmin = hasRole(currentUserProfile, 'superadmin');
  const isAdmin = hasRole(currentUserProfile, 'admin');
  
  // --- Overdue Date Check ---
  const paymentOverdue = React.useMemo(() => {
    if (!currentTenant?.paymentDueDate || currentTenant.status === 'suspended') return false;
    if (currentTenant.status === 'overdue') return true;
    
    const dueDate = new Date(currentTenant.paymentDueDate);
    return dueDate < new Date();
  }, [currentTenant]);

  const overdueMarkedTenantRef = useRef<string | null>(null);

  useEffect(() => {
    // If the date has passed but the DB status is not updated yet, try to update it (if admin/superadmin)
    if (currentTenant?.id && currentTenant.status !== 'suspended' && currentTenant.status !== 'overdue' && paymentOverdue) {
      if ((isAdmin || isSuperAdmin) && overdueMarkedTenantRef.current !== currentTenant.id) {
        overdueMarkedTenantRef.current = currentTenant.id;
        updateTenant(currentTenant.id, { status: 'overdue' });
      }
    } else if (currentTenant && !paymentOverdue) {
      overdueMarkedTenantRef.current = null;
    }
  }, [currentTenant, paymentOverdue, isAdmin, isSuperAdmin, updateTenant]);

  const currentStatus = currentTenant?.status === 'suspended' ? 'suspended' : (paymentOverdue ? 'overdue' : (currentTenant?.status || 'active'));
  
  const tenantPlan = currentTenant?.planId || 'starter';
  const hasTablesMode = currentPlan?.hasTablesMode ?? false;
  const hasKDSMode = currentPlan?.hasKDS ?? false;
  const hasInventoryControl = currentPlan?.hasInventoryControl ?? false;
  
  // Specific permissions
  // Navigation Permissions (Garzones, Deliverys y Cocineros jamás ven reportes financieros)
  const isFloorOrDeliveryOrKitchenOnly =
    !isAdmin &&
    !isSuperAdmin &&
    !hasRole(currentUserProfile, 'editor') &&
    !hasRole(currentUserProfile, 'cashier') &&
    !hasRole(currentUserProfile, 'warehouse') &&
    (hasRole(currentUserProfile, 'waiter') ||
      hasRole(currentUserProfile, 'delivery') ||
      hasRole(currentUserProfile, 'kitchen'));

  const canViewDashboard = !isFloorOrDeliveryOrKitchenOnly && hasPermission(currentUserProfile, 'module_dashboard');
  const canEditInventory = !isFloorOrDeliveryOrKitchenOnly && hasPermission(currentUserProfile, 'module_inventory');
  const canUsePOS = hasPermission(currentUserProfile, 'module_pos');
  const canViewFinances = !isFloorOrDeliveryOrKitchenOnly && hasPermission(currentUserProfile, 'module_finances');
  const canViewTables = hasPermission(currentUserProfile, 'module_tables');
  const canViewMostrador = hasPermission(currentUserProfile, 'module_mostrador') || hasPermission(currentUserProfile, 'module_tables') || hasRole(currentUserProfile, 'delivery');
  const canManageUsers = hasPermission(currentUserProfile, 'module_users');
  const canViewSales = !isFloorOrDeliveryOrKitchenOnly && canUsePOS;
  const canViewKitchen = hasPermission(currentUserProfile, 'module_tables'); // Kitchen uses tables permission
  
  const currentSession = useMemo(() => {
    return cashSessions.find(s => s.status === 'open');
  }, [cashSessions]);

  const handleLoadOrderIntoPos = useCallback((order: Order, table?: Table, openPayment = false) => {
    const loadedCart = orderItemsToCartItems(order, products);
    setCart(loadedCart);
    setActivePosOrder({ order, table });
    setPaymentModalCustomerId(order.customerId || null);
    setPaymentModalMethod(order.reportedPaymentMethod || null);
    setShowPosPendingOrdersModal(false);
    if (openPayment) {
      if (!currentSession) {
        appToast("Debe abrir el turno o caja de negocio antes de registrar ventas.", 'warning');
        setShowPOSCashRegisterModal(true);
        return;
      }
      setTipAmount(0);
      setShowPaymentModal(true);
    } else {
      appToast(`Orden ${order.orderNumber ? `#${order.orderNumber}` : table?.name || ''} cargada en Caja`, 'info');
    }
  }, [products, currentSession]);
  
  const isReadOnly = !canEditInventory && !isSuperAdmin; // Default readonly state for inventory


  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Intercept F1 & F2 if print modal is open (even if in input, although focus is lost usually)
      if (showPrintModal) {
        if (e.key === 'F1') {
          e.preventDefault();
          triggerBrowserReceiptPrint();
          return;
        } else if (e.key === 'F2') {
          e.preventDefault();
          setShowPrintModal(false);
          setLastReceiptSnapshot(null);
          return;
        }
      }

      // Ignore shortcuts if user is typing in an input or textarea (unless it's F10, F9, or Escape)
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.key !== 'F10' && e.key !== 'F9' && e.key !== 'Escape') {
          return;
        }
      }

      if (e.key === 'F1') {
        e.preventDefault();
        if (canUsePOS && isModuleEnabled('pos')) {
          setActiveModule('pos');
        }
      } else if (e.key === 'F2' || e.key === 'F12' || e.key === 'F9') {
        e.preventDefault();
        if (activeModule === 'pos' && isModuleEnabled('pos') && cart.length > 0) {
           if (!currentSession) {
             appToast("Debe abrir el turno o caja de negocio antes de registrar ventas.", 'warning');
             setShowPOSCashRegisterModal(true);
             return;
           }
           const requiresPrescriptionItems = cart.filter(item => item.product.requiresPrescription);
           if (currentTenant?.type === 'pharmacy' && requiresPrescriptionItems.length > 0) {
             void appConfirm({
               title: 'Medicamentos con receta retenida',
               message: `Asegúrese de haber recibido y retenido la receta para los siguientes productos:\n${requiresPrescriptionItems.map(i => '- ' + i.product.name).join('\n')}\n\n¿Desea continuar con el cobro?`,
               confirmLabel: 'Continuar con el cobro',
               variant: 'warning',
             }).then(confirmed => {
               if (!confirmed) return;
               setTipAmount(0);
               setShowPaymentModal(true);
             });
             return;
           }
           setTipAmount(0);
           setShowPaymentModal(true);
         }
      } else if (e.key === 'F10') {
        e.preventDefault();
        if (canViewMostrador && isModuleEnabled('mostrador')) {
          setActiveModule('mostrador');
          const filtered = tables.filter(t => !!t.isTakeaway);
          const numbers = new Set<number>();
          filtered.forEach(t => {
            const match = t.name.match(/\d+/);
            if (match) {
              numbers.add(parseInt(match[0], 10));
            }
          });
          let nextNum = 1;
          while (numbers.has(nextNum)) {
            nextNum++;
          }
          const name = `Mostrador ${nextNum}`;
          const id = `takeaway_${Date.now()}`;
          const newTableObj = { id, name, isTakeaway: true, x: 0, y: 0 };
          addTable(newTableObj);
          setActiveTableForOrder({ table: newTableObj, order: undefined });
        }
      } else if (e.key === 'Escape') {
        if (showPaymentModal) {
          e.preventDefault();
          setShowPaymentModal(false);
        } else if (showPrintModal) {
          e.preventDefault();
          setShowPrintModal(false);
          setLastReceiptSnapshot(null);
        } else if (showPOSCashRegisterModal) {
          e.preventDefault();
          setShowPOSCashRegisterModal(false);
        } else if (activeTableForOrder) {
          e.preventDefault();
          setActiveTableForOrder(null);
        } else if (activeModule === 'pos') {
          if (posOptionsModal.isOpen || showPosSendOrderModal || showPosPendingOrdersModal) {
            return;
          }
          e.preventDefault();
          if (searchTerm) {
            setSearchTerm('');
          } else if (cart.length > 0) {
            void appConfirm({
              title: 'Limpiar carrito',
              message: '¿Desea limpiar el carrito actual?',
              confirmLabel: 'Limpiar carrito',
              variant: 'warning',
            }).then(confirmed => {
              if (confirmed) {
                setCart([]);
                setActivePosOrder(null);
              }
            });
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModule, isModuleEnabled, cart.length, canUsePOS, canViewTables, canViewMostrador, tables, addTable, setActiveTableForOrder, currentTenant?.type, currentSession, setCart, setSearchTerm, showPrintModal, setTicketNumber, setTipAmount, setShowPrintModal, showPaymentModal, showPOSCashRegisterModal, activeTableForOrder, searchTerm, posOptionsModal.isOpen, showPosSendOrderModal, showPosPendingOrdersModal]);

  // --- Global Sidebar/Mobile Custom Module Reordering definitions ---
  const defaultModulesOrder = useMemo(() => [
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
  ], []);

  const currentSidebarOrder = useMemo(() => {
    return storeSettings?.sidebarOrder && storeSettings.sidebarOrder.length > 0
      ? storeSettings.sidebarOrder
      : defaultModulesOrder;
  }, [storeSettings?.sidebarOrder, defaultModulesOrder]);

  const fullSidebarOrder = useMemo(() => {
    const full = [...currentSidebarOrder];
    defaultModulesOrder.forEach(m => {
      if (!full.includes(m)) {
        if (m === 'mostrador') {
          const tablesIdx = full.indexOf('tables');
          if (tablesIdx !== -1) {
            full.splice(tablesIdx + 1, 0, 'mostrador');
          } else {
            full.push('mostrador');
          }
        } else if (m === 'monitor') {
          const mostradorIdx = full.indexOf('mostrador');
          if (mostradorIdx !== -1) {
            full.splice(mostradorIdx + 1, 0, 'monitor');
          } else {
            const tablesIdx = full.indexOf('tables');
            if (tablesIdx !== -1) {
              full.splice(tablesIdx + 1, 0, 'monitor');
            } else {
              full.push('monitor');
            }
          }
        } else {
          full.push(m);
        }
      }
    });
    return full;
  }, [currentSidebarOrder, defaultModulesOrder]);

  const sidebarModulesData = useMemo(() => [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard size={20} />,
      mobileIcon: <LayoutDashboard size={22} />,
      mobileLabel: 'Inicio',
      visible: !isSuperAdmin && canViewDashboard && isModuleEnabled('dashboard'),
    },
    {
      id: 'tables',
      label: 'Mesas',
      icon: <Utensils size={20} />,
      mobileIcon: <Utensils size={22} />,
      mobileLabel: 'Mesas',
      visible: currentTenant?.type === 'restaurant' && canViewTables && isModuleEnabled('tables'),
    },
    {
      id: 'mostrador',
      label: 'Mostrador',
      icon: <Store size={20} />,
      mobileIcon: <Store size={22} />,
      mobileLabel: 'Mostrador',
      visible: currentTenant?.type === 'restaurant' && canViewMostrador && isModuleEnabled('mostrador'),
    },
    {
      id: 'monitor',
      label: 'Monitor en Vivo',
      icon: <Activity size={20} />,
      mobileIcon: <Activity size={22} />,
      mobileLabel: 'Monitoreo',
      visible: currentTenant?.type === 'restaurant' && (isAdmin || isSuperAdmin) && isModuleEnabled('monitor'),
    },
    {
      id: 'kitchen',
      label: 'Monitor de Cocina',
      icon: <BellRing size={20} />,
      mobileIcon: <BellRing size={22} />,
      mobileLabel: 'Cocina',
      visible: currentTenant?.type === 'restaurant' && canViewKitchen && isModuleEnabled('kitchen'),
    },
    {
      id: 'pos',
      label: currentTenant?.type === 'restaurant' ? 'Caja / Pagos' : 'Punto de Venta',
      icon: <ShoppingCart size={20} />,
      mobileIcon: <ShoppingCart size={22} />,
      mobileLabel: 'Caja',
      visible: canUsePOS && isModuleEnabled('pos'),
    },
    {
      id: 'menu',
      label: 'La Carta',
      icon: <BookOpen size={20} />,
      mobileIcon: <BookOpen size={22} />,
      mobileLabel: 'La Carta',
      visible: currentTenant?.type === 'restaurant' && (canViewTables || canEditInventory) && isModuleEnabled('menu'),
    },
    {
      id: 'inventory',
      label: currentTenant?.type === 'restaurant' ? 'Inventario / Insumos' : 'La Bodega / Inventario',
      icon: <Package size={20} />,
      mobileIcon: <Package size={22} />,
      mobileLabel: 'Inventario',
      visible: !isSuperAdmin && canEditInventory && isModuleEnabled('inventory'),
    },
    {
      id: 'suppliers',
      label: 'Proveedores',
      icon: <Truck size={20} />,
      mobileIcon: <Truck size={22} />,
      mobileLabel: 'Proveed.',
      visible: canEditInventory && isModuleEnabled('suppliers'),
    },
    {
      id: 'customers',
      label: 'Cuentas de Cliente',
      icon: <UserCheck size={20} />,
      mobileIcon: <UserCheck size={22} />,
      mobileLabel: 'Clientes',
      visible: (canUsePOS || isAdmin || isSuperAdmin) && isModuleEnabled('customers'),
    },
    {
      id: 'agreements',
      label: 'Empresas en Convenio',
      icon: <Briefcase size={20} />,
      mobileIcon: <Briefcase size={22} />,
      mobileLabel: 'Convenios',
      visible: (canUsePOS || isAdmin || isSuperAdmin) && isModuleEnabled('agreements'),
    },
    {
      id: 'loyalty',
      label: 'Fidelización',
      icon: <Gift size={20} />,
      mobileIcon: <Gift size={22} />,
      mobileLabel: 'Fidelidad',
      visible: (isAdmin || isSuperAdmin) && isModuleEnabled('loyalty'),
    },
    {
      id: 'finances',
      label: 'Finanzas / IVA',
      icon: <Wallet size={20} />,
      mobileIcon: <Wallet size={22} />,
      mobileLabel: 'Finanzas',
      visible: canViewFinances && isModuleEnabled('finances'),
    },
    {
      id: 'printers',
      label: 'Impresoras y Boletas',
      icon: <Printer size={20} />,
      mobileIcon: <Printer size={22} />,
      mobileLabel: 'Impresoras',
      visible: (currentTenant?.type === 'restaurant' || currentTenant?.type === 'generic' || !currentTenant?.type) && (isAdmin || canManageUsers || canViewKitchen) && isModuleEnabled('printers'),
    },
    {
      id: 'signage',
      label: 'Exhibición (TV/Monitores)',
      icon: <MonitorPlay size={20} />,
      mobileIcon: <MonitorPlay size={22} />,
      mobileLabel: 'Pantallas',
      visible: (isAdmin || isSuperAdmin) && isModuleEnabled('signage'),
    },
    {
      id: 'auditLogs',
      label: 'Registros de Auditoría',
      icon: <ShieldAlert size={20} />,
      mobileIcon: <ShieldAlert size={22} />,
      mobileLabel: 'Auditoría',
      visible: canManageUsers && isModuleEnabled('auditLogs'),
    },
    {
      id: 'users',
      label: isSuperAdmin ? "Cuentas y Plataforma" : "Usuarios del Local",
      icon: <Users size={20} />,
      mobileIcon: <Users size={22} />,
      mobileLabel: isSuperAdmin ? "Plataforma" : "Admin",
      visible: canManageUsers,
    },
    {
      id: 'landing_preview',
      label: 'Vista Landing Page',
      icon: <Globe size={20} />,
      mobileIcon: <Globe size={22} />,
      mobileLabel: 'Landing Web',
      visible: isSuperAdmin,
    }
  ], [currentUserProfile, isSuperAdmin, isAdmin, currentTenant?.type, canViewDashboard, canViewTables, canViewMostrador, canViewKitchen, canUsePOS, canEditInventory, canViewFinances, canManageUsers, isModuleEnabled]);

  const orderedSidebarModules = useMemo(() => {
    return [...sidebarModulesData].sort((a, b) => {
      let indexA = fullSidebarOrder.indexOf(a.id);
      let indexB = fullSidebarOrder.indexOf(b.id);
      if (indexA === -1) indexA = 999;
      if (indexB === -1) indexB = 999;
      return indexA - indexB;
    });
  }, [sidebarModulesData, fullSidebarOrder]);

  // Redirect automatically away from any disabled or non-permitted module (e.g., Delivery role lands directly on Mostrador)
  useEffect(() => {
    if (!storeSettingsLoaded) return;
    const currentModObj = orderedSidebarModules.find(m => m.id === activeModule);
    const isCurrentVisible = currentModObj ? currentModObj.visible : false;
    if (
      (activeModule !== 'users' && activeModule !== 'landing_preview' && !isModuleEnabled(activeModule)) ||
      (!isCurrentVisible && activeModule !== 'landing_preview')
    ) {
      const firstAvailable = orderedSidebarModules.find(m => m.visible && (m.id === 'users' || isModuleEnabled(m.id)));
      if (firstAvailable) {
        setActiveModule(firstAvailable.id as any);
      } else if (canManageUsers) {
        setActiveModule('users');
      }
    }
  }, [storeSettingsLoaded, activeModule, isModuleEnabled, orderedSidebarModules, canManageUsers]);

  const renderSidebarContent = (isDrawerSetting: boolean) => {
    return (
      <div className="flex flex-col h-full">
        <div className="p-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <div>
              <h1 className="font-display font-bold text-xl tracking-tight truncate max-w-[150px]" title={currentTenant?.name || 'SI360'}>
                {currentTenant?.name || 'SI360'}
              </h1>
              <p className="text-[11px] font-medium truncate text-brand-gold">
                {currentTenant?.type === 'restaurant' ? 'Restaurante' : currentTenant?.type === 'pharmacy' ? 'Farmacia' : 'Mini Market'}
              </p>
            </div>
          </div>
          {isDrawerSetting && (
            <button 
              type="button"
              aria-label="Cerrar menú"
              onClick={() => setIsDrawerOpen(false)}
              className={cn(
                "min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl transition-colors cursor-pointer",
                isDark ? "hover:bg-white/10 text-gray-300 hover:text-white" : "hover:bg-gray-100 text-gray-600 hover:text-gray-900"
              )}
            >
              <X size={18} />
            </button>
          )}
        </div>

        <nav aria-label="Navegación principal" className="flex-1 px-4 py-4 space-y-2 overflow-y-auto custom-scrollbar">
          {orderedSidebarModules
            .filter(m => m.visible)
            .map(m => (
              <NavItem 
                key={m.id}
                icon={m.icon} 
                label={m.id === 'pos' ? `${m.label} [F1]` : m.label} 
                active={activeModule === m.id} 
                layoutId={isDrawerSetting ? 'drawer-active-nav' : 'sidebar-active-nav'}
                onClick={() => {
                  setActiveModule(m.id as any);
                  if (isDrawerSetting) setIsDrawerOpen(false);
                }}
                isDark={isDark}
              />
            ))}
          <NavItem 
            icon={<Settings size={20} />} 
            label="Opciones de Usuario" 
            active={showUserSettingsModal} 
            layoutId={isDrawerSetting ? 'drawer-active-nav' : 'sidebar-active-nav'}
            onClick={() => { setShowUserSettingsModal(true); if (isDrawerSetting) setIsDrawerOpen(false); }}
            isDark={isDark}
          />
        </nav>

        <div className="mt-auto p-4 space-y-2.5 shrink-0 border-t border-slate-200/70 dark:border-white/10">
          <button 
            type="button"
            onClick={toggleTheme}
            className={cn(
              "w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 rounded-xl border transition-colors cursor-pointer",
              isDark ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-slate-100 border-slate-200 hover:bg-slate-200"
            )}
          >
            <span key={isDark ? 'sun' : 'moon'} className="icon-swap-in flex items-center justify-center">
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </span>
            <span className="text-sm font-semibold">{isDark ? 'Modo Claro' : 'Modo Oscuro'}</span>
          </button>

          <button 
            type="button"
            onClick={() => auth.signOut()}
            className={cn(
              "w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 rounded-xl border transition-colors cursor-pointer",
              isDark ? "bg-red-500/10 border-red-500/25 text-red-300 hover:bg-red-500/20" : "bg-red-50 border-red-200 text-red-700 hover:bg-red-100"
            )}
          >
            <LogOut size={16} />
            <span className="text-sm font-semibold">Cerrar Sesión</span>
          </button>
        </div>
      </div>
    );
  };

  if (publicMenuId) {
    return (
      <Suspense fallback={<FullScreenSkeleton label="Cargando carta..." />}>
        <PublicMenuView tenantId={publicMenuId} tableLabel={publicMenuTable} />
      </Suspense>
    );
  }

  if (publicRewardsId) {
    return (
      <Suspense fallback={<FullScreenSkeleton label="Cargando recompensas..." />}>
        <PublicRewardsView tenantId={publicRewardsId} />
      </Suspense>
    );
  }

  if (displayViewerId) {
    const screenConfig = displayScreens.find(s => s.id === displayViewerId);
    if (screenConfig) {
      return (
        <AuthGuard user={user} loading={loading} authError={authError}>
          <Suspense fallback={<ModuleLoadingFallback isDark={true} />}>
            <DigitalSignageViewer 
              screenConfig={screenConfig}
              products={products}
              onClose={() => setDisplayViewerId(null)}
            />
          </Suspense>
        </AuthGuard>
      );
    } else if (displayScreens.length === 0) {
      return (
        <AuthGuard user={user} loading={loading} authError={authError}>
          <FullScreenSkeleton label="Cargando pantalla..." />
        </AuthGuard>
      );
    } else {
      return (
        <AuthGuard user={user} loading={loading} authError={authError}>
          <div className="min-h-screen flex flex-col items-center justify-center bg-[#0f172a] text-white">
            <h2 className="text-2xl font-bold text-red-400 mb-4">Pantalla no encontrada</h2>
            <button 
              onClick={() => setDisplayViewerId(null)}
              className="px-6 py-2 bg-brand-gold text-brand-blue-dark font-bold rounded-xl"
            >
              Volver al sistema
            </button>
          </div>
        </AuthGuard>
      );
    }
  }

  if (isSuperAdmin && !isExploring) {
    return (
      <Suspense fallback={<ModuleLoadingFallback isDark={isDark} />}>
        <SuperAdminDashboard 
          isDark={isDark}
          users={users}
          tenants={tenants}
          invitations={invitations}
          plans={plans || []}
          onAddPlan={addPlan}
          onUpdatePlan={updatePlan}
          onDeletePlan={deletePlan}
          currentTenantId={currentUserProfile?.tenantId}
          onAssignUserToTenant={assignUserToTenant}
          onUpdateUserRole={updateUserRole}
          onDeleteUser={deleteUser}
          onCreateTenant={createTenant}
          onAssignTenantOwner={assignTenantOwner}
          onUpdateTenant={updateTenant}
          onDeleteTenant={deleteTenant}
          onCreateInvitation={createInvitation}
          onDeleteInvitation={deleteInvitation}
          onExploreTenant={(tenantId) => {
            assignUserToTenant(user!.uid, tenantId).then(() => {
              setIsExploring(true);
            });
          }}
          onToggleTheme={toggleTheme}
        />
      </Suspense>
    );
  }

  // --- Multi-tenant state check ---
  if (user && !loading && !hasTenant && role !== 'superadmin') {
    return (
      <TenantOnboardingWizard
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onSignOut={() => auth.signOut()}
        initialType={preselectedBusinessType}
        cameFromLandingPreselection={cameFromLandingPreselection}
        onCreateTenant={async (name, type, initialSettings, options) => {
          await createTenant(name, type, initialSettings, options);
          if (initialSettings.colorPalette) {
            const safePalette = resolveColorPalette(initialSettings.colorPalette);
            setColorPalette(safePalette);
            applyColorPaletteToDocument(safePalette);
          }
          try {
            localStorage.removeItem('si360_preselected_business_type');
          } catch {}
        }}
        onJoinTenant={async (code) => {
          await joinTenant(code);
        }}
      />
    );
  }

  if (user && !loading && currentStatus === 'suspended' && role !== 'superadmin') {
    return (
      <div className={cn("min-h-screen flex items-center justify-center p-4", isDark ? "bg-[#0f172a] text-white" : "bg-gray-50 text-gray-900")}>
        <div className={cn("max-w-md w-full border rounded-2xl p-8 text-center shadow-xl", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
          <div className="w-20 h-20 mx-auto bg-red-500/20 text-red-500 rounded-full flex items-center justify-center mb-6">
            <Shield size={32} />
          </div>
          <h1 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">Servicio Suspendido</h1>
          <p className="text-gray-600 dark:text-gray-300 mb-6 font-medium">El acceso a este local ha sido deshabilitado temporalmente o suspendido por el superadministrador global.</p>
          <div className="bg-black/5 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-4 text-left mb-6">
            <p className="text-sm text-gray-700 dark:text-gray-300">Si eres el administrador, contacta a soporte técnico para regularizar el estado de tu cuenta o verificar tus pagos.</p>
          </div>
          <button 
            onClick={() => auth.signOut()}
            className="w-full py-4 px-6 border border-gray-300 dark:border-white/15 font-bold hover:bg-black/5 dark:hover:bg-white/5 rounded-xl transition-colors text-gray-900 dark:text-white"
          >
            Cerrar Sesión
          </button>
        </div>
      </div>
    );
  }

  if (user && !loading && currentStatus === 'overdue' && role !== 'superadmin') {
    return (
      <div className={cn("min-h-screen flex items-center justify-center p-4", isDark ? "bg-[#0f172a] text-white" : "bg-gray-50 text-gray-900")}>
        <div className={cn("max-w-md w-full border rounded-2xl p-8 text-center shadow-xl", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
          <div className="w-20 h-20 mx-auto bg-orange-500/20 text-orange-500 rounded-full flex items-center justify-center mb-6">
            <Shield size={32} />
          </div>
          <h1 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">Pago Pendiente (Moroso)</h1>
          <p className="text-gray-600 dark:text-gray-300 mb-6 font-medium">El acceso a este local ha sido deshabilitado temporalmente por falta de pago o por término de suscripción.</p>
          <div className="bg-black/5 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-4 text-left mb-6">
            <p className="text-sm text-gray-700 dark:text-gray-300">Por favor, regulariza el estado de tu cuenta para volver a tener acceso inmediato al sistema y reactivar las ventas.</p>
          </div>
          <button 
            onClick={() => auth.signOut()}
            className="w-full py-4 px-6 border border-gray-300 dark:border-white/15 font-bold hover:bg-black/5 dark:hover:bg-white/5 rounded-xl transition-colors text-gray-900 dark:text-white"
          >
            Cerrar Sesión
          </button>
        </div>
      </div>
    );
  }

  const renderDashboardWidget = (widgetId: string) => {
    switch (widgetId) {
      case 'stats':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard 
              icon={<Package className="text-blue-500" />} 
              title="Total Productos" 
              value={products.length.toString()}
              trend={`${categories.length} cat.`}
              isDark={isDark}
            />
            <StatCard 
              icon={<AlertTriangle className="text-red-500" />} 
              title="Stock Crítico" 
              value={criticalProducts.length.toString()}
              trend={criticalProducts.length > 0 ? "Revisar" : "OK"}
              trendColor={criticalProducts.length > 0 ? "red" : "green"}
              isDark={isDark}
            />
            <StatCard 
              icon={<CheckCircle2 className="text-green-500" />} 
              title="Óptimo" 
              value={(products.length - criticalProducts.length).toString()}
              isDark={isDark}
            />
            <StatCard 
              icon={<ArrowUpRight className="text-brand-gold" />} 
              title="Pedidos Pendientes" 
              value={orders.filter(o => o.status === 'pending' || o.status === 'preparing').length.toString()} 
              isDark={isDark}
            />
          </div>
        );
      case 'finance_overview':
        if (!canViewFinances || !isModuleEnabled('finances')) return null;
        return (
          <DashboardFinanceOverview
            isDark={isDark}
            sales={sales}
            cashSessions={cashSessions}
            products={products}
            operatingExpenses={operatingExpenses}
            storeSettings={storeSettings}
            formatPrice={(val) =>
              new Intl.NumberFormat('es-CL', {
                style: 'currency',
                currency: 'CLP',
                maximumFractionDigits: storeSettings?.currencyDecimals ?? 0,
              }).format(val || 0)
            }
            onOpenFinances={() => setActiveModule('finances')}
          />
        );
      case 'trend':
        return (
          <div className="space-y-8">
            <div className={cn("p-5 md:p-8 rounded-2xl border apple-card", isDark ? "bg-brand-blue-dark/50 border-white/10" : "bg-white border-gray-200")}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <h3 className="font-display font-bold text-lg">Tendencia Histórica (30 días)</h3>
                <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
                   <select 
                     value={trendFilterType} 
                     onChange={(e) => {
                       setTrendFilterType(e.target.value as any);
                       setTrendFilterValue('all');
                     }}
                     className={cn("px-4 py-2 rounded-xl border text-sm font-bold focus:outline-none flex-1 sm:flex-none", isDark ? "bg-white/5 border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                   >
                     <option value="all">General</option>
                     <option value="category">Por Categoría</option>
                     <option value="supplier">Por Proveedor</option>
                     <option value="product">Por Producto</option>
                   </select>
                   
                   {trendFilterType === 'category' && (
                     <select 
                       value={trendFilterValue}
                       onChange={(e) => setTrendFilterValue(e.target.value)}
                       className={cn("px-4 py-2 rounded-xl border text-sm font-bold focus:outline-none flex-1 sm:flex-none sm:w-48 truncate", isDark ? "bg-white/5 border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                     >
                       <option value="all">Seleccionar Categoría...</option>
                       {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                     </select>
                   )}

                   {trendFilterType === 'supplier' && (
                     <select 
                       value={trendFilterValue}
                       onChange={(e) => setTrendFilterValue(e.target.value)}
                       className={cn("px-4 py-2 rounded-xl border text-sm font-bold focus:outline-none flex-1 sm:flex-none sm:w-48 truncate", isDark ? "bg-white/5 border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                     >
                       <option value="all">Seleccionar Proveedor...</option>
                       {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                     </select>
                   )}

                   {trendFilterType === 'product' && (
                     <select 
                       value={trendFilterValue}
                       onChange={(e) => setTrendFilterValue(e.target.value)}
                       className={cn("px-4 py-2 rounded-xl border text-sm font-bold focus:outline-none flex-1 sm:flex-none sm:w-48 truncate", isDark ? "bg-white/5 border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                     >
                       <option value="all">Seleccionar Producto...</option>
                       {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                     </select>
                   )}
                </div>
              </div>
              
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#ffffff20" : "#0000001a"} />
                    <XAxis dataKey="date" stroke={isDark ? "#ffffffa6" : "#000000a6"} fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke={isDark ? "#ffffffa6" : "#000000a6"} fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip 
                        contentStyle={{ 
                            background: isDark ? '#1C2541' : '#fff', 
                            border: 'none', 
                            borderRadius: '12px', 
                            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                            color: isDark ? '#fff' : '#000'
                        }} 
                    />
                    <Legend />
                    <Line type="monotone" dataKey="Ingresos" stroke="#10B981" strokeWidth={3} dot={false} activeDot={{ r: 6 }} />
                    <Line type="monotone" dataKey="Egresos" stroke="#EF4444" strokeWidth={3} dot={false} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className={cn("lg:col-span-2 p-5 md:p-8 h-[400px]", isDark ? "glass-card" : "glass-card-light")}>
                <h3 className="font-display font-bold text-lg mb-6 flex items-center gap-2">
                   Niveles de Stock vs Mínimos
                </h3>
                <ResponsiveContainer width="100%" height="85%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" stroke={isDark ? "#ffffffa6" : "#000000a6"} fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke={isDark ? "#ffffffa6" : "#000000a6"} fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip 
                      contentStyle={{ 
                        background: isDark ? '#1C2541' : '#fff', 
                        border: 'none', 
                        borderRadius: '12px', 
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                        color: isDark ? '#fff' : '#000'
                      }} 
                    />
                    <Bar dataKey="actual" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.status === 'Critico' ? '#EF4444' : (isDark ? '#FFB800' : '#3B82F6')} />
                      ))}
                    </Bar>
                    <Bar dataKey="minimo" fill={isDark ? "#ffffff10" : "#00000010"} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className={cn("p-5 md:p-8 h-[400px]", isDark ? "glass-card" : "glass-card-light")}>
                <h3 className="font-display font-bold text-lg mb-6">Salud del Inventario</h3>
                <div className="h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                        stroke="none"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3 mt-4">
                  {pieData.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-sm font-medium opacity-70">{item.name}</span>
                      </div>
                      <span className="text-sm font-bold">{item.value} ({products.length > 0 ? Math.round((item.value / products.length) * 100) : 0}%)</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      case 'critical':
        return (
          <div className={cn("p-5 md:p-8", isDark ? "glass-card" : "glass-card-light")}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div>
                <h3 className="font-display font-bold text-lg">Módulo de Continuidad Operativa</h3>
                <p className="text-sm text-gray-500 font-medium">Acción requerida.</p>
              </div>
              <div className="flex items-center gap-2 bg-red-500/10 text-red-500 px-4 py-2 rounded-full border border-red-500/20 w-fit">
                <AlertTriangle size={16} />
                <span className="text-xs font-bold uppercase tracking-wider">{criticalProducts.length} Críticas</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {criticalProducts.map(product => (
                <div key={product.id} className={cn(
                  "p-5 rounded-2xl border apple-card-hover flex flex-col justify-between group",
                  isDark ? "bg-brand-blue-dark/50 border-white/10 hover:border-brand-gold/50" : "bg-white border-gray-200 hover:border-brand-gold"
                )}>
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <span className={cn(
                        "px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-tight",
                        isDark ? "bg-red-500/20 text-red-500" : "bg-red-100 text-red-600"
                      )}>
                        Stock Bajo
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-300 font-mono">#{product.id.slice(0, 4)}</span>
                    </div>
                    <h4 className="font-bold text-lg mb-1">{product.name}</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">{categories.find(c => c.id === product.categoryId)?.name} • {product.type}</p>
                    
                    <div className="flex items-end gap-3 mb-6">
                      <div>
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Actual</p>
                        <p className="text-2xl font-display font-bold tabular-nums text-red-500">{product.currentStock} <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">{product.unit}</span></p>
                      </div>
                      <div className="mb-1">
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Mínimo</p>
                        <p className="text-sm font-semibold tabular-nums">{product.minStock} {product.unit}</p>
                      </div>
                    </div>
                  </div>

                  <a 
                    href={getWhatsAppLink(product)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 bg-[#25D366] text-white rounded-xl flex items-center justify-center gap-2 text-sm font-semibold shadow-sm hover:brightness-95 active:scale-[0.98] transition-all"
                  >
                    <MessageCircle size={18} />
                    Generar Pedido (WhatsApp)
                  </a>
                </div>
              ))}
              {criticalProducts.length === 0 && (
                <div className="col-span-full py-12 text-center text-gray-500">
                  <CheckCircle2 size={48} className="mx-auto mb-4 text-green-500 opacity-50" />
                  <p className="font-bold text-lg">Todo bajo control</p>
                  <p className="text-sm">No hay productos por debajo del stock mínimo.</p>
                </div>
              )}
            </div>
          </div>
        );
      case 'cost_alerts':
        const recentCostChanges = products.flatMap(p => 
          (p.costHistory || []).map(c => ({ product: p, ...c }))
        ).sort((a, b) => getTimeSafe(b.date) - getTimeSafe(a.date)).slice(0, 6);

        return (
          <div className={cn("p-5 md:p-8 rounded-2xl border apple-card", isDark ? "bg-brand-blue-dark/50 border-white/10" : "bg-white border-gray-200")}>
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="font-display font-bold text-lg">Alertas de Costos (Proveedores)</h3>
                <p className="text-sm text-gray-500 font-medium">Últimos cambios en el precio de compra.</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentCostChanges.map((change, idx) => {
                const supplier = suppliers.find(s => s.id === change.product.supplierId);
                const isIncrease = change.newCost > change.previousCost;
                
                return (
                  <div key={idx} className={cn(
                    "p-5 rounded-2xl border transition-all flex flex-col justify-between",
                    isDark ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-100"
                  )}>
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <span className={cn(
                          "px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-tight flex items-center gap-1",
                          isIncrease ? (isDark ? "bg-red-500/20 text-red-500" : "bg-red-100 text-red-600") : 
                                      (isDark ? "bg-green-500/20 text-green-500" : "bg-green-100 text-green-600")
                        )}>
                          {isIncrease ? 'Aumento de Costo' : 'Reducción de Costo'}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-300 font-mono">
                          {new Date(change.date).toLocaleDateString()}
                        </span>
                      </div>
                      <h4 className="font-bold text-base leading-tight mb-1">{change.product.name}</h4>
                      <p className="text-xs text-gray-600 dark:text-gray-300 mb-4 flex gap-1 items-center">
                         <span className="font-medium">{supplier?.name || 'Desconocido'}</span>
                      </p>
                      
                      <div className="flex items-end gap-3 mb-2">
                        <div>
                          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Anterior</p>
                          <p className="text-sm font-medium tabular-nums text-slate-600 dark:text-slate-300">${change.previousCost.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
                        </div>
                        <div className="mb-0.5">
                          <ArrowUpRight size={14} className={cn("inline-block", isIncrease ? "text-red-500" : "text-green-500 scale-y-[-1]")} />
                        </div>
                        <div>
                          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Nuevo costo</p>
                          <p className={cn("text-xl font-display font-bold tabular-nums", isIncrease ? "text-red-500" : "text-green-500")}>
                            ${change.newCost.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              
              {recentCostChanges.length === 0 && (
                <div className="col-span-full py-12 text-center text-gray-500">
                  <Package size={48} className="mx-auto mb-4 opacity-50" />
                  <p className="font-bold text-lg">Sin Cambios Recientes</p>
                  <p className="text-sm">No se han registrado variaciones recientes en los costos.</p>
                </div>
              )}
            </div>
          </div>
        );
      case 'expiry_alerts':
        if (currentTenant?.type !== 'pharmacy') return null;
        
        // Find expiring stock based on movements
        const now = new Date();
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(now.getDate() + 30);
        
        const expiringMovements = stockMovements
          .filter(m => m.type === 'In' && m.expiryDate && m.newStock > m.previousStock) // Needs to be an entry and have expiry date
          .filter(m => {
             const expDate = new Date(m.expiryDate!);
             return expDate <= thirtyDaysFromNow && expDate >= now; // Expiring in next 30 days
          })
          .sort((a,b) => getTimeSafe(a.expiryDate) - getTimeSafe(b.expiryDate));
          
        const expiredMovements = stockMovements
          .filter(m => m.type === 'In' && m.expiryDate)
          .filter(m => new Date(m.expiryDate!) < now)
          .sort((a,b) => getTimeSafe(b.expiryDate) - getTimeSafe(a.expiryDate));

        if (expiringMovements.length === 0 && expiredMovements.length === 0) return null;

        return (
          <div className={cn("p-5 md:p-8", isDark ? "glass-card" : "glass-card-light")}>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                <AlertCircle size={20} />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-orange-600 dark:text-orange-400">Alertas de Vencimiento (Próximos 30 días)</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">Lotes de medicamentos o insumos próximos a caducar según el registro de ingreso.</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {expiredMovements.map(m => {
                 const p = products.find(prod => prod.id === m.productId);
                 return (
                  <div key={m.id} className={cn("p-4 rounded-xl border flex flex-col gap-2", isDark ? "bg-red-500/10 border-red-500/20" : "bg-red-50 border-red-200")}>
                    <div className="flex justify-between items-start">
                      <h4 className="font-bold text-sm text-red-600 dark:text-red-400 line-clamp-1">{p?.name || 'Desconocido'}</h4>
                      <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-md bg-red-600 text-white shrink-0">Vencido</span>
                    </div>
                    <div className="flex justify-between items-center text-xs text-gray-700 dark:text-gray-200 mt-1">
                       <span className="font-mono">Lote: {m.batchNumber || 'N/A'}</span>
                       <span>Venc: {new Date(m.expiryDate!).toLocaleDateString('es-CL')}</span>
                    </div>
                  </div>
                 )
              })}
              {expiringMovements.map(m => {
                 const p = products.find(prod => prod.id === m.productId);
                 return (
                  <div key={m.id} className={cn("p-4 rounded-xl border flex flex-col gap-2", isDark ? "bg-orange-500/10 border-orange-500/20" : "bg-orange-50 border-orange-200")}>
                    <div className="flex justify-between items-start">
                      <h4 className="font-bold text-sm text-orange-700 dark:text-orange-400 line-clamp-1">{p?.name || 'Desconocido'}</h4>
                    </div>
                    <div className="flex justify-between items-center text-xs mt-1 text-gray-700 dark:text-gray-200">
                       <span className="font-mono">Lote: {m.batchNumber || 'N/A'}</span>
                       <span>Venc: {new Date(m.expiryDate!).toLocaleDateString('es-CL')}</span>
                    </div>
                  </div>
                 )
              })}
            </div>
          </div>
        );

      case 'scanner':
        return (
          <div className={cn("p-5 md:p-8 rounded-2xl flex flex-col md:flex-row gap-6 items-start md:items-center justify-between apple-card", isDark ? "glass-card border border-white/10" : "bg-white border border-gray-200")}>
            <div className="flex gap-4 items-start">
              <div className="w-12 h-12 rounded-xl bg-brand-gold/10 text-brand-gold flex items-center justify-center shrink-0">
                <Barcode size={24} />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg">Prueba y Configuración de Lector</h3>
                <p className="text-sm text-gray-500 mt-1 max-w-lg">
                  El escáner de código de barras funciona en cualquier parte de la aplicación. Para usarlo correctamente, su lector debe estar en modo <strong>teclado (HID)</strong> y enviar un salto de línea (<strong>Enter</strong>) tras leer el código.
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto mt-2 md:mt-0">
              <button
                type="button"
                onClick={() => openCameraScanner('inventory')}
                className="px-6 py-3 rounded-xl font-bold transition-all text-sm whitespace-nowrap bg-brand-gold text-on-accent hover:brightness-105 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <Camera size={16} />
                Escanear con Cámara
              </button>
              <button 
                type="button"
                onClick={() => {
                  setDialogState({
                    isOpen: true,
                    type: 'confirm',
                    title: 'Guía de Uso del Escáner',
                    message: '1. Usa tu cámara con el botón "Escanear con Cámara" o un lector USB/Bluetooth.\n2. Si el sistema encuentra un producto con ese código de barras o UID, abrirá su ficha para editarlo.\n3. Si es un código nuevo, abrirá la ventana para registrar el producto con el código ya pre-llenado.',
                  });
                }}
                className={cn("px-6 py-3 rounded-xl font-bold transition-all text-sm whitespace-nowrap border cursor-pointer", isDark ? "bg-white/10 hover:bg-white/20 border-white/10" : "bg-white border-gray-200 hover:bg-gray-50")}
              >
                Ver Guía Rápida
              </button>
              <div className={cn("px-6 py-3 rounded-xl text-sm whitespace-nowrap flex items-center gap-2", isDark ? "bg-black/20" : "bg-gray-100")}>
                  <Keyboard size={16} />
                  <span className="font-bold">Lector Activo</span>
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const exportFiscalSummary = () => {
    const summaryByMonth = sales.reduce((acc, sale) => {
      const date = new Date(sale.date);
      const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (!acc[monthYear]) {
        acc[monthYear] = {
          netAmount: 0,
          taxAmount: 0,
          totalAmount: 0
        };
      }
      acc[monthYear].netAmount += sale.netAmount;
      acc[monthYear].taxAmount += sale.taxAmount;
      acc[monthYear].totalAmount += sale.totalAmount;
      return acc;
    }, {} as Record<string, { netAmount: number; taxAmount: number; totalAmount: number }>);

    const csvContent = 
      "Mes/Anio,Ventas Netas,IVA Retenido,Total Bruto\n" +
      (Object.entries(summaryByMonth) as [string, { netAmount: number; taxAmount: number; totalAmount: number }][])
        .sort((a, b) => b[0].localeCompare(a[0]))
        .map(([month, totals]) => 
          `${month},${totals.netAmount.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })},${totals.taxAmount.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })},${totals.totalAmount.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}`
        ).join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `resumen_fiscal_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <AuthGuard user={user} loading={loading} authError={authError}>
      <div className={cn(
        "min-h-screen flex mode-transition relative ambient-canvas",
        isDark ? "text-white" : "text-gray-900",
        scannerFlash ? "ring-4 ring-inset ring-green-500 shadow-[inset_0_0_20px_rgba(34,197,94,0.5)] transition-all duration-75" : "duration-500"
      )}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[10001] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-brand-gold focus:text-brand-blue-dark focus:font-bold focus:shadow-lg"
      >
        Saltar al contenido principal
      </a>
      {/* Drawer Overlay for Collapsible Menu (All Screen Sizes) */}
      <AnimatePresence>
        {navigationStyle === 'collapsible' && isDrawerOpen && (
          <div className="fixed inset-0 z-50 flex">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDrawerOpen(false)}
              className="fixed inset-0 bg-black z-40"
            />
            
            {/* Sliding Drawer Content */}
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 27, stiffness: 220 }}
              className={cn(
                "relative w-72 h-full z-50 border-r flex flex-col mode-transition shadow-2xl",
                isDark ? "bg-brand-blue border-white/10" : "bg-white border-gray-200"
              )}
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Sidebar (Only shown when navigationStyle is fixed) */}
      <aside className={cn(
        navigationStyle === 'fixed' ? "hidden md:flex w-64 border-r flex-col mode-transition shrink-0" : "hidden",
        isDark ? "bg-brand-blue border-white/5" : "bg-white border-gray-200 shadow-sm"
      )}>
        {renderSidebarContent(false)}
      </aside>

      {/* Main Content */}
      <main
        id="main-content"
        tabIndex={-1}
        className={cn(
          "flex-1 flex flex-col h-full min-h-0 relative outline-none",
          (typeof window !== 'undefined' && window.self !== window.top) ? "max-h-full overflow-y-auto" : "overflow-hidden"
        )}
      >
        {/* Top Header */}
        <header className="h-16 md:h-[72px] border-b flex items-center justify-between px-4 md:px-6 lg:px-8 mode-transition shrink-0 gap-3 apple-frosted sticky top-0 z-20">
          <div className="flex items-center gap-2 md:gap-4 truncate mr-2">
            {navigationStyle === 'collapsible' ? (
              <button 
                type="button"
                aria-label="Abrir menú de navegación"
                onClick={() => setIsDrawerOpen(true)}
                className={cn(
                  "min-h-[44px] min-w-[44px] md:min-h-[40px] md:min-w-[40px] rounded-xl border transition-colors cursor-pointer mr-1 flex items-center justify-center shrink-0",
                  isDark 
                    ? "border-white/10 bg-white/5 text-brand-gold hover:bg-white/10" 
                    : "border-slate-200 bg-white text-brand-blue hover:bg-slate-50"
                )}
                title="Abrir Menú"
              >
                <Menu size={20} />
              </button>
            ) : (
              <BrandLogo size="sm" className="md:hidden mr-2" />
            )}
            <h2 className="font-display font-bold text-lg md:text-2xl truncate">
              {activeModule === 'dashboard' && 'Ecosistema'}
              {activeModule === 'pos' && (currentTenant?.type === 'restaurant' ? 'Caja / Pagos' : 'Punto de Venta')}
              {activeModule === 'tables' && 'Mesas'}
              {activeModule === 'mostrador' && 'Pedidos de Mostrador'}
              {activeModule === 'monitor' && 'Monitoreo en Vivo (Admin)'}
              {activeModule === 'inventory' && (currentTenant?.type === 'restaurant' ? 'Carta e Inventario' : 'Inventario')}
              {activeModule === 'suppliers' && 'Proveedores'}
              {activeModule === 'customers' && 'Billetera Virtual'}
              {activeModule === 'agreements' && 'Empresas en Convenio'}
              {activeModule === 'loyalty' && 'Fidelización'}
              {activeModule === 'finances' && 'Finanzas / Control de IVA'}
              {activeModule === 'kitchen' && 'Monitor de Cocina'}
              {activeModule === 'signage' && 'Pantallas (Exhibición)'}
              {activeModule === 'auditLogs' && 'Registros de Auditoría'}
              {activeModule === 'users' && 'Configuración de Usuarios'}
              {activeModule === 'printers' && 'Configuración de Impresoras'}
            </h2>
            {/* Indicador real de conexión Firestore (En línea / Sin conexión) */}
            <div
              role="status"
              aria-live="polite"
              className={cn(
                "flex items-center gap-1.5 text-xs font-semibold shrink-0 whitespace-nowrap",
                isOffline
                  ? "text-amber-800 dark:text-amber-300"
                  : "text-emerald-800 dark:text-emerald-300"
              )}
              title={isOffline 
                ? "Modo Sin Conexión Activo: Los datos se guardan de forma segura localmente en este dispositivo y se sincronizarán de forma automática con el servidor al recuperar el acceso a internet." 
                : "Conectado al Servidor (Tiempo Real y Sincronizado)"
              }
            >
              {isOffline ? <WifiOff size={14} className="shrink-0" /> : <Wifi size={14} className="shrink-0" />}
              <span className="hidden sm:inline">{isOffline ? 'Sin conexión' : 'En línea'}</span>
            </div>

            {/* Printer Status Indicator for Restaurants & Mini Market */}
            {(currentTenant?.type === 'restaurant' || currentTenant?.type === 'generic' || !currentTenant?.type) && isModuleEnabled('printers') && (
              <button 
                type="button"
                onClick={() => setShowPrinterSettings(true)}
                title={isCloudPrintServer ? "Modo Estación Central de Impresión ACTIVO" : "Configurar impresoras de red/locales"}
                className={cn(
                  "hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold shrink-0 border transition-colors cursor-pointer",
                  isCloudPrintServer 
                    ? (isDark ? "bg-amber-500/15 text-amber-300 border-amber-400/30 hover:bg-amber-500/25" : "bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100")
                    : printerStatus === 'connected'
                      ? (isDark ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30 hover:bg-emerald-500/25" : "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100")
                      : printerStatus === 'error'
                        ? (isDark ? "bg-red-500/15 text-red-300 border-red-400/30 hover:bg-red-500/25" : "bg-red-50 text-red-800 border-red-200 hover:bg-red-100")
                        : (isDark ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10" : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200")
                )}
              >
                {isCloudPrintServer ? <MonitorSmartphone size={14} /> : <Printer size={14} />}
                <span className="hidden lg:inline">
                  {isCloudPrintServer 
                    ? "Estación Nube" 
                    : printerStatus === 'connected' ? 'Impresora lista' : printerStatus === 'error' ? 'Error imp.' : 'Sin impresora'}
                </span>
              </button>
            )}

            {isSuperAdmin && isExploring ? (
              <button 
                type="button"
                onClick={() => setIsExploring(false)}
                className={cn(
                  "hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors cursor-pointer",
                  isDark ? "bg-brand-gold text-brand-blue-dark hover:brightness-105" : "bg-slate-900 text-[#FFB800] hover:bg-slate-800"
                )}
              >
                <Shield size={14} /> Panel SuperAdmin
              </button>
            ) : isSuperAdmin ? (
              <select 
                value={currentUserProfile?.tenantId || ''}
                onChange={(e) => assignUserToTenant(user.uid, e.target.value)}
                className={cn(
                  "hidden sm:block px-3 py-1.5 rounded-xl text-xs font-semibold border focus:outline-none cursor-pointer",
                  isDark ? "bg-[#162036] border-white/15 text-white" : "bg-white border-slate-200 text-slate-800"
                )}
              >
                <option value="">Seleccionar Negocio (SuperAdmin)</option>
                {tenants.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            ) : null}
            {isReadOnly && !isSuperAdmin && (
              <div className={cn(
                "hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold shrink-0 border",
                isDark ? "bg-sky-500/15 text-sky-200 border-sky-400/30" : "bg-slate-100 text-slate-700 border-slate-200"
              )}>
                <span>Solo lectura</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 md:gap-3 shrink-0">
            {activeModule === 'inventory' && (
              <>
                <button 
                  onClick={() => setShowCategoriesModal(true)}
                  className={cn(
                    "px-4 py-2.5 rounded-xl flex items-center gap-2 font-bold transition-all border",
                    isDark ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-gray-50 border-gray-200 hover:bg-gray-100"
                  )}
                  title="Ver Categorías"
                >
                  <Tags size={18} />
                  <span className="hidden lg:inline">Categorías</span>
                </button>
                {!isReadOnly && (
                  <button 
                    onClick={() => setQuickCountMode(!quickCountMode)}
                    className={cn(
                      "px-4 py-2.5 rounded-xl flex items-center gap-2 font-bold transition-all border",
                      quickCountMode 
                        ? "bg-brand-gold text-brand-blue-dark border-brand-gold" 
                        : (isDark ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-gray-50 border-gray-200 hover:bg-gray-100")
                    )}
                    title="Modo Conteo Rápido"
                  >
                    <Zap size={18} />
                    <span className="hidden xl:inline">Conteo: {quickCountMode ? 'ON' : 'OFF'}</span>
                  </button>
                )}
                <button 
                  onClick={() => { setGroupOrderQuantities({}); setShowWhatsAppModal(true); }}
                  className="bg-[#25D366] text-white px-4 py-2.5 rounded-xl flex items-center gap-2 font-bold hover:scale-105 active:scale-95 transition-all shadow-xl shadow-green-500/20"
                  title="Generar Pedido Grupal por WhatsApp"
                >
                  <MessageCircle size={18} />
                  <span className="hidden lg:inline">Pedido Grupal</span>
                </button>
                {!isReadOnly && (
                  <button 
                    onClick={() => { setEditingProduct(null); setShowProductModal(true); }}
                    className="bg-brand-gold text-brand-blue-dark px-4 py-2.5 rounded-xl flex items-center gap-2 font-bold hover:scale-105 active:scale-95 transition-all shadow-xl shadow-brand-gold/20"
                  >
                    <Plus size={18} />
                    <span className="hidden md:inline">Nuevo Producto</span>
                  </button>
                )}
              </>
            )}

            {(isAdmin || isSuperAdmin || canViewFinances || hasRole(currentUserProfile, 'cashier') || hasRole(currentUserProfile, 'editor')) &&
              !hasRole(currentUserProfile, 'delivery') &&
              !hasRole(currentUserProfile, 'kitchen') && (
                <button
                  onClick={() => setShowPOSCashRegisterModal(true)}
                  title="Abrir Control y Cierre de Caja (Vista Excel Encargado)"
                  className={cn(
                    "px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer shrink-0",
                    currentSession
                      ? isDark
                        ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/25"
                        : "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                      : isDark
                      ? "bg-amber-500/15 border-amber-400/35 text-amber-300 hover:bg-amber-500/25"
                      : "bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100"
                  )}
                >
                  <span className={cn("w-2 h-2 rounded-full", currentSession ? "bg-emerald-500" : "bg-amber-500")} />
                  <Wallet size={16} />
                  <span className="hidden md:inline">
                    {currentSession ? "Caja / Cierre Excel" : "Abrir Caja"}
                  </span>
                </button>
              )}

            <button 
              type="button"
              onClick={() => setShowUserSettingsModal(true)}
              aria-label="Ajustes de usuario y preferencias"
              title="Ajustes de Usuario y Preferencias"
              className={cn(
                "min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center border transition-colors cursor-pointer shrink-0",
                isDark ? "bg-white/10 border-white/15 text-slate-200 hover:text-white hover:bg-white/15" : "bg-slate-100 border-slate-300 text-slate-700 hover:text-slate-950 hover:bg-slate-200"
              )}
            >
              <Settings size={18} />
            </button>

            <button
              type="button"
              onClick={() => setShowUserSettingsModal(true)}
              aria-label="Abrir perfil y preferencias"
              className="flex items-center gap-2 md:gap-3 ml-1 border-l border-slate-300 dark:border-white/10 pl-2 md:pl-4 cursor-pointer hover:opacity-80 transition-opacity rounded-lg py-1 shrink-0"
              title="Ajustes de Usuario y Preferencias"
            >
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold leading-tight">{currentUserProfile?.displayName || user?.displayName || 'Admin SI360'}</p>
                <p className={cn("text-xs font-medium leading-tight", isDark ? "text-slate-300" : "text-slate-600")}>{currentUserProfile?.email || user?.email}</p>
              </div>
              {currentUserProfile?.photoURL || user?.photoURL ? (
                <img src={currentUserProfile?.photoURL || user?.photoURL} alt="Foto de perfil" className="w-8 h-8 md:w-10 md:h-10 shrink-0 rounded-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-8 h-8 md:w-10 md:h-10 shrink-0 rounded-full bg-gradient-to-tr from-brand-gold to-orange-400 flex items-center justify-center font-bold text-sm text-brand-blue-dark">
                  {(currentUserProfile?.displayName || 'A').charAt(0).toUpperCase()}
                </div>
              )}
            </button>
          </div>
        </header>

        {navigationStyle === 'top' && (
          <div className={cn(
            "h-[68px] border-b flex items-center px-4 md:px-8 overflow-x-auto hide-scrollbar shrink-0 gap-3 w-full custom-scrollbar z-30 transition-colors backdrop-blur-2xl",
            isDark ? "bg-[#0f172a]/80 border-white/10 shadow-[0_4px_30px_rgba(0,0,0,0.2)]" : "bg-white/80 border-gray-200 shadow-[0_2px_20px_rgba(0,0,0,0.04)]"
          )}>
            <div className="flex items-center gap-1.5 md:gap-2 max-w-[1600px] mx-auto w-full">
              {orderedSidebarModules.filter(m => m.visible).map(m => (
                <button
                  key={m.id}
                  onClick={() => setActiveModule(m.id as any)}
                  className={cn(
                    "relative flex items-center gap-2.5 px-3 md:px-4 py-2.5 rounded-xl whitespace-nowrap text-sm font-semibold transition-colors duration-300",
                    activeModule === m.id
                      ? "text-on-accent"
                      : isDark
                        ? "bg-transparent hover:bg-white/10 text-slate-300 hover:text-white"
                        : "bg-transparent hover:bg-slate-100 text-slate-700 hover:text-slate-950"
                  )}
                >
                  {activeModule === m.id && (
                    <motion.div
                      layoutId="top-navbar-active"
                      className="absolute inset-0 bg-brand-gold shadow-sm rounded-xl"
                      initial={false}
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                    />
                  )}
                  <div className="relative z-10 flex items-center gap-2.5">
                    {React.cloneElement(m.icon as React.ReactElement, { size: 18 } as any)}
                    <span className="hidden sm:inline tracking-tight">{m.id === 'pos' ? `${m.label} [F1]` : m.label}</span>
                  </div>
                </button>
              ))}
              <div className="w-px h-8 bg-gray-200 dark:bg-white/10 mx-2 md:mx-4 shrink-0 rounded-full" />
              <button
                onClick={() => setShowUserSettingsModal(true)}
                className={cn(
                  "flex items-center gap-2.5 px-3 md:px-4 py-2.5 rounded-xl whitespace-nowrap text-sm font-semibold transition-all duration-300 ml-auto",
                  showUserSettingsModal
                    ? "bg-brand-gold text-brand-blue-dark shadow-sm scale-105"
                    : isDark
                      ? "bg-transparent hover:bg-white/10 text-slate-300 hover:text-white"
                      : "bg-transparent hover:bg-slate-100 text-slate-700 hover:text-slate-950"
                )}
              >
                <Settings size={18} />
                <span className="hidden lg:inline tracking-tight">Opciones</span>
              </button>
              <button
                onClick={() => auth.signOut()}
                className={cn(
                  "flex items-center gap-2.5 px-3 md:px-4 py-2.5 rounded-xl whitespace-nowrap text-sm font-semibold transition-all duration-300 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                )}
              >
                <LogOut size={18} />
                <span className="hidden lg:inline tracking-tight">Salir</span>
              </button>
            </div>
          </div>
        )}

        <AnimatePresence>
          {isOffline && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-amber-500/15 border-b border-amber-500/35 text-amber-800 dark:text-amber-300 px-4 py-2 text-xs flex items-center justify-between gap-4 md:px-8 shrink-0 select-none overflow-hidden"
            >
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                </span>
                <span>
                  <strong>Modo Offline Activo:</strong> Estás operando sin conexión. Las ventas, comandas e inventarios se guardarán localmente y se sincronizarán con la base de datos automáticamente al reestablecerse la conexión.
                </span>
              </div>
              <div className="text-[10px] bg-amber-500/20 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded-full font-bold uppercase shrink-0 hidden sm:block">
                PRODUCCIÓN CONTINUA ACTIVA
              </div>
            </motion.div>
          )}

          {quotaExceeded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-red-500/10 border-b border-red-500/30 text-red-600 dark:text-red-400 px-4 py-2.5 text-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 md:px-8 shrink-0 select-none overflow-hidden"
            >
              <div className="flex items-start md:items-center gap-2.5">
                <AlertTriangle className="stroke-[2.5px] text-red-500 mt-0.5 md:mt-0 shrink-0" size={16} />
                <span>
                  <strong>Límite de Lecturas de Base de Datos Excedido:</strong> El plan gratuito de Firestore para este proyecto ha alcanzado su límite diario de lecturas. Se reestablecerá automáticamente mañana (Horario del Pacífico). Para evitar interrupciones, puede habilitar la facturación o subir el límite desde la consola de Firebase.
                </span>
              </div>
              <a
                href="https://console.firebase.google.com/project/nutri-a0344/firestore/databases/ai-studio-ec05cf46-a8aa-4bcb-a33c-fd8e9aa9c5b6/data?openUpgradeDialog=true"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-red-500 text-white px-3 py-1.5 rounded-lg font-bold uppercase tracking-tight text-[10px] hover:bg-red-600 transition-colors shrink-0 flex items-center gap-1 mt-1 md:mt-0"
              >
                <Zap size={12} className="fill-current" />
                Actualizar Base de Datos
              </a>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scrollable Content */}
        <div className="relative flex-1 min-h-0 flex flex-col">
          <div
            ref={mainContentScrollRef}
            className={cn(
              "flex-1 p-4 sm:p-5 lg:p-6 pb-24 md:pb-8 custom-scrollbar",
              (activeModule === 'pos' || activeModule === 'kitchen') ? "overflow-y-auto md:overflow-hidden" : "overflow-y-auto"
            )}
          >
            <Suspense fallback={<ModuleLoadingFallback isDark={isDark} variant={getSkeletonVariantForModule(activeModule)} />}>
              <motion.div
                key={activeModule}
                initial={{
                  opacity: 0,
                  x: tabDirection === 1 ? 24 : tabDirection === -1 ? -24 : 0,
                  y: tabDirection === 0 ? 10 : 0,
                  scale: 0.988,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                  y: 0,
                  scale: 1,
                  transitionEnd: {
                    transform: 'none',
                  },
                }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className={cn(
                  "w-full",
                  (activeModule === 'pos' || activeModule === 'kitchen') && "h-full"
                )}
              >
            {activeModule === 'dashboard' && isModuleEnabled('dashboard') && (
              <motion.div 
                key="dashboard"

                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                {dashboardLayout
                  .filter(widgetId => !(widgetId === 'finance_overview' && (!canViewFinances || !isModuleEnabled('finances'))))
                  .map((widgetId) => (
                  <div
                    key={widgetId}
                    draggable={!isReadOnly}
                    onDragStart={(e) => onDragStart(e, widgetId)}
                    onDragOver={onDragOver}
                    onDrop={(e) => onDrop(e, widgetId)}
                    className="relative group outline-none"
                  >
                    {!isReadOnly && (
                       <div className="absolute top-2 -left-6 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab hover:bg-black/10 dark:hover:bg-white/10 p-1.5 rounded-lg active:cursor-grabbing z-10 hidden md:block">
                         <GripVertical size={20} className="text-gray-400" />
                       </div>
                    )}
                    {renderDashboardWidget(widgetId)}
                  </div>
                ))}
              </motion.div>
            )}

            {activeModule === 'tables' && canViewTables && isModuleEnabled('tables') && (
              !hasTablesMode ? (
                <SubscriptionPaywall 
                  isDark={isDark}
                  featureName="Planos de Mesas y Comandas"
                  featureDescription="El módulo de mesas interactivo le permite diseñar el plano físico de su restaurante o cafetería, asignar comandas en tiempo real, visualizar cobros y facturar de manera inteligente."
                  requiredPlan="Pro"
                  currentTenant={currentTenant}
                  plans={plans}
                  onUpdateTenant={updateTenant}
                  isAdmin={isAdmin || isSuperAdmin}
                />
              ) : (
                <motion.div 
                  key="tables"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="max-w-7xl mx-auto"
                >
                  <TablesView
                    hideTakeaway={true}
                    tables={tables}
                    orders={orders}
                    isDark={isDark}
                    isAdmin={isAdmin || isSuperAdmin}
                    userProfile={currentUserProfile}
                    tableAreas={storeSettings?.tableAreas || []}
                    onUpdateStoreSettings={updateStoreSettings}
                    onAddTable={(isTakeaway?: boolean, areaId?: string) => {
                      const filtered = tables.filter(t => !!t.isTakeaway === !!isTakeaway && (isTakeaway || t.areaId === areaId));
                      const numbers = new Set<number>();
                      filtered.forEach(t => {
                        const match = t.name.match(/\d+/);
                        if (match) {
                          numbers.add(parseInt(match[0], 10));
                        }
                      });
                      let nextNum = 1;
                      while (numbers.has(nextNum)) {
                        nextNum++;
                      }
                      const name = isTakeaway ? `Mostrador ${nextNum}` : `Mesa ${nextNum}`;
                      const id = isTakeaway ? `takeaway_${Date.now()}` : `tbl_${Date.now()}`;
                      addTable({ id, name, isTakeaway: !!isTakeaway, x: 0, y: 0, areaId: isTakeaway ? undefined : areaId });
                    }}
                    onUpdateTable={updateTable}
                    onDeleteTable={(id) => {
                      deleteTable(id);
                    }}
                    onTableClick={(table, order) => {
                      setActiveTableForOrder({ table, order });
                    }}
                    onMergeAndPay={handleMergeAndPay}
                  />
                </motion.div>
              )
            )}

            {activeModule === 'mostrador' && canViewMostrador && isModuleEnabled('mostrador') && (
              !hasTablesMode ? (
                <SubscriptionPaywall 
                  isDark={isDark}
                  featureName="Pedidos de Mostrador y Compras Rápidas"
                  featureDescription="La vista de mostrador acelera el flujo de comandas para llevar o entregas inmediatas, vinculando los pedidos al sistema centralizado de comandas."
                  requiredPlan="Pro"
                  currentTenant={currentTenant}
                  plans={plans}
                  onUpdateTenant={updateTenant}
                  isAdmin={isAdmin || isSuperAdmin}
                />
              ) : (
                <motion.div 
                  key="mostrador"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="max-w-7xl mx-auto"
                >
                  <MostradorView
                    tables={tables}
                    orders={orders}
                    isDark={isDark}
                    userProfile={currentUserProfile}
                    paymentMethodsList={paymentMethodsList}
                    onUpdateOrder={updateOrder}
                    onConfirmDeliveryPayment={(table, order) => {
                      const newCartItems: CartItem[] = order.items.map(item => {
                        const p = products.find(prod => prod.id === item.productId);
                        return {
                          product: p || ({
                            id: item.productId,
                            name: item.name,
                            price: item.price,
                            costPrice: 0,
                            currentStock: 100,
                            minStock: 0,
                            categoryId: 'general',
                            type: 'final',
                            unit: 'u',
                            supplierId: ''
                          } as any),
                          quantity: item.quantity,
                          notes: item.notes,
                          modifiers: item.modifiers
                        };
                      });
                      setCart(newCartItems);
                      setPaymentModalCustomerId(order.customerId || null);
                      setPaymentModalMethod(order.reportedPaymentMethod || null);
                      void updateOrder({ ...order, status: 'paid' }).catch(err => {
                        console.warn('Error marking delivery order paid:', err);
                      });
                      setShowPaymentModal(true);
                    }}
                    onTableClick={(table, order) => {
                      setActiveTableForOrder({ table, order });
                    }}
                    onMergeAndPay={handleMergeAndPay}
                    onAddTakeaway={(customName, meta) => {
                      const filtered = tables.filter(t => !!t.isTakeaway);
                      let name = customName;
                      if (!name) {
                        const numbers = new Set<number>();
                        filtered.forEach(t => {
                          const match = t.name.match(/\d+/);
                          if (match) {
                            numbers.add(parseInt(match[0], 10));
                          }
                        });
                        let nextNum = 1;
                        while (numbers.has(nextNum)) {
                          nextNum++;
                        }
                        name = `Mostrador ${nextNum}`;
                      }
                      const id = `takeaway_${Date.now()}`;
                      const newTableObj = {
                        id,
                        name,
                        isTakeaway: true,
                        x: 0,
                        y: 0,
                        ...(meta?.serviceMode ? { serviceMode: meta.serviceMode } : {}),
                        ...(meta?.scheduledTime ? { scheduledTime: meta.scheduledTime } : {}),
                        ...(meta?.deliveryAddress ? { deliveryAddress: meta.deliveryAddress } : {}),
                        ...(meta?.contactPhone ? { contactPhone: meta.contactPhone } : {}),
                      };
                      addTable(newTableObj);
                      setActiveTableForOrder({ table: newTableObj, order: undefined });
                    }}
                  />
                </motion.div>
              )
            )}

            {activeModule === 'monitor' && (isAdmin || isSuperAdmin) && isModuleEnabled('monitor') && (
              <motion.div 
                key="monitor"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="max-w-7xl mx-auto"
              >
                <MonitorView
                  tables={tables}
                  orders={orders}
                  users={users}
                  isDark={isDark}
                  onTableClick={(table, order) => {
                    setActiveTableForOrder({ table, order });
                  }}
                />
              </motion.div>
            )}

            {activeModule === 'pos' && canUsePOS && isModuleEnabled('pos') && (
              <motion.div 
                key="pos"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.16 }}
                className="h-auto md:h-[calc(100vh-10.5rem)] lg:h-[calc(100vh-11rem)] flex flex-col md:flex-row gap-4 lg:gap-5 -mx-4 -mb-24 sm:-mx-5 sm:-mb-8 lg:-mx-6 lg:-mb-8 p-3 sm:p-4 lg:p-5"
              >
                {/* Product Selection / Search */}
                <div className={cn("flex-1 rounded-2xl border flex flex-col overflow-hidden max-h-full apple-card", isDark ? "bg-[#0f172a] border-white/10" : "bg-white border-slate-200")}>
                  {/* Compact Single-Band POS Toolbar */}
                  <div className={cn("p-3.5 sm:p-4 border-b shrink-0 space-y-3", isDark ? "border-white/10" : "border-slate-200")}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display font-bold text-base flex items-center gap-2 shrink-0">
                         <ShoppingCart size={18} className="text-brand-gold" />
                         Catálogo
                      </h3>
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setShowPosPendingOrdersModal(true)}
                          className={cn(
                            "px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-colors shrink-0 cursor-pointer",
                            openPosOrdersCount > 0
                              ? (isDark ? "bg-amber-500/15 border-amber-400/35 text-amber-200 hover:bg-amber-500/25" : "bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100")
                              : (isDark ? "bg-[#162036] border-white/10 text-slate-300 hover:bg-white/10" : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100")
                          )}
                        >
                          <ClipboardList size={15} />
                          <span>Por cobrar</span>
                          <span className={cn(
                            "min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold tabular-nums inline-flex items-center justify-center",
                            openPosOrdersCount > 0
                              ? "bg-brand-gold text-brand-blue-dark"
                              : (isDark ? "bg-white/10 text-slate-300" : "bg-slate-200 text-slate-600")
                          )}>
                            {openPosOrdersCount}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowPOSCashRegisterModal(true)}
                          className={cn(
                            "px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors shrink-0 cursor-pointer",
                            currentSession 
                              ? (isDark ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/25" : "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100")
                              : (isDark ? "bg-rose-500/15 border-rose-400/30 text-rose-300 hover:bg-rose-500/25" : "bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100")
                          )}
                        >
                          <Wallet size={14} />
                          <span>{currentSession ? "Caja abierta" : "Caja cerrada"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={toggleFullscreen}
                          aria-label={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
                          title={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
                          className={cn(
                            "p-1.5 rounded-xl border transition-colors shrink-0 cursor-pointer",
                            isDark ? "bg-[#162036] border-white/10 hover:bg-white/10 text-slate-300" : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-600"
                          )}
                        >
                          {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
                        </button>
                      </div>
                    </div>

                    {/* Search Row with inline Scanner Hint */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <SearchBar 
                          id="pos-search-input"
                          searchTerm={searchTerm} 
                          onSearchChange={setSearchTerm} 
                          placeholder="Buscar por nombre o escanear código de barras..." 
                          isDark={isDark} 
                        />
                      </div>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => openCameraScanner('pos')}
                        aria-label="Escanear código de barras con la cámara"
                        title="Escanear productos con la cámara"
                        className={cn(
                          "inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-xl border text-xs font-bold shrink-0 transition-all cursor-pointer whitespace-nowrap shadow-xs",
                          currentTenant?.type !== 'restaurant'
                            ? "bg-brand-gold text-on-accent border-brand-gold hover:brightness-105"
                            : isDark
                              ? "bg-[#162036] border-white/15 text-slate-100 hover:bg-white/10"
                              : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                        )}
                      >
                        <Camera size={16} />
                        <span className="hidden sm:inline">Cámara</span>
                      </motion.button>
                      <button 
                        type="button"
                        onClick={() => {
                           const product = products.find(p => p.barcode === searchTerm || p.id === searchTerm);
                           if (product) {
                             handlePosProductSelect(product);
                             setSearchTerm('');
                           }
                        }}
                        className={cn(
                          "px-4 py-3 rounded-xl font-semibold text-xs border whitespace-nowrap hidden sm:inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0",
                          isDark ? "bg-[#162036] border-white/15 text-slate-100 hover:bg-white/10" : "bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200"
                        )}
                      >
                        <Plus size={15} />
                        Manual
                      </button>
                    </div>

                    {/* Category Filter Bar */}
                    {posCategories.length > 0 && (
                      <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
                        <button
                          type="button"
                          onClick={() => setPosCategoryFilter('all')}
                          className={cn(
                            "px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors border shrink-0 cursor-pointer",
                            posCategoryFilter === 'all'
                              ? "bg-brand-gold text-brand-blue-dark border-brand-gold"
                              : isDark
                                ? "bg-[#162036] border-white/10 text-slate-300 hover:text-white hover:bg-white/10"
                                : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                          )}
                        >
                          Todos
                        </button>
                        {posCategories.map(cat => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setPosCategoryFilter(cat.id)}
                            className={cn(
                              "px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors border shrink-0 cursor-pointer",
                              posCategoryFilter === cat.id
                                ? "bg-brand-gold text-brand-blue-dark border-brand-gold"
                                : isDark
                                  ? "bg-[#162036] border-white/10 text-slate-300 hover:text-white hover:bg-white/10"
                                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                            )}
                          >
                            {cat.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Product Grid */}
                  <div className="p-3.5 sm:p-4 flex-1 overflow-y-auto custom-scrollbar">
                    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                      {posFilteredProducts.map(product => {
                        const hasOpts = productHasVariants(product);
                        const catName = categories.find(c => c.id === product.categoryId)?.name;
                        const lowStock = !product.isFixedStock && product.minStock > 0 && product.currentStock <= product.minStock;
                        return (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => handlePosProductSelect(product)}
                            className={cn(
                              "text-left rounded-xl border cursor-pointer flex flex-col justify-between min-h-[126px] h-full relative overflow-hidden group active:brightness-95 transition-all",
                              isDark
                                ? "bg-[#162036] border-white/10 hover:border-brand-gold/60 hover:bg-[#1c2842]"
                                : "bg-white border-slate-200 hover:border-amber-400 hover:bg-amber-50/35"
                            )}
                          >
                            {product.imageUrl && (
                              <div className="w-full h-24 overflow-hidden bg-slate-100 dark:bg-slate-800 border-b border-black/5 dark:border-white/5 shrink-0">
                                <img
                                  src={product.imageUrl}
                                  alt={product.name}
                                  loading="lazy"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            )}
                            <div className="p-3 flex-1 flex flex-col justify-between gap-2 w-full">
                              <div className="space-y-1">
                                <div className={cn("text-[11px] font-medium flex justify-between items-center gap-1.5", isDark ? "text-slate-300" : "text-slate-600")}>
                                  <span className={cn("tabular-nums truncate", lowStock && (isDark ? "text-rose-300 font-semibold" : "text-rose-700 font-semibold"))}>
                                    {catName && !product.imageUrl ? catName : `Stock: ${product.currentStock}`}
                                  </span>
                                  {hasOpts && (
                                    <span className={cn("inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold shrink-0", isDark ? "bg-brand-gold/20 text-brand-gold" : "bg-amber-100 text-amber-900")}>
                                      <SlidersHorizontal size={11} /> Opciones
                                    </span>
                                  )}
                                  {product.saleByWeight && (
                                    <span className={cn("inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold shrink-0", isDark ? "bg-sky-500/20 text-sky-300" : "bg-sky-100 text-sky-800")}>
                                      <Scale size={11} /> Peso
                                    </span>
                                  )}
                                  {product.requiresPrescription && (
                                    <span className={cn("inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-semibold shrink-0", isDark ? "bg-rose-500/20 text-rose-300" : "bg-rose-100 text-rose-800")}>
                                      <ShieldAlert size={11} /> Receta
                                    </span>
                                  )}
                                </div>
                                <h4 className="font-semibold text-sm leading-snug line-clamp-2 break-words">{product.name}</h4>
                                {currentTenant?.type === 'pharmacy' && product.activeIngredient && (
                                  <p className={cn("text-[11px] line-clamp-1", isDark ? "text-slate-400" : "text-slate-500")}>{product.activeIngredient}</p>
                                )}
                              </div>
                              <div className="flex items-end justify-between gap-2 pt-1.5 mt-auto">
                                <p className="font-bold text-base sm:text-lg font-mono tabular-nums text-brand-gold leading-none">
                                  ${product.price?.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 }) || '0'}
                                  {product.saleByWeight && <span className={cn("text-[11px] font-semibold ml-0.5", isDark ? "text-slate-300" : "text-slate-600")}>/kg</span>}
                                </p>
                                {catName && !product.imageUrl && (
                                  <span className={cn("text-[11px] font-mono tabular-nums shrink-0", lowStock ? (isDark ? "text-rose-300" : "text-rose-700") : (isDark ? "text-slate-400" : "text-slate-500"))}>
                                    {product.currentStock} {product.saleByWeight ? 'kg' : (product.unit || 'un')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    {posFilteredProducts.length === 0 && (
                      <EmptyState
                        isDark={isDark}
                        icon={<Search size={22} />}
                        title={searchTerm || posCategoryFilter !== 'all' ? 'Sin coincidencias en el catálogo' : 'No hay productos disponibles para vender'}
                        description={
                          searchTerm || posCategoryFilter !== 'all'
                            ? 'Prueba con otro nombre, categoría o limpia los filtros.'
                            : 'Agrega productos en Inventario para comenzar a registrar ventas.'
                        }
                        actionLabel={searchTerm || posCategoryFilter !== 'all' ? 'Limpiar filtros' : !isReadOnly ? 'Ir a Inventario' : undefined}
                        onAction={
                          searchTerm || posCategoryFilter !== 'all'
                            ? () => { setSearchTerm(''); setPosCategoryFilter('all'); }
                            : !isReadOnly
                              ? () => setActiveModule('inventory')
                              : undefined
                        }
                      />
                    )}
                  </div>
                </div>

                {/* Cart & Checkout */}
                <div className={cn("w-full md:w-[370px] lg:w-[390px] shrink-0 rounded-2xl border flex flex-col h-[50vh] md:h-full md:max-h-full overflow-hidden apple-card", isDark ? "bg-[#0f172a] border-white/10" : "bg-white border-slate-200")}>
                  <div className={cn("px-4 py-3.5 border-b shrink-0 space-y-2", isDark ? "border-white/10" : "border-slate-200")}>
                    <h3 className="font-display font-bold text-base flex items-center justify-between">
                       <div className="flex items-center gap-2">
                         <Receipt size={18} className="text-brand-gold" />
                         {activePosOrder ? 'Orden abierta' : 'Boleta activa'}
                       </div>
                       <span className={cn("font-mono text-xs font-semibold tabular-nums px-2 py-0.5 rounded-md", isDark ? "bg-[#162036] text-slate-300" : "bg-slate-100 text-slate-700")}>
                         {activePosOrder?.order.orderNumber
                           ? `Ord #${activePosOrder.order.orderNumber}`
                           : `#${String(ticketNumber).padStart(5, '0')}`}
                       </span>
                    </h3>
                    {activePosOrder && (
                      <div className={cn(
                        "flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs",
                        isDark ? "bg-sky-500/15 border-sky-400/30 text-sky-200" : "bg-sky-50 border-sky-200 text-sky-900"
                      )}>
                        <div className="min-w-0">
                          <p className="font-bold truncate">
                            {activePosOrder.table?.name || `Orden #${activePosOrder.order.orderNumber || ''}`}
                          </p>
                          <p className="text-[11px] opacity-85">
                            Enviada {formatElapsedSince(activePosOrder.order.createdAt)}
                            {posUnsentUnitsCount > 0 ? ` · ${posUnsentUnitsCount} sin enviar` : ' · Al día'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActivePosOrder(null);
                            setCart([]);
                            setPaymentModalCustomerId(null);
                            setPaymentModalMethod(null);
                          }}
                          title="Cerrar orden abierta sin borrarla"
                          aria-label="Cerrar orden abierta"
                          className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 shrink-0 cursor-pointer"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    )}
                  </div>
                  
                  {/* High-density divider-separated cart rows */}
                  <div className={cn("flex-1 overflow-y-auto px-4 divide-y custom-scrollbar", isDark ? "divide-white/10" : "divide-slate-100")}>
                    {cart.map((item, idx) => {
                      const lineKey = getCartItemKey(item);
                      const itemUnitPrice = getCartItemUnitPrice(item);
                      const itemTotalPrice = itemUnitPrice * item.quantity;
                      const printedQty = item.printedQty || 0;
                      const unsentQty = Math.max(0, item.quantity - printedQty);
                      return (
                        <div key={`${lineKey}_${idx}`} className="py-3 flex gap-3 justify-between items-start">
                          <div className="flex-1 min-w-0">
                             <div className="flex items-start gap-1.5 flex-wrap">
                               <p className="font-semibold text-sm leading-snug break-words">
                                 {item.product.name}
                               </p>
                               {currentTenant?.type === 'pharmacy' && item.product.requiresPrescription && (
                                 <span className={cn("inline-flex items-center gap-0.5 text-[11px] px-1.5 py-0.5 rounded-md font-semibold shrink-0", isDark ? "bg-rose-500/20 text-rose-300" : "bg-rose-100 text-rose-800")}>
                                   <ShieldAlert size={11} /> Receta
                                 </span>
                               )}
                               {activePosOrder && (
                                 <span className={cn(
                                   "text-[11px] font-semibold px-1.5 py-0.5 rounded-md shrink-0",
                                   unsentQty > 0
                                     ? (isDark ? "bg-amber-500/20 text-amber-300" : "bg-amber-100 text-amber-800")
                                     : (isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-100 text-emerald-800")
                                 )}>
                                   {unsentQty > 0 ? (printedQty > 0 ? `+${unsentQty} nuevo` : 'Nuevo') : 'Enviado'}
                                 </span>
                               )}
                             </div>
                             <p className={cn("text-xs font-mono tabular-nums mt-0.5", isDark ? "text-slate-400" : "text-slate-500")}>
                               ${itemUnitPrice.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}{item.product.saleByWeight ? '/kg' : ' c/u'}
                             </p>
                             {item.modifiers && item.modifiers.length > 0 && (
                               <div className={cn("mt-1 text-xs space-y-0.5", isDark ? "text-slate-300" : "text-slate-600")}>
                                 {item.modifiers.map((m, i) => (
                                   <div key={i}>• {m.optionName}{m.priceModifier ? ` (+$${m.priceModifier.toLocaleString('es-CL')})` : ''}</div>
                                 ))}
                               </div>
                             )}
                             {item.notes && (
                               <p className={cn("mt-1 text-xs italic flex items-start gap-1 break-words", isDark ? "text-amber-300" : "text-amber-800")}>
                                 <MessageSquare size={12} className="shrink-0 mt-0.5" />
                                 <span>{item.notes}</span>
                               </p>
                             )}
                             <button
                               type="button"
                               onClick={() => handlePosEditCartLine(item)}
                               className={cn(
                                 "mt-1 inline-flex items-center gap-1 text-[11px] font-semibold hover:underline cursor-pointer",
                                 isDark ? "text-slate-400 hover:text-brand-gold" : "text-slate-500 hover:text-amber-800"
                               )}
                             >
                               <Edit2 size={11} />
                               {item.product.saleByWeight
                                 ? 'Editar peso / nota'
                                 : productHasVariants(item.product) ? 'Variantes / nota' : (item.notes ? 'Editar nota' : 'Agregar nota')}
                             </button>
                          </div>
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                             <p className="font-bold text-sm min-w-[64px] text-right font-mono tabular-nums">${Math.round(itemTotalPrice).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
                              <div className="flex items-center gap-1 font-sans">
                                {item.product.saleByWeight ? (
                                  <button
                                    type="button"
                                    onClick={() => handlePosEditCartLine(item)}
                                    aria-label={`Cambiar peso de ${item.product.name}`}
                                    className={cn("inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border text-xs font-bold font-mono tabular-nums cursor-pointer", isDark ? "bg-[#162036] border-white/15 text-sky-300 hover:border-brand-gold" : "bg-sky-50 border-sky-200 text-sky-900 hover:border-amber-400")}
                                  >
                                    <Scale size={12} />
                                    {formatSaleQuantity(item.quantity, true)}
                                  </button>
                                ) : (
                                  <div className={cn("flex items-center rounded-lg p-0.5 border", isDark ? "bg-[#162036] border-white/10" : "bg-slate-100 border-slate-200")}>
                                    <button type="button" aria-label={`Reducir cantidad de ${item.product.name}`} onClick={() => setCart(prev => prev.map(i => getCartItemKey(i) === lineKey ? { ...i, quantity: Math.max(1, i.quantity - 1) } : i))} className="w-7 h-7 flex items-center justify-center font-bold hover:bg-white dark:hover:bg-white/15 rounded-md transition-colors text-sm cursor-pointer">-</button>
                                    <span className="w-6 text-center text-xs font-bold tabular-nums">{item.quantity}</span>
                                    <button type="button" aria-label={`Aumentar cantidad de ${item.product.name}`} onClick={() => setCart(prev => prev.map(i => getCartItemKey(i) === lineKey ? { ...i, quantity: i.quantity + 1 } : i))} className="w-7 h-7 flex items-center justify-center font-bold hover:bg-white dark:hover:bg-white/15 rounded-md transition-colors text-sm cursor-pointer">+</button>
                                  </div>
                                )}
                                <button type="button" aria-label={`Quitar ${item.product.name} del carrito`} onClick={() => setCart(prev => prev.filter(i => getCartItemKey(i) !== lineKey))} className="text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 p-1.5 rounded-lg transition-colors cursor-pointer">
                                   <Trash2 size={15} />
                                </button>
                              </div>
                           </div>
                         </div>
                       );
                     })}
                     {cart.length === 0 && (
                       <div className="py-6">
                         <EmptyState
                           compact
                           isDark={isDark}
                           icon={<ShoppingCart size={22} />}
                           title="Carrito vacío"
                           description="Selecciona un producto para cobrar o enviarlo a preparación."
                         />
                       </div>
                     )}
                   </div>

                  <div className={cn("p-4 shrink-0 border-t", isDark ? "border-white/10 bg-[#162036]/70" : "border-slate-200 bg-slate-50")}>
                     <div className="space-y-1 mb-3.5">
                       <div className="flex justify-between text-xs">
                         <span className={cn("font-medium", isDark ? "text-slate-300" : "text-slate-600")}>Neto</span>
                         <span className="font-semibold font-mono tabular-nums">${(cartTotal / (1 + (storeSettings.taxPercentage / 100))).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                       </div>
                       <div className="flex justify-between text-xs">
                         <span className={cn("font-medium", isDark ? "text-slate-300" : "text-slate-600")}>IVA ({storeSettings.taxPercentage}%)</span>
                         <span className="font-semibold font-mono tabular-nums">${(cartTotal * (1 - 1 / (1 + (storeSettings.taxPercentage / 100)))).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                       </div>
                       <div className={cn("pt-2.5 mt-1 border-t border-dashed flex justify-between items-baseline", isDark ? "border-white/15" : "border-slate-300")}>
                         <span className="font-display font-bold text-base">Total</span>
                         <span className="font-display font-black text-2xl sm:text-[28px] text-brand-gold leading-none font-mono tabular-nums">${cartTotal.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                       </div>
                     </div>

                     <div className="space-y-2">
                       <button
                         type="button"
                         disabled={cart.length === 0}
                         onClick={() => setShowPosSendOrderModal(true)}
                         className={cn(
                           "w-full py-2.5 px-3 rounded-xl font-semibold text-sm border transition-colors disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer",
                           activePosOrder && posUnsentUnitsCount > 0
                             ? (isDark ? "bg-sky-500/20 border-sky-400/50 text-sky-200 hover:bg-sky-500/30" : "bg-sky-50 border-sky-300 text-sky-900 hover:bg-sky-100")
                             : (isDark ? "bg-white/5 border-white/15 text-white hover:bg-white/10" : "bg-white border-slate-300 text-slate-800 hover:bg-slate-100")
                         )}
                       >
                         <Send size={15} />
                         {activePosOrder
                           ? (posUnsentUnitsCount > 0 ? `Enviar cambios (+${posUnsentUnitsCount})` : 'Reenviar comanda')
                           : 'Enviar a preparación'}
                       </button>
                       <button 
                         type="button"
                         disabled={cart.length === 0}
                         onClick={async () => {
                            if (!currentSession) {
                              appToast("Debe abrir el turno o caja de negocio antes de registrar ventas.", 'warning');
                              setShowPOSCashRegisterModal(true);
                              return;
                            }
                            const requiresPrescriptionItems = cart.filter(item => item.product.requiresPrescription);
                            if (currentTenant?.type === 'pharmacy' && requiresPrescriptionItems.length > 0) {
                              const confirmed = await appConfirm({
                                title: 'Medicamentos con receta retenida',
                                message: `Asegúrese de haber recibido y retenido la receta para los siguientes productos:\n${requiresPrescriptionItems.map(i => '- ' + i.product.name).join('\n')}\n\n¿Desea continuar con el cobro?`,
                                confirmLabel: 'Continuar con el cobro',
                                variant: 'warning',
                              });
                              if (!confirmed) return;
                            }
                            setTipAmount(0);
                            setShowPaymentModal(true);
                         }}
                         className="w-full py-3.5 bg-brand-gold text-brand-blue-dark rounded-xl font-bold text-base shadow-sm hover:brightness-105 active:brightness-95 transition-all disabled:opacity-45 disabled:shadow-none flex items-center justify-center gap-2 cursor-pointer"
                       >
                         <CreditCard size={18} />
                         {activePosOrder ? 'Cobrar orden' : 'Cobrar'} <span className="opacity-70 text-[11px] ml-1 border border-current rounded px-1.5 py-0.5 font-mono">F2</span>
                       </button>
                     </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeModule === 'menu' && isModuleEnabled('menu') && (
              <motion.div 
                key="menu"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <MenuView 
                  products={products}
                  categories={sortedCategories}
                  isDark={isDark}
                  userProfile={currentUserProfile}
                  onAddProduct={addProduct}
                  onUpdateProduct={updateProduct}
                  onDeleteProduct={handleDeleteProduct}
                  onOpenProductModal={() => { setEditingProduct(null); setShowProductModal(true); }}
                  onEditProduct={(p) => { setEditingProduct(p); setShowProductModal(true); }}
                />
              </motion.div>
            )}

            {activeModule === 'inventory' && isModuleEnabled('inventory') && (
              <motion.div 
                key="inventory"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                {/* Filters */}
                <div className={cn("p-6 rounded-2xl flex flex-col md:flex-row md:flex-wrap items-center gap-3", isDark ? "bg-brand-blue border border-white/5" : "bg-white border border-gray-200 shadow-sm")}>
                  <SearchBar 
                    searchTerm={searchTerm}
                    onSearchChange={setSearchTerm}
                    isDark={isDark}
                    placeholder="Buscar por producto o proveedor..."
                  />
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => openCameraScanner('inventory')}
                    aria-label="Buscar o registrar producto con la cámara"
                    className="w-full md:w-auto px-4 py-3 rounded-xl bg-brand-gold text-on-accent font-bold text-sm flex items-center justify-center gap-2 shrink-0 hover:brightness-105 transition-all cursor-pointer shadow-xs"
                  >
                    <Camera size={16} />
                    <span>Escanear</span>
                  </motion.button>
                  {!isReadOnly && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={openInvoiceImport}
                      aria-label="Importar factura de proveedor para actualizar inventario"
                      className={cn(
                        "w-full md:w-auto px-4 py-3 rounded-xl border font-bold text-sm flex items-center justify-center gap-2 shrink-0 transition-all cursor-pointer",
                        isDark
                          ? "border-brand-gold/40 bg-brand-gold/10 text-brand-gold hover:bg-brand-gold/20"
                          : "border-brand-gold/50 bg-brand-gold/10 text-slate-900 hover:bg-brand-gold/20"
                      )}
                    >
                      <Receipt size={16} className="text-brand-gold" />
                      <span>Importar Factura</span>
                    </motion.button>
                  )}
                  {!isReadOnly && hasStarterCatalogForType(currentTenant?.type || '') && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={openCatalogImporter}
                      aria-label="Explorar e importar productos del catálogo base"
                      className={cn(
                        "w-full md:w-auto px-4 py-3 rounded-xl border font-bold text-sm flex items-center justify-center gap-2 shrink-0 transition-all cursor-pointer",
                        isDark
                          ? "border-white/15 bg-brand-blue-dark/60 text-white hover:bg-white/10"
                          : "border-gray-300 bg-gray-50 text-slate-900 hover:bg-gray-100"
                      )}
                    >
                      <PackagePlus size={16} className="text-brand-gold" />
                      <span>Catálogo Base</span>
                    </motion.button>
                  )}
                  <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
                    <div className={cn(
                      "flex items-center gap-2 px-4 py-3 rounded-xl border transition-all shrink-0",
                      isDark ? "border-white/10 bg-brand-blue-dark/50" : "border-gray-200 bg-gray-50"
                    )}>
                        <Filter size={16} className="text-brand-gold" />
                        <select 
                          value={filterCategory}
                          onChange={(e) => setFilterCategory(e.target.value)}
                          className="bg-transparent outline-none text-sm font-semibold cursor-pointer"
                        >
                          <option value="all">Todas las Categorías</option>
                          {sortedCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    </div>
                    <div className={cn(
                      "flex items-center gap-2 px-4 py-3 rounded-xl border transition-all shrink-0",
                      isDark ? "border-white/10 bg-brand-blue-dark/50" : "border-gray-200 bg-gray-50"
                    )}>
                        <ChevronDown size={16} className="text-brand-gold" />
                        <select 
                          value={filterType}
                          onChange={(e) => setFilterType(e.target.value)}
                          className="bg-transparent outline-none text-sm font-semibold cursor-pointer"
                        >
                          <option value="all">Todos los Tipos</option>
                          <option value="Perecedero">Perecederos</option>
                          <option value="No perecedero">No perecederos</option>
                        </select>
                    </div>
                    <div className={cn(
                      "flex items-center gap-2 px-4 py-3 rounded-xl border transition-all shrink-0",
                      isDark ? "border-white/10 bg-brand-blue-dark/50" : "border-gray-200 bg-gray-50"
                    )}>
                        <Truck size={16} className="text-brand-gold" />
                        <select 
                          value={filterSupplier}
                          onChange={(e) => setFilterSupplier(e.target.value)}
                          className="bg-transparent outline-none text-sm font-semibold cursor-pointer max-w-[150px] truncate"
                        >
                          <option value="all">Todos los Proveedores</option>
                          {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                    </div>
                  </div>
                </div>

                {/* Mobile Product Cards (Hidden on md+) */}
                <div className="grid gap-4 md:hidden">
                  {filteredProducts.map(p => {
                    const isCritical = p.currentStock < p.minStock;
                    return (
                      <div key={p.id} className={cn("p-4 rounded-xl border flex flex-col gap-3", isDark ? "bg-brand-blue border-white/10" : "bg-white border-gray-200 shadow-sm")}>
                        <div className="flex justify-between items-start">
                          <div className="flex items-center gap-3">
                            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center font-bold shrink-0 overflow-hidden", p.imageUrl ? "bg-[#f4f4f5] border border-black/10 dark:border-white/10" : (isDark ? "bg-brand-blue-dark" : "bg-gray-100"))}>
                              {p.imageUrl ? (
                                <img src={p.imageUrl} alt={p.name} loading="lazy" className="w-full h-full object-cover" />
                              ) : (
                                p.name.charAt(0)
                              )}
                            </div>
                            <div>
                              <p className="font-bold text-sm leading-tight">{p.name}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <p className="text-[10px] opacity-50 font-mono">UID: {p.id}</p>
                                {p.barcode && (
                                  <span className="inline-flex items-center gap-1 text-[11px] bg-brand-gold/10 text-brand-gold px-1.5 py-0.5 rounded-md font-semibold">
                                    <Barcode size={11} /> {p.barcode}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col gap-1.5 items-end shrink-0">
                            {currentTenant?.type === 'restaurant' ? (
                              <span className={cn(
                                "text-[11px] font-semibold py-0.5 px-2 rounded-md",
                                p.type === 'insumo' ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : p.type === 'final' ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-purple-500/15 text-purple-700 dark:text-purple-300"
                              )}>
                                {p.type === 'insumo' ? 'Insumo' : p.type === 'final' ? 'Producto Final' : p.type === 'service' ? 'Servicio' : 'General'}
                              </span>
                            ) : (
                              <span className={cn(
                                "text-[11px] font-semibold py-0.5 px-2 rounded-md",
                                p.type === 'Perecedero' ? "bg-orange-500/15 text-orange-700 dark:text-orange-300" : "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                              )}>
                                {p.type === 'Perecedero' ? 'Frescos' : 'Secos'}
                              </span>
                            )}
                            {currentTenant?.type === 'pharmacy' && p.requiresPrescription && (
                              <span className="text-[11px] font-semibold py-0.5 px-2 rounded-md bg-rose-500/15 text-rose-700 dark:text-rose-300 inline-flex items-center gap-1">
                                <ShieldAlert size={11} /> Receta
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className={cn("p-2 rounded-lg", isDark ? "bg-[#162036]" : "bg-slate-100")}>
                            <span className={cn("block mb-0.5 text-[11px]", isDark ? "text-slate-300" : "text-slate-600")}>Stock / Mínimo</span>
                            <div className="flex items-end gap-1">
                              <span className={cn("font-bold text-base tabular-nums", isCritical ? "text-red-500" : "text-brand-gold")}>{p.currentStock}</span>
                              <span className={cn("tabular-nums", isDark ? "text-slate-300" : "text-slate-600")}>/ {p.minStock} {p.unit}</span>
                            </div>
                          </div>
                          
                          <div className={cn("p-2 rounded-lg flex flex-col justify-center items-start", isDark ? "bg-[#162036]" : "bg-slate-100")}>
                            <span className={cn("block mb-0.5 text-[11px]", isDark ? "text-slate-300" : "text-slate-600")}>Estado</span>
                            {isCritical ? (
                                <div className="flex items-center gap-1.5 text-red-600 dark:text-red-400">
                                  <AlertTriangle size={12} />
                                  <span className="text-[11px] font-bold">Reabastecer</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                                  <CheckCircle2 size={12} />
                                  <span className="text-[11px] font-bold">Óptimo</span>
                                </div>
                            )}
                          </div>
                        </div>

                        {quickCountMode && (
                          <div className="flex items-center justify-center gap-4 py-2 border-t border-dashed mt-1" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }}>
                            <button onClick={() => handleQuickStockChange(p, -1)} className="p-2 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/20 active:scale-95 transition-all">
                              <Minus size={16} />
                            </button>
                            <span className={cn("font-bold text-xl min-w-[32px] text-center", isCritical ? "text-red-500" : "text-brand-gold")}>{p.currentStock}</span>
                            <button onClick={() => handleQuickStockChange(p, 1)} className="p-2 rounded-lg border border-green-500/30 text-green-500 hover:bg-green-500/20 active:scale-95 transition-all">
                              <Plus size={16} />
                            </button>
                          </div>
                        )}

                        <div className="flex items-center justify-end gap-2 pt-2 border-t" style={{ borderColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }}>
                          <button 
                            onClick={() => { setHistoryProduct(p); setShowHistoryModal(true); }}
                            className={cn("p-2 rounded-lg transition-colors", isDark ? "text-slate-300 hover:text-brand-gold bg-white/10" : "text-slate-700 hover:text-amber-700 bg-slate-100")}
                            title="Ver Historial"
                          >
                            <History size={16} />
                          </button>
                              <button 
                                onClick={() => { setEditingProduct(p); setShowProductModal(true); }}
                                className={cn("p-2 rounded-lg transition-colors", isDark ? "text-sky-300 bg-sky-500/15 hover:bg-sky-500/25" : "text-blue-700 bg-blue-50 hover:bg-blue-100")}
                                title={isReadOnly ? "Ver Detalle" : "Editar"}
                              >
                                {isReadOnly ? <Eye size={16} /> : <Edit2 size={16} />}
                              </button>
                              {!isReadOnly && (
                                <button 
                                  onClick={() => handleDeleteProduct(p.id)}
                                  className="p-2 rounded-lg transition-colors text-red-600 dark:text-red-400 hover:bg-red-500/20 bg-red-500/10"
                                >
                                  <Trash2 size={16} />
                                </button>
                              )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Product Table (Hidden on mobile) */}
                <div className={cn("hidden md:block rounded-2xl overflow-hidden border", isDark ? "bg-brand-blue border-white/10" : "bg-white border-slate-200")}>
                  <div className="overflow-auto max-h-[65vh] custom-scrollbar">
                    <table className="w-full border-collapse min-w-[800px]">
                      <thead className={cn("sticky top-0 z-10 border-b", isDark ? "bg-brand-blue border-white/10" : "bg-slate-50 border-slate-200")}>
                      <tr className={cn("text-left text-xs font-semibold", isDark ? "text-slate-300" : "text-slate-600")}>
                        <th className="px-5 py-3.5">Producto</th>
                        <th className="px-5 py-3.5">Categoría</th>
                        <th className="px-5 py-3.5">Tipo</th>
                        <th className="px-5 py-3.5 text-right">Stock actual</th>
                        <th className="px-5 py-3.5 text-right">Mínimo</th>
                        <th className="px-5 py-3.5">Estado</th>
                        <th className="px-5 py-3.5 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className={cn("divide-y", isDark ? "divide-white/5" : "divide-slate-200/80")}>
                      {filteredProducts.map(p => {
                        const isCritical = p.currentStock < p.minStock;
                        return (
                          <tr key={p.id} className={cn("group transition-colors", isDark ? "hover:bg-white/[0.03]" : "hover:bg-slate-50")}>
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center font-semibold text-sm shrink-0 overflow-hidden", p.imageUrl ? "bg-[#f4f4f5] border border-black/10 dark:border-white/10" : (isDark ? "bg-brand-blue-dark text-white border border-white/10" : "bg-slate-100 text-slate-800 border border-slate-200"))}>
                                  {p.imageUrl ? (
                                    <img src={p.imageUrl} alt={p.name} loading="lazy" className="w-full h-full object-cover" />
                                  ) : (
                                    p.name.charAt(0)
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-sm">{p.name}</p>
                                  <div className="flex items-center gap-2 mt-0.5 text-xs">
                                    <span className={cn("font-mono tabular-nums", isDark ? "text-slate-400" : "text-slate-500")}>#{p.id.slice(0, 8)}</span>
                                    {p.barcode && (
                                      <>
                                        <span aria-hidden="true" className="text-slate-400">·</span>
                                        <span className={cn("flex items-center gap-1 font-mono tabular-nums", isDark ? "text-brand-gold" : "text-amber-800")}>
                                          <Barcode size={12} /> {p.barcode}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className={cn("px-5 py-4 text-sm", isDark ? "text-slate-200" : "text-slate-700")}>
                              {categories.find(c => c.id === p.categoryId)?.name || '—'}
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex flex-col items-start gap-0.5">
                                {currentTenant?.type === 'restaurant' ? (
                                  <span className={cn(
                                    "text-xs font-medium",
                                    p.type === 'insumo' ? "text-amber-800 dark:text-amber-300" : p.type === 'final' ? "text-emerald-800 dark:text-emerald-300" : "text-purple-800 dark:text-purple-300"
                                  )}>
                                    {p.type === 'insumo' ? 'Insumo' : p.type === 'final' ? 'Producto final' : p.type === 'service' ? 'Servicio' : 'General'}
                                  </span>
                                ) : (
                                  <span className={cn(
                                    "text-xs font-medium",
                                    p.type === 'Perecedero' ? "text-orange-800 dark:text-orange-300" : "text-sky-800 dark:text-sky-300"
                                  )}>
                                    {p.type === 'Perecedero' ? 'Frescos' : 'Secos'}
                                  </span>
                                )}
                                {currentTenant?.type === 'pharmacy' && p.requiresPrescription && (
                                  <span className="text-xs font-medium text-red-700 dark:text-red-300">
                                    Receta retenida
                                  </span>
                                )}
                                {currentTenant?.type === 'pharmacy' && p.activeIngredient && (
                                  <span className={cn("text-xs max-w-[140px] truncate", isDark ? "text-slate-300" : "text-slate-600")} title={p.activeIngredient}>
                                    P.A: {p.activeIngredient}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-5 py-4 text-right tabular-nums">
                              {quickCountMode ? (
                                <div className="flex items-center justify-end gap-1.5">
                                  <button type="button" aria-label={`Restar 1 a ${p.name}`} onClick={() => handleQuickStockChange(p, -1)} className="w-7 h-7 flex items-center justify-center rounded-lg border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer">
                                    <Minus size={14} />
                                  </button>
                                  <span className={cn("font-mono font-semibold min-w-[32px] text-center text-sm", isCritical ? "text-red-700 dark:text-red-400" : "text-amber-800 dark:text-brand-gold")}>{p.currentStock}</span>
                                  <button type="button" aria-label={`Sumar 1 a ${p.name}`} onClick={() => handleQuickStockChange(p, 1)} className="w-7 h-7 flex items-center justify-center rounded-lg border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/15 transition-colors cursor-pointer">
                                    <Plus size={14} />
                                  </button>
                                  <span className={cn("text-xs ml-0.5 hidden lg:inline", isDark ? "text-slate-300" : "text-slate-600")}>{p.unit}</span>
                                </div>
                              ) : (
                                <>
                                  <span className={cn("font-mono font-semibold text-sm", isCritical ? "text-red-700 dark:text-red-400" : "text-amber-800 dark:text-brand-gold")}>{p.currentStock}</span>
                                  <span className={cn("text-xs ml-1", isDark ? "text-slate-300" : "text-slate-600")}>{p.unit}</span>
                                </>
                              )}
                            </td>
                            <td className={cn("px-5 py-4 text-right text-sm font-mono tabular-nums", isDark ? "text-slate-300" : "text-slate-600")}>
                              {p.minStock} {p.unit}
                            </td>
                            <td className="px-5 py-4">
                              {isCritical ? (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-300">
                                  <AlertTriangle size={14} />
                                  Reabastecer
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                                  <CheckCircle2 size={14} />
                                  Óptimo
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-4 text-right">
                              <div className="flex items-center justify-end gap-1.5 md:opacity-75 md:group-hover:opacity-100 transition-opacity">
                                <button 
                                  type="button"
                                  aria-label={`Ver historial de ${p.name}`}
                                  onClick={() => { setHistoryProduct(p); setShowHistoryModal(true); }}
                                  className={cn("p-2 rounded-lg transition-colors cursor-pointer", isDark ? "text-slate-300 hover:bg-white/10 hover:text-brand-gold" : "text-slate-600 hover:bg-slate-200 hover:text-amber-800")}
                                  title="Ver Historial"
                                >
                                  <History size={16} />
                                </button>
                                  <button 
                                    type="button"
                                    aria-label={isReadOnly ? `Ver detalle de ${p.name}` : `Editar ${p.name}`}
                                    onClick={() => { setEditingProduct(p); setShowProductModal(true); }}
                                    className={cn("p-2 rounded-lg transition-colors cursor-pointer", isDark ? "text-sky-300 hover:bg-sky-500/20 hover:text-white" : "text-blue-700 hover:bg-blue-100 hover:text-blue-900")}
                                    title={isReadOnly ? "Ver Detalle" : "Editar"}
                                  >
                                    {isReadOnly ? <Eye size={16} /> : <Edit2 size={16} />}
                                  </button>
                                  {!isReadOnly && (
                                    <button 
                                      type="button"
                                      aria-label={`Eliminar ${p.name}`}
                                      onClick={() => handleDeleteProduct(p.id)}
                                      className={cn("p-2 rounded-lg transition-colors cursor-pointer", isDark ? "text-slate-300 hover:bg-red-500/20 hover:text-red-400" : "text-slate-600 hover:bg-red-100 hover:text-red-700")}
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    </table>
                  </div>
                  {filteredProducts.length === 0 && (
                    <EmptyState
                      isDark={isDark}
                      icon={searchTerm || filterCategory !== 'all' || filterType !== 'all' || filterSupplier !== 'all' ? <Search size={22} /> : <Package size={22} />}
                      title={
                        searchTerm || filterCategory !== 'all' || filterType !== 'all' || filterSupplier !== 'all'
                          ? 'No se encontraron productos con esos filtros'
                          : 'Tu inventario todavía está vacío'
                      }
                      description={
                        searchTerm || filterCategory !== 'all' || filterType !== 'all' || filterSupplier !== 'all'
                          ? 'Ajusta la búsqueda o limpia los filtros activos para ver todos los productos.'
                          : 'Agrega tu primer producto o insumo para llevar el control de stock y costos.'
                      }
                      actionLabel={
                        searchTerm || filterCategory !== 'all' || filterType !== 'all' || filterSupplier !== 'all'
                          ? 'Limpiar filtros'
                          : !isReadOnly
                            ? 'Agregar producto'
                            : undefined
                      }
                      onAction={
                        searchTerm || filterCategory !== 'all' || filterType !== 'all' || filterSupplier !== 'all'
                          ? () => {
                              setSearchTerm('');
                              setFilterCategory('all');
                              setFilterType('all');
                              setFilterSupplier('all');
                            }
                          : !isReadOnly
                            ? () => {
                                setEditingProduct(null);
                                setShowProductModal(true);
                              }
                            : undefined
                      }
                    />
                  )}
                </div>
              </motion.div>
            )}

            {activeModule === 'suppliers' && isModuleEnabled('suppliers') && (
              !hasInventoryControl ? (
                <SubscriptionPaywall 
                  isDark={isDark}
                  featureName="Catálogo de Proveedores de Insumos"
                  featureDescription="Registre la información de sus proveedores habituales, condiciones comerciales, plazos de crédito y vincule sus insumos y compras directamente para un control unitario de costos."
                  requiredPlan="Pro"
                  currentTenant={currentTenant}
                  plans={plans}
                  onUpdateTenant={updateTenant}
                  isAdmin={isAdmin || isSuperAdmin}
                />
              ) : (
                <motion.div 
                  key="suppliers"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                >
                  {suppliers.map(sup => (
                    <div key={sup.id} className={cn("p-5 md:p-8 group relative overflow-hidden flex flex-col justify-between", isDark ? "glass-card" : "glass-card-light")}>
                      <div className={cn("absolute top-0 right-0 p-4 md:opacity-0 md:group-hover:opacity-100 transition-opacity flex gap-2 w-full justify-end bg-gradient-to-l to-transparent", isDark ? "from-brand-blue-dark via-brand-blue-dark/60" : "from-white via-white/80")}>
                        <button 
                          onClick={() => { setEditingSupplier(sup); setShowSupplierModal(true); }}
                          className={cn("p-2 rounded-lg transition-colors", isDark ? "text-slate-300 hover:bg-white/10 hover:text-white" : "text-slate-600 hover:bg-slate-200 hover:text-slate-900")}
                          title={isReadOnly ? "Ver Detalle" : "Editar"}
                        >
                          {isReadOnly ? <Eye size={16} /> : <Edit2 size={16} />}
                        </button>
                        {!isReadOnly && (
                          <button 
                            onClick={() => handleDeleteSupplier(sup.id)}
                            className={cn("p-2 rounded-lg transition-colors", isDark ? "text-slate-300 hover:bg-red-500/20 hover:text-red-400" : "text-slate-600 hover:bg-red-100 hover:text-red-600")}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                      <div>
                        <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl mb-6", isDark ? "bg-brand-blue-dark text-[#FFB800] border border-white/10" : "bg-brand-blue text-white")}>
                          {sup.name.charAt(0)}
                        </div>
                        <h4 className="text-xl font-bold mb-1">{sup.name}</h4>
                        <p className={cn("text-sm mb-6 flex items-center gap-2", isDark ? "text-slate-300" : "text-slate-600")}>
                          {sup.contactName}
                        </p>
                        <div className="space-y-4">
                          <div className="flex items-center gap-3">
                            <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center border", isDark ? "bg-white/5 text-slate-300 border-white/10" : "bg-slate-100 text-slate-700 border-slate-200")}>
                              <MessageCircle size={16} />
                            </div>
                            <p className="text-sm font-mono font-bold tracking-tight">{sup.phone}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center border", isDark ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" : "bg-emerald-50 border-emerald-200 text-emerald-700")}>
                              <CheckCircle2 size={16} />
                            </div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Proveedor Verificado</p>
                          </div>
                      <div className={cn("pt-4 border-t h-12 flex items-center justify-between", isDark ? "border-white/5" : "border-slate-100")}>
                            <p className={cn("text-xs font-medium", isDark ? "text-slate-300" : "text-slate-600")}>Productos asociados</p>
                            <p className="text-xs font-semibold tabular-nums">{products.filter(p => p.supplierId === sup.id).length} ítems</p>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchTerm(sup.name);
                          setActiveModule('inventory');
                        }}
                        className={cn("w-full mt-6 min-h-[42px] py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer", isDark ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-slate-100 border-slate-200 hover:bg-slate-200")}
                      >
                        Ver productos del proveedor
                      </button>
                    </div>
                  ))}

                  {suppliers.length === 0 ? (
                    <div className="col-span-full rounded-2xl border border-dashed border-slate-300 dark:border-white/15">
                      <EmptyState
                        isDark={isDark}
                        icon={<Truck size={22} />}
                        title="Aún no tienes proveedores vinculados"
                        description="Registra tus proveedores habituales para asociarlos a insumos y agilizar pedidos grupales."
                        actionLabel={!isReadOnly ? 'Vincular primer proveedor' : undefined}
                        onAction={
                          !isReadOnly
                            ? () => {
                                setEditingSupplier(null);
                                setShowSupplierModal(true);
                              }
                            : undefined
                        }
                      />
                    </div>
                  ) : !isReadOnly ? (
                    <button
                      type="button"
                      onClick={() => { setEditingSupplier(null); setShowSupplierModal(true); }}
                      className={cn(
                        "p-5 md:p-8 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-3 group cursor-pointer transition-colors min-h-[300px]",
                        isDark ? "border-white/15 hover:border-brand-gold/40 hover:bg-brand-gold/[0.03]" : "border-slate-300 hover:border-brand-gold/60 hover:bg-brand-gold/[0.03]"
                      )}
                    >
                      <div className="w-12 h-12 rounded-full border-2 border-dashed border-slate-400 flex items-center justify-center text-slate-500 dark:text-slate-300 group-hover:scale-105 transition-transform">
                        <Plus size={22} />
                      </div>
                      <p className={cn("font-semibold text-sm", isDark ? "text-slate-300" : "text-slate-600")}>Vincular nuevo proveedor</p>
                    </button>
                  ) : null}
                </motion.div>
              )
            )}

            
            {activeModule === 'agreements' && (canUsePOS || isAdmin || isSuperAdmin) && isModuleEnabled('agreements') && (
              <AgreementsView 
                sales={sales}
                agreements={companyAgreements}
                agreementTransactions={agreementTransactions}
                products={products}
                currentUserProfile={currentUserProfile}
                currentSession={currentSession}
                onAddAgreement={addCompanyAgreement}
                onUpdateAgreement={updateCompanyAgreement}
                onDeleteAgreement={deleteCompanyAgreement}
                onAddTransaction={addAgreementTransaction}
                onDeleteTransaction={deleteAgreementTransaction}
                onAddCashTransaction={addCashTransaction}
                storeName={currentTenant?.name || 'SI360'}
                isDark={isDark}
              />
            )}
            {activeModule === 'loyalty' && (isAdmin || isSuperAdmin) && isModuleEnabled('loyalty') && (
              <LoyaltyCampaignsView
                campaigns={loyaltyCampaigns}
                products={products}
                categories={sortedCategories}
                tenant={currentTenant}
                storeSettings={storeSettings}
                onAdd={addLoyaltyCampaign}
                onUpdate={updateLoyaltyCampaign}
                onDelete={deleteLoyaltyCampaign}
                isDark={isDark}
              />
            )}
            {activeModule === 'customers' && (canUsePOS || isAdmin || isSuperAdmin) && isModuleEnabled('customers') && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <CustomersView 
                  customers={customers}
                  isDark={isDark}
                  onAddCustomer={addCustomer}
                  onUpdateCustomer={updateCustomer}
                  onDeleteCustomer={deleteCustomer}
                  onAddCashTransaction={addCashTransaction}
                />
              </motion.div>
            )}

            {activeModule === 'finances' && canViewFinances && isModuleEnabled('finances') && (
              <FinanceView 
                isDark={isDark}
                sales={sales}
                products={products}
                categories={sortedCategories}
                storeSettings={storeSettings}
                cashSessions={cashSessions}
                cashTransactions={cashTransactions}
                operatingExpenses={operatingExpenses}
                currentUserProfile={currentUserProfile}
                customers={customers}
                onAddCustomer={addCustomer}
                onUpdateCustomer={updateCustomer}
                onDeleteCustomer={deleteCustomer}
                formatPrice={(val) => new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(val)}
                updateStoreSettings={updateStoreSettings}
                addCashSession={addCashSession}
                updateCashSession={updateCashSession}
                addCashTransaction={addCashTransaction}
                updateCashTransaction={updateCashTransaction}
                deleteCashTransaction={deleteCashTransaction}
                addOperatingExpense={addOperatingExpense}
                deleteOperatingExpense={deleteOperatingExpense}
                plans={plans}
                currentTenant={currentTenant}
                updateTenant={updateTenant}
                isAdmin={isAdmin || isSuperAdmin}
                orders={orders}
              />
            )}

            {activeModule === 'kitchen' && canViewKitchen && isModuleEnabled('kitchen') && (
              !hasKDSMode ? (
                <SubscriptionPaywall 
                  isDark={isDark}
                  featureName="Monitor de Cocina Digital (KDS)"
                  featureDescription="El monitor de cocina (Kitchen Display System) digitaliza por completo la comunicación de platos en curso. Las comandas ingresadas por los meseros o el cajero se muestran en pantalla para preparación, control de tiempos y despacho inmediato."
                  requiredPlan="Pro"
                  currentTenant={currentTenant}
                  plans={plans}
                  onUpdateTenant={updateTenant}
                  isAdmin={isAdmin || isSuperAdmin}
                />
              ) : (
                <motion.div 
                  key="kitchen"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="h-full"
                >
                  <KitchenView
                    orders={orders}
                    tables={tables}
                    isDark={isDark}
                    onUpdateOrderStatus={updateOrderStatus}
                    currentTenant={currentTenant}
                    onUpdateTenant={updateTenant}
                    isAdmin={isAdmin}
                  />
                </motion.div>
              )
            )}

            {activeModule === 'signage' && (isAdmin || isSuperAdmin) && isModuleEnabled('signage') && (
              <motion.div 
                key="signage"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="h-full"
              >
                <DigitalSignageAdmin 
                  isDark={isDark}
                  screens={displayScreens || []}
                  products={products || []}
                  onAddScreen={addDisplayScreen}
                  onUpdateScreen={updateDisplayScreen}
                  onDeleteScreen={deleteDisplayScreen}
                />
              </motion.div>
            )}

            {activeModule === 'auditLogs' && canManageUsers && isModuleEnabled('auditLogs') && (
              <motion.div 
                key="auditLogs"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="h-full max-w-[1400px] mx-auto p-4 md:p-8 space-y-6 overflow-y-auto"
              >
                <AuditLogsView auditLogs={auditLogs} accessLogs={accessLogs} isDark={isDark} />
              </motion.div>
            )}

            {activeModule === 'users' && canManageUsers && (
              <motion.div 
                key="users"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="max-w-4xl mx-auto"
              >
                <div className="p-5 md:p-8 rounded-2xl border mb-6 apple-surface">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-4">
                      <div className="w-11 h-11 rounded-xl bg-brand-gold/15 border border-brand-gold/25 flex items-center justify-center text-brand-gold shrink-0">
                        <Users size={22} />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold font-display">Gestión de Usuarios (RBAC)</h3>
                        {currentTenant?.allowJoinByCode ? (
                          <p className={cn("text-sm", isDark ? "text-slate-300" : "text-slate-600")}>
                            Código de acceso activo:{' '}
                            <span className="font-mono text-brand-gold font-bold select-all bg-brand-gold/10 px-2 py-0.5 rounded">
                              {currentUserProfile?.tenantId || 'Pendiente'}
                            </span>
                          </p>
                        ) : (
                          <p className={cn("text-sm", isDark ? "text-emerald-300/90" : "text-emerald-700")}>
                            Acceso protegido: solo ingresan correos invitados.
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      {currentTenant && (hasRole(currentUserProfile, 'admin') || isSuperAdmin) && (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={Boolean(currentTenant.allowJoinByCode)}
                          onClick={async () => {
                            const nextVal = !currentTenant.allowJoinByCode;
                            await updateTenant(currentTenant.id, { allowJoinByCode: nextVal });
                            appToast(
                              nextVal
                                ? 'Ingreso por código habilitado (rol Garzón por defecto).'
                                : 'Ingreso por código desactivado. Solo correos invitados pueden entrar.',
                              'info'
                            );
                          }}
                          className={cn(
                            "inline-flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer",
                            currentTenant.allowJoinByCode
                              ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                              : isDark
                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                                : "border-emerald-200 bg-emerald-50 text-emerald-800"
                          )}
                        >
                          <span
                            className={cn(
                              "relative inline-flex h-4 w-8 shrink-0 items-center rounded-full transition-colors",
                              currentTenant.allowJoinByCode ? "bg-brand-gold justify-end" : "bg-slate-400/60 justify-start"
                            )}
                          >
                            <span className="h-3 w-3 mx-0.5 rounded-full bg-white shadow-sm" />
                          </span>
                          <span>{currentTenant.allowJoinByCode ? 'Código activo' : 'Solo invitación'}</span>
                        </button>
                      )}
                      {isSuperAdmin && (
                        <button 
                          type="button"
                          onClick={() => setShowCreateTenantModal(true)}
                          className="px-4 py-2 bg-brand-gold text-brand-blue-dark text-sm font-bold rounded-lg hover:bg-yellow-500 transition-colors cursor-pointer"
                        >
                          Crear Negocio
                        </button>
                      )}
                    </div>
                  </div>
                  
                  {/* Vista de Colaboradores - Responsivo */}
                  <div className="space-y-4">
                    {/* Desktop View Table */}
                    <div className="hidden md:block overflow-auto max-h-[65vh] custom-scrollbar">
                      <table className="w-full text-left border-collapse">
                        <thead className={cn("sticky top-0 z-10 border-b", isDark ? "bg-brand-blue border-white/10" : "bg-white border-slate-200")}>
                          <tr>
                            <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300">Usuario</th>
                            <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300">Email</th>
                            <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300">Último ingreso</th>
                            <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300">Negocio</th>
                            <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300">Rol</th>
                            <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 text-right">Acciones</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[...users].sort((a,b) => getTimeSafe(b.lastLogin) - getTimeSafe(a.lastLogin)).map(u => (
                            <tr key={u.id} className={cn("border-b border-black/5 hover:bg-black/5 transition-colors", isDark ? "border-white/5 hover:bg-white/5" : "")}>
                              <td className="py-3.5 px-4 flex items-center gap-3">
                                {u.photoURL ? (
                                  <img src={u.photoURL} alt={u.displayName} className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
                                ) : (
                                  <div className="w-8 h-8 rounded-full bg-brand-gold text-brand-blue-dark flex items-center justify-center font-bold text-xs">{u.email.charAt(0).toUpperCase()}</div>
                                )}
                                <span className="font-semibold text-sm">{u.displayName || 'Sin nombre'}</span>
                              </td>
                              <td className="py-3.5 px-4 text-sm">{u.email}</td>
                              <td className={cn("py-3.5 px-4 font-mono tabular-nums text-xs", isDark ? "text-slate-300" : "text-slate-600")}>
                                {new Date(u.lastLogin).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}
                              </td>
                              <td className="py-3.5 px-4 text-sm">
                                {currentUserProfile?.role === 'superadmin' ? (
                                  <select 
                                    value={u.tenantId || ''}
                                    onChange={(e) => assignUserToTenant(u.id, e.target.value)}
                                    className={cn(
                                      "px-3 py-1.5 rounded-lg border text-xs font-semibold focus:outline-none cursor-pointer",
                                      isDark ? "bg-brand-blue border-white/20 text-white" : "bg-slate-50 border-slate-300 text-slate-800"
                                    )}
                                  >
                                    <option value="">Sin asignar</option>
                                    {tenants.map(t => (
                                      <option key={t.id} value={t.id}>{t.name}</option>
                                    ))}
                                  </select>
                                ) : (
                                  <span className={cn("text-xs font-medium", isDark ? "text-brand-gold" : "text-amber-800")}>
                                    {tenants.find(t => t.id === u.tenantId)?.name || 'Sin asignar'}
                                  </span>
                                )}
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex flex-wrap gap-1">
                                  {(u.roles && u.roles.length > 0 ? u.roles : [u.role]).map(r => (
                                    <span key={r} className="px-2 py-1 text-[10px] font-bold uppercase rounded bg-black/10 dark:bg-white/10">
                                      {r === 'admin' ? 'Admin' : r === 'cashier' ? 'Cajero' : r === 'warehouse' ? 'Bodega' : r === 'kitchen' ? 'Cocina' : r === 'waiter' ? 'Garzón' : r === 'delivery' ? 'Delivery' : r === 'viewer' ? 'Lector' : r}
                                    </span>
                                  ))}
                                </div>
                              </td>
                              <td className="py-4 px-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => setSelectedUserPermissions(u.id)}
                                    disabled={currentUserProfile?.role !== 'superadmin' && hasRole(u, 'superadmin')}
                                    className={cn("px-3 py-1.5 rounded-lg text-xs font-bold transition-colors", 
                                      (currentUserProfile?.role !== 'superadmin' && hasRole(u, 'superadmin')) ? "opacity-30 cursor-not-allowed" : (isDark ? "hover:bg-white/10" : "hover:bg-gray-100")
                                    )}
                                  >
                                    Permisos
                                  </button>
                                  {u.id !== currentUserProfile?.id && (
                                    <button
                                      onClick={async () => {
                                        const confirmed = await appConfirm({
                                          title: 'Eliminar colaborador',
                                          message: `¿Estás seguro de eliminar al colaborador ${u.displayName || u.email} del sistema? Esta acción es irreversible.`,
                                          confirmLabel: 'Eliminar',
                                          variant: 'danger',
                                        });
                                        if (confirmed) {
                                          deleteUser(u.id);
                                        }
                                      }}
                                      disabled={currentUserProfile?.role !== 'superadmin' && hasRole(u, 'superadmin')}
                                      className={cn("p-1.5 rounded-lg text-red-500 transition-colors", 
                                        (currentUserProfile?.role !== 'superadmin' && hasRole(u, 'superadmin')) ? "opacity-30 cursor-not-allowed" : "hover:bg-red-500/10"
                                      )}
                                      title="Eliminar Colaborador del Sistema"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile View Stacked Cards */}
                    <div className="grid grid-cols-1 gap-4 md:hidden">
                      {[...users].sort((a,b) => getTimeSafe(b.lastLogin) - getTimeSafe(a.lastLogin)).map(u => (
                        <div 
                          key={u.id}
                          className={cn("p-4 rounded-2xl border space-y-4", isDark ? "bg-black/20 border-white/10" : "bg-[#f8fafc] border-gray-200 shadow-sm")}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              {u.photoURL ? (
                                <img src={u.photoURL} alt={u.displayName} className="w-10 h-10 rounded-full" />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-brand-gold text-brand-blue flex items-center justify-center font-bold text-sm">{u.email.charAt(0).toUpperCase()}</div>
                              )}
                              <div>
                                <span className="font-bold text-sm block text-gray-900 dark:text-white">{u.displayName || 'Sin Nombre'}</span>
                                <span className="text-[10px] text-gray-400 font-mono block">Ingreso: {u.lastLogin ? new Date(u.lastLogin).toLocaleDateString() : 'Nunca'}</span>
                              </div>
                            </div>

                            {u.id !== currentUserProfile?.id && (
                              <button
                                onClick={async () => {
                                  const confirmed = await appConfirm({
                                    title: 'Eliminar colaborador',
                                    message: `¿Estás seguro de eliminar al colaborador ${u.displayName || u.email} del sistema? Esta acción es irreversible.`,
                                    confirmLabel: 'Eliminar',
                                    variant: 'danger',
                                  });
                                  if (confirmed) {
                                    deleteUser(u.id);
                                  }
                                }}
                                disabled={currentUserProfile?.role !== 'superadmin' && hasRole(u, 'superadmin')}
                                className={cn("p-2 rounded-lg text-red-500 transition-colors shrink-0", 
                                  (currentUserProfile?.role !== 'superadmin' && hasRole(u, 'superadmin')) ? "opacity-30 cursor-not-allowed" : "hover:bg-red-500/10"
                                )}
                                title="Eliminar Colaborador"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>

                          <div className="space-y-1 text-xs">
                            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider block">Email:</span>
                            <span className="font-mono break-all text-gray-700 dark:text-gray-300 block">{u.email}</span>
                          </div>

                          <div className="space-y-1 text-xs">
                            <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider block">Negocio / Local:</span>
                            <div>
                              {currentUserProfile?.role === 'superadmin' ? (
                                <select 
                                  value={u.tenantId || ''}
                                  onChange={(e) => assignUserToTenant(u.id, e.target.value)}
                                  className={cn(
                                    "w-full px-3 py-2 rounded-lg border text-xs font-bold focus:outline-none cursor-pointer",
                                    isDark ? "bg-brand-blue border-white/20 text-white" : "bg-white border-gray-300 text-gray-800"
                                  )}
                                >
                                  <option value="">Sin Asignar</option>
                                  {tenants.map(t => (
                                    <option key={t.id} value={t.id}>{t.name}</option>
                                  ))}
                                </select>
                              ) : (
                                <span className="inline-block font-mono text-[10px] bg-brand-gold/20 text-brand-gold px-2.5 py-1 rounded-md font-bold mt-1">
                                  {tenants.find(t => t.id === u.tenantId)?.name || 'Sin Asignar'}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="pt-3 border-t border-black/5 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="space-y-1 w-full sm:w-auto">
                              <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider block">Rol en el Local:</span>
                              <div className="flex flex-wrap gap-1">
                                {(u.roles && u.roles.length > 0 ? u.roles : [u.role]).map(r => (
                                  <span key={r} className="px-2 py-1 text-[10px] font-bold uppercase rounded bg-black/10 dark:bg-white/10">
                                    {r === 'admin' ? 'Admin' : r === 'cashier' ? 'Cajero' : r === 'warehouse' ? 'Bodega' : r === 'kitchen' ? 'Cocina' : r === 'waiter' ? 'Garzón' : r === 'delivery' ? 'Delivery' : r === 'viewer' ? 'Lector' : r}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <button
                              onClick={() => setSelectedUserPermissions(u.id)}
                              disabled={currentUserProfile?.role !== 'superadmin' && hasRole(u, 'superadmin')}
                              className={cn("w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-bold transition-transform active:scale-95 border", 
                                (currentUserProfile?.role !== 'superadmin' && hasRole(u, 'superadmin')) ? "opacity-30 cursor-not-allowed" : (isDark ? "border-white/15 bg-white/10 text-white hover:bg-white/15" : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50 shadow-sm")
                              )}
                            >
                              Configurar Permisos
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-5 md:p-8 rounded-2xl border mb-6 apple-surface">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div>
                      <h3 className="text-xl font-bold font-display">Invitaciones y Sincronización de Equipo</h3>
                      <p className={cn("text-sm", isDark ? "text-slate-300" : "text-slate-600")}>
                        Invita por correo (sincroniza automáticamente aunque el garzón ya haya iniciado sesión) o comparte el código de tu local.
                      </p>
                    </div>
                    {currentTenant?.id && (
                      <div className={cn(
                        "flex items-center gap-2.5 px-3.5 py-2 rounded-2xl border shrink-0",
                        isDark ? "bg-black/25 border-white/15" : "bg-slate-50 border-slate-200"
                      )}>
                        <div className="text-left">
                          <span className="text-[10px] font-black uppercase tracking-wider text-brand-gold block">
                            Código de este Local
                          </span>
                          <code className="text-xs font-mono font-bold">
                            {currentTenant.id}
                          </code>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(currentTenant.id);
                            showToast('Código del local copiado al portapapeles', 'success');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-brand-gold text-brand-blue-dark text-xs font-bold hover:bg-yellow-500 transition-colors cursor-pointer"
                        >
                          Copiar
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col md:flex-row gap-4 mb-8">
                    <input 
                      type="email" 
                      placeholder="Correo de Google (ej. usuario@gmail.com)" 
                      value={inviteEmail}
                      onChange={e => setInviteEmail(e.target.value)}
                      className={cn(
                        "flex-[2] px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/50",
                        isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200"
                      )}
                    />
                    <select
                      value={inviteRole}
                      onChange={e => setInviteRole(e.target.value)}
                      className={cn(
                        "flex-[1] px-4 py-3 rounded-xl border text-sm font-bold focus:outline-none",
                        isDark ? "bg-brand-blue border-white/20" : "bg-gray-100 border-gray-300"
                      )}
                    >
                      {isSuperAdmin && <option value="superadmin">SuperAdmin</option>}
                      <option value="admin">Admin / Administrador</option>
                      <option value="cashier">Cajero (POS)</option>
                      <option value="warehouse">Bodeguero</option>
                      <option value="kitchen">Zona de Plancha / Cocina</option>
                      <option value="waiter">Garzón (Vendedor)</option>
                      <option value="delivery">Repartidor / Delivery</option>
                      <option value="viewer">Observador (Solo Lectura)</option>
                    </select>
                    <button
                      disabled={!inviteEmail.trim().includes('@')}
                      onClick={async () => {
                        if (currentTenant) {
                          let limit = currentPlan?.maxUsers ?? 2;
                          const currentUsersNum = users.filter(u => u.tenantId === currentTenant.id).length;
                          const pendingInvitationsNum = invitations.filter(i => i.tenantId === currentTenant.id).length;
                          
                          if (currentUsersNum + pendingInvitationsNum >= limit) {
                             showToast(`Límite de usuarios alcanzado (${limit}) para el plan actual. Actualice su plan para añadir más colaboradores.`, 'error');
                             return;
                          }
                        }
                        try {
                          await createInvitation(inviteEmail.trim(), inviteRole, currentTenant?.id);
                          setInviteEmail('');
                          showToast('¡Invitación enviada! El colaborador se sincronizará con este local automáticamente.', 'success');
                        } catch (err: any) {
                          showToast(err?.message || 'Error al crear la invitación.', 'error');
                        }
                      }}
                      className="px-6 py-3 bg-brand-gold text-brand-blue-dark font-bold rounded-xl hover:bg-yellow-500 disabled:opacity-50 transition-colors w-full md:w-auto"
                    >
                      Invitar
                    </button>
                  </div>

                  {invitations.length > 0 ? (
                    <div className="space-y-4">
                      {/* Desktop View Table */}
                      <div className="hidden md:block overflow-x-auto relative">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 dark:border-white/10">
                              <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300">Email</th>
                              <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300">Rol asignado</th>
                              <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300">Fecha de invitación</th>
                              <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 text-right">Acción</th>
                            </tr>
                          </thead>
                          <tbody>
                            {invitations.map(i => (
                              <tr key={i.id} className={cn("border-b border-black/5 hover:bg-black/5 transition-colors", isDark ? "border-white/5 hover:bg-white/5" : "")}>
                                <td className="py-3.5 px-4 text-sm font-semibold text-slate-900 dark:text-white">{i.email}</td>
                                <td className="py-3.5 px-4 text-xs font-medium text-slate-600 dark:text-slate-300 capitalize">{i.role}</td>
                                <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                                  {new Date(i.createdAt).toLocaleDateString()}
                                </td>
                                <td className="py-3.5 px-4 text-right">
                                  <button 
                                    onClick={() => deleteInvitation(i.id)}
                                    className="text-red-600 dark:text-red-400 hover:underline font-medium text-xs"
                                  >
                                    Eliminar
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile View Stacked Cards */}
                      <div className="grid grid-cols-1 gap-3 md:hidden">
                        {invitations.map(i => (
                          <div 
                            key={i.id}
                            className="p-4 rounded-xl border apple-well space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-sm text-slate-900 dark:text-slate-50 break-all">{i.email}</span>
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-brand-gold capitalize shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-brand-gold" aria-hidden="true" />
                                {i.role}
                              </span>
                            </div>
                            <div className="flex items-center justify-between pt-2 border-t border-black/5 dark:border-white/5">
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">Enviada: {new Date(i.createdAt).toLocaleDateString()}</span>
                              <button 
                                onClick={() => deleteInvitation(i.id)}
                                className="text-red-600 dark:text-red-400 hover:underline font-medium text-xs"
                              >
                                Eliminar
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-500 text-sm italic">No hay invitaciones pendientes.</p>
                  )}
                </div>

                {/* HISTORIAL DE ACCESOS Y SESIONES */}
                <div className="p-5 md:p-8 rounded-2xl border mb-6 apple-surface">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-4">
                      <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
                        <History size={22} />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold font-display">Historial de Accesos y Sesiones</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          Registro en tiempo real de los accesos de tus colaboradores y sus roles de ingreso.
                        </p>
                      </div>
                    </div>
                  </div>

                  {accessLogs.length === 0 ? (
                    <p className="text-gray-600 dark:text-gray-300 text-sm italic">No hay registros de accesos recientes.</p>
                  ) : (
                    <div className="space-y-4">
                      {/* Desktop View Table */}
                      <div className="hidden md:block overflow-x-auto relative">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className={cn("border-b", isDark ? "border-white/10" : "border-gray-200")}>
                              <th className="py-4 px-4 text-xs font-bold uppercase tracking-widest text-gray-600 dark:text-gray-300">Colaborador</th>
                              <th className="py-4 px-4 text-xs font-bold uppercase tracking-widest text-gray-600 dark:text-gray-300">Email</th>
                              <th className="py-4 px-4 text-xs font-bold uppercase tracking-widest text-gray-600 dark:text-gray-300">Fecha y Hora</th>
                              <th className="py-4 px-4 text-xs font-bold uppercase tracking-widest text-gray-600 dark:text-gray-300">Rol Utilizado</th>
                              <th className="py-4 px-4 text-xs font-bold uppercase tracking-widest text-gray-600 dark:text-gray-300">Dispositivo</th>
                            </tr>
                          </thead>
                          <tbody>
                            {accessLogs.map(log => {
                              const getRoleLabel = (r?: string) => {
                                switch (r) {
                                  case 'superadmin': return 'SuperAdmin';
                                  case 'admin': return 'Administrador';
                                  case 'cashier': return 'Cajero (POS)';
                                  case 'warehouse': return 'Bodeguero';
                                  case 'kitchen': return 'Cocina';
                                  case 'waiter': return 'Garzón';
                                  case 'editor': return 'Editor';
                                  case 'viewer': return 'Observador';
                                  default: return r || 'Usuario';
                                }
                              };
                              
                              const getRoleBadge = (r?: string) => {
                                switch (r) {
                                  case 'superadmin': return 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30';
                                  case 'admin': return 'bg-brand-gold/20 text-brand-gold border border-brand-gold/30';
                                  case 'cashier': return 'bg-green-500/15 text-green-700 dark:text-green-300 border border-green-500/30';
                                  case 'warehouse': return 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30';
                                  case 'kitchen': return 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border border-orange-500/30';
                                  case 'waiter': return 'bg-pink-500/15 text-pink-700 dark:text-pink-300 border border-pink-500/30';
                                  default: return 'bg-gray-500/15 text-gray-700 dark:text-gray-300 border border-gray-500/30';
                                }
                              };

                              const getCleanUA = (ua?: string) => {
                                if (!ua) return 'Desconocido';
                                if (ua.includes('iPhone')) return 'iPhone / Safari';
                                if (ua.includes('Android')) return 'Android Mobile';
                                if (ua.includes('Macintosh')) return 'macOS / Safari/Chrome';
                                if (ua.includes('Windows')) return 'Windows PC';
                                if (ua.includes('Linux')) return 'Linux PC';
                                return 'Escritorio / Navegador';
                              };

                              return (
                                <tr key={log.id} className={cn("border-b border-black/5 hover:bg-black/5 transition-colors", isDark ? "border-white/5 hover:bg-white/5" : "")}>
                                  <td className="py-4 px-4 text-sm font-bold text-gray-900 dark:text-white">{log.displayName || 'Sin Nombre'}</td>
                                  <td className="py-4 px-4 font-mono text-xs text-gray-600 dark:text-gray-300">{log.email}</td>
                                  <td className="py-4 px-4 font-mono text-xs text-gray-600 dark:text-gray-300">
                                    {new Date(log.timestamp).toLocaleString('es-ES', { 
                                      dateStyle: 'medium', 
                                      timeStyle: 'medium' 
                                    })}
                                  </td>
                                  <td className="py-4 px-4 text-sm">
                                    <span className={cn("px-2.5 py-1 rounded-full text-xs font-semibold border", getRoleBadge(log.role))}>
                                      {getRoleLabel(log.role)}
                                    </span>
                                  </td>
                                  <td className="py-4 px-4 text-xs text-gray-600 dark:text-gray-300 truncate max-w-[200px]" title={log.userAgent}>
                                    {getCleanUA(log.userAgent)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile View Stacked Cards */}
                      <div className="grid grid-cols-1 gap-3 md:hidden">
                        {accessLogs.map(log => {
                          const getRoleLabel = (r?: string) => {
                            switch (r) {
                              case 'superadmin': return 'SuperAdmin';
                              case 'admin': return 'Administrador';
                              case 'cashier': return 'Cajero (POS)';
                              case 'warehouse': return 'Bodeguero';
                              case 'kitchen': return 'Cocina';
                              case 'waiter': return 'Garzón';
                              case 'editor': return 'Editor';
                              case 'viewer': return 'Observador';
                              default: return r || 'Usuario';
                            }
                          };
                          
                          const getRoleBadge = (r?: string) => {
                            switch (r) {
                              case 'superadmin': return 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30';
                              case 'admin': return 'bg-brand-gold/20 text-brand-gold border border-brand-gold/30';
                              case 'cashier': return 'bg-green-500/15 text-green-700 dark:text-green-300 border border-green-500/30';
                              case 'warehouse': return 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30';
                              case 'kitchen': return 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border border-orange-500/30';
                              case 'waiter': return 'bg-pink-500/15 text-pink-700 dark:text-pink-300 border border-pink-500/30';
                              default: return 'bg-gray-500/15 text-gray-700 dark:text-gray-300 border border-gray-500/30';
                            }
                          };

                          const getCleanUA = (ua?: string) => {
                            if (!ua) return 'Desconocido';
                            if (ua.includes('iPhone')) return 'iPhone / Safari';
                            if (ua.includes('Android')) return 'Android Mobile';
                            if (ua.includes('Macintosh')) return 'macOS / Safari/Chrome';
                            if (ua.includes('Windows')) return 'Windows PC';
                            if (ua.includes('Linux')) return 'Linux PC';
                            return 'Escritorio / Navegador';
                          };

                          return (
                            <div 
                              key={log.id} 
                              className={cn("p-4 rounded-2xl border space-y-3", isDark ? "bg-black/20 border-white/10" : "bg-white border-gray-200 shadow-sm")}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="font-bold text-sm block text-gray-950 dark:text-gray-50">{log.displayName || 'Sin Nombre'}</span>
                                  <span className="text-[10px] text-gray-600 dark:text-gray-300 font-mono break-all">{log.email}</span>
                                </div>
                                <span className={cn("px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 border", getRoleBadge(log.role))}>
                                  {getRoleLabel(log.role)}
                                </span>
                              </div>
                              <div className="pt-2 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-[11px] text-gray-600 dark:text-gray-300">
                                <span>{new Date(log.timestamp).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}</span>
                                <span className="font-mono text-[10px] bg-black/5 dark:bg-white/10 px-2 py-0.5 rounded text-gray-700 dark:text-gray-200">{getCleanUA(log.userAgent)}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeModule === 'landing_preview' && isSuperAdmin && (
              <motion.div 
                key="landing_preview"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="-mx-4 -mb-24 sm:-mx-5 sm:-mb-8 lg:-mx-6 lg:-mb-8 min-h-screen"
              >
                <div className="bg-[#0f172a] text-white p-4 border-b border-brand-gold/30 text-center text-sm font-bold tracking-widest flex items-center justify-center gap-2">
                  <Globe size={16} className="text-brand-gold" />
                  PREVISUALIZACIÓN DE LA LANDING PAGE
                </div>
                <div className="w-full relative bg-white overflow-y-auto" style={{ height: 'calc(100vh - 100px)' }}>
                  <LandingPage error={null} />
                </div>
              </motion.div>
            )}

            {activeModule === 'printers' && isModuleEnabled('printers') && (
              <motion.div 
                key="printers"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="max-w-4xl mx-auto"
              >
                <PrinterSettings
                  isDark={isDark}
                  currentStatus={printerStatus}
                  onStatusChange={setPrinterStatus}
                  onClose={() => {}}
                  storeSettings={storeSettings}
                  onUpdateSettings={updateStoreSettings}
                  products={products}
                  inline={true}
                  businessType={currentTenant?.type || 'generic'}
                />
              </motion.div>
            )}
              </motion.div>
            </Suspense>
          </div>
          {isModuleSkeletonVisible && (
            <div
              aria-hidden="true"
              className="absolute inset-0 z-20 p-4 sm:p-5 lg:p-6 pointer-events-none overflow-hidden transition-opacity duration-200 ease-out"
              style={{ opacity: moduleSkeletonOpacity, backgroundColor: 'var(--app-bg)' }}
            >
              <ModuleLoadingSkeleton
                isDark={isDark}
                variant={getSkeletonVariantForModule(activeModule)}
              />
            </div>
          )}
        </div>
      </main>

      {/* Product Modal Placeholder (Generic realization) */}
      <AnimatePresence>
        {showProductModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={productGenie.backdropInitial}
              animate={productGenie.backdropAnimate}
              exit={productGenie.backdropExit}
              onClick={() => { setScannedBarcodePending(null); setShowProductModal(false); }}
              className="absolute inset-0 bg-brand-blue-dark/80 backdrop-blur-sm"
            />
            <motion.div 
              {...productGenie.panelProps}
              initial={productGenie.panelInitial}
              animate={productGenie.panelAnimate}
              exit={productGenie.panelExit}
              className={cn(
                "relative w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl shadow-2xl overflow-hidden",
                isDark ? "bg-brand-blue border border-white/10" : "bg-white border border-gray-100"
              )}
            >
              <div className="p-5 md:p-8 overflow-y-auto custom-scrollbar flex-1">
                <div className="flex justify-between items-center mb-8">
                  <div>
                    <h3 className="text-2xl font-display font-bold">
                    {isReadOnly ? 'Detalles del Producto' : (editingProduct ? 'Editar Producto' : 'Ingresar Nuevo Producto')}
                  </h3>
                  <p className="text-sm text-gray-500">Módulo de gestión de catálogo inteligente SI360.</p>
                </div>
                <button onClick={() => { setScannedBarcodePending(null); setShowProductModal(false); }} className="p-2 hover:bg-white/5 rounded-full transition-colors">
                  <X />
                </button>
              </div>

              {(categories.length === 0 || suppliers.length === 0) && (
                <div className={cn(
                  "p-4 rounded-xl text-xs border leading-relaxed space-y-1 mb-4",
                  isDark 
                    ? "bg-amber-500/10 border-amber-500/20 text-brand-gold" 
                    : "bg-amber-50 border-amber-200 text-amber-800"
                )}>
                  <p className="font-bold flex items-center gap-1.5"><Info size={14} className="shrink-0" /> Registro simplificado de productos o platos</p>
                  <p>
                    Puedes registrar tu plato, servicio o insumo directamente. Si no seleccionas categorías o proveedores, el sistema asignará una categoría/proveedor <strong>"General"</strong> de forma automática para ti.
                  </p>
                </div>
              )}

              <form className="space-y-6" onSubmit={handleSaveProduct}>
                {currentTenant?.type === 'restaurant' && (
                  <div className="space-y-2 border-b border-white/5 pb-4">
                    <label className="text-xs font-bold uppercase tracking-widest text-brand-gold block mb-2">¿Qué tipo de artículo estás registrando?</label>
                    <div className="grid grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setModalDestType('final');
                          setShowNewCategoryInput(false);
                        }}
                        className={cn(
                          "p-4 rounded-xl border font-bold text-xs flex flex-col items-center justify-center gap-2 transition-all text-center",
                          modalDestType === 'final'
                            ? "border-brand-gold bg-brand-gold/10 text-brand-gold shadow-lg"
                            : (isDark ? "border-white/15 hover:bg-white/5 bg-brand-blue-dark/20 text-gray-200" : "border-gray-300 hover:bg-gray-50 bg-white text-gray-700")
                        )}
                      >
                        <Coffee size={20} />
                        <div>
                          <p className="font-bold">Plato de Menú</p>
                          <p className="text-[11px] font-medium opacity-80 mt-0.5">Venta POS / Con Receta</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setModalDestType('insumo');
                          setShowNewCategoryInput(false);
                        }}
                        className={cn(
                          "p-4 rounded-xl border font-bold text-xs flex flex-col items-center justify-center gap-2 transition-all text-center",
                          modalDestType === 'insumo'
                            ? "border-brand-gold bg-brand-gold/10 text-brand-gold shadow-lg"
                            : (isDark ? "border-white/15 hover:bg-white/5 bg-brand-blue-dark/20 text-gray-200" : "border-gray-300 hover:bg-gray-50 bg-white text-gray-700")
                        )}
                      >
                        <ClipboardList size={20} />
                        <div>
                          <p className="font-bold">Insumo / Ingrediente</p>
                          <p className="text-[11px] font-medium opacity-80 mt-0.5">Control de Stock / Físico</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setModalDestType('service');
                          setShowNewCategoryInput(false);
                        }}
                        className={cn(
                          "p-4 rounded-xl border font-bold text-xs flex flex-col items-center justify-center gap-2 transition-all text-center",
                          modalDestType === 'service'
                            ? "border-brand-gold bg-brand-gold/10 text-brand-gold shadow-lg"
                            : (isDark ? "border-white/15 hover:bg-white/5 bg-brand-blue-dark/20 text-gray-200" : "border-gray-300 hover:bg-gray-50 bg-white text-gray-700")
                        )}
                      >
                        <TrendingUp size={20} />
                        <div>
                          <p className="font-bold">Otros Servicios</p>
                          <p className="text-[11px] font-medium opacity-80 mt-0.5">Propina, Corcho, etc.</p>
                        </div>
                      </button>
                    </div>
                    {/* Campo oculto para ser enviado en FormData */}
                    <input type="hidden" name="destination" value={modalDestType} />
                  </div>
                )}

                <fieldset disabled={isReadOnly} className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6 group">
                  <ProductImagePicker
                    isDark={isDark}
                    businessType={currentTenant?.type}
                    imageUrl={modalImageUrl}
                    disabled={isReadOnly}
                    onChange={setModalImageUrl}
                  />
                  <div className="sm:col-span-2 space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Nombre del Producto o Plato</label>
                    <input 
                      name="name"
                      type="text" 
                      required
                      defaultValue={editingProduct?.name || ''}
                      placeholder={modalDestType === 'final' ? "Ej. Hamburguesa con Queso" : "Ej. Carne Picada de Lomo o Salmón Chileno"}
                      className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-brand-gold/20", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                    />
                    {modalDestType === 'final' && (
                      <p className={cn("text-[11px] font-medium flex items-center gap-1.5", isDark ? "text-slate-400" : "text-slate-600")}><Info size={12} className="shrink-0" /> Una vez creado, puedes agregarle opciones y variantes desde el Editor de Menú.</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Categoría</label>
                    <select 
                      name="categoryId" 
                      className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none font-bold", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")} 
                      defaultValue={editingProduct?.categoryId}
                      onChange={(e) => {
                        if (e.target.value === 'CREATE_NEW') {
                          setShowNewCategoryInput(true);
                        } else {
                          setShowNewCategoryInput(false);
                        }
                      }}
                    >
                      <option value="">-- Seleccionar Categoría (General por defecto) --</option>
                      {sortedCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      <option value="CREATE_NEW" className="text-brand-gold font-bold">+ Crear Nueva Categoría...</option>
                    </select>
                    {showNewCategoryInput && (
                      <div className="mt-2 space-y-1 animate-in slide-in-from-top-2 duration-150 relative z-10">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-brand-gold">Nombre de la nueva Categoría</label>
                        <input 
                          type="text" 
                          name="newCategoryName"
                          placeholder="Ej. Pizzas, Tragos, Entradas"
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          className={cn("w-full px-4 py-2 rounded-xl text-sm border focus:outline-none focus:ring-2 focus:ring-brand-gold/20", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                        />
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Tipo de Producto</label>
                    <select name="type" className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")} defaultValue={editingProduct?.type}>
                      <option value="Perecedero">Perecedero</option>
                      <option value="No perecedero">No perecedero</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Unidad de Medida</label>
                    <input 
                      name="unit"
                      type="text" 
                      list="unit-options"
                      required
                      defaultValue={editingProduct?.unit || 'Unid'}
                      placeholder="Ej. Lata unitaria, Sixpack, Caja, Bulto, Kg"
                      className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none font-bold", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                    />
                    <p className="text-[10px] text-gray-500 mt-0.5">¿No listada? Escribe cualquier unidad directamente.</p>
                    <datalist id="unit-options">
                      <option value="Unid" />
                      <option value="Kg" />
                      <option value="L" />
                      <option value="Lata unitaria" />
                      <option value="Sixpack" />
                      <option value="Caja" />
                      <option value="Bulto" />
                      <option value="Saco" />
                      <option value="Botella" />
                      <option value="Galón" />
                    </datalist>
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      className={cn(
                        "flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors",
                        modalSaleByWeight
                          ? (isDark ? "bg-sky-500/15 border-sky-400/40" : "bg-sky-50 border-sky-300")
                          : (isDark ? "bg-white/[0.03] border-white/10 hover:bg-white/5" : "bg-slate-50 border-slate-200 hover:bg-slate-100")
                      )}
                    >
                      <input
                        type="checkbox"
                        name="saleByWeight"
                        checked={modalSaleByWeight}
                        onChange={(e) => setModalSaleByWeight(e.target.checked)}
                        className="mt-1 w-4 h-4 accent-brand-gold cursor-pointer"
                      />
                      <div className="space-y-0.5">
                        <span className="text-sm font-bold flex items-center gap-1.5">
                          <Scale size={15} className="text-brand-gold" aria-hidden="true" />
                          Venta por peso (kg / gramos)
                        </span>
                        <p className={cn("text-xs", isDark ? "text-slate-300" : "text-slate-600")}>
                          El precio de venta se toma por kilogramo (kg). En caja podrás ingresar el peso exacto en gramos o kilos (ej: 250 g o 1,5 kg).
                        </p>
                      </div>
                    </label>
                  </div>
                  <div className="sm:col-span-2 space-y-2">
                    <div className="flex items-center gap-2">
                      <input 
                        ref={barcodeInputRef}
                        name="barcode"
                        type="text" 
                        defaultValue={editingProduct?.barcode || (scannedBarcodePending || '')}
                        placeholder="Escanea o escribe el código de barras"
                        className={cn("flex-1 min-w-0 px-5 py-3 rounded-xl border focus:outline-none focus:border-brand-blue", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                      />
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.94 }}
                        onClick={() => openCameraScanner('fill')}
                        aria-label="Capturar código de barras con la cámara"
                        title="Capturar código con la cámara"
                        className="px-4 py-3 rounded-xl bg-brand-gold text-on-accent font-bold text-xs flex items-center gap-1.5 hover:brightness-105 transition-all cursor-pointer shrink-0 shadow-xs"
                      >
                        <Camera size={16} />
                        <span className="hidden sm:inline">Cámara</span>
                      </motion.button>
                    </div>
                  </div>
                  {currentTenant?.type === 'pharmacy' && (
                    <>
                      <div className="sm:col-span-2 space-y-2">
                        <input 
                          name="activeIngredient"
                          type="text" 
                          defaultValue={editingProduct?.activeIngredient || ''}
                          placeholder="Ej. Paracetamol, Amoxicilina"
                          className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none focus:border-brand-blue", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Laboratorio</label>
                        <input 
                          name="laboratory"
                          type="text" 
                          defaultValue={editingProduct?.laboratory || ''}
                          placeholder="Ej. Pfizer, Bayer..."
                          className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none focus:border-brand-blue", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Presentación</label>
                        <input 
                          name="presentation"
                          type="text" 
                          defaultValue={editingProduct?.presentation || ''}
                          placeholder="Ej. Cajas x30 Comprimidos"
                          className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none focus:border-brand-blue", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                        />
                      </div>
                      <div className="sm:col-span-2 flex items-center gap-3 p-4 rounded-xl border border-brand-gold/30 bg-brand-gold/5 mt-2">
                        <input 
                          name="requiresPrescription"
                          type="checkbox"
                          id="reqPresc"
                          defaultChecked={editingProduct?.requiresPrescription || false}
                          className="w-5 h-5 accent-brand-gold"
                        />
                        <label htmlFor="reqPresc" className="text-sm font-bold text-brand-gold flex items-center gap-1.5"><ShieldAlert size={15} /> Requiere Receta Médica (Prescripción)</label>
                      </div>
                    </>
                  )}
                  {currentTenant?.type === 'restaurant' && (
                    <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500 font-sans">Área de Comandera Primaria</label>
                        <select 
                          name="routingArea"
                          defaultValue={editingProduct?.routingArea || 'general'}
                          className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                        >
                          {(storeSettings?.kitchenAreas && storeSettings.kitchenAreas.length > 0
                            ? storeSettings.kitchenAreas
                            : [
                                { id: 'general', name: 'General (Cualquier área)' },
                                { id: 'caja', name: 'Caja / Facturación (Boletas)' },
                                { id: 'kitchen', name: 'Cuerpo de Cocina (Plancha, sartenes)' },
                                { id: 'bar', name: 'Bar / Bebidas / Tragos' },
                                { id: 'sushi', name: 'Barra de Sushi / Fríos' },
                                { id: 'grill', name: 'Parrilla / Asador' }
                              ]
                          ).map(ka => (
                            <option key={ka.id} value={ka.id}>{ka.name}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500 font-sans">Área de Comandera Secundaria (Opcional)</label>
                        <select 
                          name="routingArea2"
                          defaultValue={editingProduct?.routingArea2 || ''}
                          className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                        >
                          <option value="">Ninguna</option>
                          {(storeSettings?.kitchenAreas && storeSettings.kitchenAreas.length > 0
                            ? storeSettings.kitchenAreas
                            : [
                                { id: 'general', name: 'General (Cualquier área)' },
                                { id: 'caja', name: 'Caja / Facturación (Boletas)' },
                                { id: 'kitchen', name: 'Cuerpo de Cocina (Plancha, sartenes)' },
                                { id: 'bar', name: 'Bar / Bebidas / Tragos' },
                                { id: 'sushi', name: 'Barra de Sushi / Fríos' },
                                { id: 'grill', name: 'Parrilla / Asador' }
                              ]
                          ).map(ka => (
                            <option key={ka.id} value={ka.id}>{ka.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Receta e Insumos para Platos */}
                  {currentTenant?.type === 'restaurant' && modalDestType === 'final' && (
                    <div className="sm:col-span-2 p-5 rounded-2xl border border-brand-gold/20 bg-brand-gold/5 space-y-4">
                      <div className="flex items-center gap-2 border-b border-brand-gold/10 pb-2">
                        <Coffee className="text-brand-gold" size={18} />
                        <h4 className="font-display font-bold text-sm tracking-tight text-brand-gold">
                          Insumos Requeridos para este Plato (Receta)
                        </h4>
                      </div>
                      
                      <p className="text-xs text-gray-600 dark:text-gray-300">
                        Selecciona los insumos del inventario que componen este plato. Al venderse el plato, el stock de estos insumos se descontará automáticamente de tu inventario.
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-[10px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">Insumo del Inventario</label>
                          <select 
                            id="recipe-ing-select" 
                            className={cn("w-full px-3 py-2 rounded-xl text-sm border focus:outline-none font-bold", isDark ? "bg-brand-blue-dark border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                          >
                            <option value="">-- Seleccionar Insumo --</option>
                            {products.filter(p => p.type === 'insumo').map(p => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.unit}) - Costo: ${p.cost || 0}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label htmlFor="recipe-ing-qty" className="text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">Cantidad</label>
                          <div className="flex gap-2">
                            <input 
                              type="number" 
                              inputMode="decimal"
                              id="recipe-ing-qty" 
                              step="0.001" 
                              placeholder="Ej. 0.150" 
                              className={cn("w-full px-3 py-2 rounded-xl text-sm border focus:outline-none font-bold text-center", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                            />
                            <button 
                              type="button" 
                              onClick={() => {
                                const selectEl = document.getElementById('recipe-ing-select') as HTMLSelectElement;
                                const qtyEl = document.getElementById('recipe-ing-qty') as HTMLInputElement;
                                const ingId = selectEl?.value;
                                const qty = parseFloat(qtyEl?.value || '0');

                                if (!ingId) {
                                  appToast('Por favor selecciona un insumo.', 'warning');
                                  return;
                                }
                                if (qty <= 0 || isNaN(qty)) {
                                  appToast('Por favor ingresa una cantidad válida mayor a 0.', 'warning');
                                  return;
                                }

                                if (selectedRecipeItems.some(ri => ri.productId === ingId)) {
                                  appToast('Este insumo ya está agregado. Elimínalo primero de la lista para modificarlo.', 'warning');
                                  return;
                                }

                                setSelectedRecipeItems(prev => [...prev, { productId: ingId, quantity: qty }]);
                                qtyEl.value = '';
                              }}
                              className="px-4 py-2 bg-brand-gold text-brand-blue-dark font-black text-xs rounded-xl hover:opacity-90 transition-opacity"
                            >
                              Agregar
                            </button>
                          </div>
                        </div>
                      </div>

                      {selectedRecipeItems.length > 0 ? (
                        <div className={cn("border rounded-xl overflow-hidden mt-3 max-h-56 overflow-y-auto custom-scrollbar", isDark ? "border-white/10" : "border-slate-200")}>
                          <div className="md:hidden divide-y divide-slate-200 dark:divide-white/10">
                            {selectedRecipeItems.map(item => {
                              const ing = products.find(p => p.id === item.productId);
                              const costEst = ing ? (ing.cost || 0) * item.quantity : 0;
                              return (
                                <div key={item.productId} className={cn("p-3 flex items-center justify-between gap-3", isDark ? "text-gray-200" : "text-gray-900")}>
                                  <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-xs truncate">{ing ? ing.name : 'Insumo Eliminado'}</p>
                                    <p className={cn("text-[11px] font-mono tabular-nums mt-0.5", isDark ? "text-slate-400" : "text-slate-500")}>
                                      {item.quantity} {ing?.unit} · <span className="font-bold text-amber-700 dark:text-brand-gold">${costEst.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</span>
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedRecipeItems(prev => prev.filter(ri => ri.productId !== item.productId));
                                    }}
                                    className="min-h-[40px] min-w-[40px] flex items-center justify-center hover:bg-red-500/10 text-red-500 rounded-lg transition-colors shrink-0"
                                    title="Eliminar de la receta"
                                    aria-label="Eliminar de la receta"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                          <div className="hidden md:block">
                            <table className="w-full text-left text-xs border-collapse">
                              <thead>
                                <tr className={isDark ? "bg-white/5 text-gray-300" : "bg-gray-100 text-gray-600"}>
                                  <th className="p-2 font-bold">Insumo</th>
                                  <th className="p-2 font-bold text-center">Cant. Requerida</th>
                                  <th className="p-2 font-bold text-right">Costo Estimado</th>
                                  <th className="p-2 font-bold text-center">Acción</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/5">
                                {selectedRecipeItems.map(item => {
                                  const ing = products.find(p => p.id === item.productId);
                                  const costEst = ing ? (ing.cost || 0) * item.quantity : 0;
                                  return (
                                    <tr key={item.productId} className={isDark ? "hover:bg-white/5 text-gray-300" : "hover:bg-gray-50 text-gray-900"}>
                                      <td className="p-2 font-medium">
                                        {ing ? ing.name : 'Insumo Eliminado'} 
                                        <span className="text-[11px] text-gray-400 block">{ing?.unit}</span>
                                      </td>
                                      <td className="p-2 text-center font-bold font-mono tabular-nums">
                                        {item.quantity} {ing?.unit}
                                      </td>
                                      <td className="p-2 text-right font-bold font-mono tabular-nums text-amber-700 dark:text-brand-gold">
                                        ${costEst.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                                      </td>
                                      <td className="p-2 text-center">
                                        <button 
                                          type="button" 
                                          onClick={() => {
                                            setSelectedRecipeItems(prev => prev.filter(ri => ri.productId !== item.productId));
                                          }}
                                          className="p-1.5 hover:bg-red-500/10 text-red-500 rounded-lg transition-colors"
                                          title="Eliminar de la receta"
                                        >
                                          <Trash2 size={14} />
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>

                          <div className={cn("p-3 font-semibold text-xs flex flex-col sm:flex-row justify-between items-center gap-2 border-t", isDark ? "border-white/5 bg-white/5" : "border-gray-200 bg-gray-50")}>
                            <div className="text-gray-700 dark:text-gray-200">
                              Costo de Receta: <span className="font-bold text-sm text-brand-gold font-mono">${
                                selectedRecipeItems.reduce((acc, item) => {
                                  const ing = products.find(p => p.id === item.productId);
                                  return acc + (ing ? (ing.cost || 0) * item.quantity : 0);
                                }, 0).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })
                              }</span>
                            </div>
                            <button 
                              type="button" 
                              onClick={() => {
                                const calculatedCost = selectedRecipeItems.reduce((acc, item) => {
                                  const ing = products.find(p => p.id === item.productId);
                                  return acc + (ing ? (ing.cost || 0) * item.quantity : 0);
                                }, 0);
                                setModalCost(calculatedCost);
                                const costInput = document.getElementsByName('cost')[0] as HTMLInputElement;
                                if (costInput) {
                                  costInput.value = calculatedCost.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 });
                                }
                              }}
                              className="px-3 py-1.5 bg-brand-gold/10 hover:bg-brand-gold/20 text-brand-gold border border-brand-gold/30 rounded-lg text-[11px] uppercase font-bold transition-all"
                            >
                              Aplicar como Costo de Compra
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[11px] text-gray-600 dark:text-gray-300 italic text-center py-4 bg-black/5 dark:bg-white/5 rounded-xl">
                          Aún no has agregado insumos a este plato.
                        </p>
                      )}
                    </div>
                  )}

                  {!(currentTenant?.type === 'restaurant' && modalDestType === 'final') ? (
                    <>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-600 dark:text-gray-300">
                          {modalSaleByWeight ? 'Stock Crítico (kg)' : 'Stock Crítico (Min)'}
                        </label>
                        <input 
                          name="minStock"
                          type="number" 
                          inputMode={modalSaleByWeight ? 'decimal' : 'numeric'}
                          step={modalSaleByWeight ? '0.001' : '1'}
                          required
                          defaultValue={editingProduct?.minStock || 10}
                          className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none font-bold", isDark ? "bg-brand-blue-dark border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-600 dark:text-gray-300">
                          {modalSaleByWeight ? 'Stock Actual (kg)' : 'Stock Actual'}
                        </label>
                        <input 
                          name="currentStock"
                          type="number" 
                          inputMode={modalSaleByWeight ? 'decimal' : 'numeric'}
                          step={modalSaleByWeight ? '0.001' : '1'}
                          required
                          defaultValue={editingProduct?.currentStock || 0}
                          className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none font-bold", isDark ? "bg-brand-blue-dark border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="sm:col-span-2 p-4 rounded-xl bg-brand-gold/5 border border-brand-gold/20 text-xs flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-brand-gold/15 text-brand-gold flex items-center justify-center shrink-0">
                        <Info size={16} />
                      </div>
                      <div>
                        <p className="font-bold text-brand-gold">Disponibilidad en Base a Insumos</p>
                        <p className="text-gray-600 dark:text-gray-300">El stock de este plato no se registra manualmente. Se deducirá en tiempo real del stock disponible de cada uno de sus insumos según su receta al realizar una venta.</p>
                      </div>
                      <input type="hidden" name="minStock" value="0" />
                      <input type="hidden" name="currentStock" value="0" />
                    </div>
                  )}
                  {(currentTenant?.type === 'pharmacy' || currentTenant?.type === 'generic' || !currentTenant?.type) && (
                    <>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Lote (Ingreso Actual)</label>
                        <input 
                          name="batchNumber"
                          type="text" 
                          placeholder="Ej. L-202309"
                          className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Fecha de Vencimiento</label>
                        <input 
                          name="expiryDate"
                          type="date" 
                          className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                        />
                      </div>
                    </>
                  )}
                  <div className="col-span-1 space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">
                      {modalSaleByWeight ? 'Costo por Kg' : 'Costo de Compra'}
                    </label>
                    <input 
                      name="cost"
                      type="number" 
                      inputMode="decimal"
                      step="0.01"
                      defaultValue={editingProduct?.cost || 0}
                      onChange={(e) => setModalCost(Number(e.target.value) || 0)}
                      className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                    />
                  </div>
                  <div className="col-span-1 space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">
                      {modalSaleByWeight ? 'Precio de Venta por Kg' : 'Precio de Venta'}
                    </label>
                    <input 
                      name="price"
                      type="number" 
                      inputMode="decimal"
                      step="0.01"
                      defaultValue={editingProduct?.price || 0}
                      onChange={(e) => setModalPrice(Number(e.target.value) || 0)}
                      className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                    />
                  </div>
                  
                  {(modalDestType === 'final' || modalDestType === 'service') && (
                    <div className="sm:col-span-2 space-y-4 pt-4 border-t border-dashed dark:border-white/10">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold uppercase tracking-widest text-brand-gold">
                          Variantes Simples
                        </label>
                        <button
                          type="button"
                          onClick={() => setProductVariants([...productVariants, { name: '', priceModifier: 0 }])}
                          className="text-[11px] font-bold text-brand-blue dark:text-brand-gold bg-brand-blue/10 dark:bg-brand-gold/10 px-2.5 py-1.5 rounded min-h-[36px] cursor-pointer"
                        >
                          + Agregar Variante
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mb-2">Añade opciones para tu plato (Ej. Tamaño, Punto de Carne, Agregados)</p>
                      
                      {productVariants.length === 0 ? (
                         <div className={cn("text-center p-4 border border-dashed rounded-xl text-xs", isDark ? "border-white/15 text-gray-300" : "border-gray-300 text-gray-600")}>
                           No tienes variantes configuradas.
                         </div>
                      ) : (
                        <div className="space-y-2">
                          {productVariants.map((variant, index) => (
                            <div key={index} className="flex items-center gap-2">
                               <input 
                                 type="text"
                                 placeholder="Nombre Variante (Ej. Extra Queso)"
                                 value={variant.name}
                                 onChange={(e) => {
                                   const newVars = [...productVariants];
                                   newVars[index].name = e.target.value;
                                   setProductVariants(newVars);
                                 }}
                                 className={cn("flex-1 px-3 py-2 rounded-lg border text-sm focus:outline-none", isDark ? "bg-brand-blue-dark border-white/15 text-white" : "bg-white border-gray-300 text-gray-900")}
                               />
                               <div className="flex items-center">
                                 <span className="text-gray-600 dark:text-gray-300 font-bold px-2 py-2 border border-r-0 rounded-l-lg bg-gray-100 border-gray-300 dark:bg-black/20 dark:border-white/15">+$</span>
                                 <input 
                                   type="number"
                                   inputMode="decimal"
                                   placeholder="0"
                                   value={variant.priceModifier || ''}
                                   onChange={(e) => {
                                     const newVars = [...productVariants];
                                     newVars[index].priceModifier = Number(e.target.value) || 0;
                                     setProductVariants(newVars);
                                   }}
                                   className={cn("w-20 px-2 py-2 border rounded-r-lg text-sm focus:outline-none", isDark ? "bg-brand-blue-dark border-white/15 text-white" : "bg-white border-gray-300 text-gray-900")}
                                 />
                               </div>
                               <button
                                 type="button"
                                 onClick={() => {
                                   const newVars = [...productVariants];
                                   newVars.splice(index, 1);
                                   setProductVariants(newVars);
                                 }}
                                 className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                               >
                                 <X size={16} />
                               </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="sm:col-span-2 p-4 rounded-xl border border-dashed border-brand-gold/30 bg-brand-gold/5 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-widest text-brand-gold flex items-center justify-between">
                      <span>Desglose IVA Chile (19% Incluido)</span>
                      <span className="text-[10px] text-gray-600 dark:text-gray-300 font-mono">Cálculo de Auditoría</span>
                    </p>
                    <div className="grid grid-cols-2 gap-4 text-[11px]">
                      <div>
                        <p className="text-gray-600 dark:text-gray-300 font-bold uppercase tracking-wider text-[9px]">Costo de Compra</p>
                        <ul className="list-none space-y-1 mt-1">
                          <li>Neto: <strong className="font-mono text-xs">${(modalCost / 1.19).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</strong></li>
                          <li>IVA (19%): <strong className="font-mono text-xs text-brand-gold">${(modalCost * (1 - 1 / 1.19)).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</strong></li>
                          <li>Total: <strong className="font-mono text-xs">${modalCost.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</strong></li>
                        </ul>
                      </div>
                      <div>
                        <p className="text-gray-600 dark:text-gray-300 font-bold uppercase tracking-wider text-[9px]">Precio de Venta</p>
                        <ul className="list-none space-y-1 mt-1">
                          <li>Neto: <strong className="font-mono text-xs">${(modalPrice / 1.19).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</strong></li>
                          <li>IVA (19%): <strong className="font-mono text-xs text-brand-gold">${(modalPrice * (1 - 1 / 1.19)).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</strong></li>
                          <li>Total: <strong className="font-mono text-xs">${modalPrice.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</strong></li>
                        </ul>
                      </div>
                    </div>
                  </div>
                  <div className="sm:col-span-2 space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Proveedor Asignado</label>
                      <button 
                        type="button" 
                        onClick={() => { setEditingSupplier(null); setShowSupplierModal(true); }}
                        className={cn("text-xs font-bold transition-colors flex items-center gap-1", isDark ? "text-brand-gold hover:text-white" : "text-brand-blue hover:text-brand-blue-dark")}
                      >
                        <Plus size={14} /> Nuevo Proveedor
                      </button>
                    </div>
                    <select name="supplierId" className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")} defaultValue={editingProduct?.supplierId || ""}>
                      <option value="">-- Seleccionar Proveedor (General por defecto) --</option>
                      {suppliers.map(s => <option key={s.id} value={s.id}>{s.name} ({s.contactName})</option>)}
                    </select>
                  </div>
                </fieldset>

                {!isReadOnly && (
                  <div className="flex gap-4 pt-4">
                    <button 
                      type="button"
                      onClick={() => { setScannedBarcodePending(null); setShowProductModal(false); }}
                      className={cn("flex-1 py-4 rounded-xl font-bold transition-all border", isDark ? "hover:bg-white/5 border-white/10" : "bg-gray-50 border-gray-200 hover:bg-gray-100")}
                    >
                      Cancelar
                    </button>
                    <button 
                      type="submit"
                      disabled={isSaving}
                      className={cn(
                        "flex-1 py-4 bg-brand-gold text-brand-blue-dark rounded-xl font-bold shadow-xl shadow-brand-gold/20 transition-all",
                        isSaving
                          ? "opacity-40 cursor-not-allowed"
                          : "hover:scale-[1.02] active:scale-[0.98]"
                      )}
                    >
                      {isSaving ? 'Guardando...' : editingProduct ? 'Guardar Cambios' : 'Registrar Producto'}
                    </button>
                  </div>
                )}
              </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Supplier Modal */}
      <AnimatePresence>
        {showSupplierModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={supplierGenie.backdropInitial}
              animate={supplierGenie.backdropAnimate}
              exit={supplierGenie.backdropExit}
              onClick={() => setShowSupplierModal(false)}
              className="absolute inset-0 bg-brand-blue-dark/80 backdrop-blur-sm"
            />
            <motion.div 
              {...supplierGenie.panelProps}
              initial={supplierGenie.panelInitial}
              animate={supplierGenie.panelAnimate}
              exit={supplierGenie.panelExit}
              className={cn(
                "relative w-full max-w-lg p-5 md:p-8 rounded-3xl shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar",
                isDark ? "bg-brand-blue border border-white/10" : "bg-white border border-gray-100"
              )}
            >
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h3 className="text-2xl font-display font-bold">
                    {isReadOnly ? 'Detalles del Proveedor' : (editingSupplier ? 'Editar Proveedor' : 'Nuevo Proveedor')}
                  </h3>
                  <p className="text-sm text-gray-500">Gestión de relaciones comerciales SI360.</p>
                </div>
                <button onClick={() => setShowSupplierModal(false)} className="p-2 hover:bg-white/5 rounded-full transition-colors text-gray-400">
                  <X />
                </button>
              </div>

              <form className="space-y-6" onSubmit={handleSaveSupplier}>
                <fieldset disabled={isReadOnly} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Razón Social / Nombre</label>
                    <input 
                      name="name"
                      type="text" 
                      required
                      defaultValue={editingSupplier?.name || ''}
                      placeholder="Ej. Distribuidora Central S.A."
                      className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-brand-gold/20", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">Nombre de Contacto</label>
                    <input 
                      name="contactName"
                      type="text" 
                      required
                      defaultValue={editingSupplier?.contactName || ''}
                      placeholder="Ej. Juan Pérez"
                      className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-500">WhatsApp / Teléfono</label>
                    <input 
                      name="phone"
                      type="text" 
                      required
                      defaultValue={editingSupplier?.phone || '+569'}
                      placeholder="Ej. +56912345678"
                      className={cn("w-full px-5 py-3 rounded-xl border focus:outline-none", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                    />
                  </div>
                </fieldset>

                {!isReadOnly && (
                  <div className="flex gap-4 pt-4">
                    <button 
                      type="button"
                      onClick={() => setShowSupplierModal(false)}
                      className={cn("flex-1 py-4 rounded-xl font-bold transition-all border", isDark ? "hover:bg-white/5 border-white/10" : "bg-gray-50 border-gray-200 hover:bg-gray-100")}
                    >
                      Cancelar
                    </button>
                    <button 
                      type="submit"
                      disabled={isSaving}
                      className="flex-1 py-4 bg-brand-gold text-brand-blue-dark rounded-xl font-bold shadow-xl shadow-brand-gold/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:scale-100"
                    >
                      {isSaving ? 'Guardando...' : editingSupplier ? 'Guardar Cambios' : 'Vincular Proveedor'}
                    </button>
                  </div>
                )}
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Product History Modal */}
      <AnimatePresence>
        {showHistoryModal && historyProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={historyGenie.backdropInitial}
              animate={historyGenie.backdropAnimate}
              exit={historyGenie.backdropExit}
              onClick={() => setShowHistoryModal(false)}
              className="absolute inset-0 bg-brand-blue-dark/80 backdrop-blur-sm"
            />
            <motion.div 
              {...historyGenie.panelProps}
              initial={historyGenie.panelInitial}
              animate={historyGenie.panelAnimate}
              exit={historyGenie.panelExit}
              className={cn(
                "relative w-full max-w-2xl p-5 md:p-8 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]",
                isDark ? "bg-brand-blue border border-white/10" : "bg-white border border-gray-100"
              )}
            >
              <div className="flex justify-between items-center mb-6 shrink-0">
                <div>
                  <h3 className="text-2xl font-display font-bold">Historial del Producto</h3>
                  <p className={cn("text-sm font-medium", isDark ? "text-brand-gold" : "text-brand-blue")}>
                    {historyProduct.name} • {historyProduct.unit}
                  </p>
                </div>
                <button 
                  onClick={() => setShowHistoryModal(false)} 
                  className={cn("p-2 rounded-full transition-colors", isDark ? "hover:bg-white/5 text-gray-400" : "hover:bg-gray-100 text-gray-500")}
                >
                  <X />
                </button>
              </div>

              <div className="flex gap-2 mb-6 shrink-0 bg-black/10 p-1 rounded-xl">
                <button
                  onClick={() => setHistoryTab('stock')}
                  className={cn(
                    "flex-1 py-2 text-sm font-bold rounded-lg transition-all",
                    historyTab === 'stock' 
                      ? (isDark ? "bg-white/10 text-white shadow" : "bg-white text-gray-900 shadow-sm") 
                      : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                  )}
                >
                  Movimientos de Stock
                </button>
                <button
                  onClick={() => setHistoryTab('cost')}
                  className={cn(
                    "flex-1 py-2 text-sm font-bold rounded-lg transition-all",
                    historyTab === 'cost' 
                      ? (isDark ? "bg-white/10 text-white shadow" : "bg-white text-gray-900 shadow-sm") 
                      : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                  )}
                >
                  Historial de Valores (Costos y Precios)
                </button>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                <div className="space-y-4">
                  {historyTab === 'stock' && (
                    <PaginationWrapper 
                      data={historyStockMovements}
                      itemsPerPage={5}
                      isDark={isDark}
                      render={(paginatedData) => (
                        <>
                          {paginatedData.map((m) => (
                            <div 
                              key={m.id} 
                              className={cn(
                                "p-4 rounded-2xl border flex items-center justify-between group flex-col sm:flex-row gap-4",
                                isDark ? "bg-white/5 border-white/5 hover:border-white/10" : "bg-gray-50 border-gray-100 hover:border-gray-200"
                              )}
                            >
                              <div className="flex items-center gap-4 w-full sm:w-auto">
                                <div className={cn(
                                  "w-10 h-10 shrink-0 rounded-xl flex items-center justify-center font-bold",
                                  m.type === 'In' ? "bg-green-500/10 text-green-500" : 
                                  m.type === 'Out' ? "bg-red-500/10 text-red-500" : 
                                  "bg-blue-500/10 text-blue-500"
                                )}>
                                  {m.type === 'In' ? '+' : m.type === 'Out' ? '-' : <RotateCcw size={16} />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                                    <p className="font-bold text-sm truncate">
                                      {m.type === 'In' ? 'Ingreso de Stock' : m.type === 'Out' ? 'Egreso de Stock' : 'Ajuste de Stock'}
                                    </p>
                                    <span className="text-[10px] text-gray-600 dark:text-gray-300 font-mono shrink-0">
                                      {new Date(m.date).toLocaleString('es-CL', {
                                        day: '2-digit',
                                        month: 'short',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                      })}
                                    </span>
                                  </div>
                                  <p className="text-xs text-gray-600 dark:text-gray-300 italic mt-0.5 line-clamp-2">{m.note}</p>
                                  {(m.batchNumber || m.expiryDate) && (
                                    <div className="flex flex-wrap gap-2 mt-1.5">
                                      {m.batchNumber && (
                                        <span className="text-[11px] font-mono bg-slate-200 dark:bg-white/10 px-1.5 py-0.5 rounded-md text-slate-700 dark:text-slate-200">Lote: {m.batchNumber}</span>
                                      )}
                                      {m.expiryDate && (
                                        <span className="text-[11px] font-mono bg-orange-500/15 px-1.5 py-0.5 rounded-md text-orange-800 dark:text-orange-300">Venc: {new Date(m.expiryDate).toLocaleDateString('es-CL')}</span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="text-right shrink-0 w-full sm:w-auto flex flex-row items-center justify-between sm:flex-col sm:items-end border-t sm:border-0 pt-2 sm:pt-0 dark:border-white/10">
                                <p className={cn(
                                  "font-black text-lg",
                                  m.type === 'In' ? "text-green-600 dark:text-green-400" : 
                                  m.type === 'Out' ? "text-red-600 dark:text-red-400" : 
                                  "text-brand-gold"
                                )}>
                                  {m.type === 'In' ? '+' : m.type === 'Out' ? '-' : ''}{m.quantity}
                                </p>
                                <p className="text-[10px] font-bold text-gray-600 dark:text-gray-300 uppercase tracking-tighter">
                                  Final: {m.newStock} {historyProduct.unit}
                                </p>
                              </div>
                            </div>
                          ))}
                          {paginatedData.length === 0 && (
                            <div className="py-12 text-center text-gray-600 dark:text-gray-300">
                              <History size={40} className="mx-auto mb-4 opacity-70" />
                              <p className="font-bold">Sin movimientos de stock registrados</p>
                            </div>
                          )}
                        </>
                      )}
                    />
                  )}

                  {historyTab === 'cost' && (
                    <PaginationWrapper 
                      data={historyProductCosts}
                      itemsPerPage={5}
                      isDark={isDark}
                      render={(paginatedData) => (
                        <>
                          {paginatedData.map((c, idx) => {
                            const costDiff = c.newCost - c.previousCost;
                            const hasPriceHistory = c.previousPrice !== undefined && c.newPrice !== undefined;
                            const priceDiff = hasPriceHistory ? (c.newPrice! - c.previousPrice!) : 0;
                            
                            return (
                              <div 
                                key={idx} 
                                className={cn(
                                  "p-5 rounded-2xl border flex flex-col gap-4",
                                  isDark ? "bg-white/5 border-white/5 hover:border-white/10" : "bg-gray-50 border-gray-200 hover:border-gray-300"
                                )}
                              >
                                {/* Header */}
                                <div className="flex items-center justify-between border-b border-dashed pb-2 border-gray-200 dark:border-white/10">
                                  <span className="font-bold text-xs text-brand-gold uppercase tracking-wider">Auditoría de Valores</span>
                                  <span className="text-[10px] text-gray-600 dark:text-gray-300 font-mono">
                                    {new Date(c.date).toLocaleString('es-CL', {
                                      day: '2-digit',
                                      month: 'short',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                      second: '2-digit'
                                    })}
                                  </span>
                                </div>

                                {/* Body columns */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                                  {/* Cost Column */}
                                  <div className="space-y-2">
                                    <div className="flex justify-between items-center bg-gray-500/10 dark:bg-black/20 p-2 rounded-lg">
                                      <span className="font-bold text-gray-700 dark:text-gray-200">Costo de Compra</span>
                                      <span className={cn(
                                        "font-bold px-1.5 py-0.5 rounded text-[10px]",
                                        costDiff > 0 ? "bg-red-500/15 text-red-600 dark:text-red-400" : costDiff < 0 ? "bg-green-500/15 text-green-700 dark:text-green-400" : "bg-gray-500/15 text-gray-700 dark:text-gray-300"
                                      )}>
                                        {costDiff > 0 ? '+' : ''}{costDiff.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })} ({(((c.newCost - c.previousCost) / (c.previousCost || 1)) * 100).toFixed(1)}%)
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-[11px] px-1">
                                      <div>
                                        <p className="text-gray-600 dark:text-gray-300 text-[10px] uppercase font-bold">Anterior</p>
                                        <p className="font-semibold text-gray-800 dark:text-white">${c.previousCost.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
                                        <p className="text-[10px] text-gray-600 dark:text-gray-300 mt-0.5">Neto: ${(c.previousCost / 1.19).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
                                      </div>
                                      <div>
                                        <p className="text-gray-600 dark:text-gray-300 text-[10px] uppercase font-bold">Nuevo</p>
                                        <p className="font-semibold text-gray-800 dark:text-white">${c.newCost.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
                                        <p className="text-[10px] text-gray-600 dark:text-gray-300 mt-0.5">Neto: ${(c.newCost / 1.19).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Price Column */}
                                  <div className="space-y-2 border-t md:border-t-0 md:border-l border-gray-200 dark:border-white/10 pt-4 md:pt-0 md:pl-4">
                                    {hasPriceHistory ? (
                                      <>
                                        <div className="flex justify-between items-center bg-gray-500/10 dark:bg-black/20 p-2 rounded-lg">
                                          <span className="font-bold text-gray-700 dark:text-gray-200">Precio de Venta</span>
                                          <span className={cn(
                                            "font-bold px-1.5 py-0.5 rounded text-[10px]",
                                            priceDiff > 0 ? "bg-green-500/15 text-green-700 dark:text-green-400" : priceDiff < 0 ? "bg-red-500/15 text-red-600 dark:text-red-400" : "bg-gray-500/15 text-gray-700 dark:text-gray-300"
                                          )}>
                                            {priceDiff > 0 ? '+' : ''}{priceDiff.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })} ({(((c.newPrice! - c.previousPrice!) / (c.previousPrice || 1)) * 100).toFixed(1)}%)
                                          </span>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 text-[11px] px-1">
                                          <div>
                                            <p className="text-gray-600 dark:text-gray-300 text-[10px] uppercase font-bold">Anterior</p>
                                            <p className="font-semibold text-gray-800 dark:text-white">${c.previousPrice!.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
                                            <p className="text-[10px] text-gray-600 dark:text-gray-300 mt-0.5">Neto: ${(c.previousPrice! / 1.19).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
                                          </div>
                                          <div>
                                            <p className="text-gray-600 dark:text-gray-300 text-[10px] uppercase font-bold">Nuevo</p>
                                            <p className="font-semibold text-gray-800 dark:text-white">${c.newPrice!.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
                                            <p className="text-[10px] text-gray-600 dark:text-gray-300 mt-0.5">Neto: ${(c.newPrice! / 1.19).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
                                          </div>
                                        </div>
                                      </>
                                    ) : (
                                      <div className="h-full flex flex-col justify-center items-center py-4 bg-gray-200/50 dark:bg-black/20 rounded-xl text-center text-gray-600 dark:text-gray-300">
                                        <span className="font-bold text-xs select-none">Sin registros de precio venta previo</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                          {paginatedData.length === 0 && (
                            <div className="py-12 text-center text-gray-600 dark:text-gray-300">
                              <History size={40} className="mx-auto mb-4 opacity-70" />
                              <p className="font-bold">Sin historial de costos</p>
                            </div>
                          )}
                        </>
                      )}
                    />
                  )}
                </div>
              </div>

              <div className={cn("mt-8 pt-6 border-t shrink-0", isDark ? "border-white/10" : "border-gray-200")}>
                <button 
                  onClick={() => setShowHistoryModal(false)}
                  className={cn(
                    "w-full py-4 rounded-xl font-bold transition-all border",
                    isDark ? "bg-white/5 border-white/15 hover:bg-white/10 text-white" : "bg-gray-100 border-gray-300 hover:bg-gray-200 text-gray-900"
                  )}
                >
                  Cerrar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* WhatsApp Group Order Modal */}
      <AnimatePresence>
        {showWhatsAppModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={whatsAppGenie.backdropInitial}
              animate={whatsAppGenie.backdropAnimate}
              exit={whatsAppGenie.backdropExit}
              onClick={() => setShowWhatsAppModal(false)}
              className="absolute inset-0 bg-brand-blue-dark/80 backdrop-blur-sm"
            />
            <motion.div 
              {...whatsAppGenie.panelProps}
              initial={whatsAppGenie.panelInitial}
              animate={whatsAppGenie.panelAnimate}
              exit={whatsAppGenie.panelExit}
              className={cn(
                "relative w-full max-w-2xl p-5 md:p-8 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]",
                isDark ? "bg-brand-blue border border-white/10" : "bg-white border border-gray-100"
              )}
            >
              <div className="flex justify-between items-center mb-8 shrink-0">
                <div>
                  <h3 className="text-2xl font-display font-bold">Generar Pedido Grupal</h3>
                  <p className={cn("text-sm font-medium", isDark ? "text-brand-gold" : "text-brand-blue")}>
                    Se contactará a {criticalProductsBySupplier.length} proveedor{criticalProductsBySupplier.length !== 1 && 'es'}.
                  </p>
                </div>
                <button 
                  onClick={() => setShowWhatsAppModal(false)} 
                  className={cn("p-2 rounded-full transition-colors", isDark ? "hover:bg-white/5 text-gray-300" : "hover:bg-gray-100 text-gray-600")}
                >
                  <X />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                <div className="space-y-6">
                  {criticalProductsBySupplier.length === 0 ? (
                    <div className="py-12 text-center text-gray-600 dark:text-gray-300">
                      <CheckCircle2 size={40} className="mx-auto mb-4 opacity-70" />
                      <p className="font-bold">No hay productos en estado crítico</p>
                      <p className="text-sm">Todo el stock está dentro de los niveles óptimos.</p>
                    </div>
                  ) : (
                    criticalProductsBySupplier.map(({ supplier, products }) => (
                      <div 
                        key={supplier.id} 
                        className={cn(
                          "p-4 rounded-2xl border",
                          isDark ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200"
                        )}
                      >
                        <div className={cn("flex items-center justify-between mb-4 pb-4 border-b", isDark ? "border-white/10" : "border-gray-200")}>
                          <div>
                            <h4 className="font-bold">{supplier.name}</h4>
                            <p className="text-xs text-gray-600 dark:text-gray-300">{supplier.phone} • {supplier.contactName}</p>
                          </div>
                          <div className={cn(
                            "px-3 py-1 rounded-lg text-xs font-bold",
                            isDark ? "bg-[#25D366]/20 text-[#25D366]" : "bg-[#25D366]/10 text-green-700"
                          )}>
                            {products.length} producto{products.length !== 1 && 's'}
                          </div>
                        </div>
                        <div className="space-y-2">
                          {products.map(p => {
                            const defaultAmount = Math.max(0, (p.minStock * 2) - p.currentStock);
                            const orderAmount = groupOrderQuantities[p.id] ?? defaultAmount;
                            return (
                              <div key={p.id} className="flex justify-between items-center text-sm py-1">
                                <span className="flex-1 truncate pr-4">{p.name}</span>
                                <div className="flex items-center gap-1.5 shrink-0 bg-gray-100 dark:bg-white/10 rounded-lg p-1 border border-gray-200 dark:border-white/10">
                                  <button onClick={() => setGroupOrderQuantities(prev => ({ ...prev, [p.id]: Math.max(0, orderAmount - 1) }))} className="p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 transition-colors">
                                    <Minus size={14} />
                                  </button>
                                  <span className="font-bold w-12 text-center select-none text-xs">{orderAmount} {p.unit}</span>
                                  <button onClick={() => setGroupOrderQuantities(prev => ({ ...prev, [p.id]: orderAmount + 1 }))} className="p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 transition-colors">
                                    <Plus size={14} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className={cn("mt-8 pt-6 border-t shrink-0 flex gap-4", isDark ? "border-white/10" : "border-gray-200")}>
                <button 
                  onClick={() => setShowWhatsAppModal(false)}
                  className={cn(
                    "flex-1 py-4 rounded-xl font-bold transition-all border",
                    isDark ? "bg-white/5 border-white/15 hover:bg-white/10 text-white" : "bg-gray-100 border-gray-300 hover:bg-gray-200 text-gray-900"
                  )}
                >
                  Cancelar
                </button>
                <button 
                  disabled={criticalProductsBySupplier.length === 0}
                  onClick={handleSendGroupOrder}
                  className={cn(
                    "flex-2 flex-[2] py-4 rounded-xl flex items-center justify-center gap-2 font-bold transition-all shadow-xl",
                    criticalProductsBySupplier.length === 0 
                      ? (isDark ? "bg-white/10 text-gray-300 border border-white/10 cursor-not-allowed" : "bg-gray-200 text-gray-600 border border-gray-300 cursor-not-allowed")
                      : "bg-[#25D366] text-white hover:scale-[1.02] shadow-green-500/20"
                  )}
                >
                  <MessageCircle size={20} />
                  Confirmar y Abrir WhatsApp
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Categories Modal */}
      <AnimatePresence>
        {showCategoriesModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={categoriesGenie.backdropInitial}
              animate={categoriesGenie.backdropAnimate}
              exit={categoriesGenie.backdropExit}
              onClick={() => setShowCategoriesModal(false)}
              className="absolute inset-0 bg-brand-blue-dark/80 backdrop-blur-sm"
            />
            <motion.div 
              {...categoriesGenie.panelProps}
              initial={categoriesGenie.panelInitial}
              animate={categoriesGenie.panelAnimate}
              exit={categoriesGenie.panelExit}
              className={cn(
                "relative w-full max-w-lg p-5 md:p-8 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]",
                isDark ? "bg-brand-blue border border-white/10" : "bg-white border border-gray-100"
              )}
            >
              <div className="flex justify-between items-center mb-8 shrink-0">
                <div>
                  <h3 className="text-2xl font-display font-bold">{isReadOnly ? 'Categorías' : 'Gestionar Categorías'}</h3>
                  <p className={cn("text-sm font-medium", isDark ? "text-brand-gold" : "text-brand-blue")}>
                    Gestión de rubros de inventario.
                  </p>
                </div>
                <button 
                  onClick={() => setShowCategoriesModal(false)} 
                  className={cn("p-2 rounded-full transition-colors", isDark ? "hover:bg-white/5 text-gray-400" : "hover:bg-gray-100 text-gray-500")}
                >
                  <X />
                </button>
              </div>

              {!isReadOnly && (
                <form onSubmit={handleSaveCategory} className="flex gap-2 mb-6 shrink-0">
                  <input 
                    name="name" 
                    required 
                    placeholder="Nombre de la nueva categoría" 
                    defaultValue={editingCategory?.name || ''} 
                    className={cn("flex-1 px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-brand-gold/20", isDark ? "bg-brand-blue-dark border-white/10" : "bg-gray-50")}
                  />
                  <button type="submit" disabled={isSaving} className="px-6 py-3 bg-brand-gold text-brand-blue-dark rounded-xl font-bold hover:scale-[1.02] shadow-xl shadow-brand-gold/20 transition-all disabled:opacity-50 disabled:scale-100">
                    {isSaving ? '...' : editingCategory ? 'Guardar' : 'Añadir'}
                  </button>
                  {editingCategory && (
                    <button type="button" onClick={() => setEditingCategory(null)} className={cn("px-4 py-3 rounded-xl font-bold transition-all border", isDark ? "bg-white/5 border-white/10 hover:bg-white/10" : "bg-gray-100 border-gray-200 hover:bg-gray-200")}>
                      X
                    </button>
                  )}
                </form>
              )}

              <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 min-h-[300px]">
                <div className="space-y-2">
                  {sortedCategories.map((c, index) => (
                    <div 
                      key={c.id} 
                      className={cn(
                        "p-4 rounded-xl border flex items-center justify-between group",
                        isDark ? "bg-white/5 border-white/5 hover:border-white/10" : "bg-gray-50 border-gray-100 hover:border-gray-200"
                      )}
                    >
                      <span className="font-bold">{c.name}</span>
                      {!isReadOnly && (
                        <div className="flex gap-2 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleMoveCategoryUp(c.id)}
                            disabled={index === 0}
                            className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors disabled:opacity-30"
                          >
                            <ChevronUp size={16} />
                          </button>
                          <button
                            onClick={() => handleMoveCategoryDown(c.id)}
                            disabled={index === sortedCategories.length - 1}
                            className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors disabled:opacity-30"
                          >
                            <ChevronDown size={16} />
                          </button>
                          <button 
                            onClick={() => setEditingCategory(c)}
                            className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button 
                            onClick={() => handleDeleteCategory(c.id)}
                            className="p-2 hover:bg-red-500/10 rounded-lg text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  {categories.length === 0 && (
                    <p className="text-center text-gray-500 py-8">No hay categorías. Crea la primera.</p>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Suspense fallback={<ModalLoadingSkeleton isDark={isDark} label="Cargando pedido..." />}>
      {/* Tables Order Modal */}
      {activeTableForOrder && (
        <OrderModal
          table={activeTableForOrder.table}
          activeOrder={activeTableForOrder.order}
          products={products}
          categories={sortedCategories}
          isDark={isDark}
          waiterId={user.uid}
          userProfile={currentUserProfile}
          storeSettings={storeSettings}
          onUpdateStoreSettings={updateStoreSettings}
          customers={customers}
          onAddCustomer={addCustomer}
          orders={orders}
          productSalesCount={productSalesCount}
          companyAgreements={isModuleEnabled('agreements') ? companyAgreements : []}
          paymentMethodsList={paymentMethodsList}
          onAssignToAgreement={isModuleEnabled('agreements') ? async (order, payload) => {
            const chosenAgreement = companyAgreements.find(a => a.id === payload.agreementId);
            if (!chosenAgreement) return;

            const grossAmount = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
            const isVoucher = chosenAgreement.agreementType === 'voucher';
            const vCount = payload.voucherCount ?? 1;
            const vVal = chosenAgreement.voucherValue || 0;
            const covered = isVoucher ? Math.min(grossAmount, vVal * Math.max(0, vCount)) : grossAmount;
            const excess = isVoucher ? Math.max(0, grossAmount - vVal * Math.max(0, vCount)) : 0;
            const customerPaysNow = isVoucher && !payload.chargeExcessToCompany ? excess : 0;
            const netToCompany = isVoucher ? (payload.chargeExcessToCompany ? grossAmount : covered) : grossAmount;

            const txId = `agtx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
            let excessSale: Sale | undefined;
            if (customerPaysNow > 0) {
              const saleId = `sale_agex_${Date.now()}`;
              const netAmt = customerPaysNow / (1 + (storeSettings.taxPercentage / 100));
              excessSale = {
                id: saleId,
                date: new Date().toISOString(),
                items: [{
                  productId: 'voucher_excess',
                  name: `Diferencia Convenio (${chosenAgreement.name})`,
                  quantity: 1,
                  price: customerPaysNow
                }],
                netAmount: netAmt,
                taxAmount: customerPaysNow - netAmt,
                totalAmount: customerPaysNow,
                paymentMethod: payload.excessPaymentMethod || 'Efectivo',
                payments: [{ method: payload.excessPaymentMethod || 'Efectivo', amount: customerPaysNow }],
                ticketNumber,
                userId: currentUserProfile?.id,
                userName: currentUserProfile?.displayName || currentUserProfile?.email,
                documentType: 'boleta'
              };
            }

            const tx: AgreementTransaction = {
              id: txId,
              agreementId: chosenAgreement.id,
              date: new Date().toISOString(),
              type: 'charge',
              source: activeTableForOrder.table.isTakeaway ? 'mostrador' : 'table',
              orderId: order.id,
              saleId: excessSale?.id,
              ticketNumber: excessSale?.ticketNumber,
              tableName: activeTableForOrder.table.name,
              employeeName: payload.employeeName,
              notes: payload.notes || `${activeTableForOrder.table.name} · Orden #${order.orderNumber || ''}`.trim(),
              items: order.items.map(i => ({
                productId: i.productId,
                name: i.name,
                quantity: i.quantity,
                price: i.price
              })),
              grossAmount,
              voucherCount: isVoucher ? vCount : undefined,
              voucherValue: isVoucher ? vVal : undefined,
              voucherCoveredAmount: isVoucher ? covered : undefined,
              excessPaidByCustomer: customerPaysNow > 0 ? customerPaysNow : 0,
              netAgreementAmount: netToCompany,
              createdBy: currentUserProfile?.id,
              createdByName: currentUserProfile?.displayName || currentUserProfile?.email
            };

            const cartData: CartItem[] = order.items
              .map(i => {
                const prod = products.find(p => p.id === i.productId);
                return prod ? { product: prod, quantity: i.quantity, notes: i.notes, modifiers: i.modifiers } : null;
              })
              .filter(Boolean) as CartItem[];

            await processAgreementCharge({
              tx,
              cartData,
              allProducts: products,
              orderToMarkPaid: order,
              excessSale
            });

            setActiveTableForOrder(null);
            showToast(
              customerPaysNow > 0
                ? `Cargado a ${chosenAgreement.name} ($${netToCompany.toLocaleString('es-CL')}) + Diferencia cobrada ($${customerPaysNow.toLocaleString('es-CL')})`
                : `Comanda cargada a ${chosenAgreement.name} ($${netToCompany.toLocaleString('es-CL')})`,
              'success'
            );
          } : undefined}
          onUpdateTableName={(tableId, newName) => {
            const updatedTableObj = { ...activeTableForOrder.table, name: newName };
            updateTable(updatedTableObj);
            setActiveTableForOrder(prev => prev ? { ...prev, table: updatedTableObj } : null);
          }}
          onSaveOrder={(order, options) => {
            const committedName = order.customerName?.trim();
            const isTakeaway = Boolean(activeTableForOrder.table.isTakeaway);
            if (isTakeaway && committedName && committedName !== activeTableForOrder.table.name) {
              const updatedTableObj = { ...activeTableForOrder.table, name: committedName };
              void updateTable(updatedTableObj);
            }
            const tableNameSnapshot = isTakeaway
              ? (committedName || activeTableForOrder.table.name)
              : (committedName ? `${activeTableForOrder.table.name} (${committedName})` : activeTableForOrder.table.name);
            const previousOrderItems = activeTableForOrder.order?.items || [];
            const targetAreaFilter = options?.targetArea;
            const forceReprintAll = options?.forceReprintAll;

            // Resolver áreas reales de cada ítem sincronizadas con el catálogo de productos
            const resolveItemAreas = (item: OrderItem): string[] => {
              const liveProd = products.find(p => p.id === item.productId);
              const primary =
                (item.routingArea && item.routingArea !== 'general'
                  ? item.routingArea
                  : liveProd?.routingArea || item.routingArea) || 'general';
              const secondary =
                item.routingArea2 === ''
                  ? undefined
                  : (item.routingArea2 || liveProd?.routingArea2 || undefined);
              const list = [primary];
              if (secondary && secondary !== primary) {
                list.push(secondary);
              }
              return Array.from(new Set(list));
            };

            // Determinar qué ítems deben imprimirse
            const itemsToPrint: OrderItem[] = [];

            if (targetAreaFilter) {
              // Si el usuario eligió imprimir una sección específica (ej. "Solo Plancha" o "Solo Cocina")
              order.items.forEach(item => {
                const areas = resolveItemAreas(item);
                if (areas.includes(targetAreaFilter)) {
                  itemsToPrint.push({ ...item });
                }
              });
            } else if (forceReprintAll) {
              order.items.forEach(item => {
                itemsToPrint.push({ ...item });
              });
            } else {
              order.items.forEach((item, idx) => {
                const alreadyPrinted = item.printedQty || 0;
                const toPrintQty = item.quantity - alreadyPrinted;
                const prevItem = previousOrderItems[idx];
                const notesOrModsChanged =
                  prevItem &&
                  (prevItem.notes !== item.notes ||
                    JSON.stringify(prevItem.modifiers || []) !== JSON.stringify(item.modifiers || []));

                if (toPrintQty > 0) {
                  itemsToPrint.push({
                    ...item,
                    quantity: toPrintQty
                  });
                } else if (notesOrModsChanged) {
                  itemsToPrint.push({
                    ...item
                  });
                }
              });

              // Si el usuario abre una comanda ya existente y presiona "Enviar a Cocina",
              // SIEMPRE reimprimir la comanda completa por QZ Tray para que jamás falle ni ignore ninguna sección
              if (itemsToPrint.length === 0 && order.items.length > 0) {
                order.items.forEach(item => {
                  itemsToPrint.push({ ...item });
                });
              }
            }

            // Marcar todos los ítems como impresos hasta su cantidad actual en la BD
            const updatedItems = order.items.map(item => {
              const areas = resolveItemAreas(item);
              const cleanItem: OrderItem = {
                ...item,
                routingArea: areas[0] || 'general',
                printedQty: item.quantity
              };
              if (areas[1]) {
                cleanItem.routingArea2 = areas[1];
              } else if (cleanItem.routingArea2 === '') {
                delete cleanItem.routingArea2;
              }
              return cleanItem;
            });

            const updatedOrder: Order = {
              ...order,
              items: updatedItems
            };

            if (activeTableForOrder.order) {
              void updateOrder(updatedOrder).catch(err => {
                console.warn('Error saving updated order:', err);
              });
            } else {
              addOrder(updatedOrder);
            }

            // Cerrar el modal de inmediato para máxima fluidez visual
            setActiveTableForOrder(null);

            dispatchKitchenTicketsForOrder(updatedOrder, tableNameSnapshot, itemsToPrint, targetAreaFilter);
          }}
          onPrintReceipt={(order) => {
            const committedName = order.customerName?.trim();
            const isTakeaway = Boolean(activeTableForOrder.table.isTakeaway);
            if (isTakeaway && committedName && committedName !== activeTableForOrder.table.name) {
              const updatedTableObj = { ...activeTableForOrder.table, name: committedName };
              void updateTable(updatedTableObj);
            }
            const tableNameSnapshot = isTakeaway
              ? (committedName || activeTableForOrder.table.name)
              : (committedName ? `${activeTableForOrder.table.name} (${committedName})` : activeTableForOrder.table.name);
            const resolvedCashierPrinter =
              storeSettings?.printSettings?.cashierPrinterName?.trim() ||
              storeSettings?.printSettings?.printerMapping?.cashier?.trim() ||
              storeSettings?.printSettings?.printers?.find(p => p.name?.trim())?.name?.trim() ||
              storeSettings?.printSettings?.printerMapping?.kitchen?.trim() ||
              storeSettings?.printSettings?.kitchenPrinterIp?.trim();

            const receiptJob: PrintJob = {
              id: `pj_${Date.now()}_receipt_${Math.random().toString(36).substring(2, 7)}`,
              type: 'receipt',
              printers: resolvedCashierPrinter ? [resolvedCashierPrinter] : [],
              payload: {
                order: order,
                tableName: tableNameSnapshot,
                area: 'Precuenta',
                printerName: resolvedCashierPrinter || '',
                items: order.items
              },
              status: 'pending',
              createdAt: new Date().toISOString()
            };

            processedPrintJobIdsRef.current.add(receiptJob.id);
            setActiveTableForOrder(null);
            showToast("¡Imprimiendo precuenta por QZ Tray!", "info");

            (async () => {
              const isLocalPrintHost = isCloudPrintServer || printerStatus === 'connected' || isQzActive();
              if (!isLocalPrintHost) {
                addPrintJob(receiptJob);
                return;
              }
              const printedDirectly = await printJobSilently(receiptJob);
              if (!printedDirectly) {
                setKitchenOrdersToPrint(prev => {
                  if (prev.some(p => (p as any).printJobId === receiptJob.id)) return prev;
                  return [...prev, {
                    order: order,
                    tableName: tableNameSnapshot,
                    area: 'Precuenta',
                    printerName: resolvedCashierPrinter,
                    items: order.items,
                    printJobId: receiptJob.id
                  } as any];
                });
              }
            })();
          }}
          onPayOrder={(order) => {
            // Convert OrderItems to CartItems and send to POS logically,
            // or directly register the sale.
            // Simplified: Add to POS Cart and open Payment Modal.
            const newCartItems: CartItem[] = order.items.map(item => {
               const p = products.find(prod => prod.id === item.productId);
               if (!p) throw new Error('Product not found');
               return { 
                 product: p, 
                 quantity: item.quantity,
                 notes: item.notes,
                 modifiers: item.modifiers
               };
            });
            setCart(newCartItems);
            setPaymentModalCustomerId(order.customerId || null);
            setPaymentModalMethod(order.reportedPaymentMethod || null);
            setShowPaymentModal(true);
            
            // Save the order to link with table but we are taking to POS 
            // So we just update status to 'paid' virtually when sale finishes?
            // Actually, best is: save it, then when sale ends, we delete/mark the order paid.
            if (activeTableForOrder.order) {
              void updateOrder({...order, status: 'paid'}).catch(err => {
                console.warn('Error marking order paid:', err);
              });
            } else {
              addOrder({...order, status: 'paid'});
            }
            
            setActiveTableForOrder(null);
          }}
          onClose={() => setActiveTableForOrder(null)}
        />
      )}

      {/* POS Modals: Variants/Notes, Send to Prep & Pending Orders */}
      <PosItemOptionsModal
        isOpen={posOptionsModal.isOpen}
        isDark={isDark}
        product={posOptionsModal.product}
        mode={posOptionsModal.mode}
        initialQuantity={posOptionsModal.initialQuantity}
        initialModifiers={posOptionsModal.initialModifiers}
        initialNotes={posOptionsModal.initialNotes}
        onClose={() => setPosOptionsModal({ isOpen: false, product: null, mode: 'add' })}
        onConfirm={({ quantity, modifiers, notes }) => {
          const prod = posOptionsModal.product;
          if (!prod) return;
          if (posOptionsModal.mode === 'edit' && posOptionsModal.editingLineKey) {
            const oldKey = posOptionsModal.editingLineKey;
            const nextKey = buildCartLineKey(prod.id, modifiers, notes);
            setCart(prev => {
              const targetIdx = prev.findIndex(i => getCartItemKey(i) === oldKey);
              if (targetIdx === -1) return prev;
              const existing = prev[targetIdx];
              const modsOrNotesChanged =
                (existing.notes || '').trim() !== notes.trim() ||
                getModifiersSignature(existing.modifiers) !== getModifiersSignature(modifiers);
              const updatedItem: CartItem = {
                ...existing,
                quantity,
                modifiers: modifiers.length > 0 ? modifiers : undefined,
                notes: notes.trim() || undefined,
                lineKey: nextKey,
                printedQty: modsOrNotesChanged ? 0 : (existing.printedQty ?? 0),
              };
              const withoutOld = prev.filter((_, idx) => idx !== targetIdx);
              if (nextKey !== oldKey) {
                return mergeCartItem(withoutOld, updatedItem);
              }
              const next = [...prev];
              next[targetIdx] = updatedItem;
              return next;
            });
          } else {
            setCart(prev =>
              mergeCartItem(prev, {
                product: prod,
                quantity,
                modifiers: modifiers.length > 0 ? modifiers : undefined,
                notes: notes.trim() || undefined,
              })
            );
          }
          setPosOptionsModal({ isOpen: false, product: null, mode: 'add' });
        }}
      />

      <PosSendOrderModal
        isOpen={showPosSendOrderModal}
        isDark={isDark}
        defaultLabel={activePosOrder?.table?.name || `Caja #${String(ticketNumber).padStart(3, '0')}`}
        isUpdatingExisting={Boolean(activePosOrder)}
        existingOrderNumber={activePosOrder?.order.orderNumber}
        initialMode={activePosOrder?.order.serviceMode || activePosOrder?.table?.serviceMode || 'counter'}
        initialScheduledTime={activePosOrder?.order.scheduledTime || activePosOrder?.table?.scheduledTime || ''}
        initialDeliveryAddress={activePosOrder?.order.deliveryAddress || activePosOrder?.table?.deliveryAddress || ''}
        initialContactPhone={activePosOrder?.order.contactPhone || activePosOrder?.table?.contactPhone || ''}
        itemsToSend={posDeltaItemsToSend}
        totalCartAmount={cartTotal}
        getAreaLabel={getAreaDisplayNameForTicket}
        onClose={() => setShowPosSendOrderModal(false)}
        onConfirm={handlePosConfirmSendToPrep}
      />

      <PosPendingOrdersModal
        isOpen={showPosPendingOrdersModal}
        isDark={isDark}
        orders={orders}
        tables={tables}
        activeOrderId={activePosOrder?.order.id || null}
        onClose={() => setShowPosPendingOrdersModal(false)}
        onLoadOrder={(order, table) => handleLoadOrderIntoPos(order, table, false)}
        onChargeOrder={(order, table) => handleLoadOrderIntoPos(order, table, true)}
      />

      {/* Kitchen Printer Trigger Modal */}
      {kitchenOrdersToPrint.length > 0 && (
        <Suspense fallback={null}>
          <KitchenTicketModal
            key={`${(kitchenOrdersToPrint[0] as any).printJobId || kitchenOrdersToPrint[0].order.id}-${kitchenOrdersToPrint[0].area || 'default'}-${kitchenOrdersToPrint[0].printerName || 'default'}`}
            order={kitchenOrdersToPrint[0].order}
            tableName={kitchenOrdersToPrint[0].tableName}
            isDark={isDark}
            autoPrint={true}
            onClose={() => {
              const firstJob = kitchenOrdersToPrint[0] as any;
              if (!firstJob) return;

              // Eliminar de Firestore de inmediato al completarse para mantener la cola vacía y ágil
              if (Array.isArray(firstJob.printJobIds) && firstJob.printJobIds.length > 0) {
                firstJob.printJobIds.forEach((id: string) => deletePrintJob(id));
              } else if (firstJob.printJobId) {
                deletePrintJob(firstJob.printJobId);
              }

              setKitchenOrdersToPrint(prev => prev.slice(1));
            }}
            storeSettings={storeSettings}
            area={kitchenOrdersToPrint[0].area}
            printerName={kitchenOrdersToPrint[0].printerName}
            items={kitchenOrdersToPrint[0].items}
            sections={(kitchenOrdersToPrint[0] as any).sections}
          />
        </Suspense>
      )}

      {/* Printer Settings */}
      {showPrinterSettings && isModuleEnabled('printers') && (
        <Suspense fallback={<ModalLoadingSkeleton isDark={isDark} label="Cargando impresoras..." />}>
          <PrinterSettings
            isDark={isDark}
            currentStatus={printerStatus}
            onStatusChange={setPrinterStatus}
            onClose={() => setShowPrinterSettings(false)}
            storeSettings={storeSettings}
            onUpdateSettings={updateStoreSettings}
            products={products}
            businessType={currentTenant?.type || 'generic'}
          />
        </Suspense>
      )}

      {/* Control de Caja / Turnos */}
      {showPOSCashRegisterModal && (
        <POSCashRegisterModal
          isOpen={showPOSCashRegisterModal}
          onClose={() => setShowPOSCashRegisterModal(false)}
          isDark={isDark}
          currentUserProfile={currentUserProfile}
          cashSessions={cashSessions}
          cashTransactions={cashTransactions}
          sales={sales}
          storeSettings={storeSettings}
          updateStoreSettings={updateStoreSettings}
          addCashSession={addCashSession}
          updateCashSession={updateCashSession}
          addCashTransaction={addCashTransaction}
          updateCashTransaction={updateCashTransaction}
          deleteCashTransaction={deleteCashTransaction}
          orders={orders}
        />
      )}

      {/* Global Dialog Modal */}
      <AnimatePresence>
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => {
            setTipAmount(0);
            setShowPaymentModal(false);
            setPaymentModalCustomerId(null);
            setPaymentModalMethod(null);
          }}
          cart={cart}
          paymentMethodsList={paymentMethodsList}
          companyAgreements={companyAgreements}
          loyaltyCampaigns={loyaltyCampaigns}
          isDark={isDark}
          storeSettings={storeSettings}
          customers={customers}
          onAddCustomer={addCustomer}
          preselectedCustomerId={paymentModalCustomerId}
          preselectedPaymentMethod={paymentModalMethod}
          onConfirm={(subSales, options) => {
             const shouldPrint = Boolean(options?.printReceipt);
             const startingTicketNumber = ticketNumber;
             const cartSnapshot = cart.map(item => ({
               ...item,
               modifiers: item.modifiers ? item.modifiers.map(m => ({ ...m })) : undefined
             }));
             const productsSnapshot = products;
             const customersSnapshot = customers;
             const pendingOrdersSnapshot = (() => {
               const combined = [...pendingMergedOrders];
               if (activePosOrder?.order && !combined.some(o => o.id === activePosOrder.order.id)) {
                 combined.push(activePosOrder.order);
               }
               return combined;
             })();
             const userProfileSnapshot = currentUserProfile;
             const saleDateIso = new Date().toISOString();

             const preparedSales = subSales.map((subSale, index) => {
               const paidTotal = subSale.splits.reduce((acc, s) => acc + s.amount, 0);
               let itemsTotal = subSale.items.reduce((acc, i) => acc + ((i.product.price || 0) + (i.modifiers?.reduce((mAcc, m) => mAcc + (m.priceModifier || 0), 0) || 0)) * i.quantity, 0);
               const totalLoyaltyDiscount = (subSale.loyaltyDiscounts || []).reduce((acc: number, d: any) => acc + (d.discountAmount || 0), 0);
               itemsTotal = Math.max(0, itemsTotal - totalLoyaltyDiscount);

               let finalItems = [...subSale.items];
               if (subSale.loyaltyDiscounts && subSale.loyaltyDiscounts.length > 0) {
                 subSale.loyaltyDiscounts.forEach((d: any) => {
                   if (d.discountAmount > 0) {
                     finalItems.push({
                       product: { id: 'loyalty_discount', name: d.label, categoryId: 'sys', type: 'product', unit: 'u', minStock: 0, currentStock: 0, supplierId: 'sys', price: -d.discountAmount } as any,
                       quantity: 1
                     });
                   } else if (d.label.includes('Gratis')) {
                     finalItems.push({
                       product: { id: 'loyalty_reward', name: d.label, categoryId: 'sys', type: 'product', unit: 'u', minStock: 0, currentStock: 0, supplierId: 'sys', price: 0 } as any,
                       quantity: 1
                     });
                   }
                 });
               }
               let netAmount = itemsTotal;

               if (paidTotal !== itemsTotal && itemsTotal > 0) {
                 finalItems = [{
                   product: { id: 'partial', name: 'Pago Parcial', categoryId: 'sys', type: 'product', unit: 'u', minStock: 0, currentStock: 0, supplierId: 'sys', price: paidTotal } as any,
                   quantity: 1
                 }];
                 netAmount = paidTotal;
               }

               const totalAmount = netAmount;
               const realNetAmount = totalAmount / (1 + (storeSettings.taxPercentage / 100));
               const taxAmount = totalAmount - realNetAmount;
               const newTicketId = `sale_${Date.now()}_${index}`;
               const saleTicketNo = startingTicketNumber + index;

               return {
                 subSale,
                 index,
                 paidTotal,
                 itemsTotal,
                 finalItems,
                 totalAmount,
                 realNetAmount,
                 taxAmount,
                 newTicketId,
                 saleTicketNo
               };
             });

             const last = subSales[subSales.length - 1];
             const receiptItemsSnapshot = subSales.length === 1 ? preparedSales[0].finalItems : cartSnapshot;
             const receiptTotalSnapshot = preparedSales.reduce((acc, s) => acc + s.totalAmount, 0);
             const receiptTipSnapshot = subSales.reduce((acc, s) => acc + (s.tipAmount || 0), 0);
             const receiptBillingType = last?.billingType || 'boleta';
             const receiptPaymentMethod = Array.from(new Set(subSales.flatMap(s => s.splits.map(sp => sp.method)))).join(', ') || paymentMethodsList[0];
             const receiptCustomerData = (last?.customerData || { taxId: '', name: '', address: '', activity: '', email: '' }) as {
               taxId?: string; name?: string; address?: string; activity?: string; email?: string; documentId?: string;
             };

             if (shouldPrint) {
               setLastReceiptSnapshot({
                 items: receiptItemsSnapshot,
                 total: receiptTotalSnapshot,
                 tipAmount: receiptTipSnapshot,
                 billingType: receiptBillingType,
                 paymentMethod: receiptPaymentMethod,
                 ticketNumber: startingTicketNumber,
                 date: saleDateIso,
                 customerData: receiptCustomerData
               });
             }

             // Instant optimistic UI updates so cashier is ready immediately
             if (last) {
               setBillingType(last.billingType || 'boleta');
               setPaymentMethod(last.splits[0]?.method || paymentMethodsList[0]);
               setCustomerData({
                 taxId: receiptCustomerData.taxId || receiptCustomerData.documentId || '',
                 name: receiptCustomerData.name || '',
                 address: receiptCustomerData.address || '',
                 activity: receiptCustomerData.activity || '',
                 email: receiptCustomerData.email || ''
               });
             }
             const activeOrderLabelSnapshot = activePosOrder
               ? (activePosOrder.table?.isTakeaway
                   ? (activePosOrder.order.customerName || activePosOrder.table.name)
                   : (activePosOrder.table?.name
                       ? (activePosOrder.order.customerName ? `${activePosOrder.table.name} (${activePosOrder.order.customerName})` : activePosOrder.table.name)
                       : (activePosOrder.order.customerName || 'Caja / Mostrador')))
               : 'Caja / Mostrador';
             setShowPaymentModal(false);
             setPaymentModalMethod(null);
             setPaymentModalCustomerId(null);
             setCart([]);
             setActivePosOrder(null);
             setTipAmount(0);
             if (pendingOrdersSnapshot.length > 0) {
               setPendingMergedOrders([]);
             }
             setTicketNumber(prev => Math.max(prev, startingTicketNumber) + subSales.length);
             void openCashDrawer();

             const ticketLabel = String(startingTicketNumber).padStart(5, '0');
             if (!shouldPrint) {
               appToast(`Venta #${ticketLabel} cobrada`, 'success');
             } else {
               const resolvedCashierPrinter =
                 storeSettings?.printSettings?.cashierPrinterName?.trim() ||
                 storeSettings?.printSettings?.printerMapping?.cashier?.trim();
               const canSilentPrint = Boolean(
                 resolvedCashierPrinter &&
                 isModuleEnabled('printers') &&
                 (isCloudPrintServer || printerStatus === 'connected' || isQzActive())
               );

               if (canSilentPrint && resolvedCashierPrinter) {
                 appToast(`Imprimiendo boleta #${ticketLabel}...`, 'info');
                 const receiptJob: PrintJob = {
                   id: `pj_${Date.now()}_pos_receipt_${Math.random().toString(36).substring(2, 7)}`,
                   type: 'receipt',
                   printers: [resolvedCashierPrinter],
                   payload: {
                     order: {
                       id: preparedSales[0].newTicketId,
                       orderNumber: startingTicketNumber,
                       tableId: 'pos',
                       status: 'paid',
                       waiterId: userProfileSnapshot?.id || 'pos',
                       createdAt: saleDateIso,
                       updatedAt: saleDateIso,
                       items: receiptItemsSnapshot.map(i => ({
                         productId: i.product.id,
                         name: i.product.name,
                         quantity: i.quantity,
                         price: i.product.price || 0,
                         saleByWeight: Boolean(i.product.saleByWeight),
                         modifiers: i.modifiers,
                         notes: i.notes
                       }))
                     } as Order,
                     tableName: activeOrderLabelSnapshot,
                     area: 'Boleta',
                     billingType: receiptBillingType,
                     printerName: resolvedCashierPrinter,
                     paymentMethod: receiptPaymentMethod,
                     customerData: receiptCustomerData,
                     items: receiptItemsSnapshot.map(i => ({
                       productId: i.product.id,
                       name: i.product.name,
                       quantity: i.quantity,
                       price: i.product.price || 0,
                       saleByWeight: Boolean(i.product.saleByWeight),
                       modifiers: i.modifiers,
                       notes: i.notes
                     }))
                   } as any,
                   status: 'pending',
                   createdAt: saleDateIso
                 };
                 void printJobSilently(receiptJob).then(ok => {
                   if (!ok) {
                     setShowPrintModal(true);
                   }
                 });
               } else {
                 setShowPrintModal(true);
               }
             }

             // Persist sale, stock deduction, customer updates & agreements in background
             setIsProcessingPayment(true);
             void (async () => {
               try {
                 const customerUpdates = new Map<string, (typeof customersSnapshot)[number]>();
                 const getWorkingCustomer = (docId: string) => {
                   const existing = customersSnapshot.find(c => c.documentId === docId);
                   if (!existing) return null;
                   if (!customerUpdates.has(existing.id)) {
                     customerUpdates.set(existing.id, {
                       ...existing,
                       loyaltyProgress: { ...(existing.loyaltyProgress || {}) }
                     });
                   }
                   return customerUpdates.get(existing.id)!;
                 };

                 const agreementPromises: Promise<unknown>[] = [];

                 for (const item of preparedSales) {
                   const { subSale, index, paidTotal, itemsTotal, finalItems, totalAmount, realNetAmount, taxAmount, newTicketId, saleTicketNo } = item;

                   if (subSale.customerData?.documentId && subSale.customerData.documentId.trim() !== '') {
                     const cust = getWorkingCustomer(subSale.customerData.documentId);
                     if (cust) {
                       const updatedLoyalty = { ...(cust.loyaltyProgress || {}) };
                       let loyaltyChanged = false;
                       loyaltyCampaigns.filter(c => c.isActive).forEach(campaign => {
                         const cartItemsCount = subSale.items.filter(i => i.product.id === campaign.targetProductId).reduce((sum, i) => sum + i.quantity, 0);
                         if (cartItemsCount > 0) {
                           const previousProgress = updatedLoyalty[campaign.id] || 0;
                           updatedLoyalty[campaign.id] = (previousProgress + cartItemsCount) % campaign.requiredQuantity;
                           loyaltyChanged = true;
                         }
                       });
                       if (loyaltyChanged) {
                         cust.loyaltyProgress = updatedLoyalty;
                       }
                     }
                   }

                   const creditSplits = subSale.splits.filter(s => s.method === 'Crédito Cliente');
                   for (const split of creditSplits) {
                     if (subSale.customerData?.documentId) {
                       const cust = getWorkingCustomer(subSale.customerData.documentId);
                       if (cust) {
                         cust.creditBalance = (cust.creditBalance || 0) + split.amount;
                       }
                     }
                   }

                   await processSaleTransaction({
                     id: newTicketId,
                     date: saleDateIso,
                     items: finalItems.map(i => {
                       const unitPrice = (i.product.price || 0) + (i.modifiers?.reduce((acc, m) => acc + (m.priceModifier || 0), 0) || 0);
                       const plusModifiers = i.modifiers && i.modifiers.length > 0
                         ? ` (${i.modifiers.map(m => m.optionName).join(', ')})`
                         : '';
                       return {
                         productId: i.product.id,
                         name: `${i.product.name}${plusModifiers}`,
                         quantity: i.quantity,
                         price: unitPrice
                       };
                     }),
                     netAmount: realNetAmount,
                     taxAmount,
                     totalAmount,
                     paymentMethod: subSale.splits[0].method,
                     payments: subSale.splits,
                     companyAgreementId: subSale.splits.find(s => s.companyAgreementId)?.companyAgreementId,
                     ticketNumber: saleTicketNo,
                     userId: userProfileSnapshot?.id,
                     userName: userProfileSnapshot?.displayName || userProfileSnapshot?.email,
                     tipAmount: subSale.tipAmount || 0,
                     documentType: subSale.billingType,
                     ...((subSale.billingType === 'factura' || subSale.customerData?.name) ? { customerData: subSale.customerData } : {})
                   }, finalItems, productsSnapshot, index === 0 ? pendingOrdersSnapshot : undefined);

                   if (isModuleEnabled('agreements')) {
                     const agreementSplits = subSale.splits.filter(s => Boolean(s.companyAgreementId));
                     if (agreementSplits.length > 0) {
                       const nonAgreementPaid = subSale.splits
                         .filter(s => !s.companyAgreementId)
                         .reduce((sum, s) => sum + (s.amount || 0), 0);
                       const agItems = (paidTotal !== itemsTotal ? subSale.items : finalItems).map(i => {
                         const unitPrice = (i.product.price || 0) + (i.modifiers?.reduce((acc, m) => acc + (m.priceModifier || 0), 0) || 0);
                         const plusModifiers = i.modifiers && i.modifiers.length > 0
                           ? ` (${i.modifiers.map(m => m.optionName).join(', ')})`
                           : '';
                         return {
                           productId: i.product.id,
                           name: `${i.product.name}${plusModifiers}`,
                           quantity: i.quantity,
                           price: unitPrice
                         };
                       });
                       agreementSplits.forEach((agSplit, agIdx) => {
                         const agObj = companyAgreements.find(a => a.id === agSplit.companyAgreementId);
                         const vCount = agSplit.voucherCount;
                         const vVal = agSplit.voucherValue ?? agObj?.voucherValue;
                         const vCovered = (vCount && vCount > 0 && vVal && vVal > 0) ? Math.min(totalAmount, vCount * vVal) : undefined;
                         agreementPromises.push(addAgreementTransaction({
                           id: `agtx_${Date.now()}_${index}_${agIdx}`,
                           agreementId: agSplit.companyAgreementId!,
                           date: saleDateIso,
                           type: 'charge',
                           source: 'pos',
                           saleId: newTicketId,
                           ticketNumber: saleTicketNo,
                           employeeName: agSplit.referenceCode,
                           notes: `Venta POS Ticket #${saleTicketNo}`,
                           items: agItems,
                           grossAmount: totalAmount,
                           ...(vCount !== undefined ? { voucherCount: vCount } : {}),
                           ...(vVal !== undefined ? { voucherValue: vVal } : {}),
                           ...(vCovered !== undefined ? { voucherCoveredAmount: vCovered } : {}),
                           ...(nonAgreementPaid > 0 && agIdx === 0 ? { excessPaidByCustomer: nonAgreementPaid } : {}),
                           netAgreementAmount: agSplit.amount,
                           createdBy: userProfileSnapshot?.id,
                           createdByName: userProfileSnapshot?.displayName || userProfileSnapshot?.email
                         }));
                       });
                     }
                   }
                 }

                 const customerPromises = Array.from(customerUpdates.values()).map(c => updateCustomer(c));
                 if (customerPromises.length > 0 || agreementPromises.length > 0) {
                   await Promise.all([...customerPromises, ...agreementPromises]);
                 }
               } catch (err) {
                 console.error('Payment processing failed:', err);
                 appToast(`No se pudo guardar la venta #${ticketLabel}. Verifique conexión.`, 'error');
               } finally {
                 setIsProcessingPayment(false);
               }
             })();
          }}
        />
      </AnimatePresence>
      </Suspense>

      <AnimatePresence>
        {showPrintModal && (() => {
          const receipt = lastReceiptSnapshot || {
            items: cart,
            total: cartTotal,
            tipAmount,
            billingType,
            paymentMethod,
            ticketNumber,
            date: new Date().toISOString(),
            customerData: customerData as { taxId?: string; name?: string; address?: string; activity?: string; email?: string; documentId?: string }
          };
          const decimals = (window as any).appCurrencyDecimals ?? 0;
          const fmt = (n: number) => n.toLocaleString('es-CL', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
          const receiptViewItems = receipt.items.map((item) => ({
            quantity: item.quantity,
            name: item.product.name,
            unitPrice: (item.product.price || 0) + (item.modifiers?.reduce((mAcc, m) => mAcc + (m.priceModifier || 0), 0) || 0),
            saleByWeight: Boolean(item.product.saleByWeight),
            modifiers: item.modifiers,
            notes: item.notes,
          }));

          return (
            <div className="receipt-print-overlay fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6">
              <motion.div 
                initial={printGenie.backdropInitial}
                animate={printGenie.backdropAnimate}
                exit={printGenie.backdropExit}
                onClick={() => {
                  setShowPrintModal(false);
                  setLastReceiptSnapshot(null);
                }}
                className="no-print absolute inset-0 apple-sheet-backdrop"
              />
              <motion.div 
                {...printGenie.panelProps}
                initial={printGenie.panelInitial}
                animate={printGenie.panelAnimate}
                exit={printGenie.panelExit}
                className={cn(
                  "receipt-print-modal-shell relative w-full max-w-md max-h-[92vh] rounded-3xl apple-sheet flex flex-col overflow-hidden",
                  isDark ? "text-white" : "text-slate-900"
                )}
              >
                {/* Compact Pinned Header */}
                <div className={cn(
                  "no-print shrink-0 px-5 py-4 border-b flex items-center justify-between gap-3",
                  isDark ? "border-white/10 bg-brand-blue-dark/50" : "border-slate-100 bg-slate-50"
                )}>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/20">
                      <CheckCircle2 size={22} className="text-white" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-lg leading-tight truncate">Pago Exitoso</h3>
                      <p className={cn("text-xs font-mono tabular-nums truncate", isDark ? "text-slate-300" : "text-slate-600")}>
                        {receipt.billingType === 'factura' ? 'Factura' : receipt.billingType === 'exenta' ? 'Doc. Exento' : 'Boleta'} #{String(receipt.ticketNumber).padStart(5, '0')} · ${fmt(receipt.total)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPrintModal(false);
                      setLastReceiptSnapshot(null);
                    }}
                    aria-label="Cerrar ventana"
                    className={cn("p-2 rounded-full transition-colors cursor-pointer shrink-0", isDark ? "hover:bg-white/10 text-slate-300" : "hover:bg-slate-200 text-slate-600")}
                  >
                    <X size={20} />
                  </button>
                </div>
                
                {/* Scrollable Receipt Area */}
                <div className={cn(
                  "receipt-print-scroll-wrapper flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4 sm:p-5",
                  isDark ? "bg-slate-950/40" : "bg-slate-100/90"
                )}>
                  <ReceiptTemplateView
                    storeSettings={storeSettings}
                    config={resolveReceiptConfig(storeSettings?.printSettings, storeSettings)}
                    billingType={receipt.billingType}
                    ticketNumber={receipt.ticketNumber}
                    dateStr={new Date(receipt.date).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' })}
                    items={receiptViewItems}
                    total={receipt.total}
                    paymentMethod={receipt.paymentMethod}
                    customerData={receipt.customerData}
                    className="receipt-print-area rounded-lg border border-dashed border-gray-300 shadow-lg"
                  />
                </div>

                {/* Pinned Footer Actions (Always Reachable) */}
                <div className={cn(
                  "no-print shrink-0 px-4 py-3.5 border-t flex gap-2.5",
                  isDark ? "border-white/10 bg-brand-blue-dark/60" : "border-slate-200 bg-white"
                )}>
                  <button 
                    type="button"
                    onClick={() => {
                      setShowPrintModal(false);
                      setLastReceiptSnapshot(null);
                    }}
                    className={cn(
                      "flex-1 py-3 px-3 rounded-xl font-bold text-sm transition-all cursor-pointer whitespace-nowrap",
                      isDark ? "bg-white/10 hover:bg-white/15 text-white" : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                    )}
                  >
                    Cerrar (F2)
                  </button>
                  <button 
                    type="button"
                    onClick={triggerBrowserReceiptPrint}
                    className="flex-[1.7] py-3 px-4 bg-brand-gold text-brand-blue-dark rounded-xl font-semibold text-sm shadow-sm hover:brightness-105 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Printer size={18} />
                    Imprimir Boleta (F1)
                  </button>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      <AnimatePresence>
        {dialogState.isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={dialogGenie.backdropInitial}
              animate={dialogGenie.backdropAnimate}
              exit={dialogGenie.backdropExit}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setDialogState(prev => ({ ...prev, isOpen: false }))}
            />
            <motion.div 
              {...dialogGenie.panelProps}
              initial={dialogGenie.panelInitial}
              animate={dialogGenie.panelAnimate}
              exit={dialogGenie.panelExit}
              className={cn(
                "w-full max-w-sm rounded-3xl relative overflow-hidden shadow-2xl p-5 md:p-8 z-10",
                isDark ? "bg-brand-blue-dark border border-white/10" : "bg-white border border-gray-200"
              )}
            >
              <div className="flex flex-col items-center text-center">
                <div className={cn(
                  "w-16 h-16 rounded-full flex items-center justify-center mb-4",
                  dialogState.type === 'error' ? "bg-red-500/10 text-red-500" : "bg-brand-gold/10 text-brand-gold"
                )}>
                  <AlertTriangle size={32} />
                </div>
                <h3 className="text-xl font-display font-bold mb-2">{dialogState.title}</h3>
                <p className="text-sm text-gray-500 mb-8">{dialogState.message}</p>
                
                <div className="flex gap-4 w-full">
                  {dialogState.type === 'confirm' ? (
                    <>
                      <button 
                        onClick={() => setDialogState(prev => ({ ...prev, isOpen: false }))}
                        className={cn(
                          "flex-1 px-4 py-3 rounded-xl font-bold transition-colors",
                          isDark ? "bg-white/5 hover:bg-white/10" : "bg-gray-100 hover:bg-gray-200"
                        )}
                      >
                        Cancelar
                      </button>
                      <button 
                        onClick={() => dialogState.onConfirm?.()}
                        className="flex-1 px-4 py-3 rounded-xl font-bold bg-red-500 text-white hover:bg-red-600 transition-colors"
                      >
                        Eliminar
                      </button>
                    </>
                  ) : (
                    <button 
                      onClick={() => setDialogState(prev => ({ ...prev, isOpen: false }))}
                      className={cn(
                        "w-full px-4 py-3 rounded-xl font-bold transition-colors",
                        isDark ? "bg-white/5 hover:bg-white/10" : "bg-gray-100 hover:bg-gray-200"
                      )}
                    >
                      Entendido
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast Notification Banner */}
      <AnimatePresence>
        {toast.show && (
          <div className="fixed top-6 right-6 z-[120] pointer-events-none max-w-sm w-full" aria-live="polite">
            <motion.div
              role={toast.type === 'error' ? 'alert' : 'status'}
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className={cn(
                "p-4 rounded-2xl shadow-2xl flex items-center gap-3 border pointer-events-auto backdrop-blur-md",
                toast.type === 'success' 
                  ? "bg-emerald-500/95 dark:bg-emerald-950/95 border-emerald-500/30 text-white dark:text-emerald-400" 
                  : toast.type === 'error'
                    ? "bg-red-500/95 dark:bg-red-950/95 border-red-500/30 text-white dark:text-red-400"
                    : "bg-amber-500/95 dark:bg-amber-950/95 border-amber-500/30 text-white dark:text-amber-400"
              )}
            >
              <div className="p-2 rounded-xl bg-white/20 dark:bg-current/10 text-white dark:text-current shrink-0">
                {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
              </div>
              <p className="text-sm font-bold leading-tight text-white dark:text-white flex-1">{toast.message}</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Navigation (4 primary tabs + "Más" bottom sheet) */}
      {navigationStyle === 'fixed' && (() => {
        const visibleModules = orderedSidebarModules.filter(m => m.visible);
        const primaryModules = visibleModules.slice(0, 4);
        const secondaryModules = visibleModules.slice(4);
        const isActiveInSecondary = secondaryModules.some(m => m.id === activeModule);
        const tabCount = primaryModules.length + 1;

        return (
          <>
            <nav
              aria-label="Navegación móvil"
              className={cn(
                "md:hidden fixed bottom-0 left-0 right-0 z-40 grid items-stretch border-t pb-safe apple-frosted",
                tabCount === 5
                  ? "grid-cols-5"
                  : tabCount === 4
                    ? "grid-cols-4"
                    : tabCount === 3
                      ? "grid-cols-3"
                      : "grid-cols-2"
              )}
            >
              {primaryModules.map(m => {
                const isActive = activeModule === m.id && !isMobileMoreOpen;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-current={activeModule === m.id ? 'page' : undefined}
                    onClick={() => {
                      setActiveModule(m.id as any);
                      setIsMobileMoreOpen(false);
                    }}
                    className={cn(
                      "relative flex flex-col items-center justify-center gap-1 min-h-[60px] px-1 py-2 transition-colors cursor-pointer",
                      isActive
                        ? isDark
                          ? "text-brand-gold"
                          : "text-brand-blue-dark"
                        : isDark
                          ? "text-slate-300"
                          : "text-slate-600"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="mobile-bottom-active-bar"
                        transition={{ type: "spring", stiffness: 500, damping: 34 }}
                        aria-hidden="true"
                        className={cn(
                          "absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-b-full",
                          isDark ? "bg-brand-gold" : "bg-brand-blue-dark"
                        )}
                      />
                    )}
                    <motion.span
                      animate={{ scale: isActive ? 1.1 : 1, y: isActive ? -1 : 0 }}
                      transition={{ type: "spring", stiffness: 460, damping: 28 }}
                      className="shrink-0"
                    >
                      {m.mobileIcon}
                    </motion.span>
                    <span className="text-[11px] font-semibold leading-none truncate max-w-full">
                      {m.mobileLabel}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                aria-expanded={isMobileMoreOpen}
                aria-haspopup="dialog"
                aria-label="Abrir más módulos y opciones"
                onClick={() => setIsMobileMoreOpen(prev => !prev)}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 min-h-[60px] px-1 py-2 transition-colors cursor-pointer",
                  isMobileMoreOpen || isActiveInSecondary
                    ? isDark
                      ? "text-brand-gold"
                      : "text-brand-blue-dark"
                    : isDark
                      ? "text-slate-300"
                      : "text-slate-600"
                )}
              >
                {(isMobileMoreOpen || isActiveInSecondary) && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-b-full",
                      isDark ? "bg-brand-gold" : "bg-brand-blue-dark"
                    )}
                  />
                )}
                <MoreHorizontal size={22} />
                <span className="text-[11px] font-semibold leading-none">Más</span>
              </button>
            </nav>

            <AnimatePresence>
              {isMobileMoreOpen && (
                <div
                  className="md:hidden fixed inset-0 z-50 flex flex-col justify-end no-print"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="mobile-more-sheet-title"
                >
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    onClick={() => setIsMobileMoreOpen(false)}
                    className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px]"
                  />
                  <motion.div
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className={cn(
                      "relative z-10 w-full max-h-[82vh] rounded-t-3xl border-t flex flex-col overflow-hidden pb-safe shadow-2xl",
                      isDark
                        ? "bg-slate-900 border-white/15 text-slate-100"
                        : "bg-white border-slate-200 text-slate-900"
                    )}
                  >
                    <div className="pt-3 pb-2 px-5 flex flex-col items-center shrink-0">
                      <div className={cn("w-10 h-1.5 rounded-full mb-3", isDark ? "bg-white/20" : "bg-slate-300")} />
                      <div className="w-full flex items-center justify-between">
                        <h3 id="mobile-more-sheet-title" className="text-base font-bold">
                          Más módulos y ajustes
                        </h3>
                        <button
                          type="button"
                          onClick={() => setIsMobileMoreOpen(false)}
                          aria-label="Cerrar menú"
                          className={cn(
                            "min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl transition-colors cursor-pointer",
                            isDark ? "hover:bg-white/10 text-slate-300" : "hover:bg-slate-100 text-slate-600"
                          )}
                        >
                          <X size={20} />
                        </button>
                      </div>
                    </div>

                    <div className="overflow-y-auto px-4 pb-5 space-y-4 custom-scrollbar">
                      {secondaryModules.length > 0 && (
                        <div className="grid grid-cols-2 gap-2.5">
                          {secondaryModules.map(m => {
                            const isActive = activeModule === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                aria-current={isActive ? 'page' : undefined}
                                onClick={() => {
                                  setActiveModule(m.id as any);
                                  setIsMobileMoreOpen(false);
                                }}
                                className={cn(
                                  "min-h-[56px] p-3 rounded-2xl border flex items-center gap-3 text-left transition-colors cursor-pointer",
                                  isActive
                                    ? "bg-brand-gold text-brand-blue-dark border-brand-gold font-bold"
                                    : isDark
                                      ? "bg-white/5 border-white/10 text-slate-100 hover:bg-white/10 font-semibold"
                                      : "bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100 font-semibold"
                                )}
                              >
                                <span className="shrink-0">{m.mobileIcon}</span>
                                <span className="text-sm leading-tight truncate">{m.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className={cn("pt-3 border-t space-y-2", isDark ? "border-white/10" : "border-slate-200")}>
                        <button
                          type="button"
                          onClick={() => {
                            setIsMobileMoreOpen(false);
                            setShowUserSettingsModal(true);
                          }}
                          className={cn(
                            "w-full min-h-[48px] px-4 rounded-xl border flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer",
                            isDark
                              ? "bg-white/5 border-white/10 hover:bg-white/10"
                              : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                          )}
                        >
                          <Settings size={18} />
                          Opciones de usuario
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleTheme()}
                          className={cn(
                            "w-full min-h-[48px] px-4 rounded-xl border flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer",
                            isDark
                              ? "bg-white/5 border-white/10 hover:bg-white/10"
                              : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                          )}
                        >
                          <span key={isDark ? 'sun-m' : 'moon-m'} className="icon-swap-in flex items-center justify-center">
                            {isDark ? <Sun size={18} /> : <Moon size={18} />}
                          </span>
                          {isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setIsMobileMoreOpen(false);
                            auth.signOut();
                          }}
                          className={cn(
                            "w-full min-h-[48px] px-4 rounded-xl border flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer",
                            isDark
                              ? "bg-red-500/10 border-red-500/25 text-red-300 hover:bg-red-500/20"
                              : "bg-red-50 border-red-200 text-red-700 hover:bg-red-100"
                          )}
                        >
                          <LogOut size={18} />
                          Cerrar sesión
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </>
        );
      })()}

      <AnimatePresence>
        {activeModule === 'inventory' && isModuleEnabled('inventory') && !showProductModal && !showHistoryModal && !cameraScannerOpen && !invoiceImportOpen && !catalogImporterOpen && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => openCameraScanner('inventory')}
            title="Abrir cámara para escanear producto"
            className={cn(
              "fixed right-6 flex items-center gap-2 px-4 py-3 rounded-full bg-slate-900 dark:bg-brand-blue text-white shadow-2xl z-40 border border-brand-gold/40 hover:border-brand-gold cursor-pointer transition-colors",
              navigationStyle === 'fixed' ? "bottom-24 md:bottom-8" : "bottom-8"
            )}
          >
            <Camera size={15} className="text-brand-gold" aria-hidden="true" />
            <span className="font-bold text-xs tracking-tight uppercase">Escanear</span>
          </motion.button>
        )}
      </AnimatePresence>

      {cameraScannerEverOpened && (
        <Suspense fallback={<ModalLoadingSkeleton isDark={isDark} label="Cargando escáner..." />}>
          <CameraBarcodeScannerModal
            isOpen={cameraScannerOpen}
            onClose={() => setCameraScannerOpen(false)}
            onDetect={handleCameraBarcodeDetect}
            mode={cameraScannerMode}
            isDark={isDark}
          />
        </Suspense>
      )}

      {invoiceImportEverOpened && (
        <Suspense fallback={<ModalLoadingSkeleton isDark={isDark} label="Cargando lector de facturas..." />}>
          <InvoiceImportModal
            isOpen={invoiceImportOpen}
            onClose={() => setInvoiceImportOpen(false)}
            isDark={isDark}
            products={products}
            categories={categories}
            suppliers={suppliers}
            businessType={currentTenant?.type || 'generic'}
            currencyDecimals={storeSettings?.currencyDecimals ?? 0}
            addProduct={addProduct}
            updateProduct={updateProduct}
            addSupplier={addSupplier}
            addCategory={addCategory}
            addMovement={addMovement}
            onComplete={(summary) => {
              appToast(
                `Inventario actualizado: ${summary.updated} actualizados, ${summary.created} nuevos (+${summary.unitsAdded} un.).`,
                'success'
              );
            }}
          />
        </Suspense>
      )}

      {catalogImporterEverOpened && (
        <Suspense fallback={<ModalLoadingSkeleton isDark={isDark} label="Cargando catálogo base..." />}>
          <CatalogImporterModal
            isOpen={catalogImporterOpen}
            onClose={() => setCatalogImporterOpen(false)}
            isDark={isDark}
            businessType={currentTenant?.type || 'generic'}
            existingCategories={categories}
            existingProducts={products}
            onImport={bulkImportStarterItems}
          />
        </Suspense>
      )}

      <Suspense fallback={<ModalLoadingSkeleton isDark={isDark} label="Cargando configuración..." />}>
      {showUserSettingsModal && (
      <UserSettingsModal
        isOpen={showUserSettingsModal}
        onClose={() => setShowUserSettingsModal(false)}
        isDark={isDark}
        theme={theme}
        onToggleTheme={toggleTheme}
        colorPalette={colorPalette}
        onUpdateColorPalette={updateColorPalette}
        ambientLight={ambientLight}
        onToggleAmbientLight={toggleAmbientLight}
        navigationStyle={navigationStyle}
        onUpdateNavigationStyle={updateNavigationStyle}
        userEmail={user?.email || 'admin@si360.com'}
        isAdmin={isAdmin || isSuperAdmin}
        storeSettings={storeSettings}
        onUpdateSettings={updateStoreSettings}
        businessType={currentTenant?.type || 'generic'}
        currentTenant={currentTenant}
        plans={plans}
        onUpdateTenant={updateTenant}
        onJoinTenant={joinTenant}
        onResetSales={resetSalesData}
        onExportBackup={() => {
          const exportData = {
            products,
            categories,
            suppliers,
            sales,
            orders,
            exportedAt: new Date().toISOString()
          };
          const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `backup_si360_${new Date().toISOString().split('T')[0]}.json`;
          a.click();
          URL.revokeObjectURL(url);
        }}
      />
      )}

      {selectedUserPermissions && users.find(u => u.id === selectedUserPermissions) && (
        <UserPermissionsModal
          isOpen={true}
          onClose={() => setSelectedUserPermissions(null)}
          user={users.find(u => u.id === selectedUserPermissions)!}
          isDark={isDark}
          onSave={updateUserRolesAndPermissions}
        />
      )}
      </Suspense>

      <CreateTenantModal
        isOpen={showCreateTenantModal}
        isDark={isDark}
        plans={plans || []}
        existingUsers={users}
        onClose={() => setShowCreateTenantModal(false)}
        onCreate={async (name, type, initialSettings, options) => {
          const result = await createTenant(name, type, initialSettings, options);
          const catalogSuffix = result?.seededProductsCount
            ? ` Con ${result.seededProductsCount} productos iniciales con foto.`
            : '';
          if (result?.ownerStatus === 'assigned' && options?.ownerEmail) {
            appToast(`Negocio "${name}" creado y asignado a ${options.ownerEmail}.${catalogSuffix}`, 'success');
          } else if (result?.ownerStatus === 'invited' && options?.ownerEmail) {
            appToast(`Negocio "${name}" creado. ${options.ownerEmail} entrará como dueño al iniciar sesión.${catalogSuffix}`, 'success');
          } else {
            appToast(`Negocio "${name}" creado correctamente.${catalogSuffix}`, 'success');
          }
          return result;
        }}
      />
    </div>
    </AuthGuard>
  );
}

// --- Components ---

function NavItem({
  icon,
  label,
  active,
  onClick,
  isDark,
  layoutId = 'sidebar-active-nav',
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  isDark: boolean;
  layoutId?: string;
}) {
  return (
    <button 
      type="button"
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
      className={cn(
        "relative w-full min-h-[44px] flex items-center gap-3 px-4 py-2.5 rounded-xl font-semibold transition-colors duration-200 cursor-pointer",
        active 
          ? "text-on-accent" 
          : cn(isDark ? "text-slate-300 hover:text-white hover:bg-white/10" : "text-slate-700 hover:text-slate-950 hover:bg-slate-100")
      )}
    >
      {active && (
        <motion.span
          layoutId={layoutId}
          aria-hidden="true"
          transition={{ type: "spring", stiffness: 460, damping: 34 }}
          className="absolute inset-0 rounded-xl bg-brand-gold shadow-sm"
        />
      )}
      <span className={cn("relative z-10 transition-transform duration-200 shrink-0", active ? "text-on-accent scale-105" : "text-current")}>
        {icon}
      </span>
      <span className="relative z-10 text-sm tracking-tight truncate">{label}</span>
    </button>
  );
}

function StatCard({ icon, title, value, trend, trendColor = 'green', isDark }: { icon: React.ReactNode, title: string, value: string, trend?: string, trendColor?: 'green' | 'red', isDark: boolean }) {
  return (
    <div className={cn(
      "p-5 rounded-2xl border apple-card-hover flex flex-col justify-between min-h-[7.75rem]",
      isDark 
        ? "bg-brand-blue border-white/10 hover:border-brand-gold/40" 
        : "bg-white border-slate-200 hover:border-slate-300"
    )}>
      <div className="flex items-center justify-between gap-3">
        <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center border shrink-0", isDark ? "bg-brand-blue-dark border-white/10" : "bg-slate-100 border-slate-200")}>
          {icon}
        </div>
        {trend && (
          <span className={cn(
            "text-xs font-semibold tabular-nums",
            trendColor === 'green' ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"
          )}>
            {trend}
          </span>
        )}
      </div>
      <div className="mt-3">
        <p className={cn("text-xs font-medium leading-snug", isDark ? "text-slate-300" : "text-slate-600")}>{title}</p>
        <p className="text-2xl font-display font-bold tracking-tight tabular-nums mt-0.5">{value}</p>
      </div>
    </div>
  );
}
