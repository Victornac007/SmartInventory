import { PrintSettings, StoreSettings } from '../types';

export type ReceiptPresetId = 'standard' | 'compact' | 'ultra_eco' | 'detailed' | 'minimal';
export type ReceiptDensity = 'ultra' | 'compact' | 'normal' | 'spacious';
export type ReceiptFontSize = 'xs' | 'sm' | 'base';
export type ReceiptItemLayout = 'single_line' | 'two_line' | 'detailed';
export type ReceiptHeaderLayout = 'centered' | 'compact_inline';
export type ReceiptLogoSize = 'sm' | 'md' | 'lg';
export type EscPosPrintChunk = string | { type: 'raw'; format: 'command'; flavor: 'base64'; data: string };

export const DEFAULT_RECEIPT_BLOCKS = ['logo', 'header', 'meta', 'items', 'totals', 'tip', 'footer'];

export const RECEIPT_BLOCK_LABELS: Record<string, string> = {
  logo: 'Logotipo',
  header: 'Encabezado / Local',
  meta: 'N° Boleta y Fecha',
  items: 'Lista de Productos',
  totals: 'Total e IVA',
  tip: 'Propina Sugerida',
  footer: 'Pie de Página',
};

export interface ReceiptPresetDefinition {
  id: ReceiptPresetId;
  name: string;
  shortDesc: string;
  savingsBadge: string;
  settings: Partial<PrintSettings>;
}

export const RECEIPT_PRESETS: ReceiptPresetDefinition[] = [
  {
    id: 'standard',
    name: 'Clásica',
    shortDesc: 'Equilibrada con todos los datos',
    savingsBadge: 'Base',
    settings: {
      receiptPreset: 'standard',
      receiptDensity: 'normal',
      receiptFontSize: 'sm',
      receiptItemLayout: 'single_line',
      receiptHeaderLayout: 'centered',
      receiptBlocks: ['header', 'meta', 'items', 'totals', 'tip', 'footer'],
      receiptHiddenBlocks: ['logo'],
      receiptShowLogo: false,
      receiptShowLegalDetails: true,
      receiptShowPaymentMethod: true,
      receiptShowTaxDetails: true,
      receiptShowTaxInline: false,
      receiptShowSuggestedTip: true,
      receiptShowTipInline: false,
      receiptShowItemModifiers: true,
      receiptShowItemNotes: false,
      receiptMarginTop: 10,
      receiptMarginBottom: 10,
      receiptMarginLeft: 10,
      receiptMarginRight: 10,
      receiptFeedLines: 3,
    },
  },
  {
    id: 'compact',
    name: 'Compacta',
    shortDesc: 'Productos en 1 línea, menos aire',
    savingsBadge: '~35% menos',
    settings: {
      receiptPreset: 'compact',
      receiptDensity: 'compact',
      receiptFontSize: 'xs',
      receiptItemLayout: 'single_line',
      receiptHeaderLayout: 'centered',
      receiptBlocks: ['header', 'meta', 'items', 'totals', 'tip', 'footer'],
      receiptHiddenBlocks: ['logo'],
      receiptShowLogo: false,
      receiptShowLegalDetails: true,
      receiptShowPaymentMethod: true,
      receiptShowTaxDetails: true,
      receiptShowTaxInline: true,
      receiptShowSuggestedTip: true,
      receiptShowTipInline: true,
      receiptShowItemModifiers: true,
      receiptShowItemNotes: false,
      receiptMarginTop: 4,
      receiptMarginBottom: 4,
      receiptMarginLeft: 6,
      receiptMarginRight: 6,
      receiptFeedLines: 2,
    },
  },
  {
    id: 'ultra_eco',
    name: 'Ahorro Extremo',
    shortDesc: 'Máximo ahorro para hora punta',
    savingsBadge: '~55% menos',
    settings: {
      receiptPreset: 'ultra_eco',
      receiptDensity: 'ultra',
      receiptFontSize: 'xs',
      receiptItemLayout: 'single_line',
      receiptHeaderLayout: 'compact_inline',
      receiptBlocks: ['header', 'meta', 'items', 'totals'],
      receiptHiddenBlocks: ['logo', 'tip', 'footer'],
      receiptShowLogo: false,
      receiptShowLegalDetails: false,
      receiptShowPaymentMethod: true,
      receiptShowTaxDetails: true,
      receiptShowTaxInline: true,
      receiptShowSuggestedTip: false,
      receiptShowTipInline: true,
      receiptShowItemModifiers: true,
      receiptShowItemNotes: false,
      receiptMarginTop: 2,
      receiptMarginBottom: 2,
      receiptMarginLeft: 4,
      receiptMarginRight: 4,
      receiptFeedLines: 1,
    },
  },
  {
    id: 'detailed',
    name: 'Detallada',
    shortDesc: 'Con precios unitarios y desglose',
    savingsBadge: 'Completa',
    settings: {
      receiptPreset: 'detailed',
      receiptDensity: 'spacious',
      receiptFontSize: 'sm',
      receiptItemLayout: 'detailed',
      receiptHeaderLayout: 'centered',
      receiptBlocks: ['logo', 'header', 'meta', 'items', 'totals', 'tip', 'footer'],
      receiptHiddenBlocks: [],
      receiptShowLogo: true,
      receiptShowLegalDetails: true,
      receiptShowPaymentMethod: true,
      receiptShowTaxDetails: true,
      receiptShowTaxInline: false,
      receiptShowSuggestedTip: true,
      receiptShowTipInline: false,
      receiptShowItemModifiers: true,
      receiptShowItemNotes: true,
      receiptMarginTop: 14,
      receiptMarginBottom: 14,
      receiptMarginLeft: 12,
      receiptMarginRight: 12,
      receiptFeedLines: 4,
    },
  },
  {
    id: 'minimal',
    name: 'Solo Total',
    shortDesc: 'Encabezado breve, ítems y total',
    savingsBadge: '~60% menos',
    settings: {
      receiptPreset: 'minimal',
      receiptDensity: 'ultra',
      receiptFontSize: 'xs',
      receiptItemLayout: 'single_line',
      receiptHeaderLayout: 'compact_inline',
      receiptBlocks: ['header', 'meta', 'items', 'totals'],
      receiptHiddenBlocks: ['logo', 'tip', 'footer'],
      receiptShowLogo: false,
      receiptShowLegalDetails: false,
      receiptShowPaymentMethod: false,
      receiptShowTaxDetails: false,
      receiptShowTaxInline: true,
      receiptShowSuggestedTip: false,
      receiptShowTipInline: true,
      receiptShowItemModifiers: false,
      receiptShowItemNotes: false,
      receiptMarginTop: 2,
      receiptMarginBottom: 2,
      receiptMarginLeft: 4,
      receiptMarginRight: 4,
      receiptFeedLines: 1,
    },
  },
];

export interface ResolvedReceiptConfig {
  paperSize: '58mm' | '80mm';
  widthPx: number;
  cols: number;
  density: ReceiptDensity;
  fontSize: ReceiptFontSize;
  itemLayout: ReceiptItemLayout;
  headerLayout: ReceiptHeaderLayout;
  orderedBlocks: string[];
  visibleBlocks: string[];
  hiddenBlocks: string[];
  showLogo: boolean;
  logoSize: ReceiptLogoSize;
  showLegalDetails: boolean;
  showPaymentMethod: boolean;
  showTaxDetails: boolean;
  showTaxInline: boolean;
  showSuggestedTip: boolean;
  showTipInline: boolean;
  showItemModifiers: boolean;
  showItemNotes: boolean;
  feedLines: number;
  marginTop: number;
  marginBottom: number;
  marginLeft: number;
  marginRight: number;
  headerText: string;
  footerText: string;
}

export function resolveReceiptConfig(
  ps?: Partial<PrintSettings>,
  storeSettings?: Partial<StoreSettings>
): ResolvedReceiptConfig {
  const paperSize: '58mm' | '80mm' = (ps?.cashierPaperSize || ps?.paperSize) === '80mm' ? '80mm' : '58mm';
  const hasExplicitBlocks = Array.isArray(ps?.receiptBlocks) && ps!.receiptBlocks.length > 0;
  const rawBlocks = hasExplicitBlocks ? ps!.receiptBlocks! : DEFAULT_RECEIPT_BLOCKS;
  // Ensure any missing default block is kept available for toggling without losing order
  const orderedBlocks = [...rawBlocks];
  DEFAULT_RECEIPT_BLOCKS.forEach(b => {
    if (!orderedBlocks.includes(b)) orderedBlocks.push(b);
  });

  const hiddenBlocks = Array.isArray(ps?.receiptHiddenBlocks)
    ? [...ps!.receiptHiddenBlocks]
    : hasExplicitBlocks
      ? DEFAULT_RECEIPT_BLOCKS.filter(b => !rawBlocks.includes(b))
      : [];
  const showLogo = ps?.receiptShowLogo ?? !hiddenBlocks.includes('logo');
  const showTaxDetails = ps?.receiptShowTaxDetails ?? true;
  const showSuggestedTip = ps?.receiptShowSuggestedTip ?? true;

  const isBlockVisible = (b: string) => {
    if (hiddenBlocks.includes(b)) return false;
    if (b === 'logo' && !showLogo) return false;
    if (b === 'tip' && !showSuggestedTip) return false;
    return true;
  };

  return {
    paperSize,
    widthPx: paperSize === '80mm' ? 300 : 220,
    cols: paperSize === '80mm' ? 42 : 32,
    density: ps?.receiptDensity || 'normal',
    fontSize: ps?.receiptFontSize || (paperSize === '58mm' ? 'xs' : 'sm'),
    itemLayout: ps?.receiptItemLayout || 'single_line',
    headerLayout: ps?.receiptHeaderLayout || 'centered',
    orderedBlocks,
    visibleBlocks: orderedBlocks.filter(isBlockVisible),
    hiddenBlocks,
    showLogo,
    logoSize: ps?.receiptLogoSize || (ps?.receiptDensity === 'ultra' || ps?.receiptDensity === 'compact' ? 'sm' : ps?.receiptDensity === 'spacious' ? 'lg' : 'md'),
    showLegalDetails: ps?.receiptShowLegalDetails ?? true,
    showPaymentMethod: ps?.receiptShowPaymentMethod ?? true,
    showTaxDetails,
    showTaxInline: ps?.receiptShowTaxInline ?? false,
    showSuggestedTip,
    showTipInline: ps?.receiptShowTipInline ?? false,
    showItemModifiers: ps?.receiptShowItemModifiers ?? true,
    showItemNotes: ps?.receiptShowItemNotes ?? false,
    feedLines: typeof ps?.receiptFeedLines === 'number' ? Math.max(0, Math.min(6, ps.receiptFeedLines)) : 3,
    marginTop: ps?.receiptMarginTop ?? 10,
    marginBottom: ps?.receiptMarginBottom ?? 10,
    marginLeft: ps?.receiptMarginLeft ?? 10,
    marginRight: ps?.receiptMarginRight ?? 10,
    headerText: ps?.receiptHeaderText || storeSettings?.legalName || 'MINIMARKET',
    footerText: ps?.receiptFooterText || '¡Gracias por su compra!',
  };
}

/** Rough thermal paper length estimate in millimeters for comparing presets */
export function estimateReceiptLengthMm(config: ResolvedReceiptConfig, itemCount: number): number {
  const lineH = config.density === 'ultra' ? 3.2 : config.density === 'compact' ? 3.8 : config.density === 'spacious' ? 5.1 : 4.4;
  const blockGap = config.density === 'ultra' ? 1.5 : config.density === 'compact' ? 2.5 : config.density === 'spacious' ? 5.2 : 3.6;

  let lines = 0;
  let blocksCount = 0;
  config.visibleBlocks.forEach(b => {
    blocksCount++;
    if (b === 'logo') lines += config.logoSize === 'sm' ? 2.2 : config.logoSize === 'lg' ? 4.4 : 3.2;
    else if (b === 'header') {
      lines += config.headerLayout === 'compact_inline' ? 1.6 : 2;
      if (config.showLegalDetails) lines += config.headerLayout === 'compact_inline' ? 1.2 : 2.6;
    } else if (b === 'meta') {
      lines += config.density === 'ultra' ? 1.6 : 2.2;
    } else if (b === 'items') {
      const perItem = config.itemLayout === 'detailed' ? 2.5 : config.itemLayout === 'two_line' ? 1.9 : 1.05;
      lines += Math.max(1, itemCount) * perItem;
    } else if (b === 'totals') {
      lines += 1.4; // TOTAL
      if (config.showTaxDetails) lines += config.showTaxInline ? 1 : 2;
      if (config.showPaymentMethod) lines += 1;
    } else if (b === 'tip') {
      lines += config.showTipInline ? 1.3 : 2.4;
    } else if (b === 'footer') {
      lines += 1.2;
    }
  });

  const paddingMm = (config.marginTop + config.marginBottom) * 0.264;
  const feedMm = config.feedLines * 3.8;
  const rawMm = lines * lineH + Math.max(0, blocksCount - 1) * blockGap + paddingMm + feedMm;
  return Math.round(rawMm);
}

/** Pad left/right text to fit a fixed thermal printer column width */
function formatRow(left: string, right: string, cols: number): string {
  const cleanLeft = left.replace(/\s+/g, ' ').trim();
  const cleanRight = right.trim();
  const maxLeft = Math.max(4, cols - cleanRight.length - 1);
  const clippedLeft = cleanLeft.length > maxLeft ? cleanLeft.slice(0, maxLeft - 1) + '…' : cleanLeft;
  const spaces = Math.max(1, cols - clippedLeft.length - cleanRight.length);
  return `${clippedLeft}${' '.repeat(spaces)}${cleanRight}\n`;
}

export interface EscPosReceiptInput {
  printSettings?: Partial<PrintSettings>;
  storeSettings?: Partial<StoreSettings>;
  title?: string;
  ticketLabel: string;
  dateStr: string;
  tableName?: string;
  serviceModeLabel?: string;
  scheduledTime?: string;
  deliveryAddress?: string;
  contactPhone?: string;
  paymentMethod?: string;
  customerData?: { taxId?: string; documentId?: string; name?: string; activity?: string; address?: string };
  items: Array<{
    quantity: number;
    name: string;
    unitPrice: number;
    saleByWeight?: boolean;
    modifiers?: Array<{ optionName: string }>;
    notes?: string;
  }>;
  total: number;
  logoEscPosBase64?: string | null;
}

export function buildEscPosReceiptData(input: EscPosReceiptInput): EscPosPrintChunk[] {
  const cfg = resolveReceiptConfig(input.printSettings, input.storeSettings);
  // Font B (compact/small) gives more characters per line; Font A is standard thermal width
  const effectiveCols = cfg.fontSize === 'xs' ? (cfg.paperSize === '80mm' ? 56 : 42) : cfg.cols;
  const sep = '-'.repeat(effectiveCols) + '\n';
  const taxPct = input.storeSettings?.taxPercentage ?? 19;
  const decimals = typeof window !== 'undefined' ? ((window as any).appCurrencyDecimals ?? 0) : 0;
  const fmt = (n: number) => `$${n.toLocaleString('es-CL', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
  const out: EscPosPrintChunk[] = ['\x1B\x40']; // ESC @ Init

  // Font selection: Font B for 'xs', Font A for 'sm'/'base'
  out.push(cfg.fontSize === 'xs' ? '\x1B\x4D\x01' : '\x1B\x4D\x00');

  // Line spacing ESC 3 n (tighter for eco/compact modes)
  if (cfg.density === 'ultra') out.push('\x1B\x33\x14');
  else if (cfg.density === 'compact') out.push('\x1B\x33\x18');
  else if (cfg.density === 'spacious') out.push('\x1B\x33\x24');
  else out.push('\x1B\x32'); // default line spacing

  const titleSizeOn = cfg.fontSize === 'base' ? '\x1D\x21\x11' : cfg.fontSize === 'sm' ? '\x1D\x21\x01' : '\x1D\x21\x00';
  const totalSizeOn = cfg.fontSize === 'base' ? '\x1D\x21\x01' : '\x1D\x21\x00';
  const sizeReset = '\x1D\x21\x00';

  cfg.visibleBlocks.forEach(block => {
    if (block === 'logo') {
      if (input.logoEscPosBase64) {
        out.push('\x1B\x61\x01'); // Center
        out.push({
          type: 'raw',
          format: 'command',
          flavor: 'base64',
          data: input.logoEscPosBase64,
        });
        if (cfg.density !== 'ultra') {
          out.push('\n');
        }
      }
      return;
    }

    if (block === 'header') {
      out.push('\x1B\x61\x01'); // Center
      if (cfg.headerLayout === 'compact_inline') {
        const headerLine = cfg.showLegalDetails && input.storeSettings?.taxId
          ? `${input.title || cfg.headerText} | ${input.storeSettings.taxId}`
          : (input.title || cfg.headerText);
        out.push('\x1B\x45\x01', `${headerLine}\n`, '\x1B\x45\x00');
        if (cfg.showLegalDetails && input.storeSettings?.legalAddress) {
          out.push(`${input.storeSettings.legalAddress}\n`);
        }
      } else {
        out.push('\x1B\x45\x01', titleSizeOn, `${input.title || cfg.headerText}\n`, sizeReset, '\x1B\x45\x00');
        if (cfg.showLegalDetails) {
          if (input.storeSettings?.taxActivity) out.push(`${input.storeSettings.taxActivity}\n`);
          if (input.storeSettings?.legalAddress) out.push(`${input.storeSettings.legalAddress}\n`);
          if (input.storeSettings?.taxId) out.push(`RUT: ${input.storeSettings.taxId}\n`);
        }
      }
    }

    if (block === 'meta') {
      out.push('\x1B\x61\x00', sep);
      if (cfg.density === 'ultra') {
        out.push(formatRow(input.ticketLabel, input.dateStr, effectiveCols));
      } else {
        out.push('\x1B\x61\x01'); // Center
        out.push(`${input.ticketLabel}\n`);
        out.push(`${input.dateStr}\n`);
        out.push('\x1B\x61\x00'); // Left
      }
      if (input.tableName) out.push(`MESA/REF: ${input.tableName}\n`);
      if (input.serviceModeLabel) out.push(`MODALIDAD: ${input.serviceModeLabel}\n`);
      if (input.scheduledTime) out.push(`ENTREGA: ${input.scheduledTime}\n`);
      if (input.deliveryAddress) out.push(`DIR: ${input.deliveryAddress}\n`);
      if (input.contactPhone) out.push(`TEL: ${input.contactPhone}\n`);
      const custRut = input.customerData?.taxId || input.customerData?.documentId;
      if (custRut) {
        out.push(`CLIENTE: ${input.customerData?.name || ''} (${custRut})\n`);
        if (input.customerData?.address) out.push(`DIR CLI: ${input.customerData.address}\n`);
      }
      out.push(sep);
    }

    if (block === 'items') {
      out.push('\x1B\x61\x00');
      input.items.forEach(item => {
        const lineTotal = item.unitPrice * item.quantity;
        const cleanQty = Math.round(item.quantity * 1000) / 1000;
        const qtyLabel = item.saleByWeight
          ? (cleanQty > 0 && cleanQty < 1
              ? `${Math.round(cleanQty * 1000)}g`
              : `${cleanQty.toLocaleString('es-CL', { minimumFractionDigits: 0, maximumFractionDigits: 3 })}kg`)
          : `${item.quantity}x`;
        if (cfg.itemLayout === 'single_line') {
          out.push(formatRow(`${qtyLabel} ${item.name}`, fmt(lineTotal), effectiveCols));
        } else if (cfg.itemLayout === 'two_line') {
          out.push(`${qtyLabel} ${item.name}\n`);
          out.push(formatRow(`  ${fmt(item.unitPrice)}${item.saleByWeight ? '/kg' : ' c/u'}`, fmt(lineTotal), effectiveCols));
        } else {
          out.push(`${qtyLabel} ${item.name}\n`);
          out.push(formatRow(`  ${item.saleByWeight ? qtyLabel : item.quantity} x ${fmt(item.unitPrice)}${item.saleByWeight ? '/kg' : ''}`, fmt(lineTotal), effectiveCols));
        }
        if (cfg.showItemModifiers && item.modifiers && item.modifiers.length > 0) {
          if (cfg.density === 'ultra' || cfg.density === 'compact') {
            out.push(`  +${item.modifiers.map(m => m.optionName).join(', ')}\n`);
          } else {
            item.modifiers.forEach(m => out.push(`  + ${m.optionName}\n`));
          }
        }
        if (cfg.showItemNotes && item.notes) {
          out.push(`  Nota: ${item.notes}\n`);
        }
        if (cfg.density === 'spacious') out.push('\n');
      });
    }

    if (block === 'totals') {
      out.push('\x1B\x61\x00', sep);
      if (cfg.showTaxDetails) {
        const netAmount = input.total / (1 + taxPct / 100);
        const taxAmount = input.total - netAmount;
        if (cfg.showTaxInline) {
          out.push(`Neto ${fmt(Math.round(netAmount))} | IVA(${taxPct}%) ${fmt(Math.round(taxAmount))}\n`);
        } else {
          out.push(formatRow('Neto', fmt(Math.round(netAmount)), effectiveCols));
          out.push(formatRow(`IVA (${taxPct}%)`, fmt(Math.round(taxAmount)), effectiveCols));
        }
      }
      out.push('\x1B\x45\x01', totalSizeOn, formatRow('TOTAL', fmt(input.total), effectiveCols), sizeReset, '\x1B\x45\x00');
      if (cfg.showPaymentMethod && input.paymentMethod) {
        out.push(`Pago: ${input.paymentMethod}\n`);
      }
    }

    if (block === 'tip') {
      const tip = Math.round(input.total * 0.1);
      out.push('\x1B\x61\x01', sep);
      if (cfg.showTipInline) {
        out.push(`Prop. 10%: ${fmt(tip)} (Tot: ${fmt(input.total + tip)})\n`);
      } else {
        out.push(`Propina Sugerida (10%): ${fmt(tip)}\n`);
        out.push(`Total con Propina: ${fmt(input.total + tip)}\n`);
      }
    }

    if (block === 'footer') {
      out.push('\x1B\x61\x01', sep, `${cfg.footerText}\n`);
    }
  });

  if (cfg.feedLines > 0) {
    out.push('\n'.repeat(cfg.feedLines));
  }
  out.push('\x1D\x56\x00'); // GS V 0 Full cut
  return out;
}
