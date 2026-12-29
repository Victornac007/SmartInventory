import QRCode from 'qrcode';
import {
  doc,
  setDoc,
  getDoc,
  writeBatch,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  deleteDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import type {
  Category,
  LoyaltyCampaign,
  Product,
  PublicLoyaltyCampaign,
  PublicLoyaltyProgram,
  PublicMenu,
  PublicMenuProduct,
  PublicRewardCard,
  RewardClaimCode,
  StoreSettings,
  Tenant,
} from '../types';

const CLAIM_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

/**
 * Palette accent colors used when rendering print-ready QR poster cards onto HTML canvas.
 */
const POSTER_PALETTES: Record<
  NonNullable<StoreSettings['colorPalette']>,
  { accent: string; accentSoft: string; ink: string; darkCard: string }
> = {
  'classic-gold': {
    accent: '#D97706',
    accentSoft: '#FEF3C7',
    ink: '#0F172A',
    darkCard: '#0A1128',
  },
  'bistro-terracotta': {
    accent: '#C2410C',
    accentSoft: '#FFEDD5',
    ink: '#1C1411',
    darkCard: '#1C1411',
  },
  'market-emerald': {
    accent: '#047857',
    accentSoft: '#D1FAE5',
    ink: '#0A1A15',
    darkCard: '#0A1A15',
  },
  'pharmacy-teal': {
    accent: '#0E7490',
    accentSoft: '#CFFAFE',
    ink: '#091920',
    darkCard: '#091920',
  },
  'modern-indigo': {
    accent: '#4338CA',
    accentSoft: '#E0E7FF',
    ink: '#0F1024',
    darkCard: '#0F1024',
  },
};

export function normalizeRewardIdentifier(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return '';
  if (trimmed.includes('@')) {
    return trimmed.replace(/\s+/g, '');
  }
  // Keep digits and optional leading + normalized (digits only for consistent lookup)
  const digits = trimmed.replace(/\D/g, '');
  return digits.length >= 6 ? digits : trimmed.replace(/\s+/g, '');
}

/**
 * Computes a deterministic 64-char SHA-256 hex digest scoped to a tenant so raw phone/email
 * never appears in Firestore document paths or public card records.
 */
export async function hashRewardKey(tenantId: string, identifier: string): Promise<string> {
  const normalized = normalizeRewardIdentifier(identifier);
  const input = `${tenantId}::${normalized}`;

  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buffer = await window.crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  // Deterministic non-crypto fallback for unusual environments without subtle crypto
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return (part(h1) + part(h2) + part(h1 ^ h2) + part(h1 + h2)).repeat(2).slice(0, 64);
}

/**
 * Generates an unambiguous 6-character uppercase claim code (e.g. K7M9P2).
 */
export function generateClaimCode(length = 6): string {
  const bytes = new Uint8Array(length);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let code = '';
  for (let i = 0; i < length; i++) {
    code += CLAIM_CODE_ALPHABET[bytes[i] % CLAIM_CODE_ALPHABET.length];
  }
  return code;
}

export function buildPublicMenuUrl(tenantId: string, table?: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const params = new URLSearchParams();
  params.set('carta', tenantId);
  const cleanTable = (table || '').trim();
  if (cleanTable) params.set('mesa', cleanTable);
  return `${origin}/?${params.toString()}`;
}

export function buildPublicRewardsUrl(tenantId: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const params = new URLSearchParams();
  params.set('recompensas', tenantId);
  return `${origin}/?${params.toString()}`;
}

export function getSavedRewardIdentity(tenantId: string): { identifier: string; firstName: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`si360_reward_id_${tenantId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.identifier === 'string' && parsed.identifier.trim()) {
      return {
        identifier: parsed.identifier,
        firstName: typeof parsed.firstName === 'string' ? parsed.firstName : '',
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function saveRewardIdentity(tenantId: string, identifier: string, firstName: string) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `si360_reward_id_${tenantId}`,
      JSON.stringify({ identifier: identifier.trim(), firstName: firstName.trim() })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function clearRewardIdentity(tenantId: string) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`si360_reward_id_${tenantId}`);
  } catch {
    // ignore
  }
}

export async function generateQrDataUrl(url: string, size = 360, darkColor = '#0F172A'): Promise<string> {
  return QRCode.toDataURL(url, {
    width: size,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: darkColor,
      light: '#FFFFFF',
    },
  });
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export interface PosterOptions {
  url: string;
  businessName: string;
  logoUrl?: string;
  colorPalette?: StoreSettings['colorPalette'];
  badgeText: string;
  title: string;
  subtitle: string;
  footerHint: string;
  tableLabel?: string;
}

/**
 * Renders a crisp, print-ready 1080×1440 Apple-style branded QR poster card as a PNG data URL.
 */
export async function renderBrandedQrPosterDataUrl(opts: PosterOptions): Promise<string> {
  const W = 1080;
  const H = 1440;
  const palette = POSTER_PALETTES[opts.colorPalette || 'classic-gold'] || POSTER_PALETTES['classic-gold'];

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Soft Apple-style studio background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#F8FAFC');
  bg.addColorStop(1, '#E2E8F0');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient accent halo behind top card
  const halo = ctx.createRadialGradient(W * 0.5, 220, 40, W * 0.5, 220, 560);
  halo.addColorStop(0, `${palette.accent}24`);
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);

  // Elevated physical card container
  const cardX = 88;
  const cardY = 84;
  const cardW = W - 176;
  const cardH = H - 168;

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
  ctx.shadowBlur = 64;
  ctx.shadowOffsetY = 28;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 64);
  ctx.fill();
  ctx.restore();

  // Hairline rim
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 64);
  ctx.stroke();

  // Logo or monogram circle
  const centerX = W / 2;
  let cursorY = cardY + 94;

  const logoSize = 112;
  ctx.save();
  ctx.beginPath();
  ctx.arc(centerX, cursorY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = palette.darkCard;
  ctx.fill();
  ctx.clip();

  let logoDrawn = false;
  if (opts.logoUrl) {
    const logoImg = await loadImage(opts.logoUrl);
    if (logoImg) {
      const scale = Math.max(logoSize / logoImg.width, logoSize / logoImg.height);
      const dw = logoImg.width * scale;
      const dh = logoImg.height * scale;
      ctx.drawImage(logoImg, centerX - dw / 2, cursorY + logoSize / 2 - dh / 2, dw, dh);
      logoDrawn = true;
    }
  }
  if (!logoDrawn) {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 46px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const initial = (opts.businessName || 'S').trim().charAt(0).toUpperCase();
    ctx.fillText(initial, centerX, cursorY + logoSize / 2 + 2);
  }
  ctx.restore();

  cursorY += logoSize + 36;

  // Business name
  ctx.fillStyle = palette.ink;
  ctx.font = '700 38px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(opts.businessName.slice(0, 32), centerX, cursorY);
  cursorY += 62;

  // Section badge
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  const badgeLabel = opts.tableLabel ? `${opts.badgeText} · ${opts.tableLabel}` : opts.badgeText;
  const badgeW = Math.min(cardW - 120, ctx.measureText(badgeLabel).width + 54);
  ctx.fillStyle = palette.accentSoft;
  drawRoundedRect(ctx, centerX - badgeW / 2, cursorY, badgeW, 50, 25);
  ctx.fill();
  ctx.fillStyle = palette.accent;
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeLabel, centerX, cursorY + 26);
  cursorY += 86;

  // Headline
  ctx.fillStyle = palette.ink;
  ctx.font = '800 58px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(opts.title, centerX, cursorY);
  cursorY += 74;

  // Subtitle
  ctx.fillStyle = '#475569';
  ctx.font = '500 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(opts.subtitle, centerX, cursorY);
  cursorY += 68;

  // Crisp QR frame
  const qrBoxSize = 530;
  const qrBoxX = centerX - qrBoxSize / 2;
  const qrBoxY = cursorY;

  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 42);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.09)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 42);
  ctx.stroke();

  const qrUrl = await generateQrDataUrl(opts.url, 480, palette.ink);
  const qrImg = await loadImage(qrUrl);
  if (qrImg) {
    ctx.drawImage(qrImg, qrBoxX + 32, qrBoxY + 32, qrBoxSize - 64, qrBoxSize - 64);
  }

  cursorY += qrBoxSize + 52;

  // Footer caption
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(opts.footerHint, centerX, cursorY);
  cursorY += 46;

  // Subtle short instruction
  ctx.fillStyle = '#64748B';
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Apunta la cámara de tu teléfono para abrir al instante', centerX, cursorY);

  return canvas.toDataURL('image/png');
}

function isSafePublicImageUrl(url: string | undefined): boolean {
  if (!url) return false;
  if (url.startsWith('/assets/')) return true;
  if (url.startsWith('https://')) return url.length <= 2000;
  if (url.startsWith('data:image/')) return url.length <= 58000;
  return false;
}

/**
 * Publishes/updates the sanitized public menu snapshot in `public_menus/{tenantId}`.
 * Drops private fields (costs, suppliers, exact stock) and protects against Firestore 1MB doc limit.
 */
export async function syncPublicMenuSnapshot(params: {
  tenant: Tenant;
  storeSettings: StoreSettings;
  categories: Category[];
  products: Product[];
  isPublished: boolean;
  tagline?: string;
  backgroundPresetId?: string;
  hiddenProductIds?: string[];
  customDescriptions?: Record<string, string>;
}): Promise<{ savedCount: number; droppedImagesCount: number; menu: PublicMenu }> {
  const {
    tenant,
    storeSettings,
    categories,
    products,
    isPublished,
    tagline,
    backgroundPresetId,
    hiddenProductIds = [],
    customDescriptions = {},
  } = params;
  const businessType = tenant.type || 'generic';
  const hiddenSet = new Set(hiddenProductIds.slice(0, 300));

  // Normalize custom descriptions map to fit Firestore rule bounds cleanly
  const cleanCustomDescriptions: Record<string, string> = {};
  Object.entries(customDescriptions).forEach(([prodId, rawText]) => {
    if (Object.keys(cleanCustomDescriptions).length >= 250) return;
    if (!prodId || typeof rawText !== 'string') return;
    const trimmed = rawText.trim().slice(0, 280);
    if (trimmed) {
      cleanCustomDescriptions[prodId] = trimmed;
    }
  });

  // Pick menu-eligible items: exclude ingredients (unless marked isMenuItem), non-menu items on restaurants, and manager-hidden items
  const eligible = products.filter((p) => {
    if (hiddenSet.has(p.id)) return false;
    if (p.isIngredient && !p.isMenuItem) return false;
    if (businessType === 'restaurant' && p.isMenuItem === false) return false;
    return (p.price || 0) >= 0 && !!p.name;
  });

  let publicProducts: PublicMenuProduct[] = eligible.slice(0, 250).map((p) => {
    const resolvedDescription = (
      cleanCustomDescriptions[p.id] ?? p.description ?? ''
    )
      .trim()
      .slice(0, 280);
    return {
      id: p.id,
      name: p.name.slice(0, 120),
      categoryId: p.categoryId || 'general',
      price: Number(p.price || 0),
      ...(isSafePublicImageUrl(p.imageUrl) ? { imageUrl: p.imageUrl } : {}),
      ...(resolvedDescription ? { description: resolvedDescription } : {}),
      available: p.isFixedStock ? true : p.currentStock > 0 || businessType === 'restaurant',
      ...(p.saleByWeight ? { saleByWeight: true } : {}),
      ...(p.unit ? { unit: p.unit.slice(0, 24) } : {}),
      ...(p.modifierGroups && p.modifierGroups.length > 0
        ? {
            modifierGroups: p.modifierGroups.slice(0, 6).map((g) => ({
              id: g.id,
              name: g.name.slice(0, 60),
              isRequired: Boolean(g.isRequired),
              allowMultiple: Boolean(g.allowMultiple),
              options: g.options.slice(0, 12).map((o) => ({
                name: o.name.slice(0, 60),
                ...(typeof o.priceModifier === 'number' ? { priceModifier: o.priceModifier } : {}),
              })),
            })),
          }
        : {}),
    };
  });

  // Keep payload comfortably under Firestore 1MB limit by stripping inline base64 images if needed
  let droppedImagesCount = 0;
  let approxBytes = JSON.stringify(publicProducts).length;
  if (approxBytes > 740000) {
    publicProducts = publicProducts.map((p) => {
      if (approxBytes <= 680000) return p;
      if (p.imageUrl && p.imageUrl.startsWith('data:')) {
        approxBytes -= p.imageUrl.length;
        droppedImagesCount++;
        const { imageUrl: _removed, ...rest } = p;
        return rest;
      }
      return p;
    });
  }

  const usedCategoryIds = new Set(publicProducts.map((p) => p.categoryId));
  const publicCategories = categories
    .filter((c) => usedCategoryIds.has(c.id))
    .slice(0, 40)
    .map((c) => ({
      id: c.id,
      name: c.name.slice(0, 60),
      ...(typeof c.sortOrder === 'number' ? { sortOrder: c.sortOrder } : {}),
    }));

  const safeLogoUrl = isSafePublicImageUrl(storeSettings.logoUrl) ? storeSettings.logoUrl : undefined;
  const safeBackgroundPresetId =
    backgroundPresetId && backgroundPresetId.trim().length > 0
      ? backgroundPresetId.trim().slice(0, 40)
      : 'none';
  const cleanHiddenIds = Array.from(hiddenSet).slice(0, 300);

  const menu: PublicMenu = {
    tenantId: tenant.id,
    businessName: (tenant.name || 'Mi Negocio').slice(0, 100),
    businessType,
    ...(safeLogoUrl ? { logoUrl: safeLogoUrl } : {}),
    ...(storeSettings.colorPalette ? { colorPalette: storeSettings.colorPalette } : {}),
    currencyDecimals: typeof storeSettings.currencyDecimals === 'number' ? storeSettings.currencyDecimals : 0,
    ...(tagline ? { tagline: tagline.trim().slice(0, 140) } : {}),
    backgroundPresetId: safeBackgroundPresetId,
    ...(cleanHiddenIds.length > 0 ? { hiddenProductIds: cleanHiddenIds } : {}),
    ...(Object.keys(cleanCustomDescriptions).length > 0
      ? { customDescriptions: cleanCustomDescriptions }
      : {}),
    isPublished,
    updatedAt: new Date().toISOString(),
    categories: publicCategories,
    products: publicProducts,
  };

  await setDoc(doc(db, 'public_menus', tenant.id), menu);
  return { savedCount: publicProducts.length, droppedImagesCount, menu };
}

export async function fetchPublicMenu(tenantId: string): Promise<PublicMenu | null> {
  const snap = await getDoc(doc(db, 'public_menus', tenantId));
  if (!snap.exists()) return null;
  return snap.data() as PublicMenu;
}

/**
 * Publishes/updates the public loyalty program config in `public_loyalty/{tenantId}`.
 */
export async function syncPublicLoyaltySnapshot(params: {
  tenant: Tenant;
  storeSettings: StoreSettings;
  campaigns: LoyaltyCampaign[];
  products: Product[];
  isEnabled: boolean;
  stampLabel?: string;
  welcomeMessage?: string;
}): Promise<PublicLoyaltyProgram> {
  const { tenant, storeSettings, campaigns, products, isEnabled, stampLabel, welcomeMessage } = params;
  const productNameMap = new Map(products.map((p) => [p.id, p.name]));

  const activeCampaigns: PublicLoyaltyCampaign[] = campaigns
    .filter((c) => c.isActive)
    .slice(0, 20)
    .map((c) => ({
      id: c.id,
      name: c.name.slice(0, 80),
      ...(c.description ? { description: c.description.slice(0, 200) } : {}),
      requiredQuantity: Math.max(1, Math.min(50, Math.round(c.requiredQuantity || 5))),
      rewardType: c.rewardType,
      ...(c.targetProductId && productNameMap.has(c.targetProductId)
        ? { targetProductName: productNameMap.get(c.targetProductId)!.slice(0, 80) }
        : {}),
      ...(c.rewardType === 'free_product' && c.rewardProductId && productNameMap.has(c.rewardProductId)
        ? { rewardProductName: productNameMap.get(c.rewardProductId)!.slice(0, 80) }
        : {}),
      ...(typeof c.rewardValue === 'number' ? { rewardValue: c.rewardValue } : {}),
    }));

  const safeLogoUrl = isSafePublicImageUrl(storeSettings.logoUrl) ? storeSettings.logoUrl : undefined;

  const program: PublicLoyaltyProgram = {
    tenantId: tenant.id,
    businessName: (tenant.name || 'Mi Negocio').slice(0, 100),
    businessType: tenant.type || 'generic',
    ...(safeLogoUrl ? { logoUrl: safeLogoUrl } : {}),
    ...(storeSettings.colorPalette ? { colorPalette: storeSettings.colorPalette } : {}),
    stampLabel: (stampLabel || 'Sello').trim().slice(0, 30),
    welcomeMessage: (welcomeMessage || 'Acumula sellos en cada visita y desbloquea premios al instante.').trim().slice(0, 160),
    isEnabled,
    updatedAt: new Date().toISOString(),
    campaigns: activeCampaigns,
  };

  await setDoc(doc(db, 'public_loyalty', tenant.id), program);
  return program;
}

export async function fetchPublicLoyalty(tenantId: string): Promise<PublicLoyaltyProgram | null> {
  const snap = await getDoc(doc(db, 'public_loyalty', tenantId));
  if (!snap.exists()) return null;
  return snap.data() as PublicLoyaltyProgram;
}

export async function fetchPublicRewardCard(
  tenantId: string,
  cardKey: string
): Promise<PublicRewardCard | null> {
  const snap = await getDoc(doc(db, 'public_loyalty', tenantId, 'cards', cardKey));
  if (!snap.exists()) return null;
  return snap.data() as PublicRewardCard;
}

export async function createRewardClaimCode(params: {
  tenantId: string;
  campaignId: string;
  campaignName: string;
  stamps: number;
  createdByUid: string;
  expiresInHours?: number;
}): Promise<RewardClaimCode> {
  const code = generateClaimCode(6);
  const now = new Date();
  const expiresAt = params.expiresInHours
    ? new Date(now.getTime() + params.expiresInHours * 3600 * 1000).toISOString()
    : undefined;

  const docData: RewardClaimCode = {
    code,
    tenantId: params.tenantId,
    campaignId: params.campaignId,
    campaignName: params.campaignName.slice(0, 80),
    stamps: Math.max(1, Math.min(10, Math.round(params.stamps))),
    used: false,
    createdAt: now.toISOString(),
    createdBy: params.createdByUid,
    ...(expiresAt ? { expiresAt } : {}),
  };

  await setDoc(doc(db, 'public_loyalty', params.tenantId, 'claim_codes', code), docData);
  return docData;
}

export async function listRecentClaimCodes(tenantId: string, maxItems = 20): Promise<RewardClaimCode[]> {
  const q = query(
    collection(db, 'public_loyalty', tenantId, 'claim_codes'),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as RewardClaimCode);
}

export async function deleteRewardClaimCode(tenantId: string, code: string): Promise<void> {
  await deleteDoc(doc(db, 'public_loyalty', tenantId, 'claim_codes', code));
}

/**
 * Atomically redeems a single-use claim code and credits stamps to the customer's card.
 * Enforced server-side by Firestore Security Rules using `getAfter`.
 */
export async function redeemClaimCodeOnCard(params: {
  tenantId: string;
  cardKey: string;
  firstName: string;
  rawCode: string;
}): Promise<{ card: PublicRewardCard; campaignName: string; stampsAdded: number }> {
  const code = params.rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 4 || code.length > 16) {
    throw new Error('Ingresa un código válido.');
  }

  const codeRef = doc(db, 'public_loyalty', params.tenantId, 'claim_codes', code);
  const cardRef = doc(db, 'public_loyalty', params.tenantId, 'cards', params.cardKey);

  const [codeSnap, cardSnap] = await Promise.all([getDoc(codeRef), getDoc(cardRef)]);

  if (!codeSnap.exists()) {
    throw new Error('Código no encontrado. Verifica las letras e inténtalo nuevamente.');
  }

  const codeData = codeSnap.data() as RewardClaimCode;
  if (codeData.used) {
    throw new Error('Este código ya fue canjeado anteriormente.');
  }
  if (codeData.expiresAt && new Date(codeData.expiresAt).getTime() < Date.now()) {
    throw new Error('Este código ha expirado. Solicita uno nuevo en caja.');
  }

  const nowIso = new Date().toISOString();
  const prevCard = cardSnap.exists() ? (cardSnap.data() as PublicRewardCard) : null;
  const nextProgress: Record<string, number> = { ...(prevCard?.progress || {}) };
  const currentForCampaign = Number(nextProgress[codeData.campaignId] || 0);
  nextProgress[codeData.campaignId] = currentForCampaign + codeData.stamps;

  const updatedCard: PublicRewardCard = {
    cardKey: params.cardKey,
    tenantId: params.tenantId,
    firstName: (params.firstName || prevCard?.firstName || 'Cliente').trim().slice(0, 60),
    progress: nextProgress,
    totalStamps: Number(prevCard?.totalStamps || 0) + codeData.stamps,
    redeemedCount: Number(prevCard?.redeemedCount || 0),
    lastClaimCode: code,
    lastCampaignId: codeData.campaignId,
    lastStampsAdded: codeData.stamps,
    lastStampAt: nowIso,
    updatedAt: nowIso,
  };

  const batch = writeBatch(db);
  batch.update(codeRef, {
    used: true,
    usedByCardKey: params.cardKey,
    usedAt: nowIso,
  });
  batch.set(cardRef, updatedCard);
  await batch.commit();

  return {
    card: updatedCard,
    campaignName: codeData.campaignName,
    stampsAdded: codeData.stamps,
  };
}

/**
 * Staff helper to directly add/adjust stamps or redeem a reward on a customer's card.
 */
export async function staffUpdateRewardCard(params: {
  tenantId: string;
  cardKey: string;
  firstName?: string;
  campaignId: string;
  deltaStamps: number;
  markRedeemed?: boolean;
  requiredQuantity?: number;
}): Promise<PublicRewardCard> {
  const cardRef = doc(db, 'public_loyalty', params.tenantId, 'cards', params.cardKey);
  const snap = await getDoc(cardRef);
  const prev = snap.exists() ? (snap.data() as PublicRewardCard) : null;
  const nowIso = new Date().toISOString();

  const nextProgress: Record<string, number> = { ...(prev?.progress || {}) };
  const prevVal = Number(nextProgress[params.campaignId] || 0);

  let nextVal = prevVal + params.deltaStamps;
  let nextRedeemed = Number(prev?.redeemedCount || 0);
  let nextTotal = Number(prev?.totalStamps || 0) + Math.max(0, params.deltaStamps);

  if (params.markRedeemed && params.requiredQuantity) {
    nextVal = Math.max(0, prevVal - params.requiredQuantity);
    nextRedeemed += 1;
    nextTotal = Number(prev?.totalStamps || 0);
  } else {
    nextVal = Math.max(0, nextVal);
  }

  nextProgress[params.campaignId] = nextVal;

  const updated: PublicRewardCard = {
    cardKey: params.cardKey,
    tenantId: params.tenantId,
    firstName: (params.firstName || prev?.firstName || 'Cliente').trim().slice(0, 60),
    progress: nextProgress,
    totalStamps: nextTotal,
    redeemedCount: nextRedeemed,
    ...(params.deltaStamps > 0 ? { lastStampAt: nowIso } : prev?.lastStampAt ? { lastStampAt: prev.lastStampAt } : {}),
    updatedAt: nowIso,
  };

  await setDoc(cardRef, updated);
  return updated;
}
