import { CartItem, Order, OrderItem, OrderItemModifier, Product } from '../types';

export const QUICK_ORDER_NOTES: string[] = [
  'Sin hielo',
  'Bien cocido',
  'Sin cebolla',
  'Para llevar',
  'Sin salsa',
  'Poca sal',
  'Extra servilletas',
  'Alergia',
];

/** Canonical modifier signature so order of selection doesn't create duplicate cart lines */
export function getModifiersSignature(modifiers?: OrderItemModifier[]): string {
  if (!modifiers || modifiers.length === 0) return '';
  return [...modifiers]
    .map(m => `${m.groupName || ''}:${m.optionName}:${m.priceModifier || 0}`)
    .sort()
    .join('|');
}

/** Unique identity for a POS cart line based on product + selected variants + comment */
export function buildCartLineKey(
  productId: string,
  modifiers?: OrderItemModifier[],
  notes?: string
): string {
  const modSig = getModifiersSignature(modifiers);
  const cleanNote = (notes || '').trim().toLowerCase();
  return `${productId}__${modSig}__${cleanNote}`;
}

export function getCartItemKey(item: CartItem): string {
  return item.lineKey || buildCartLineKey(item.product.id, item.modifiers, item.notes);
}

export function getCartItemUnitPrice(item: CartItem): number {
  const base = item.product.price || 0;
  const mods = item.modifiers?.reduce((s, m) => s + (m.priceModifier || 0), 0) || 0;
  return base + mods;
}

export function productHasVariants(product?: Product | null): boolean {
  return Boolean(product?.modifierGroups && product.modifierGroups.some(g => g.options && g.options.length > 0));
}

export function isWeightProduct(product?: Pick<Product, 'saleByWeight'> | null): boolean {
  return Boolean(product?.saleByWeight);
}

export function roundWeightKg(qty: number): number {
  return Math.round(qty * 1000) / 1000;
}

/** Human-readable quantity for POS cart, receipts, and printed tickets */
export function formatSaleQuantity(quantity: number, saleByWeight?: boolean, suffixForUnit = 'x'): string {
  if (saleByWeight) {
    const clean = roundWeightKg(quantity);
    if (clean > 0 && clean < 1) {
      return `${Math.round(clean * 1000)} g`;
    }
    return `${clean.toLocaleString('es-CL', { minimumFractionDigits: 0, maximumFractionDigits: 3 })} kg`;
  }
  return `${quantity}${suffixForUnit}`;
}

/** Add a product/variant/note into cart, stacking only when product + variants + notes match */
export function mergeCartItem(prev: CartItem[], incoming: CartItem): CartItem[] {
  const incomingKey = buildCartLineKey(incoming.product.id, incoming.modifiers, incoming.notes);
  const existingIdx = prev.findIndex(item => getCartItemKey(item) === incomingKey);
  if (existingIdx !== -1) {
    return prev.map((item, idx) =>
      idx === existingIdx
        ? {
            ...item,
            quantity: item.product.saleByWeight
              ? roundWeightKg(item.quantity + incoming.quantity)
              : item.quantity + incoming.quantity,
            lineKey: incomingKey,
          }
        : item
    );
  }
  return [
    ...prev,
    {
      ...incoming,
      notes: incoming.notes?.trim() || undefined,
      modifiers: incoming.modifiers && incoming.modifiers.length > 0 ? incoming.modifiers : undefined,
      lineKey: incomingKey,
      printedQty: incoming.printedQty ?? 0,
    },
  ];
}

/** Resolve routing areas from live catalog product with item overrides */
export function resolveProductRoutingAreas(
  productId: string,
  products: Product[],
  itemRoutingArea?: string,
  itemRoutingArea2?: string
): string[] {
  const liveProd = products.find(p => p.id === productId);
  const primary =
    (itemRoutingArea && itemRoutingArea !== 'general'
      ? itemRoutingArea
      : liveProd?.routingArea || itemRoutingArea) || 'general';
  const secondary =
    itemRoutingArea2 === ''
      ? undefined
      : itemRoutingArea2 || liveProd?.routingArea2 || undefined;
  const areas = [primary];
  if (secondary && secondary !== primary) areas.push(secondary);
  return Array.from(new Set(areas));
}

/** Convert CartItem[] into clean OrderItem[] without undefined fields */
export function cartItemsToOrderItems(cartItems: CartItem[], products: Product[]): OrderItem[] {
  return cartItems.map(item => {
    const areas = resolveProductRoutingAreas(
      item.product.id,
      products,
      item.routingArea || item.product.routingArea,
      item.routingArea2 ?? item.product.routingArea2
    );
    const cleanItem: OrderItem = {
      productId: item.product.id,
      name: item.product.name,
      quantity: item.quantity,
      price: item.product.price || 0,
      routingArea: areas[0] || 'general',
      printedQty: item.printedQty ?? 0,
    };
    if (areas[1]) cleanItem.routingArea2 = areas[1];
    if (item.notes && item.notes.trim()) cleanItem.notes = item.notes.trim();
    if (item.modifiers && item.modifiers.length > 0) cleanItem.modifiers = item.modifiers;
    return cleanItem;
  });
}

/** Convert OrderItem[] back into CartItem[] preserving printedQty, variants, and notes */
export function orderItemsToCartItems(order: Order, products: Product[]): CartItem[] {
  const out: CartItem[] = [];
  order.items.forEach(item => {
    const liveProd = products.find(p => p.id === item.productId);
    const product: Product = liveProd || {
      id: item.productId,
      name: item.name,
      categoryId: '',
      type: 'No perecedero',
      unit: 'un',
      minStock: 0,
      currentStock: 0,
      supplierId: '',
      price: item.price,
      routingArea: item.routingArea,
      routingArea2: item.routingArea2,
    };
    const key = buildCartLineKey(product.id, item.modifiers, item.notes);
    out.push({
      product,
      quantity: item.quantity,
      notes: item.notes,
      modifiers: item.modifiers,
      lineKey: key,
      printedQty: item.printedQty ?? 0,
      routingArea: item.routingArea,
      routingArea2: item.routingArea2,
    });
  });
  return out;
}

/** Calculate unsent/changed items between the current cart and the last persisted order */
export function calculateOrderDispatchDelta(
  orderItems: OrderItem[],
  previousOrderItems: OrderItem[] = []
): OrderItem[] {
  const prevByKey = new Map<string, OrderItem>();
  previousOrderItems.forEach(it => {
    const k = buildCartLineKey(it.productId, it.modifiers, it.notes);
    prevByKey.set(k, it);
  });

  const delta: OrderItem[] = [];
  orderItems.forEach(item => {
    const alreadyPrinted = item.printedQty || 0;
    const toPrintQty = item.quantity - alreadyPrinted;
    const k = buildCartLineKey(item.productId, item.modifiers, item.notes);
    const prevItem = prevByKey.get(k);

    if (toPrintQty > 0) {
      delta.push({ ...item, quantity: toPrintQty });
    } else if (
      prevItem &&
      (prevItem.notes !== item.notes ||
        getModifiersSignature(prevItem.modifiers) !== getModifiersSignature(item.modifiers))
    ) {
      delta.push({ ...item });
    }
  });
  return delta;
}

/** Count how many unit additions are not yet sent to preparation */
export function countUnsentCartUnits(cartItems: CartItem[]): number {
  return cartItems.reduce((sum, item) => sum + Math.max(0, item.quantity - (item.printedQty ?? 0)), 0);
}

/** Strip top-level undefined properties so Firestore setDoc never rejects the document */
export function stripUndefinedFields<T extends Record<string, any>>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}

export function formatElapsedSince(isoDate?: string): string {
  if (!isoDate) return '';
  const ms = Date.now() - new Date(isoDate).getTime();
  if (isNaN(ms) || ms < 0) return 'ahora';
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return 'hace <1 min';
  if (mins < 60) return `hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `hace ${hrs}h ${remMins}m` : `hace ${hrs}h`;
}
