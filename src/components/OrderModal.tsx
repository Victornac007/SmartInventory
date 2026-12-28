import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { Table, Product, Category, Order, OrderItem, UserProfile, OrderItemModifier, StoreSettings, Customer, TakeawayServiceMode, CompanyAgreement } from '../types';
import { X, Search, Plus, Minus, Send, Tag, CreditCard, Edit2, Sliders, Sparkles, Smartphone, Monitor, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, User, Printer, Truck, Package, Zap, Clock, MapPin, Phone, Briefcase, Eye, MessageSquareText, Check } from 'lucide-react';
import { cn } from '../lib/utils';
import { hasPermission } from '../lib/permissions';
import { CustomizeItemModal } from './CustomizeItemModal';
import { appToast } from './AppFeedbackProvider';
import { useModalAccessibility } from '../hooks/useModalAccessibility';

interface OrderModalProps {
  table: Table;
  activeOrder: Order | undefined;
  products: Product[];
  categories: Category[];
  isDark: boolean;
  userProfile: UserProfile | null;
  onClose: () => void;
  onSaveOrder: (order: Order, options?: { targetArea?: string; forceReprintAll?: boolean }) => void;
  onPayOrder: (order: Order) => void;
  waiterId: string;
  onUpdateTableName?: (tableId: string, newName: string) => void;
  storeSettings?: StoreSettings;
  onUpdateStoreSettings?: (val: Partial<StoreSettings>) => void;
  customers: Customer[];
  onAddCustomer?: (c: Customer) => void;
  orders: Order[];
  onPrintReceipt?: (order: Order) => void;
  productSalesCount?: Record<string, number>;
  companyAgreements?: CompanyAgreement[];
  paymentMethodsList?: string[];
  onAssignToAgreement?: (order: Order, payload: {
    agreementId: string;
    employeeName?: string;
    voucherCount?: number;
    excessPaymentMethod?: string;
    chargeExcessToCompany?: boolean;
    notes?: string;
  }) => Promise<void> | void;
}

export function OrderModal({
  table,
  activeOrder,
  products,
  categories,
  isDark,
  userProfile,
  onClose,
  onSaveOrder,
  onPayOrder,
  waiterId,
  onUpdateTableName,
  storeSettings,
  onUpdateStoreSettings,
  customers,
  onAddCustomer,
  orders,
  onPrintReceipt,
  productSalesCount,
  companyAgreements = [],
  paymentMethodsList = ['Efectivo', 'Tarjeta', 'Transferencia'],
  onAssignToAgreement
}: OrderModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const categoriesScrollRef = useRef<HTMLDivElement>(null);
  const isSendingRef = useRef(false);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const [showLeftScroll, setShowLeftScroll] = useState(false);
  const [showRightScroll, setShowRightScroll] = useState(false);

  const handleMouseDown = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    startXRef.current = e.pageX - (categoriesScrollRef.current?.offsetLeft || 0);
    scrollLeftRef.current = categoriesScrollRef.current?.scrollLeft || 0;
  };

  const handleMouseLeave = () => {
    isDraggingRef.current = false;
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current) return;
    e.preventDefault();
    const x = e.pageX - (categoriesScrollRef.current?.offsetLeft || 0);
    const walk = (x - startXRef.current) * 2; // scroll-fast
    if (categoriesScrollRef.current) {
      categoriesScrollRef.current.scrollLeft = scrollLeftRef.current - walk;
    }
  };

  const checkScroll = () => {
    if (categoriesScrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = categoriesScrollRef.current;
      setShowLeftScroll(scrollLeft > 0);
      setShowRightScroll(Math.ceil(scrollLeft + clientWidth) < scrollWidth);
    }
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [categories]);

  const scrollCategories = (direction: 'left' | 'right') => {
    if (categoriesScrollRef.current) {
      const scrollAmount = 200;
      categoriesScrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };
  
  const [selectedProductToCustomize, setSelectedProductToCustomize] = useState<Product | null>(null);
  const [inspectedItemIdx, setInspectedItemIdx] = useState<number | null>(null);
  const [editingItemNote, setEditingItemNote] = useState<string>('');

  const [isEditingTableName, setIsEditingTableName] = useState(false);
  const [editingTableName, setEditingTableName] = useState(table.name);
  const [comandaCustomerName, setComandaCustomerName] = useState(activeOrder?.customerName || '');
  const [isEditingComandaName, setIsEditingComandaName] = useState(false);
  const cancelNameEditRef = useRef(false);

  React.useEffect(() => {
    if (!isEditingTableName) {
      setEditingTableName(table.name);
    }
  }, [table.name, isEditingTableName]);

  React.useEffect(() => {
    if (!isEditingComandaName) {
      setComandaCustomerName(activeOrder?.customerName || '');
    }
  }, [activeOrder?.customerName, activeOrder?.id, isEditingComandaName]);

  const commitTakeawayName = (rawName: string): string => {
    const trimmed = rawName.trim();
    const finalName = trimmed || table.name;
    if (table.isTakeaway && trimmed && trimmed !== table.name && onUpdateTableName) {
      onUpdateTableName(table.id, trimmed);
    }
    return finalName;
  };

  const resolveOrderCustomerName = (): string | undefined => {
    if (table.isTakeaway) {
      return commitTakeawayName(editingTableName);
    }
    const trimmed = comandaCustomerName.trim();
    return trimmed || undefined;
  };

  // Focus the search input when the modal mounts
  React.useEffect(() => {
    setTimeout(() => {
      const searchInput = document.getElementById('order-modal-search-input');
      if (searchInput) {
        (searchInput as HTMLInputElement).focus();
        (searchInput as HTMLInputElement).select();
      }
    }, 150);
  }, []);

  const ORDER_VIEW_MODE_STORAGE_KEY = 'si360_order_view_mode_v2';
  const ORDER_WIDTH_MODE_STORAGE_KEY = 'si360_order_modal_width_v2';

  const [viewMode, setViewMode] = useState<'full' | 'compact'>(() => {
    try {
      const saved = localStorage.getItem(ORDER_VIEW_MODE_STORAGE_KEY);
      if (saved === 'full' || saved === 'compact') {
        return saved;
      }
    } catch {}
    // Siempre abrir de manera predeterminada en Vista Completa / Expandida
    return 'full';
  });

  const [modalWidthPref, setModalWidthPref] = useState<'compact' | 'medium' | 'large' | 'full'>(() => {
    try {
      const savedWidth = localStorage.getItem(ORDER_WIDTH_MODE_STORAGE_KEY);
      if (savedWidth === 'compact' || savedWidth === 'medium' || savedWidth === 'large' || savedWidth === 'full') {
        return savedWidth;
      }
    } catch {}
    if (storeSettings?.modalWidthMode && storeSettings.modalWidthMode !== 'compact') {
      return storeSettings.modalWidthMode;
    }
    return 'full';
  });

  const handleToggleViewMode = () => {
    const nextMode: 'full' | 'compact' = viewMode === 'full' ? 'compact' : 'full';
    setViewMode(nextMode);
    try {
      localStorage.setItem(ORDER_VIEW_MODE_STORAGE_KEY, nextMode);
      if (nextMode === 'full' && modalWidthPref === 'compact') {
        localStorage.setItem(ORDER_WIDTH_MODE_STORAGE_KEY, 'full');
        setModalWidthPref('full');
      }
    } catch {}
    onUpdateStoreSettings?.({
      defaultOrderViewMode: nextMode,
      ...(nextMode === 'full' && storeSettings?.modalWidthMode === 'compact' ? { modalWidthMode: 'full' } : {})
    });
  };

  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1024);

  React.useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isCompact = viewMode === 'compact' || windowWidth < 768;

  const effectiveModalWidth = modalWidthPref || storeSettings?.modalWidthMode || 'full';

  const modalWidthClass = useMemo(() => {
    switch (effectiveModalWidth) {
      case 'compact':
        return "max-w-4xl";
      case 'medium':
        return "max-w-5xl";
      case 'large':
        return "max-w-6xl";
      case 'full':
      default:
        return "max-w-7xl";
    }
  }, [effectiveModalWidth]);

  // We initialize the local cart with the existing items.
  const [items, setItems] = useState<OrderItem[]>(activeOrder ? activeOrder.items : []);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(activeOrder?.customerId || '');
  const [isCreatingCustomer, setIsCreatingCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', documentId: '', email: '', phone: '', address: '' });
  const [mobileView, setMobileView] = useState<'products' | 'summary'>(() =>
    activeOrder && activeOrder.items && activeOrder.items.length > 0 ? 'summary' : 'products'
  );
  const [isOrderMetaExpanded, setIsOrderMetaExpanded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Assign to Company Agreement sub-modal state
  const activeAgreements = useMemo(() => companyAgreements.filter(a => a.isActive !== false), [companyAgreements]);
  const [showAgreementModal, setShowAgreementModal] = useState(false);
  useModalAccessibility(inspectedItemIdx !== null, () => setInspectedItemIdx(null));
  useModalAccessibility(showAgreementModal, () => setShowAgreementModal(false));
  useModalAccessibility(!showAgreementModal && inspectedItemIdx === null, onClose);
  const [agSelectedId, setAgSelectedId] = useState<string>('');
  const [agEmployeeName, setAgEmployeeName] = useState('');
  const [agNotes, setAgNotes] = useState('');
  const [agVoucherCount, setAgVoucherCount] = useState<number>(1);
  const [agExcessToCompany, setAgExcessToCompany] = useState<boolean>(false);
  const [agExcessPayMethod, setAgExcessPayMethod] = useState<string>(paymentMethodsList[0] || 'Efectivo');

  // Takeaway / Delivery / Scheduled Pickup state
  const [serviceMode, setServiceMode] = useState<TakeawayServiceMode>(
    activeOrder?.serviceMode || table.serviceMode || 'counter'
  );
  const [scheduledTime, setScheduledTime] = useState<string>(
    activeOrder?.scheduledTime || table.scheduledTime || ''
  );
  const [deliveryAddress, setDeliveryAddress] = useState<string>(
    activeOrder?.deliveryAddress || table.deliveryAddress || ''
  );
  const [contactPhone, setContactPhone] = useState<string>(
    activeOrder?.contactPhone || table.contactPhone || ''
  );

  const addMinsToNow = (mins: number) => {
    const d = new Date(Date.now() + mins * 60000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const handleCheckout = () => {
    if (items.length === 0 || isSaving) return;
    if (!hasPermission(userProfile, 'action_checkout')) return;
    setIsSaving(true);
    let orderNum = activeOrder?.orderNumber;
    if (!orderNum) {
      const existingNumbers = orders ? orders.map(o => o.orderNumber || 0).filter(n => n > 0) : [];
      orderNum = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 1;
    }

    const resolvedCustomerName = resolveOrderCustomerName();
    const order: Order = {
      id: activeOrder ? activeOrder.id : `ord_${Date.now()}`,
      tableId: table.id,
      waiterId: waiterId,
      customerId: selectedCustomerId || undefined,
      ...(resolvedCustomerName ? { customerName: resolvedCustomerName } : {}),
      items,
      status: activeOrder ? activeOrder.status : 'paid', // Will pay
      createdAt: activeOrder ? activeOrder.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      orderNumber: orderNum,
      ...(table.isTakeaway ? {
        serviceMode,
        scheduledTime: scheduledTime || undefined,
        deliveryAddress: serviceMode === 'delivery' && deliveryAddress.trim() ? deliveryAddress.trim() : undefined,
        contactPhone: contactPhone.trim() ? contactPhone.trim() : undefined,
      } : {})
    };
    onPayOrder(order);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F9') {
        e.preventDefault();
        handleCheckout();
      } else if (e.key === 'Escape') {
        if (inspectedItemIdx !== null) {
          e.preventDefault();
          setInspectedItemIdx(null);
        } else if (showAgreementModal) {
          e.preventDefault();
          setShowAgreementModal(false);
        } else if (!selectedProductToCustomize && !isCreatingCustomer) {
          e.preventDefault();
          onClose();
        } else if (selectedProductToCustomize) {
          setSelectedProductToCustomize(null);
        } else if (isCreatingCustomer) {
          setIsCreatingCustomer(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [items, isSaving, userProfile, activeOrder, table, waiterId, selectedCustomerId, orders, onPayOrder, selectedProductToCustomize, isCreatingCustomer, inspectedItemIdx, showAgreementModal, onClose]);

  const restaurantProducts = useMemo(() => {
    return products.filter(p => !p.type || p.type === 'final' || p.type === 'service');
  }, [products]);

  const filteredProducts = useMemo(() => {
    return restaurantProducts.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            (p.barcode && p.barcode.includes(searchTerm));
      const matchesCategory = selectedCategory === 'all' || p.categoryId === selectedCategory;
      return matchesSearch && matchesCategory;
    }).sort((a, b) => {
      const countA = productSalesCount ? (productSalesCount[a.id] || 0) : 0;
      const countB = productSalesCount ? (productSalesCount[b.id] || 0) : 0;
      return countB - countA;
    });
  }, [restaurantProducts, searchTerm, selectedCategory, productSalesCount]);

  const getAvailableQtyForProduct = (product: Product): number => {
    if (product.isFixedStock) {
      return product.currentStock;
    }
    if (product.recipe && product.recipe.length > 0) {
      return Math.min(...product.recipe.map(r => {
        const ing = products.find(ingr => ingr.id === r.productId);
        return ing ? Math.floor(ing.currentStock / r.quantity) : 0;
      }));
    }
    return 999;
  };

  const handleAddProduct = (product: Product, modifiers: OrderItemModifier[] = [], finalPrice: number = product.price || 0) => {
    const availableQty = getAvailableQtyForProduct(product);
    const isCustomized = modifiers.length > 0;

    if (!isCustomized) {
      const existing = items.find(i => i.productId === product.id && (!i.notes || i.notes.trim() === '') && (!i.modifiers || i.modifiers.length === 0));
      if (existing && existing.quantity + 1 > availableQty) {
        appToast('Stock insuficiente para añadir más unidades', 'warning');
        return;
      }
    }

    setItems(prev => {
      if (!isCustomized) {
        const existing = prev.find(i => i.productId === product.id && (!i.notes || i.notes.trim() === '') && (!i.modifiers || i.modifiers.length === 0));
        if (existing) {
          if (existing.quantity + 1 > availableQty) return prev;
          return prev.map(i => i === existing ? { ...i, quantity: i.quantity + 1 } : i);
        }
      }

      return [...prev, { 
        productId: product.id, 
        name: product.name, 
        quantity: 1, 
        price: finalPrice, 
        routingArea: product.routingArea || 'general',
        routingArea2: product.routingArea2 || undefined,
        notes: '',
        modifiers 
      }];
    });
  };

  const confirmAddItem = (quantity: number, notes: string, modifiers: OrderItemModifier[], finalPrice: number) => {
    if (!selectedProductToCustomize) return;
    const product = selectedProductToCustomize;
    const availableQty = getAvailableQtyForProduct(product);
    const isCustomized = notes.trim() !== '' || modifiers.length > 0;

    if (!isCustomized) {
      const existing = items.find(i => i.productId === product.id && (!i.notes || i.notes.trim() === '') && (!i.modifiers || i.modifiers.length === 0));
      if (existing && existing.quantity + quantity > availableQty) {
        appToast('Stock insuficiente para añadir más unidades', 'warning');
        return;
      }
    }

    setItems(prev => {
      if (!isCustomized) {
        const existing = prev.find(i => i.productId === product.id && (!i.notes || i.notes.trim() === '') && (!i.modifiers || i.modifiers.length === 0));
        if (existing) {
          if (existing.quantity + quantity > availableQty) return prev;
          return prev.map(i => i === existing ? { ...i, quantity: i.quantity + quantity } : i);
        }
      }

      return [...prev, { 
        productId: product.id, 
        name: product.name, 
        quantity, 
        price: finalPrice, 
        routingArea: product.routingArea || 'general',
        routingArea2: product.routingArea2 || undefined,
        notes: notes.trim(),
        modifiers 
      }];
    });

    setSelectedProductToCustomize(null);
  };

  const updateQuantity = (index: number, delta: number) => {
    const existingItem = items[index];
    if (!existingItem) return;
    const newQuantity = existingItem.quantity + delta;

    if (delta > 0) {
      const p = products.find(prod => prod.id === existingItem.productId);
      if (p && newQuantity > getAvailableQtyForProduct(p)) {
        appToast('Stock insuficiente para añadir más unidades', 'warning');
        return;
      }
    }

    if (activeOrder && delta < 0) {
      const savedItemMatches = activeOrder.items.filter(i => i.productId === existingItem.productId);
      const savedQuantity = savedItemMatches.reduce((sum, i) => sum + i.quantity, 0);
      if (savedQuantity > 0 && newQuantity < existingItem.quantity) {
        const canDelete = hasPermission(userProfile, 'action_order_delete');
        if (!canDelete) {
          appToast('No tienes permisos para eliminar o reducir productos que ya han sido comandados y enviados a cocina.', 'warning');
          return;
        }
      }
    }

    setItems(prev => {
      const current = prev[index];
      if (!current) return prev;
      const nextQty = current.quantity + delta;
      const nextItems = [...prev];
      if (nextQty <= 0) {
        nextItems.splice(index, 1);
      } else {
        nextItems[index] = { ...current, quantity: nextQty };
      }
      return nextItems;
    });
  };

  const availableKitchenAreas = useMemo(() => {
    if (storeSettings?.kitchenAreas && storeSettings.kitchenAreas.length > 0) {
      return storeSettings.kitchenAreas;
    }
    return [
      { id: 'general', name: 'Cocina General' },
      { id: 'kitchen', name: 'Cocina' },
      { id: 'grill', name: 'Plancha / Parrilla' },
      { id: 'bar', name: 'Bar / Bebidas' },
      { id: 'sushi', name: 'Sushi / Fríos' },
      { id: 'caja', name: 'Caja' }
    ];
  }, [storeSettings?.kitchenAreas]);

  const getAreaDisplayName = (areaId?: string) => {
    if (!areaId) return 'Cocina General';
    const custom = storeSettings?.kitchenAreas?.find(ka => ka.id === areaId || ka.name.toLowerCase() === areaId.toLowerCase());
    if (custom) return custom.name;
    const defaults: Record<string, string> = {
      general: 'Cocina General',
      kitchen: 'Cocina',
      grill: 'Plancha / Parrilla',
      plancha: 'Plancha',
      bar: 'Bar / Bebidas',
      sushi: 'Sushi',
      caja: 'Caja'
    };
    return defaults[areaId] || areaId;
  };

  const getItemAreas = (item: OrderItem): string[] => {
    const liveProd = products.find(p => p.id === item.productId);
    const primary =
      (item.routingArea && item.routingArea !== 'general'
        ? item.routingArea
        : liveProd?.routingArea || item.routingArea) || 'general';
    const secondary =
      item.routingArea2 === ''
        ? undefined
        : (item.routingArea2 || liveProd?.routingArea2 || undefined);
    const areas = [primary];
    if (secondary && secondary !== primary) {
      areas.push(secondary);
    }
    return Array.from(new Set(areas));
  };

  const orderAreaBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    let dualAreaItemCount = 0;
    let newItemsCount = 0;
    items.forEach(item => {
      const areas = getItemAreas(item);
      if (areas.length > 1) dualAreaItemCount++;
      if ((item.quantity - (item.printedQty || 0)) > 0) newItemsCount++;
      areas.forEach(a => counts.set(a, (counts.get(a) || 0) + item.quantity));
    });
    return {
      areas: Array.from(counts.entries()).map(([areaId, qty]) => ({
        areaId,
        label: getAreaDisplayName(areaId),
        qty,
      })),
      dualAreaItemCount,
      newItemsCount,
    };
  }, [items, products, storeSettings?.kitchenAreas]);

  const orderActiveAreas = useMemo(
    () => orderAreaBreakdown.areas.map(a => a.areaId),
    [orderAreaBreakdown]
  );

  const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const handleSave = (
    status: 'pending' | 'preparing' = 'pending',
    options?: { targetArea?: string; forceReprintAll?: boolean }
  ) => {
    if (isSaving || isSendingRef.current) return;
    isSendingRef.current = true;
    setIsSaving(true);
    setTimeout(() => {
      isSendingRef.current = false;
    }, 2000);
    let orderNum = activeOrder?.orderNumber;
    if (!orderNum) {
      const existingNumbers = orders ? orders.map(o => o.orderNumber || 0).filter(n => n > 0) : [];
      orderNum = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 1;
    }

    // Ensure every item has up-to-date routing areas from the live product catalog
    const normalizedItems: OrderItem[] = items.map(item => {
      const areas = getItemAreas(item);
      return {
        ...item,
        routingArea: areas[0] || 'general',
        ...(areas[1] ? { routingArea2: areas[1] } : (item.routingArea2 === '' ? { routingArea2: '' } : {}))
      };
    });

    const resolvedCustomerName = resolveOrderCustomerName();
    const order: Order = {
      id: activeOrder ? activeOrder.id : `ord_${Date.now()}`,
      tableId: table.id,
      waiterId: waiterId,
      ...(selectedCustomerId ? { customerId: selectedCustomerId } : {}),
      ...(resolvedCustomerName ? { customerName: resolvedCustomerName } : {}),
      items: normalizedItems,
      status: activeOrder ? activeOrder.status : status,
      createdAt: activeOrder ? activeOrder.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      orderNumber: orderNum,
      ...(activeOrder?.deliveryStatus ? { deliveryStatus: activeOrder.deliveryStatus } : {}),
      ...(activeOrder?.deliveryDriverId ? { deliveryDriverId: activeOrder.deliveryDriverId } : {}),
      ...(activeOrder?.deliveryDriverName ? { deliveryDriverName: activeOrder.deliveryDriverName } : {}),
      ...(activeOrder?.dispatchedAt ? { dispatchedAt: activeOrder.dispatchedAt } : {}),
      ...(activeOrder?.deliveredAt ? { deliveredAt: activeOrder.deliveredAt } : {}),
      ...(activeOrder?.reportedPaymentMethod ? { reportedPaymentMethod: activeOrder.reportedPaymentMethod } : {}),
      ...(table.isTakeaway ? {
        serviceMode,
        ...(scheduledTime ? { scheduledTime } : {}),
        ...(serviceMode === 'delivery' && deliveryAddress.trim() ? { deliveryAddress: deliveryAddress.trim() } : {}),
        ...(contactPhone.trim() ? { contactPhone: contactPhone.trim() } : {}),
      } : {})
    };
    onSaveOrder(order, options);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-0 sm:p-4 animate-in fade-in duration-200">
      <div 
        role="dialog"
        aria-modal="true"
        aria-label={`Comanda ${table.name}`}
        style={!isCompact ? {
          maxWidth: effectiveModalWidth === 'compact' ? '900px' :
                    effectiveModalWidth === 'medium' ? '1024px' :
                    effectiveModalWidth === 'large' ? '1280px' : '1536px'
        } : undefined}
        className={cn(
          "w-full flex overflow-hidden shadow-2xl transition-all duration-350",
          isCompact 
            ? "max-w-lg h-[100dvh] sm:h-[90vh] flex-col sm:rounded-2xl border-0 sm:border border-gray-200 dark:border-white/10" 
            : "h-[100dvh] sm:h-[92vh] md:h-[92vh] flex-col md:flex-row rounded-none sm:rounded-2xl md:rounded-3xl border-0 sm:border border-gray-200 dark:border-white/10",
          isDark ? "bg-[#0f172a] text-white" : "bg-white text-gray-900"
        )}
      >
        
        {/* Left Side: Product Selection */}
        <div className={cn(
          "flex-1 flex flex-col min-h-0 min-w-0",
          isCompact 
            ? (mobileView === 'products' ? "flex" : "hidden") 
            : "flex border-r border-gray-200 dark:border-white/10"
        )}>
          <div className="p-3 sm:p-4 border-b border-gray-200 dark:border-white/10 shrink-0">
            <div className="flex items-center justify-between mb-2">
              {table.isTakeaway ? (
                <div className="flex items-center gap-2 flex-wrap">
                  {isEditingTableName ? (
                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        commitTakeawayName(editingTableName);
                        setIsEditingTableName(false);
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={editingTableName}
                        onChange={(e) => setEditingTableName(e.target.value)}
                        onBlur={() => {
                          if (cancelNameEditRef.current) {
                            cancelNameEditRef.current = false;
                            return;
                          }
                          commitTakeawayName(editingTableName);
                          setIsEditingTableName(false);
                        }}
                        placeholder="Nombre cliente / pedido"
                        maxLength={80}
                        className={cn(
                          "px-2.5 py-1 text-sm rounded-lg border focus:ring-1 focus:ring-[#d94600] focus:outline-none",
                          isDark 
                            ? "bg-zinc-900 border-zinc-700 text-white" 
                            : "bg-gray-50 border-gray-300 text-gray-900"
                        )}
                        autoFocus
                      />
                      <button
                        type="submit"
                        className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 bg-[#d94600] hover:bg-orange-700 text-white rounded cursor-pointer"
                      >
                        OK
                      </button>
                      <button
                        type="button"
                        onMouseDown={() => {
                          cancelNameEditRef.current = true;
                        }}
                        onClick={() => {
                          setEditingTableName(table.name);
                          setIsEditingTableName(false);
                        }}
                        className={cn("text-xs font-semibold cursor-pointer", isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900")}
                      >
                        Cancelar
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "font-display font-black text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-lg border",
                        isDark ? "bg-orange-500/20 text-orange-200 border-orange-400/30" : "bg-orange-100 text-orange-900 border-orange-300"
                      )}>
                        Para Llevar
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsEditingTableName(true)}
                        className="flex items-center gap-1.5 text-left group cursor-pointer"
                        title="Haz clic para editar el nombre de la comanda"
                      >
                        <h3 className="font-display font-bold text-base sm:text-xl group-hover:text-brand-gold transition-colors">
                          {editingTableName.trim() || table.name}
                        </h3>
                        <span className={cn(
                          "p-1 rounded-lg transition-colors",
                          isDark ? "text-slate-300 group-hover:bg-white/10 group-hover:text-white" : "text-slate-600 group-hover:bg-slate-100 group-hover:text-slate-900"
                        )}>
                          <Edit2 size={14} />
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 flex-wrap min-w-0">
                  <h3 className="font-display font-bold text-base sm:text-xl shrink-0">Mesa: {table.name}</h3>
                  {isEditingComandaName ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        setIsEditingComandaName(false);
                      }}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={comandaCustomerName}
                        onChange={(e) => setComandaCustomerName(e.target.value)}
                        onBlur={() => setIsEditingComandaName(false)}
                        placeholder="Nombre en comanda..."
                        maxLength={60}
                        autoFocus
                        className={cn(
                          "px-2.5 py-1 text-xs sm:text-sm rounded-lg border focus:ring-1 focus:ring-brand-gold focus:outline-none w-40 sm:w-48",
                          isDark
                            ? "bg-zinc-900 border-zinc-700 text-white placeholder:text-slate-400"
                            : "bg-gray-50 border-gray-300 text-gray-900 placeholder:text-slate-500"
                        )}
                      />
                      <button
                        type="submit"
                        className="text-xs font-bold px-2 py-1 bg-brand-gold text-brand-blue-dark rounded cursor-pointer"
                      >
                        OK
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsEditingComandaName(true)}
                      className={cn(
                        "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer",
                        comandaCustomerName.trim()
                          ? isDark
                            ? "bg-brand-gold/15 border-brand-gold/40 text-brand-gold"
                            : "bg-amber-50 border-amber-300 text-amber-950"
                          : isDark
                            ? "bg-white/5 border-white/15 text-slate-300 hover:bg-white/10"
                            : "bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100"
                      )}
                      title="Agregar nombre de referencia a la comanda"
                    >
                      <User size={12} />
                      <span className="max-w-[140px] truncate">
                        {comandaCustomerName.trim() || 'Agregar nombre'}
                      </span>
                      <Edit2 size={11} className="opacity-70" />
                    </button>
                  )}
                </div>
              )}
              <div className="flex items-center gap-2">
                {windowWidth >= 768 && (
                  <button
                    type="button"
                    onClick={handleToggleViewMode}
                    className={cn(
                      "flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer border",
                      isDark 
                        ? "bg-slate-800 border-slate-600 text-slate-100 hover:bg-slate-700" 
                        : "bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200"
                    )}
                    title={viewMode === 'full' ? "Cambiar a Vista Compacta" : "Cambiar a Vista Completa (Desktop)"}
                  >
                    {viewMode === 'full' ? (
                      <>
                        <Smartphone size={14} className={isDark ? "text-orange-400" : "text-[#d94600]"} />
                        <span className="hidden sm:inline">Vista Compacta</span>
                      </>
                    ) : (
                      <>
                        <Monitor size={14} className={isDark ? "text-orange-400" : "text-[#d94600]"} />
                        <span className="hidden sm:inline">Vista Completa</span>
                      </>
                    )}
                  </button>
                )}

                <button 
                  type="button"
                  onClick={onClose} 
                  className={cn(
                    "p-2 -mr-2 rounded-full transition-colors cursor-pointer",
                    isDark ? "text-slate-300 hover:bg-white/10 hover:text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                    isCompact ? "block" : "hidden"
                  )}
                  aria-label="Cerrar modal"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Mobile View Switcher */}
            <div className={cn(
              "border border-gray-200 dark:border-white/10 rounded-xl p-1 mb-3",
              isCompact ? "flex" : "hidden"
            )}>
              <button
                type="button"
                onClick={() => setMobileView('products')}
                className={cn(
                  "flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer",
                  mobileView === 'products'
                    ? "bg-brand-gold text-brand-blue-dark shadow-sm"
                    : "text-slate-600 dark:text-slate-300"
                )}
              >
                Categorías y Productos
              </button>
              <button
                type="button"
                onClick={() => setMobileView('summary')}
                className={cn(
                  "flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer",
                  mobileView === 'summary'
                    ? "bg-brand-gold text-brand-blue-dark shadow-sm"
                    : "text-slate-600 dark:text-slate-300"
                )}
              >
                <span>Ver Comanda</span>
                {items.length > 0 && (
                  <span className="bg-brand-blue-dark text-white rounded-full px-2 py-0.5 text-[11px] font-mono font-bold">
                    {items.reduce((sum, item) => sum + item.quantity, 0)}
                  </span>
                )}
              </button>
            </div>
            
            {/* Search & Filters */}
            <div className="space-y-3">
              <div className="relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600 dark:text-slate-300 pointer-events-none" aria-hidden="true" />
                <input 
                  id="order-modal-search-input"
                  type="text" 
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Buscar en la carta..."
                  className={cn(
                    "w-full pl-10 pr-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/50",
                    isDark ? "bg-black/20 border-white/10" : "bg-gray-50 border-gray-200"
                  )}
                />
              </div>
              
              <div className="relative group">
                {showLeftScroll && (
                  <button
                    onClick={() => scrollCategories('left')}
                    className={cn(
                      "absolute left-0 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full shadow-md backdrop-blur-md hidden sm:flex items-center justify-center -ml-1",
                      isDark ? "bg-black/50 text-white" : "bg-white/80 text-gray-800 border"
                    )}
                  >
                    <ChevronLeft size={16} />
                  </button>
                )}
                <div 
                  ref={categoriesScrollRef}
                  onScroll={checkScroll}
                  onMouseDown={handleMouseDown}
                  onMouseLeave={handleMouseLeave}
                  onMouseUp={handleMouseUp}
                  onMouseMove={handleMouseMove}
                  className="flex gap-2 overflow-x-auto pb-2 w-full flex-nowrap snap-x snap-mandatory scroll-p-2 [&::-webkit-scrollbar]:hidden cursor-grab active:cursor-grabbing"
                  style={{ WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      if (isDraggingRef.current && Math.abs((e.pageX - (categoriesScrollRef.current?.offsetLeft || 0)) - startXRef.current) > 5) return;
                      setSelectedCategory('all');
                    }}
                    className={cn(
                      "relative snap-start shrink-0 px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-colors cursor-pointer",
                      selectedCategory === 'all' 
                        ? "text-on-accent" 
                        : (isDark ? "bg-white/5 text-gray-300 hover:bg-white/10" : "bg-gray-100 text-gray-600 hover:bg-gray-200")
                    )}
                  >
                    {selectedCategory === 'all' && (
                      <motion.span
                        layoutId="order-active-category"
                        aria-hidden="true"
                        transition={{ type: "spring", stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-full bg-brand-gold shadow-sm"
                      />
                    )}
                    <span className="relative z-10">Todo</span>
                  </button>
                  {categories.map(cat => {
                    const isSelected = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={(e) => {
                          if (isDraggingRef.current && Math.abs((e.pageX - (categoriesScrollRef.current?.offsetLeft || 0)) - startXRef.current) > 5) return;
                          setSelectedCategory(cat.id);
                        }}
                        className={cn(
                          "relative snap-start shrink-0 px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-colors cursor-pointer",
                          isSelected 
                            ? "text-on-accent" 
                            : (isDark ? "bg-white/5 text-gray-300 hover:bg-white/10" : "bg-gray-100 text-gray-600 hover:bg-gray-200")
                        )}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="order-active-category"
                            aria-hidden="true"
                            transition={{ type: "spring", stiffness: 460, damping: 34 }}
                            className="absolute inset-0 rounded-full bg-brand-gold shadow-sm"
                          />
                        )}
                        <span className="relative z-10">{cat.name}</span>
                      </button>
                    );
                  })}
                </div>
                {showRightScroll && (
                  <button
                    onClick={() => scrollCategories('right')}
                    className={cn(
                      "absolute right-0 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full shadow-md backdrop-blur-md hidden sm:flex items-center justify-center -mr-1",
                      isDark ? "bg-black/50 text-white" : "bg-white/80 text-gray-800 border"
                    )}
                  >
                    <ChevronRight size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-2 sm:p-4">
            <motion.div
              key={selectedCategory}
              initial={{ opacity: 0, y: 8, scale: 0.992 }}
              animate={{ opacity: 1, y: 0, scale: 1, transitionEnd: { transform: 'none' } }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="grid gap-2 sm:gap-4 grid-cols-[repeat(auto-fill,minmax(140px,1fr))] sm:grid-cols-[repeat(auto-fill,minmax(160px,1fr))]"
            >
              {filteredProducts.map(product => {
                let availableQty = 0;
                if (product.isFixedStock) {
                  availableQty = product.currentStock;
                } else if (product.recipe && product.recipe.length > 0) {
                  availableQty = Math.min(...product.recipe.map(r => {
                    const ing = products.find(p => p.id === r.productId);
                    return ing ? Math.floor(ing.currentStock / r.quantity) : 0;
                  }));
                } else {
                   availableQty = 999;
                }
                const isOutOfStock = availableQty === 0;
                const hasVariants = product.modifierGroups && product.modifierGroups.length > 0;

                return (
                  <button
                    key={product.id}
                    disabled={isOutOfStock}
                    onClick={() => {
                        if (isOutOfStock) {
                           appToast('Producto agotado', 'warning');
                           return;
                        }
                        if (hasVariants) {
                           setSelectedProductToCustomize(product);
                        } else {
                           handleAddProduct(product);
                        }
                    }}
                    className={cn(
                      "text-left p-3 sm:p-4 rounded-xl sm:rounded-2xl border transition-all flex flex-col justify-between min-h-[7.5rem] sm:min-h-[8rem] relative group overflow-hidden select-none",
                      isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200 shadow-sm",
                      isOutOfStock ? "opacity-50 cursor-not-allowed grayscale" : "hover:border-brand-gold/50 cursor-pointer",
                      hasVariants && !isOutOfStock ? "hover:shadow-md hover:shadow-brand-gold/5" : ""
                    )}
                  >
                    {!isOutOfStock && (
                      <div className="absolute inset-0 bg-brand-gold/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl sm:rounded-2xl" />
                    )}
                    
                    {/* Top Row: Name and Options Badge in flex container to NEVER overlap */}
                    <div className="w-full mb-2 flex flex-col gap-1.5 relative z-10">
                      <span className="font-bold text-xs sm:text-sm leading-snug break-words line-clamp-2">
                        {product.name}
                      </span>
                      
                      {hasVariants && !isOutOfStock && (
                        <div className="px-1.5 py-0.5 rounded-md bg-brand-gold/10 text-brand-gold border border-brand-gold/25 flex items-center justify-center gap-1 text-[9px] font-sans font-black uppercase tracking-wider w-fit shrink-0">
                          <Sliders size={8} />
                          <span>Opciones</span>
                        </div>
                      )}
                    </div>

                    {/* Bottom Row: Price and Stock status */}
                    <div className="flex justify-between items-end w-full mt-auto pt-1 relative z-10">
                      <span className="font-mono text-xs sm:text-sm text-brand-gold font-bold shrink-0">
                        ${(product.price || 0).toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                      </span>
                      {isOutOfStock ? (
                        <span className="text-[9px] font-black tracking-wider text-red-500 bg-red-500/10 px-1.5 py-0.5 rounded-md shrink-0">AGOTADO</span>
                      ) : (availableQty <= 5 && availableQty > 0) ? (
                         <span className="text-[9px] font-black tracking-wider text-orange-400 bg-orange-400/10 px-1.5 py-0.5 rounded-md shrink-0">Quedan {availableQty}</span>
                      ) : null}
                    </div>

                    {!isOutOfStock && (
                      <div className="absolute right-2 bottom-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-brand-gold text-brand-blue-dark flex items-center justify-center translate-x-4 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all shadow-md z-20">
                        {hasVariants ? <Sliders size={12} /> : <Plus size={14} />}
                      </div>
                    )}
                  </button>
                );
              })}
              {filteredProducts.length === 0 && (
                <div className="col-span-full py-12 text-center text-gray-500">
                  No hay productos en esta categoría.
                </div>
              )}
            </motion.div>
          </div>
          
          {/* Mobile bottom sticky bar */}
          {items.length > 0 && (
            <div className={cn(
              "p-3 bg-brand-blue-dark dark:bg-[#070b13] text-white border-t border-brand-gold/20 flex items-center justify-between gap-2 shrink-0 animate-in slide-in-from-bottom duration-200",
              isCompact ? "flex" : "hidden"
            )}>
              <div className="text-left min-w-0">
                <span className="text-[11px] uppercase font-bold tracking-wider text-slate-300 block">Total Comanda</span>
                <p className="font-mono text-sm font-bold text-brand-gold truncate">${total.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileView('summary')}
                  className="bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-3 py-2.5 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  Ver ({items.reduce((sum, item) => sum + item.quantity, 0)})
                </button>
                {hasPermission(userProfile, 'action_checkout') && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleCheckout}
                    className="bg-brand-gold text-brand-blue-dark font-black text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md hover:bg-yellow-500 transition-colors cursor-pointer"
                  >
                    <CreditCard size={14} />
                    <span>Cobrar</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Order Summary */}
        <div className={cn(
          "flex flex-col min-h-0 bg-black/5 dark:bg-black/20 shrink-0 transition-all duration-350",
          isCompact
            ? (mobileView === 'summary' ? "w-full flex" : "hidden")
            : "w-full md:w-80 lg:w-96 flex"
        )}>
          <div className="p-2.5 sm:p-3.5 flex flex-col gap-2 border-b border-gray-200 dark:border-white/10 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base">Comanda</h3>
                {items.length > 0 && (
                  <span className="bg-brand-gold/15 text-brand-gold border border-brand-gold/25 rounded-full px-2 py-0.5 text-[10px] font-mono font-bold">
                    {items.reduce((sum, item) => sum + item.quantity, 0)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {windowWidth >= 768 && (
                  <button
                    type="button"
                    onClick={handleToggleViewMode}
                    className={cn(
                      "flex items-center gap-1 py-1 px-2 text-[10px] font-semibold rounded-lg border transition-all cursor-pointer mr-1",
                      isDark 
                        ? "bg-slate-800 border-slate-600 text-slate-100 hover:bg-slate-700" 
                        : "bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200"
                    )}
                    title={viewMode === 'full' ? "Modo Compacto de Celular" : "Modo de Vista Completa (Desktop)"}
                  >
                    {viewMode === 'full' ? <Smartphone size={12} className={isDark ? "text-orange-400" : "text-[#d94600]"} /> : <Monitor size={12} className={isDark ? "text-orange-400" : "text-[#d94600]"} />}
                    <span className="hidden xs:inline ml-1">{viewMode === 'full' ? 'Celular' : 'Completa'}</span>
                  </button>
                )}
                
                <button 
                  type="button"
                  onClick={() => setMobileView('products')} 
                  className={cn(
                    "py-1 px-2.5 text-xs rounded-lg transition-colors font-bold cursor-pointer",
                    isDark ? "bg-white/10 text-slate-100 hover:bg-white/20" : "bg-slate-200 text-slate-800 hover:bg-slate-300",
                    isCompact ? "block" : "hidden"
                  )}
                >
                  + Productos
                </button>
                <button 
                  type="button"
                  onClick={onClose} 
                  className={cn(
                    "p-1.5 rounded-full transition-colors cursor-pointer",
                    isDark ? "text-slate-200 hover:bg-white/10" : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Minimalist Mode Pills (for Mostrador) + Collapsible Metadata Toggle */}
            {table.isTakeaway && (
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => setServiceMode('counter')}
                  className={cn(
                    "py-1 px-2 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 border transition-all cursor-pointer",
                    serviceMode === 'counter'
                      ? "bg-brand-gold text-brand-blue-dark border-brand-gold"
                      : isDark ? "bg-slate-800/80 border-white/10 text-slate-200 hover:bg-slate-700" : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                  )}
                >
                  <Zap size={11} /> Mostrador
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setServiceMode('pickup');
                    if (!scheduledTime) setScheduledTime(addMinsToNow(30));
                  }}
                  className={cn(
                    "py-1 px-2 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 border transition-all cursor-pointer",
                    serviceMode === 'pickup'
                      ? "bg-purple-700 text-white border-purple-500"
                      : isDark ? "bg-slate-800/80 border-white/10 text-slate-200 hover:bg-slate-700" : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                  )}
                >
                  <Package size={11} /> Retiro
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setServiceMode('delivery');
                    if (!scheduledTime) setScheduledTime(addMinsToNow(45));
                    if (!deliveryAddress) setIsOrderMetaExpanded(true);
                  }}
                  className={cn(
                    "py-1 px-2 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 border transition-all cursor-pointer",
                    serviceMode === 'delivery'
                      ? "bg-sky-700 text-white border-sky-500"
                      : isDark ? "bg-slate-800/80 border-white/10 text-slate-200 hover:bg-slate-700" : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                  )}
                >
                  <Truck size={11} /> Delivery
                </button>
              </div>
            )}

            {/* Compact Summary Bar to Toggle Customer / Schedule / Delivery Details */}
            <button
              type="button"
              onClick={() => setIsOrderMetaExpanded(prev => !prev)}
              className={cn(
                "w-full px-2.5 py-1.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer",
                isDark
                  ? "bg-slate-900/70 border-white/10 hover:bg-slate-800/80 text-slate-200"
                  : "bg-slate-100/90 border-slate-200 hover:bg-slate-200/70 text-slate-800"
              )}
            >
              <div className="flex items-center gap-2 min-w-0 flex-1 flex-wrap">
                <span className="flex items-center gap-1 text-[11px] font-semibold truncate">
                  <User size={12} className="text-brand-gold shrink-0" />
                  <span className="truncate">
                    {selectedCustomerId
                      ? (customers?.find(c => c.id === selectedCustomerId)?.name || 'Cliente seleccionado')
                      : 'Cliente / Datos'}
                  </span>
                </span>
                {table.isTakeaway && scheduledTime && (
                  <span className={cn(
                    "inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border shrink-0",
                    isDark ? "bg-brand-gold/15 border-brand-gold/30 text-brand-gold" : "bg-amber-100 border-amber-300 text-amber-900"
                  )}>
                    <Clock size={10} />
                    {scheduledTime}
                  </span>
                )}
                {table.isTakeaway && serviceMode === 'delivery' && deliveryAddress && (
                  <span className={cn(
                    "inline-flex items-center gap-1 text-[10px] truncate max-w-[120px]",
                    isDark ? "text-sky-300" : "text-sky-700"
                  )}>
                    <MapPin size={10} className="shrink-0" />
                    <span className="truncate">{deliveryAddress}</span>
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 text-[10px] font-bold text-brand-gold shrink-0">
                <span>{isOrderMetaExpanded ? 'Ocultar' : 'Editar'}</span>
                {isOrderMetaExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </div>
            </button>

            {/* Expandable Customer & Takeaway Schedule/Address Block */}
            {isOrderMetaExpanded && (
              <div className={cn(
                "rounded-xl p-2.5 border space-y-2.5 animate-in fade-in duration-150",
                isDark ? "bg-slate-900/90 border-white/15" : "bg-slate-100 border-slate-300"
              )}>
                {/* Customer Selection */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className={cn("text-[10px] font-bold uppercase tracking-wider flex items-center gap-1", isDark ? "text-slate-300" : "text-slate-700")}>
                      <User size={11} /> Cliente (Opcional)
                    </label>
                    {!isCreatingCustomer && (
                      <button
                        type="button"
                        onClick={() => setIsCreatingCustomer(true)}
                        className="text-[10px] font-bold text-brand-gold flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <Plus size={11} /> Nuevo Cliente
                      </button>
                    )}
                  </div>

                  {isCreatingCustomer ? (
                    <div className="space-y-1.5 mt-1">
                      <div className="flex justify-between items-center">
                        <span className={cn("font-bold text-[10px]", isDark ? "text-gray-300" : "text-gray-600")}>Crear Nuevo Cliente</span>
                        <button type="button" onClick={() => setIsCreatingCustomer(false)} className={cn("cursor-pointer", isDark ? "text-gray-300 hover:text-white" : "text-gray-500 hover:text-gray-800")}><X size={13}/></button>
                      </div>
                      <input
                        type="text"
                        placeholder="RUT / Documento"
                        value={newCustomer.documentId}
                        onChange={e => setNewCustomer({...newCustomer, documentId: e.target.value})}
                        className={cn("w-full p-1.5 text-xs rounded-lg border", isDark ? "bg-black/20 border-white/10" : "bg-white border-gray-300")}
                      />
                      <input
                        type="text"
                        placeholder="Nombre / Razón Social"
                        value={newCustomer.name}
                        onChange={e => setNewCustomer({...newCustomer, name: e.target.value})}
                        className={cn("w-full p-1.5 text-xs rounded-lg border", isDark ? "bg-black/20 border-white/10" : "bg-white border-gray-300")}
                      />
                      <input
                        type="email"
                        placeholder="Email (Opcional)"
                        value={newCustomer.email}
                        onChange={e => setNewCustomer({...newCustomer, email: e.target.value})}
                        className={cn("w-full p-1.5 text-xs rounded-lg border", isDark ? "bg-black/20 border-white/10" : "bg-white border-gray-300")}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newCustomer.documentId || !newCustomer.name) {
                            appToast('RUT y Nombre son requeridos', 'warning');
                            return;
                          }
                          const c: Customer = {
                            id: 'cust_' + Date.now(),
                            ...newCustomer,
                            creditBalance: 0,
                            createdAt: new Date().toISOString()
                          };
                          if (onAddCustomer) onAddCustomer(c);
                          setSelectedCustomerId(c.id);
                          setIsCreatingCustomer(false);
                          setNewCustomer({ name: '', documentId: '', email: '', phone: '', address: '' });
                        }}
                        className="w-full py-1.5 bg-brand-gold text-brand-blue-dark font-bold rounded-lg text-xs transition-all hover:brightness-110 cursor-pointer"
                      >
                        Guardar Cliente
                      </button>
                    </div>
                  ) : (
                    <select
                      value={selectedCustomerId || ''}
                      onChange={(e) => {
                        const cid = e.target.value;
                        setSelectedCustomerId(cid);
                        if (cid && table.isTakeaway) {
                          const found = customers?.find(c => c.id === cid);
                          if (found) {
                            if (!deliveryAddress && found.address) setDeliveryAddress(found.address);
                            if (!contactPhone && found.phone) setContactPhone(found.phone);
                          }
                        }
                      }}
                      className={cn("w-full p-1.5 text-xs font-bold rounded-lg border focus:outline-none appearance-none cursor-pointer", isDark ? "bg-brand-blue border-white/20 text-white" : "bg-white border-gray-300 text-gray-900")}
                    >
                      <option value="">Ninguno / Consumidor Final</option>
                      {customers?.map(c => <option key={c.id} value={c.id}>{c.name} - {c.documentId}</option>)}
                    </select>
                  )}
                </div>

                {/* Takeaway Schedule & Delivery Fields */}
                {table.isTakeaway && (
                  <div className="space-y-2 pt-2 border-t border-gray-200 dark:border-white/10">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <div className="flex items-center gap-1 text-[10px] font-bold text-brand-gold shrink-0">
                        <Clock size={12} />
                        <span>{serviceMode === 'delivery' ? 'Entrega:' : 'Hora:'}</span>
                      </div>
                      <input
                        type="time"
                        value={scheduledTime}
                        onChange={e => setScheduledTime(e.target.value)}
                        className={cn(
                          "px-2 py-1 rounded-lg border text-xs font-black outline-none",
                          isDark ? "bg-slate-950 border-white/20 text-white" : "bg-white border-slate-300 text-slate-900"
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setScheduledTime(addMinsToNow(30))}
                        className={cn(
                          "px-1.5 py-1 rounded text-[10px] font-bold border cursor-pointer transition-colors",
                          isDark ? "bg-slate-800 border-white/20 text-slate-100 hover:bg-brand-gold hover:text-brand-blue-dark" : "bg-white border-slate-300 text-slate-900 hover:bg-brand-gold hover:text-brand-blue-dark"
                        )}
                      >
                        +30m
                      </button>
                      <button
                        type="button"
                        onClick={() => setScheduledTime(addMinsToNow(45))}
                        className={cn(
                          "px-1.5 py-1 rounded text-[10px] font-bold border cursor-pointer transition-colors",
                          isDark ? "bg-slate-800 border-white/20 text-slate-100 hover:bg-brand-gold hover:text-brand-blue-dark" : "bg-white border-slate-300 text-slate-900 hover:bg-brand-gold hover:text-brand-blue-dark"
                        )}
                      >
                        +45m
                      </button>
                      {scheduledTime && (
                        <button
                          type="button"
                          onClick={() => setScheduledTime('')}
                          className={cn(
                            "text-[10px] font-bold hover:underline ml-auto cursor-pointer",
                            isDark ? "text-red-300 hover:text-red-200" : "text-red-700 hover:text-red-800"
                          )}
                          title="Quitar horario"
                        >
                          Limpiar
                        </button>
                      )}
                    </div>

                    {serviceMode === 'delivery' && (
                      <div className="flex items-center gap-1.5">
                        <MapPin size={12} className={cn("shrink-0", isDark ? "text-sky-400" : "text-sky-700")} />
                        <input
                          type="text"
                          placeholder="Dirección de entrega..."
                          value={deliveryAddress}
                          onChange={e => setDeliveryAddress(e.target.value)}
                          className={cn(
                            "w-full px-2 py-1 rounded-lg border text-xs outline-none",
                            isDark ? "bg-slate-950 border-white/20 text-white placeholder:text-slate-400" : "bg-white border-slate-300 text-slate-900 placeholder:text-slate-500"
                          )}
                        />
                      </div>
                    )}

                    {(serviceMode === 'delivery' || serviceMode === 'pickup') && (
                      <div className="flex items-center gap-1.5">
                        <Phone size={12} className="text-brand-gold shrink-0" />
                        <input
                          type="tel"
                          placeholder="Teléfono de contacto..."
                          value={contactPhone}
                          onChange={e => setContactPhone(e.target.value)}
                          className={cn(
                            "w-full px-2 py-1 rounded-lg border text-xs outline-none",
                            isDark ? "bg-slate-950 border-white/20 text-white placeholder:text-slate-400" : "bg-white border-slate-300 text-slate-900 placeholder:text-slate-500"
                          )}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-4 space-y-2 sm:space-y-3">
            {items.map((item, idx) => (
              <div
                key={`${item.productId}-${idx}`}
                role="button"
                tabIndex={0}
                aria-label={`Ver detalle y comentarios de ${item.name}`}
                onClick={() => {
                  setInspectedItemIdx(idx);
                  setEditingItemNote(item.notes || '');
                }}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setInspectedItemIdx(idx);
                    setEditingItemNote(item.notes || '');
                  }
                }}
                title="Haz clic para ver el producto completo y sus comentarios"
                className={cn(
                  "p-2 sm:p-3 rounded-xl border flex gap-2 sm:gap-3 cursor-pointer transition-all group",
                  isDark
                    ? "bg-white/5 border-white/10 hover:bg-white/10 hover:border-brand-gold/50"
                    : "bg-white border-gray-200 shadow-sm hover:border-brand-gold/70 hover:shadow-md"
                )}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="font-bold truncate text-xs sm:text-sm leading-tight group-hover:text-brand-gold transition-colors">
                      {item.name}
                    </div>
                    <Eye
                      size={13}
                      className={cn(
                        "shrink-0 opacity-45 group-hover:opacity-100 group-hover:text-brand-gold transition-all",
                        isDark ? "text-slate-300" : "text-slate-500"
                      )}
                    />
                  </div>
                  <div className="flex items-center flex-wrap gap-1.5 mt-0.5">
                    <span className="font-mono text-xs sm:text-sm text-brand-gold">
                      ${item.price.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                    </span>
                    {getItemAreas(item).map(areaId => (
                      <span
                        key={areaId}
                        className={cn(
                          "text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border",
                          isDark
                            ? "bg-brand-gold/10 border-brand-gold/30 text-brand-gold"
                            : "bg-amber-50 border-amber-300 text-amber-900"
                        )}
                      >
                        {getAreaDisplayName(areaId)}
                      </span>
                    ))}
                  </div>
                  {item.modifiers && item.modifiers.length > 0 && (
                    <div className={cn("mt-1 text-[10px] sm:text-xs space-y-0.5", isDark ? "text-gray-300" : "text-gray-600")}>
                      {item.modifiers.map((m, i) => (
                        <div key={i}>• {m.optionName} {m.priceModifier ? `(+$${m.priceModifier})` : ''}</div>
                      ))}
                    </div>
                  )}
                  {item.notes && (
                    <div className="mt-1 flex items-center gap-1 text-[10px] sm:text-xs text-brand-gold/90 italic">
                      <MessageSquareText size={11} className="shrink-0" />
                      <span className="line-clamp-1">Nota: {item.notes}</span>
                    </div>
                  )}
                </div>
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 sm:gap-1.5 bg-gray-100 dark:bg-black/30 rounded-lg shrink-0 h-8 sm:h-9 px-1"
                >
                  <button 
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      updateQuantity(idx, -1);
                    }}
                    className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-md hover:bg-white/50 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Minus size={12} />
                  </button>
                  <span className="w-4 sm:w-5 text-center font-bold text-xs sm:text-sm">{item.quantity}</span>
                  <button 
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      updateQuantity(idx, 1);
                    }}
                    className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-md hover:bg-white/50 dark:hover:bg-white/10 text-brand-gold cursor-pointer"
                  >
                    <Plus size={12} />
                  </button>
                </div>
              </div>
            ))}
            {items.length === 0 && (
              <div className={cn("flex flex-col items-center justify-center h-48", isDark ? "text-gray-300" : "text-gray-600")}>
                <Tag size={32} className="mb-2 opacity-60" />
                <p className="text-sm font-medium">No hay productos en la comanda</p>
              </div>
            )}
          </div>

          <div className="p-3 sm:p-3.5 border-t border-gray-200 dark:border-white/10 shrink-0 bg-white dark:bg-[#0f172a]/95 space-y-2">
            {/* Live Print Area Verification Strip */}
            {items.length > 0 && orderAreaBreakdown.areas.length > 0 && (
              <div className={cn(
                "px-2.5 py-1.5 rounded-xl border text-[11px] flex flex-wrap items-center justify-between gap-1.5",
                isDark ? "bg-slate-900/80 border-white/10 text-slate-200" : "bg-slate-50 border-slate-200 text-slate-700"
              )}>
                <div className="flex flex-wrap items-center gap-1 min-w-0">
                  <span className="font-bold opacity-80 shrink-0">Áreas (1 ticket c/u):</span>
                  {orderAreaBreakdown.areas.map(a => (
                    <span
                      key={a.areaId}
                      className={cn(
                        "px-1.5 py-0.5 rounded font-bold border",
                        isDark ? "bg-brand-gold/15 border-brand-gold/40 text-brand-gold" : "bg-amber-100 border-amber-300 text-amber-950"
                      )}
                    >
                      {a.label} ({a.qty})
                    </span>
                  ))}
                </div>
                {orderAreaBreakdown.dualAreaItemCount > 0 && (
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded font-bold text-[10px]",
                      isDark ? "bg-sky-500/20 text-sky-200" : "bg-sky-100 text-sky-900"
                    )}
                    title="Estos productos tienen 2 áreas configuradas (Primaria + Secundaria). Toca el producto para ajustarlo si solo debe salir en un área."
                  >
                    {orderAreaBreakdown.dualAreaItemCount} en 2 áreas
                  </span>
                )}
              </div>
            )}

            {/* Secondary Operational Actions Row */}
            <div className="flex items-center gap-1.5">
              {activeOrder && items.length > 0 && onPrintReceipt && (
                <button 
                  type="button"
                  onClick={() => {
                    const resolvedCustomerName = resolveOrderCustomerName();
                    const order: Order = {
                      id: activeOrder.id,
                      tableId: table.id,
                      waiterId: waiterId,
                      customerId: selectedCustomerId || undefined,
                      ...(resolvedCustomerName ? { customerName: resolvedCustomerName } : {}),
                      items,
                      status: activeOrder.status,
                      createdAt: activeOrder.createdAt,
                      updatedAt: new Date().toISOString(),
                      orderNumber: activeOrder.orderNumber,
                      ...(table.isTakeaway ? {
                        serviceMode,
                        scheduledTime: scheduledTime || undefined,
                        deliveryAddress: serviceMode === 'delivery' && deliveryAddress.trim() ? deliveryAddress.trim() : undefined,
                        contactPhone: contactPhone.trim() ? contactPhone.trim() : undefined,
                      } : {})
                    };
                    onPrintReceipt(order);
                  }}
                  className={cn(
                    "py-2 px-2.5 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-colors text-xs cursor-pointer shrink-0",
                    isDark
                      ? "border-amber-400/40 text-amber-200 bg-amber-500/15 hover:bg-amber-500/25"
                      : "border-amber-400 text-amber-950 bg-amber-50 hover:bg-amber-100"
                  )}
                  title="Imprimir Precuenta"
                >
                  <Printer size={14} className="shrink-0" />
                  <span>Precuenta</span>
                </button>
              )}

              <button 
                type="button"
                disabled={items.length === 0 || isSaving}
                onClick={() => handleSave('pending')}
                className={cn(
                  "flex-1 py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 text-xs cursor-pointer min-w-0",
                  isDark
                    ? "bg-slate-800 border-white/20 text-white hover:bg-slate-700"
                    : "bg-slate-100 border-slate-300 text-slate-900 hover:bg-slate-200"
                )}
              >
                <Send size={14} className="shrink-0" />
                <span className="truncate">{isSaving ? 'Enviando...' : 'Enviar a Cocina'}</span>
              </button>

              {onAssignToAgreement && (
                <button
                  type="button"
                  disabled={items.length === 0 || isSaving}
                  onClick={() => {
                    const first = activeAgreements[0];
                    setAgSelectedId(first?.id || '');
                    setAgEmployeeName('');
                    setAgNotes('');
                    setAgVoucherCount(1);
                    setAgExcessToCompany(first?.voucherExcessPolicy === 'company_absorbs');
                    setAgExcessPayMethod(paymentMethodsList[0] || 'Efectivo');
                    setShowAgreementModal(true);
                  }}
                  className={cn(
                    "py-2 px-2.5 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 text-xs cursor-pointer shrink-0",
                    isDark
                      ? "border-sky-400/35 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25"
                      : "border-sky-300 bg-sky-50 text-sky-900 hover:bg-sky-100"
                  )}
                  title="Cargar comanda a cuenta de Empresa en Convenio"
                >
                  <Briefcase size={14} className="shrink-0" />
                  <span>Convenio</span>
                </button>
              )}
            </div>

            {/* Primary Full-Width Checkout CTA */}
            {hasPermission(userProfile, 'action_checkout') ? (
              <button 
                type="button"
                disabled={items.length === 0 || isSaving}
                onClick={handleCheckout}
                className="w-full py-3 px-4 rounded-xl bg-brand-gold text-brand-blue-dark font-black flex items-center justify-between gap-2 hover:bg-yellow-500 active:scale-[0.99] transition-all disabled:opacity-50 text-sm shadow-lg shadow-brand-gold/20 cursor-pointer"
                title="Presiona F9 para Cobrar directamente"
              >
                <span className="flex items-center gap-2">
                  <CreditCard size={17} className="shrink-0" />
                  <span>{table.isTakeaway ? 'Cobrar Cuenta' : 'Cobrar Mesa'}</span>
                  <kbd className="hidden sm:inline-block px-1.5 py-0.5 bg-black/15 rounded text-[10px] font-mono">F9</kbd>
                </span>
                <span className="font-mono text-base tracking-tight">
                  ${total.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                </span>
              </button>
            ) : (
              <div className="flex justify-between items-center pt-1 font-bold text-sm">
                <span>Total</span>
                <span className="font-mono text-brand-gold text-base">
                  ${total.toLocaleString('es-CL', { minimumFractionDigits: (window as any).appCurrencyDecimals ?? 0, maximumFractionDigits: (window as any).appCurrencyDecimals ?? 0 })}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {showAgreementModal && onAssignToAgreement && (() => {
        const chosenAgreement = activeAgreements.find(a => a.id === agSelectedId);
        const isVoucher = chosenAgreement?.agreementType === 'voucher';
        const vVal = chosenAgreement?.voucherValue || 0;
        const covered = isVoucher ? Math.min(total, vVal * Math.max(0, agVoucherCount)) : total;
        const excess = isVoucher ? Math.max(0, total - vVal * Math.max(0, agVoucherCount)) : 0;
        const customerPaysNow = isVoucher && !agExcessToCompany ? excess : 0;
        const netToCompany = isVoucher ? (agExcessToCompany ? total : covered) : total;

        return (
          <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="order-agreement-modal-title"
              className={cn(
                "w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden",
                isDark ? "bg-slate-900 border-white/15 text-white" : "bg-white border-slate-200 text-slate-900"
              )}
            >
              <div className={cn("p-4 border-b flex items-center justify-between", isDark ? "border-white/10" : "border-slate-200")}>
                <div id="order-agreement-modal-title" className="flex items-center gap-2 font-bold">
                  <Briefcase size={18} className="text-brand-gold" aria-hidden="true" />
                  <span>Enviar Comanda a Convenio</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAgreementModal(false)}
                  aria-label="Cerrar envío a convenio"
                  className={cn("min-h-[44px] min-w-[44px] flex items-center justify-center p-1 rounded-lg cursor-pointer", isDark ? "hover:bg-white/10" : "hover:bg-slate-100")}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 space-y-3.5 text-sm">
                {activeAgreements.length === 0 ? (
                  <p className={cn("text-xs py-4 text-center", isDark ? "text-slate-300" : "text-slate-600")}>
                    No hay empresas activas configuradas en el módulo de Empresas en Convenio.
                  </p>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Empresa en Convenio *</label>
                      <select
                        value={agSelectedId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setAgSelectedId(id);
                          const found = activeAgreements.find(a => a.id === id);
                          setAgExcessToCompany(found?.voucherExcessPolicy === 'company_absorbs');
                        }}
                        className={cn(
                          "w-full px-3 py-2 rounded-xl border text-sm font-bold focus:outline-none",
                          isDark ? "bg-slate-950 border-white/15 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                        )}
                      >
                        <option value="">-- Seleccionar Empresa --</option>
                        {activeAgreements.map(a => (
                          <option key={a.id} value={a.id}>
                            {a.name} ({a.agreementType === 'voucher' ? `Vales $${(a.voucherValue || 0).toLocaleString('es-CL')}` : 'Cuenta Corriente'})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">Colaborador / Comensal (opcional)</label>
                      <input
                        type="text"
                        value={agEmployeeName}
                        onChange={e => setAgEmployeeName(e.target.value)}
                        placeholder="Ej. María López"
                        className={cn(
                          "w-full px-3 py-2 rounded-xl border text-sm focus:outline-none",
                          isDark ? "bg-slate-950 border-white/15 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                        )}
                      />
                    </div>

                    {chosenAgreement && isVoucher && (
                      <div className={cn("p-3 rounded-xl border space-y-2.5", isDark ? "bg-amber-500/10 border-amber-500/25" : "bg-amber-50 border-amber-200")}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">Vales entregados (${vVal.toLocaleString('es-CL')} c/u)</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            value={agVoucherCount}
                            onChange={e => setAgVoucherCount(Math.max(0, Number(e.target.value) || 0))}
                            className={cn(
                              "w-20 px-2 py-1 rounded-lg border text-center font-mono font-bold text-sm",
                              isDark ? "bg-slate-900 border-white/15 text-white" : "bg-white border-slate-300 text-slate-900"
                            )}
                          />
                        </div>
                        <div className="text-xs font-mono tabular-nums space-y-1">
                          <div className="flex justify-between">
                            <span>Total comanda:</span>
                            <strong>${total.toLocaleString('es-CL')}</strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Cubierto por vales:</span>
                            <strong>${covered.toLocaleString('es-CL')}</strong>
                          </div>
                          {excess > 0 && (
                            <div className="flex justify-between text-amber-700 dark:text-amber-300 font-bold">
                              <span>Diferencia excedente:</span>
                              <span>${excess.toLocaleString('es-CL')}</span>
                            </div>
                          )}
                        </div>

                        {excess > 0 && (
                          <div className="space-y-2 pt-1 border-t border-amber-500/20">
                            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={agExcessToCompany}
                                onChange={e => setAgExcessToCompany(e.target.checked)}
                                className="rounded accent-brand-gold"
                              />
                              Cargar diferencia también a la empresa
                            </label>
                            {!agExcessToCompany && (
                              <div>
                                <label className="block text-[11px] font-bold mb-1">Método de pago diferencia (${excess.toLocaleString('es-CL')})</label>
                                <select
                                  value={agExcessPayMethod}
                                  onChange={e => setAgExcessPayMethod(e.target.value)}
                                  className={cn(
                                    "w-full px-2.5 py-1.5 rounded-lg border text-xs font-bold",
                                    isDark ? "bg-slate-900 border-white/15 text-white" : "bg-white border-slate-300 text-slate-900"
                                  )}
                                >
                                  {paymentMethodsList.map(pm => (
                                    <option key={pm} value={pm}>{pm}</option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {chosenAgreement && !isVoucher && (
                      <div className={cn("p-3 rounded-xl border flex justify-between items-center font-mono tabular-nums text-xs", isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-50 border-slate-200")}>
                        <span>Total a cargar a Cuenta Corriente:</span>
                        <strong className="text-base text-brand-gold">${total.toLocaleString('es-CL')}</strong>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold mb-1">Nota / Referencia (opcional)</label>
                      <input
                        type="text"
                        value={agNotes}
                        onChange={e => setAgNotes(e.target.value)}
                        placeholder="Ej. Almuerzo turno tarde"
                        className={cn(
                          "w-full px-3 py-2 rounded-xl border text-sm focus:outline-none",
                          isDark ? "bg-slate-950 border-white/15 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                        )}
                      />
                    </div>
                  </>
                )}
              </div>

              <div className={cn("p-4 border-t flex justify-end gap-2", isDark ? "border-white/10" : "border-slate-200")}>
                <button
                  type="button"
                  onClick={() => setShowAgreementModal(false)}
                  className={cn("px-4 py-2 rounded-xl text-xs font-bold", isDark ? "text-slate-300 hover:bg-white/10" : "text-slate-600 hover:bg-slate-100")}
                >
                  Cancelar
                </button>
                {activeAgreements.length > 0 && (
                  <button
                    type="button"
                    disabled={!agSelectedId || isSaving}
                    onClick={async () => {
                      if (!agSelectedId || isSaving) return;
                      setIsSaving(true);
                      let orderNum = activeOrder?.orderNumber;
                      if (!orderNum) {
                        const existingNumbers = orders ? orders.map(o => o.orderNumber || 0).filter(n => n > 0) : [];
                        orderNum = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 1;
                      }
                      const order: Order = {
                        id: activeOrder ? activeOrder.id : `ord_${Date.now()}`,
                        tableId: table.id,
                        waiterId,
                        customerId: selectedCustomerId || undefined,
                        items,
                        status: 'paid',
                        createdAt: activeOrder ? activeOrder.createdAt : new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                        orderNumber: orderNum,
                        ...(table.isTakeaway ? {
                          serviceMode,
                          scheduledTime: scheduledTime || undefined,
                          deliveryAddress: serviceMode === 'delivery' && deliveryAddress.trim() ? deliveryAddress.trim() : undefined,
                          contactPhone: contactPhone.trim() ? contactPhone.trim() : undefined,
                        } : {})
                      };
                      try {
                        await onAssignToAgreement(order, {
                          agreementId: agSelectedId,
                          employeeName: agEmployeeName.trim() || undefined,
                          voucherCount: isVoucher ? agVoucherCount : undefined,
                          excessPaymentMethod: customerPaysNow > 0 ? agExcessPayMethod : undefined,
                          chargeExcessToCompany: isVoucher ? agExcessToCompany : true,
                          notes: agNotes.trim() || undefined
                        });
                        setShowAgreementModal(false);
                      } finally {
                        setIsSaving(false);
                      }
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-gold text-brand-blue-dark hover:brightness-105 disabled:opacity-40 cursor-pointer"
                  >
                    Confirmar (${netToCompany.toLocaleString('es-CL')} Convenio{customerPaysNow > 0 ? ` + $${customerPaysNow.toLocaleString('es-CL')} ${agExcessPayMethod}` : ''})
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
      
      {inspectedItemIdx !== null && items[inspectedItemIdx] && (() => {
        const inspectedItem = items[inspectedItemIdx];
        const matchedProduct = products.find(p => p.id === inspectedItem.productId);
        const matchedCategory = matchedProduct ? categories.find(c => c.id === matchedProduct.categoryId) : undefined;
        const decimals = (window as any).appCurrencyDecimals ?? 0;
        const lineSubtotal = inspectedItem.price * inspectedItem.quantity;
        const noteChanged = (inspectedItem.notes || '') !== editingItemNote.trim();

        return (
          <div
            className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
            onClick={() => setInspectedItemIdx(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Detalle de ${inspectedItem.name}`}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                "w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]",
                isDark ? "bg-slate-900 border-white/15 text-white" : "bg-white border-slate-200 text-slate-900"
              )}
            >
              {/* Header */}
              <div className={cn("p-4 sm:p-5 border-b flex items-start gap-3.5", isDark ? "border-white/10 bg-slate-950/50" : "border-slate-200 bg-slate-50")}>
                {matchedProduct?.imageUrl ? (
                  <img
                    src={matchedProduct.imageUrl}
                    alt={inspectedItem.name}
                    className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-brand-gold/15 border border-brand-gold/30 flex items-center justify-center text-brand-gold shrink-0">
                    <Tag size={24} />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    {matchedCategory && (
                      <span className={cn(
                        "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border",
                        isDark ? "bg-white/10 border-white/15 text-slate-200" : "bg-white border-slate-300 text-slate-700"
                      )}>
                        {matchedCategory.name}
                      </span>
                    )}
                    {getItemAreas(inspectedItem).map(areaId => (
                      <span key={areaId} className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-brand-gold/15 text-brand-gold border border-brand-gold/30">
                        {getAreaDisplayName(areaId)}
                      </span>
                    ))}
                  </div>
                  <h4 className="text-lg sm:text-xl font-display font-bold leading-snug break-words">
                    {inspectedItem.name}
                  </h4>
                  {matchedProduct?.description && (
                    <p className={cn("text-xs mt-1 leading-relaxed break-words", isDark ? "text-slate-300" : "text-slate-600")}>
                      {matchedProduct.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedItemIdx(null)}
                  className={cn("p-1.5 rounded-lg shrink-0 cursor-pointer", isDark ? "hover:bg-white/10 text-slate-300" : "hover:bg-slate-200 text-slate-600")}
                  title="Cerrar"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
                {/* Quantity & Pricing Breakdown */}
                <div className={cn(
                  "grid grid-cols-3 gap-2 p-3 rounded-xl border",
                  isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-50 border-slate-200"
                )}>
                  <div>
                    <span className={cn("text-[10px] font-bold uppercase block", isDark ? "text-slate-400" : "text-slate-500")}>Cantidad</span>
                    <span className="text-base font-black font-mono">{inspectedItem.quantity}x</span>
                  </div>
                  <div>
                    <span className={cn("text-[10px] font-bold uppercase block", isDark ? "text-slate-400" : "text-slate-500")}>Precio Unit.</span>
                    <span className="text-base font-bold font-mono">${inspectedItem.price.toLocaleString('es-CL', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</span>
                  </div>
                  <div className="text-right">
                    <span className={cn("text-[10px] font-bold uppercase block", isDark ? "text-slate-400" : "text-slate-500")}>Subtotal</span>
                    <span className="text-base font-black font-mono text-brand-gold">${lineSubtotal.toLocaleString('es-CL', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</span>
                  </div>
                </div>

                {/* Modifiers / Agregados */}
                {inspectedItem.modifiers && inspectedItem.modifiers.length > 0 && (
                  <div className="space-y-2">
                    <h5 className={cn("text-xs font-bold uppercase tracking-wider flex items-center gap-1.5", isDark ? "text-slate-300" : "text-slate-700")}>
                      <Sliders size={13} className="text-brand-gold" />
                      Modificadores / Agregados ({inspectedItem.modifiers.length})
                    </h5>
                    <div className={cn("rounded-xl border divide-y", isDark ? "bg-slate-950/40 border-white/10 divide-white/10" : "bg-white border-slate-200 divide-slate-100")}>
                      {inspectedItem.modifiers.map((mod, mIdx) => (
                        <div key={mIdx} className="px-3 py-2 flex items-center justify-between gap-2 text-xs sm:text-sm">
                          <div className="min-w-0">
                            {mod.groupName && (
                              <span className={cn("text-[10px] uppercase font-bold block", isDark ? "text-slate-400" : "text-slate-500")}>
                                {mod.groupName}
                              </span>
                            )}
                            <span className="font-semibold break-words">{mod.optionName}</span>
                          </div>
                          {mod.priceModifier ? (
                            <span className="font-mono font-bold text-brand-gold shrink-0">
                              {mod.priceModifier > 0 ? '+' : ''}${mod.priceModifier.toLocaleString('es-CL', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
                            </span>
                          ) : (
                            <span className={cn("text-[11px] shrink-0", isDark ? "text-slate-400" : "text-slate-500")}>Incluido</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Kitchen Section Assignment for this Item */}
                <div className={cn("p-3 rounded-xl border space-y-2", isDark ? "bg-slate-950/40 border-white/10" : "bg-slate-50 border-slate-200")}>
                  <label className={cn("text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5", isDark ? "text-slate-300" : "text-slate-700")}>
                    <Printer size={12} className="text-brand-gold" />
                    Sección de Cocina para este Producto
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <span className={cn("text-[10px] font-semibold block mb-1", isDark ? "text-slate-400" : "text-slate-500")}>Sección Principal</span>
                      <select
                        value={getItemAreas(inspectedItem)[0] || 'general'}
                        onChange={(e) => {
                          const newArea = e.target.value;
                          setItems(prev => prev.map((it, i) => i === inspectedItemIdx ? { ...it, routingArea: newArea } : it));
                        }}
                        className={cn(
                          "w-full px-2.5 py-1.5 rounded-lg border text-xs font-bold focus:outline-none focus:ring-1 focus:ring-brand-gold",
                          isDark ? "bg-slate-900 border-white/15 text-white" : "bg-white border-slate-300 text-slate-900"
                        )}
                      >
                        {availableKitchenAreas.map(ka => (
                          <option key={ka.id} value={ka.id}>{ka.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className={cn("text-[10px] font-semibold block mb-1", isDark ? "text-slate-400" : "text-slate-500")}>2ª Sección (Opcional)</span>
                      <select
                        value={getItemAreas(inspectedItem)[1] || ''}
                        onChange={(e) => {
                          const newArea2 = e.target.value || '';
                          setItems(prev => prev.map((it, i) => {
                            if (i !== inspectedItemIdx) return it;
                            return { ...it, routingArea2: newArea2 };
                          }));
                        }}
                        className={cn(
                          "w-full px-2.5 py-1.5 rounded-lg border text-xs font-bold focus:outline-none focus:ring-1 focus:ring-brand-gold",
                          isDark ? "bg-slate-900 border-white/15 text-white" : "bg-white border-slate-300 text-slate-900"
                        )}
                      >
                        <option value="">Ninguna</option>
                        {availableKitchenAreas.map(ka => (
                          <option key={ka.id} value={ka.id}>{ka.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Full Comments / Notes */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h5 className={cn("text-xs font-bold uppercase tracking-wider flex items-center gap-1.5", isDark ? "text-slate-300" : "text-slate-700")}>
                      <MessageSquareText size={13} className="text-brand-gold" />
                      Comentarios / Notas del Producto
                    </h5>
                    {inspectedItem.notes && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-gold/15 text-brand-gold border border-brand-gold/30">
                        Con comentario
                      </span>
                    )}
                  </div>

                  {inspectedItem.notes ? (
                    <div className={cn(
                      "p-3.5 rounded-xl border text-sm leading-relaxed whitespace-pre-wrap break-words font-medium",
                      isDark ? "bg-brand-gold/10 border-brand-gold/30 text-amber-100" : "bg-amber-50 border-amber-300 text-amber-950"
                    )}>
                      {inspectedItem.notes}
                    </div>
                  ) : (
                    <div className={cn(
                      "p-3 rounded-xl border border-dashed text-xs italic",
                      isDark ? "border-white/15 text-slate-400 bg-white/[0.02]" : "border-slate-300 text-slate-500 bg-slate-50"
                    )}>
                      Sin comentarios añadidos para este producto.
                    </div>
                  )}

                  <div className="pt-1">
                    <label className={cn("text-[11px] font-semibold block mb-1", isDark ? "text-slate-300" : "text-slate-600")}>
                      Editar o agregar comentario
                    </label>
                    <textarea
                      rows={3}
                      value={editingItemNote}
                      onChange={(e) => setEditingItemNote(e.target.value)}
                      placeholder="Ej: Sin cebolla, salsa aparte, entrega en puerta..."
                      className={cn(
                        "w-full px-3 py-2 rounded-xl border text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold resize-y",
                        isDark ? "bg-slate-950 border-white/15 text-white placeholder:text-slate-500" : "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400"
                      )}
                    />
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className={cn("p-4 border-t flex items-center justify-between gap-2", isDark ? "border-white/10 bg-slate-950/40" : "border-slate-200 bg-slate-50")}>
                <div className="flex items-center gap-1.5 bg-gray-200/80 dark:bg-black/40 rounded-xl px-1.5 py-1">
                  <button
                    type="button"
                    onClick={() => {
                      const currentQty = inspectedItem.quantity;
                      updateQuantity(inspectedItemIdx, -1);
                      if (currentQty <= 1) setInspectedItemIdx(null);
                    }}
                    className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/60 dark:hover:bg-white/10 cursor-pointer"
                    title="Disminuir cantidad"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-6 text-center font-bold text-sm font-mono">{inspectedItem.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(inspectedItemIdx, 1)}
                    className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/60 dark:hover:bg-white/10 text-brand-gold cursor-pointer"
                    title="Aumentar cantidad"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectedItemIdx(null)}
                    className={cn(
                      "px-4 py-2 rounded-xl text-xs font-bold cursor-pointer",
                      isDark ? "text-slate-200 hover:bg-white/10" : "text-slate-700 hover:bg-slate-200"
                    )}
                  >
                    Cerrar
                  </button>
                  {noteChanged && (
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = editingItemNote.trim();
                        setItems(prev =>
                          prev.map((it, i) => (i === inspectedItemIdx ? { ...it, notes: trimmed } : it))
                        );
                        setInspectedItemIdx(null);
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-gold text-brand-blue-dark hover:brightness-105 flex items-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <Check size={14} />
                      Guardar comentario
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {selectedProductToCustomize && (
        <CustomizeItemModal
          product={selectedProductToCustomize}
          isDark={isDark}
          onClose={() => setSelectedProductToCustomize(null)}
          onAdd={confirmAddItem}
        />
      )}
    </div>
  );
}
