import { PrintSettings } from '../types';

export type KitchenFontScale = 1 | 2 | 3 | 4 | 5 | 6;

export interface KitchenFontLevelConfig {
  level: KitchenFontScale;
  label: string;
  shortLabel: string;
  escPosRatio: string;
  description: string;
  // Comando ESC/POS GS ! n uniforme para TODA la comanda (encabezado, datos, fecha, productos, modificadores, notas y pie)
  escPosSize: string;
  escPosHeader: string;
  escPosMain: string;
  escPosSub: string;
  // Clase Tailwind uniforme para toda la comanda en vista previa e impresión de navegador
  textClass: string;
  headerClass: string;
  sectionBadgeClass: string;
  metaClass: string;
  tableClass: string;
  qtyClass: string;
  itemClass: string;
  subClass: string;
  dateClass: string;
  footerClass: string;
}

function makeUniformLevel(
  level: KitchenFontScale,
  label: string,
  shortLabel: string,
  escPosRatio: string,
  description: string,
  escPosSize: string,
  textClass: string
): KitchenFontLevelConfig {
  return {
    level,
    label,
    shortLabel,
    escPosRatio,
    description,
    escPosSize,
    escPosHeader: escPosSize,
    escPosMain: escPosSize,
    escPosSub: escPosSize,
    textClass,
    headerClass: textClass,
    sectionBadgeClass: textClass,
    metaClass: textClass,
    tableClass: textClass,
    qtyClass: textClass,
    itemClass: textClass,
    subClass: textClass,
    dateClass: textClass,
    footerClass: textClass,
  };
}

export const KITCHEN_FONT_LEVELS: Record<KitchenFontScale, KitchenFontLevelConfig> = {
  1: makeUniformLevel(
    1,
    'Estándar',
    '1x1',
    '1x ancho × 1x alto',
    'Toda la comanda en tamaño normal estándar (compacto).',
    '\x1D\x21\x00',
    'text-sm print:text-sm'
  ),
  2: makeUniformLevel(
    2,
    'Mediano (Doble Alto)',
    '1x2',
    '1x ancho × 2x alto',
    'Toda la comanda en doble altura para mejor lectura.',
    '\x1D\x21\x01',
    'text-base print:text-lg'
  ),
  3: makeUniformLevel(
    3,
    'Grande',
    '2x2',
    '2x ancho × 2x alto',
    'Toda la comanda en doble ancho y doble alto.',
    '\x1D\x21\x11',
    'text-xl print:text-2xl'
  ),
  4: makeUniformLevel(
    4,
    'Extra Grande',
    '2x3',
    '2x ancho × 3x alto',
    'Toda la comanda en doble ancho y triple alto.',
    '\x1D\x21\x12',
    'text-2xl print:text-3xl'
  ),
  5: makeUniformLevel(
    5,
    'Muy Grande (Baja Visión)',
    '3x3',
    '3x ancho × 3x alto',
    'Toda la comanda en triple ancho y triple alto.',
    '\x1D\x21\x22',
    'text-3xl print:text-4xl'
  ),
  6: makeUniformLevel(
    6,
    'Máximo (Gigante)',
    '4x4',
    '4x ancho × 4x alto',
    'Toda la comanda en tamaño máximo térmico (4× ancho y 4× alto).',
    '\x1D\x21\x33',
    'text-4xl print:text-5xl'
  ),
};

export const KITCHEN_FONT_LEVEL_LIST: KitchenFontLevelConfig[] = [
  KITCHEN_FONT_LEVELS[1],
  KITCHEN_FONT_LEVELS[2],
  KITCHEN_FONT_LEVELS[3],
  KITCHEN_FONT_LEVELS[4],
  KITCHEN_FONT_LEVELS[5],
  KITCHEN_FONT_LEVELS[6],
];

export function clampKitchenFontScale(value: number): KitchenFontScale {
  if (value <= 1) return 1;
  if (value >= 6) return 6;
  return Math.round(value) as KitchenFontScale;
}

export function resolveKitchenFontScale(printSettings?: Partial<PrintSettings>): KitchenFontScale {
  if (typeof printSettings?.kitchenFontScale === 'number' && !Number.isNaN(printSettings.kitchenFontScale)) {
    return clampKitchenFontScale(printSettings.kitchenFontScale);
  }
  switch (printSettings?.kitchenFontSize) {
    case 'sm':
      return 1;
    case 'base':
      return 2;
    case 'lg':
      return 3;
    case 'xl':
      return 4;
    default:
      return 3;
  }
}

export function getKitchenFontConfig(scale: number): KitchenFontLevelConfig {
  return KITCHEN_FONT_LEVELS[clampKitchenFontScale(scale)];
}

export function scaleToLegacyKitchenFontSize(scale: KitchenFontScale): 'sm' | 'base' | 'lg' | 'xl' {
  if (scale <= 1) return 'sm';
  if (scale === 2) return 'base';
  if (scale === 3) return 'lg';
  return 'xl';
}
