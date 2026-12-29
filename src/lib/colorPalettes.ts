import { BusinessType } from '../types';

export type ColorPaletteId =
  | 'classic-gold'
  | 'bistro-terracotta'
  | 'market-emerald'
  | 'pharmacy-teal'
  | 'modern-indigo';

export interface ColorPaletteDefinition {
  id: ColorPaletteId;
  name: string;
  subtitle: string;
  recommendedFor: BusinessType[];
  swatches: {
    lightCanvas: string;
    lightAccent: string;
    darkCanvas: string;
    darkAccent: string;
  };
}

export const DEFAULT_COLOR_PALETTE: ColorPaletteId = 'classic-gold';
export const COLOR_PALETTE_STORAGE_KEY = 'si360_color_palette';

export const COLOR_PALETTES: ColorPaletteDefinition[] = [
  {
    id: 'classic-gold',
    name: 'Oro Ejecutivo',
    subtitle: 'Clásico y elegante para cualquier negocio',
    recommendedFor: [],
    swatches: {
      lightCanvas: '#f1f5f9',
      lightAccent: '#f59e0b',
      darkCanvas: '#0A1128',
      darkAccent: '#FFB800',
    },
  },
  {
    id: 'bistro-terracotta',
    name: 'Terracota Bistró',
    subtitle: 'Cálido y apetitoso para restaurantes y cafeterías',
    recommendedFor: ['restaurant'],
    swatches: {
      lightCanvas: '#f7f3ef',
      lightAccent: '#c2410c',
      darkCanvas: '#1c1411',
      darkAccent: '#fb923c',
    },
  },
  {
    id: 'market-emerald',
    name: 'Verde Mercado',
    subtitle: 'Fresco y natural para mini markets y almacenes',
    recommendedFor: ['generic'],
    swatches: {
      lightCanvas: '#f2f7f4',
      lightAccent: '#047857',
      darkCanvas: '#0a1a15',
      darkAccent: '#34d399',
    },
  },
  {
    id: 'pharmacy-teal',
    name: 'Azul Clínico',
    subtitle: 'Limpio y confiable para farmacias y salud',
    recommendedFor: ['pharmacy'],
    swatches: {
      lightCanvas: '#f0f6f8',
      lightAccent: '#0e7490',
      darkCanvas: '#091920',
      darkAccent: '#22d3ee',
    },
  },
  {
    id: 'modern-indigo',
    name: 'Índigo Estudio',
    subtitle: 'Sobrio y moderno para retail y servicios',
    recommendedFor: [],
    swatches: {
      lightCanvas: '#f3f4fa',
      lightAccent: '#4338ca',
      darkCanvas: '#0f1024',
      darkAccent: '#818cf8',
    },
  },
];

export function isValidColorPaletteId(value: unknown): value is ColorPaletteId {
  return (
    typeof value === 'string' &&
    COLOR_PALETTES.some((p) => p.id === value)
  );
}

export function resolveColorPalette(value: unknown): ColorPaletteId {
  return isValidColorPaletteId(value) ? value : DEFAULT_COLOR_PALETTE;
}

export function getStoredColorPalette(): ColorPaletteId {
  if (typeof window === 'undefined') return DEFAULT_COLOR_PALETTE;
  try {
    return resolveColorPalette(window.localStorage.getItem(COLOR_PALETTE_STORAGE_KEY));
  } catch {
    return DEFAULT_COLOR_PALETTE;
  }
}

export function applyColorPaletteToDocument(paletteId: ColorPaletteId) {
  if (typeof document === 'undefined') return;
  const safeId = resolveColorPalette(paletteId);
  document.documentElement.setAttribute('data-palette', safeId);
  try {
    window.localStorage.setItem(COLOR_PALETTE_STORAGE_KEY, safeId);
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

export const AMBIENT_LIGHT_STORAGE_KEY = 'si360_ambient_light';

export function getStoredAmbientLight(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(AMBIENT_LIGHT_STORAGE_KEY);
    if (raw === 'off' || raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function applyAmbientLightToDocument(enabled: boolean) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-ambient', enabled ? 'on' : 'off');
  try {
    window.localStorage.setItem(AMBIENT_LIGHT_STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}
