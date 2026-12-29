import type { BusinessType } from '../types';

import bistroWoodImg from '../assets/images/menu_bg_bistro_wood_1798515247423.jpg';
import marbleGoldImg from '../assets/images/menu_bg_marble_gold_1798515248781.jpg';
import darkSlateImg from '../assets/images/menu_bg_dark_slate_1798515248871.jpg';
import terracottaLinenImg from '../assets/images/menu_bg_terracotta_linen_1798515249147.jpg';
import botanicalSageImg from '../assets/images/menu_bg_botanical_sage_1798515250896.jpg';
import midnightEspressoImg from '../assets/images/menu_bg_midnight_espresso_1798515250081.jpg';

export type MenuBackgroundPresetId =
  | 'none'
  | 'marble_gold'
  | 'bistro_wood'
  | 'dark_slate'
  | 'terracotta_linen'
  | 'botanical_sage'
  | 'midnight_espresso';

export interface MenuBackgroundPreset {
  id: MenuBackgroundPresetId;
  name: string;
  subtitle: string;
  imageUrl?: string;
  tone: 'light' | 'dark' | 'adaptive';
  recommendedFor: BusinessType[];
  lightScrim: string;
  darkScrim: string;
}

export const DEFAULT_MENU_BACKGROUND: MenuBackgroundPresetId = 'none';

export const MENU_BACKGROUND_PRESETS: MenuBackgroundPreset[] = [
  {
    id: 'none',
    name: 'Minimalista (Ambiental)',
    subtitle: 'Fondo limpio con luz ambiental según tu paleta',
    tone: 'adaptive',
    recommendedFor: ['generic', 'pharmacy'],
    lightScrim: '',
    darkScrim: '',
  },
  {
    id: 'marble_gold',
    name: 'Mármol & Oro',
    subtitle: 'Luminoso y sofisticado para cafeterías y pastelerías',
    imageUrl: marbleGoldImg,
    tone: 'light',
    recommendedFor: ['restaurant', 'pharmacy'],
    lightScrim: 'linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(248,250,252,0.62) 100%)',
    darkScrim: 'linear-gradient(180deg, rgba(10,17,40,0.72) 0%, rgba(7,13,31,0.86) 100%)',
  },
  {
    id: 'bistro_wood',
    name: 'Madera Bistró',
    subtitle: 'Nogal cálido ideal para restaurantes y sandwicherías',
    imageUrl: bistroWoodImg,
    tone: 'dark',
    recommendedFor: ['restaurant'],
    lightScrim: 'linear-gradient(180deg, rgba(248,244,238,0.68) 0%, rgba(241,234,225,0.82) 100%)',
    darkScrim: 'linear-gradient(180deg, rgba(18,12,8,0.45) 0%, rgba(12,8,6,0.72) 100%)',
  },
  {
    id: 'dark_slate',
    name: 'Pizarra Oscura',
    subtitle: 'Elegante y moderna con luz cálida lateral',
    imageUrl: darkSlateImg,
    tone: 'dark',
    recommendedFor: ['restaurant'],
    lightScrim: 'linear-gradient(180deg, rgba(244,244,246,0.72) 0%, rgba(235,237,241,0.84) 100%)',
    darkScrim: 'linear-gradient(180deg, rgba(12,13,16,0.42) 0%, rgba(8,9,12,0.70) 100%)',
  },
  {
    id: 'terracotta_linen',
    name: 'Lino Terracota',
    subtitle: 'Textura artesanal con sombras de olivo al sol',
    imageUrl: terracottaLinenImg,
    tone: 'light',
    recommendedFor: ['restaurant', 'generic'],
    lightScrim: 'linear-gradient(180deg, rgba(252,247,242,0.48) 0%, rgba(248,240,232,0.72) 100%)',
    darkScrim: 'linear-gradient(180deg, rgba(24,16,12,0.70) 0%, rgba(16,11,8,0.84) 100%)',
  },
  {
    id: 'botanical_sage',
    name: 'Salvia Botánico',
    subtitle: 'Fresco y natural para minimarkets y cocina saludable',
    imageUrl: botanicalSageImg,
    tone: 'light',
    recommendedFor: ['generic', 'pharmacy'],
    lightScrim: 'linear-gradient(180deg, rgba(244,248,245,0.40) 0%, rgba(238,244,240,0.68) 100%)',
    darkScrim: 'linear-gradient(180deg, rgba(8,20,16,0.70) 0%, rgba(6,15,12,0.84) 100%)',
  },
  {
    id: 'midnight_espresso',
    name: 'Noche & Bokeh',
    subtitle: 'Atmósfera nocturna para bares, cafés de especialidad y lounge',
    imageUrl: midnightEspressoImg,
    tone: 'dark',
    recommendedFor: ['restaurant'],
    lightScrim: 'linear-gradient(180deg, rgba(241,245,249,0.76) 0%, rgba(226,232,240,0.88) 100%)',
    darkScrim: 'linear-gradient(180deg, rgba(6,10,20,0.34) 0%, rgba(5,8,16,0.72) 100%)',
  },
];

export function resolveMenuBackgroundPreset(
  presetId?: string | null
): MenuBackgroundPreset {
  const found = MENU_BACKGROUND_PRESETS.find((p) => p.id === presetId);
  return found || MENU_BACKGROUND_PRESETS[0];
}
