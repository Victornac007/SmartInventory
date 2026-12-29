export type UserRole = 
  | 'superadmin' // System-wide admin (can manage tenants)
  | 'admin'      // Business admin (owner, manager)
  | 'cashier'    // Can use POS, see sales
  | 'warehouse'  // Can see inventory, add stock
  | 'kitchen'    // Can see orders (future), inventory
  | 'waiter'     // Can make orders (future)
  | 'delivery'   // Delivery driver: sees Mostrador (Delivery & Pickup), creates & delivers orders
  | 'editor'     // Legacy - transition to specific roles
  | 'viewer';    // Legacy - transition to specific roles

export type Permission = 
  | 'module_dashboard'
  | 'module_inventory'
  | 'module_pos'
  | 'module_finances'
  | 'module_tables'
  | 'module_mostrador'
  | 'module_users'
  | 'action_order_delete' // Allows deleting products from an active table/order
  | 'action_table_close'  // Allows closing a table
  | 'action_checkout';    // Allows paying/checkout

export const DEFAULT_ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  superadmin: ['module_dashboard', 'module_inventory', 'module_pos', 'module_finances', 'module_tables', 'module_mostrador', 'module_users', 'action_order_delete', 'action_table_close', 'action_checkout'],
  admin: ['module_dashboard', 'module_inventory', 'module_pos', 'module_finances', 'module_tables', 'module_mostrador', 'module_users', 'action_order_delete', 'action_table_close', 'action_checkout'],
  cashier: ['module_pos', 'module_tables', 'module_mostrador', 'action_checkout', 'action_table_close'],
  warehouse: ['module_inventory'],
  kitchen: ['module_tables'],
  waiter: ['module_tables', 'module_mostrador', 'module_pos', 'action_checkout', 'action_order_delete'],
  delivery: ['module_mostrador'],
  editor: ['module_dashboard', 'module_inventory', 'module_pos', 'module_finances', 'module_tables', 'module_mostrador'],
  viewer: ['module_dashboard']
};

export type BusinessType = 'generic' | 'pharmacy' | 'restaurant';

export interface SubscriptionPlan {
  id: string; // Document ID
  name: string; // e.g., Starter / Básico
  price: number;
  maxUsers: number;
  maxProducts: number;
  hasTablesMode: boolean;
  hasKDS: boolean;
  hasInventoryControl: boolean;
  hasCashControl?: boolean;
  hasOpexAndCashflow?: boolean;
  hasProAnalytics?: boolean;
  hasElectronicBilling?: boolean;
  isPopular?: boolean;
  description?: string;
  features?: string[];
  missingFeatures?: string[];
  targetAudience?: string;
  possibilities?: string[];
  limitations?: string[];
}

export interface Tenant {
  id: string; // Document ID matches tenant ID
  ownerId?: string; // UID of the user who created the tenant
  ownerEmail?: string; // Email of the assigned business owner
  name: string; // Business Name
  type?: BusinessType; // Business type format
  createdAt: string;
  status?: 'active' | 'suspended' | 'overdue';
  planId?: string; // Reference to SubscriptionPlan
  paymentDueDate?: string;
  kdsWarningMinutes?: number;
  allowJoinByCode?: boolean; // When false, only invited emails can join this tenant
}

export interface Invitation {
  id: string; // Document ID (email or generated)
  email: string;
  role: UserRole;
  roles?: UserRole[];
  tenantId?: string; // If invited to an existing tenant
  isOwner?: boolean; // Marks this invitation as the assigned business owner
  createdAt: string;
}

export interface UserProfile {
  id: string; // The same as user.uid
  email: string;
  role: UserRole;
  roles?: UserRole[];
  tenantId?: string; // Optional for superadmins or newly created users
  lastLogin: string;
  displayName: string;
  photoURL: string;
  dashboardLayout?: string[];
  theme?: Theme;
  navigationStyle?: 'fixed' | 'collapsible' | 'top';
  customPermissions?: Permission[]; // Overrides role default permissions if present
}

export type ProductType = string;

export interface Category {
  id: string;
  name: string;
  sortOrder?: number;
}

export interface Supplier {
  id: string;
  name: string;
  contactName: string;
  phone: string; // International format
}

export interface CostHistoryEntry {
  date: string;
  previousCost: number;
  newCost: number;
  previousPrice?: number;
  newPrice?: number;
}

export interface RecipeItem {
  productId: string;
  quantity: number;
}

export interface MenuItemOption {
  name: string;
  priceModifier?: number;
}

export interface MenuItemModifierGroup {
  id: string;
  name: string;
  isRequired: boolean;
  allowMultiple: boolean;
  options: MenuItemOption[];
}

export interface OrderItemModifier {
  groupName: string;
  optionName: string;
  priceModifier: number;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  type: ProductType;
  unit: string;
  minStock: number;
  currentStock: number;
  supplierId: string;
  barcode?: string;
  cost?: number;
  price?: number;
  costHistory?: CostHistoryEntry[];
  requiresPrescription?: boolean; // For Pharmacy
  activeIngredient?: string; // For Pharmacy
  laboratory?: string; // For Pharmacy
  presentation?: string; // For Pharmacy
  routingArea?: string;
  routingArea2?: string;
  
  // Custom properties for Restaurant Menu/Carta vs Inventory
  isMenuItem?: boolean;
  imageUrl?: string;
  description?: string;
  isIngredient?: boolean;
  recipe?: RecipeItem[];
  isFixedStock?: boolean;
  modifierGroups?: MenuItemModifierGroup[];
  saleByWeight?: boolean; // Price is per kg; allows selling by kg or grams
}

export type TableStatus = 'available' | 'occupied';
export type TakeawayServiceMode = 'counter' | 'pickup' | 'delivery';

export interface Table {
  id: string;
  name: string;
  x?: number;
  y?: number;
  isTakeaway?: boolean;
  areaId?: string;
  serviceMode?: TakeawayServiceMode;
  scheduledTime?: string;
  deliveryAddress?: string;
  contactPhone?: string;
}

export type OrderStatus = 'pending' | 'preparing' | 'delivered' | 'paid';
export type DeliveryDispatchStatus = 'pending_dispatch' | 'on_the_way' | 'delivered';

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
  notes?: string;
  routingArea?: string;
  routingArea2?: string;
  modifiers?: OrderItemModifier[];
  printedQty?: number;
}

export interface Order {
  id: string;
  tableId: string;
  waiterId: string;
  customerId?: string; // Newly added
  customerName?: string;
  items: OrderItem[];
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  orderNumber?: number;
  serviceMode?: TakeawayServiceMode;
  scheduledTime?: string;
  deliveryAddress?: string;
  contactPhone?: string;
  deliveryStatus?: DeliveryDispatchStatus;
  deliveryDriverId?: string;
  deliveryDriverName?: string;
  dispatchedAt?: string;
  deliveredAt?: string;
  reportedPaymentMethod?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  notes?: string;
  modifiers?: OrderItemModifier[];
  lineKey?: string;
  printedQty?: number;
  routingArea?: string;
  routingArea2?: string;
}

export type Theme = 'dark' | 'light';

export type MovementType = 'In' | 'Out' | 'Adjustment';

export interface SaleItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
}

export interface Customer {
  id: string;
  name: string;
  documentId: string;
  email?: string;
  phone?: string;
  address?: string;
  creditBalance: number; // Positive = has credit, Negative = owes money
  creditLimit?: number; // Maximum negative balance allowed
  loyaltyProgress?: Record<string, number>;
  createdAt: string;
}

export interface CustomerData {
  taxId: string;
  name: string;
  address?: string;
  activity?: string;
  email?: string;
}

export type AgreementType = 'current_account' | 'voucher';
export type VoucherExcessPolicy = 'customer_pays' | 'company_absorbs';

export interface PaymentSplit {
  method: string;
  amount: number;
  referenceCode?: string;
  customerId?: string; // For Credit payment
  companyAgreementId?: string;
  voucherCount?: number;
  voucherValue?: number;
  excessPolicy?: VoucherExcessPolicy;
}

export interface CompanyAgreement {
  id: string;
  name: string;
  agreementType?: AgreementType;
  voucherValue?: number;
  voucherExcessPolicy?: VoucherExcessPolicy;
  billingCycle?: 'daily' | 'weekly' | 'monthly';
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  notes?: string;
  customMessageHeader?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AgreementTransactionItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
}

export interface AgreementTransaction {
  id: string;
  agreementId: string;
  date: string;
  type: 'charge' | 'payment';
  source?: 'table' | 'mostrador' | 'pos' | 'manual';
  orderId?: string;
  saleId?: string;
  ticketNumber?: number;
  tableName?: string;
  employeeName?: string;
  notes?: string;
  items?: AgreementTransactionItem[];
  grossAmount: number;
  voucherCount?: number;
  voucherValue?: number;
  voucherCoveredAmount?: number;
  excessPaidByCustomer?: number;
  netAgreementAmount: number;
  paymentMethod?: string;
  recordedInFinances?: boolean;
  createdBy?: string;
  createdByName?: string;
}

export interface Sale {
  id: string;
  date: string;
  items: SaleItem[];
  netAmount: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: string;
  payments?: PaymentSplit[];
  ticketNumber: number;
  userId?: string;
  userName?: string;
  documentType?: 'boleta' | 'factura' | 'exenta';
  customerData?: CustomerData;
  tipAmount?: number;
  companyAgreementId?: string;
}

export interface PrinterConfig {
  id: string;
  name: string;
  type: 'receipt' | 'kitchen';
  areas: string[]; // e.g. ['kitchen', 'bar']
  paperSize: '58mm' | '80mm';
}

export interface PrintSettings {
  paperSize: '58mm' | '80mm';
  networkKeepAlive?: boolean;
  // Comanda layout
  kitchenHeaderText: string;
  kitchenFooterText: string;
  kitchenFontSize: 'sm' | 'base' | 'lg' | 'xl';
  kitchenFontScale?: 1 | 2 | 3 | 4 | 5 | 6;
  kitchenBlocks: string[];
  
  // Receipt layout
  receiptHeaderText: string;
  receiptFooterText: string;
  receiptShowSuggestedTip: boolean;
  receiptShowTaxDetails: boolean;
  receiptBlocks: string[];
  receiptMarginTop?: number;
  receiptMarginBottom?: number;
  receiptMarginLeft?: number;
  receiptMarginRight?: number;
  receiptPreset?: 'standard' | 'compact' | 'ultra_eco' | 'detailed' | 'minimal' | 'custom';
  receiptDensity?: 'ultra' | 'compact' | 'normal' | 'spacious';
  receiptFontSize?: 'xs' | 'sm' | 'base';
  receiptItemLayout?: 'single_line' | 'two_line' | 'detailed';
  receiptHeaderLayout?: 'centered' | 'compact_inline';
  receiptHiddenBlocks?: string[];
  receiptShowLogo?: boolean;
  receiptLogoSize?: 'sm' | 'md' | 'lg';
  receiptShowLegalDetails?: boolean;
  receiptShowPaymentMethod?: boolean;
  receiptShowTaxInline?: boolean;
  receiptShowTipInline?: boolean;
  receiptShowItemModifiers?: boolean;
  receiptShowItemNotes?: boolean;
  receiptFeedLines?: number;
  
  // Configuración de Caja
  cashierPrinterName?: string;
  cashierPaperSize?: '58mm' | '80mm';
  cashierOpenDrawer?: boolean;
  
  // Dynamic Printers
  printers: PrinterConfig[];
  
  printerMapping?: { cashier?: string; kitchen?: string; bar?: string; };
  kitchenPrinterIp?: string;
}

export interface TableArea {
  id: string;
  name: string;
}

export interface KitchenArea {
  id: string;
  name: string;
}

export interface OperatingExpense {
  id: string;
  name: string;
  category: 'Alquiler' | 'Sueldos' | 'Servicios' | 'Software' | 'Otros';
  amount: number;
  recurrence: 'Mensual' | 'Anual' | 'Único';
  date: string;
}

export interface CashRegister {
  id: string;
  name: string;
}

export interface CashCloseModalityConfig {
  id: string;
  code: string;
  label: string;
  group: 'efectivo' | 'pos_bancario' | 'alimentacion' | 'transferencia' | 'otro';
  systemMatchKeys?: string[];
}

export interface CashCloseModalityEntry {
  modalityId: string;
  code: string;
  label: string;
  group: 'efectivo' | 'pos_bancario' | 'alimentacion' | 'transferencia' | 'otro';
  voucherCount: number;
  declaredAmount: number;
  tipAmount: number;
  systemAmount: number;
  batchOrNote?: string;
}

export interface ManagerCashCloseSheetData {
  updatedAt: string;
  managerName: string;
  lastEditedAt?: string;
  lastEditedByName?: string;
  shiftLabel?: string;
  notes?: string;
  modalities: CashCloseModalityEntry[];
  totalDeclaredAll: number;
  totalSystemAll: number;
  totalCashDeclared: number;
  totalPosMachines: number;
  totalFoodCards: number;
  totalTransfers: number;
  totalIncomes: number;
  totalExpenses: number;
  expectedCashInDrawer: number;
  cashVariance: number;
}

export interface StoreSettings {
  taxPercentage: number;
  printSettings?: PrintSettings;
  sidebarOrder?: string[];
  disabledModules?: string[];
  paymentMethods?: string[];
  tableAreas?: TableArea[];
  legalName?: string;
  taxId?: string;
  legalAddress?: string;
  taxActivity?: string;
  currencyDecimals?: number;
  kitchenAreas?: KitchenArea[];
  defaultOrderViewMode?: 'full' | 'compact';
  modalWidthMode?: 'compact' | 'medium' | 'large' | 'full';
  cashRegisters?: CashRegister[];
  cashCloseModalities?: CashCloseModalityConfig[];
  colorPalette?: 'classic-gold' | 'bistro-terracotta' | 'market-emerald' | 'pharmacy-teal' | 'modern-indigo';
  logoUrl?: string;
  logoUpdatedAt?: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  date: string;
  type: MovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  note?: string;
  batchNumber?: string; // For Pharmacy: Lote
  expiryDate?: string;  // For Pharmacy: Fecha de Vencimiento
}

export interface CashSession {
  id: string;
  openedAt: string;
  openedBy: string;
  openedByName?: string;
  registerId?: string;
  registerName?: string;
  openingAmount: number;
  adminOpened?: boolean;
  cashierConfirmed?: boolean;
  cashierConfirmedAt?: string;
  cashierConfirmedBy?: string;
  closedAt?: string;
  closedBy?: string;
  closedByName?: string;
  closingAmount?: number;
  reportedSalesCash?: number;
  totalExpenses?: number;
  totalIncomes?: number;
  variance?: number; // closingAmount - (openingAmount + reportedSalesCash - totalExpenses)
  varianceReason?: string;
  managerCloseSheet?: ManagerCashCloseSheetData;
  status: 'open' | 'closed';
}

export interface CashTransaction {
  id: string;
  sessionId: string;
  type: 'expense' | 'income';
  category?: string;
  amount: number;
  reason: string;
  date: string;
  userId: string;
  userName?: string;
  paymentMethod?: string;
  sourceModule?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userEmail: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface AccessLog {
  id: string;
  userId: string;
  email: string;
  displayName: string;
  role: UserRole;
  roles?: UserRole[];
  timestamp: string;
  userAgent?: string;
}

export interface PrintJob {
  id: string;
  type: 'kitchen_ticket' | 'receipt' | 'cash_close';
  printers: string[]; // List of printer names
  payload: any; // e.g. order, sale, or session details
  status: 'pending' | 'printing' | 'completed' | 'failed';
  createdAt: string;
  completedAt?: string;
  claimedBy?: string;
  claimedAt?: string;
  dispatchKey?: string;
  error?: string;
}


export interface SubSale {
  items: CartItem[];
  splits: PaymentSplit[];
  tipAmount: number;
  billingType: 'boleta' | 'factura' | 'exenta';
  customerData: any;
  loyaltyDiscounts?: any[];
}

export interface LoyaltyCampaign {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  targetProductId: string;
  requiredQuantity: number;
  rewardType: 'free_product' | 'discount_percentage';
  rewardProductId?: string;
  rewardValue?: number;
  createdAt: string;
  tenantId?: string;
}

export interface DisplayTheme {
  backgroundColor: string;
  textColor: string;
  primaryColor: string;
  fontFamily: string;
  backgroundImage?: string;
  backgroundVideo?: string;
}

export interface DisplayItem {
  id: string;
  type: 'product' | 'custom';
  productId?: string;
  title?: string;
  subtitle?: string;
  imageUrl?: string;
  price?: number;
}

export interface DisplayScreen {
  id: string;
  name: string;
  type: 'static' | 'rotating';
  durationSeconds: number;
  items: DisplayItem[];
  theme: DisplayTheme;
  createdAt: string;
  updatedAt: string;
}

export interface PublicMenuCategory {
  id: string;
  name: string;
  sortOrder?: number;
}

export interface PublicMenuOption {
  name: string;
  priceModifier?: number;
}

export interface PublicMenuModifierGroup {
  id: string;
  name: string;
  isRequired: boolean;
  allowMultiple: boolean;
  options: PublicMenuOption[];
}

export interface PublicMenuProduct {
  id: string;
  name: string;
  categoryId: string;
  price: number;
  imageUrl?: string;
  description?: string;
  available: boolean;
  saleByWeight?: boolean;
  unit?: string;
  modifierGroups?: PublicMenuModifierGroup[];
}

export interface PublicMenu {
  tenantId: string;
  businessName: string;
  businessType: BusinessType;
  logoUrl?: string;
  colorPalette?: StoreSettings['colorPalette'];
  currencyDecimals?: number;
  tagline?: string;
  backgroundPresetId?: string;
  hiddenProductIds?: string[];
  customDescriptions?: Record<string, string>;
  isPublished: boolean;
  updatedAt: string;
  categories: PublicMenuCategory[];
  products: PublicMenuProduct[];
}

export interface PublicLoyaltyCampaign {
  id: string;
  name: string;
  description?: string;
  requiredQuantity: number;
  rewardType: 'free_product' | 'discount_percentage';
  rewardProductName?: string;
  targetProductName?: string;
  rewardValue?: number;
}

export interface PublicLoyaltyProgram {
  tenantId: string;
  businessName: string;
  businessType: BusinessType;
  logoUrl?: string;
  colorPalette?: StoreSettings['colorPalette'];
  stampLabel?: string;
  welcomeMessage?: string;
  isEnabled: boolean;
  updatedAt: string;
  campaigns: PublicLoyaltyCampaign[];
}

export interface PublicRewardCard {
  cardKey: string;
  tenantId: string;
  firstName?: string;
  progress: Record<string, number>;
  totalStamps: number;
  redeemedCount: number;
  lastClaimCode?: string;
  lastCampaignId?: string;
  lastStampsAdded?: number;
  lastStampAt?: string;
  updatedAt: string;
}

export interface RewardClaimCode {
  code: string;
  tenantId: string;
  campaignId: string;
  campaignName: string;
  stamps: number;
  used: boolean;
  usedByCardKey?: string;
  usedAt?: string;
  createdAt: string;
  createdBy: string;
  expiresAt?: string;
}
