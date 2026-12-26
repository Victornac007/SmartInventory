import React from 'react';
import { Store, Pill, ChefHat } from 'lucide-react';
import type { BusinessType } from '../types';
import { COLOR_PALETTES, type ColorPaletteId } from './colorPalettes';

import minimarketImg from '../assets/images/vertical_minimarket_scanner_1798242745397.jpg';
import pharmacyImg from '../assets/images/vertical_pharmacy_control_1798242743151.jpg';
import restaurantImg from '../assets/images/vertical_restaurant_pos_1798242743633.jpg';

export interface InitialTenantSettings {
  colorPalette?: ColorPaletteId;
  logoUrl?: string;
  logoUpdatedAt?: string;
}

export interface TenantBusinessOption {
  id: BusinessType;
  label: string;
  shortLabel: string;
  tagline: string;
  description: string;
  image: string;
  imageAlt: string;
  icon: React.FC<{ size?: number; className?: string }>;
  defaultPalette: ColorPaletteId;
  modules: string[];
  sampleReceiptItems: Array<{ qty: string; name: string; price: string }>;
  sampleTotal: string;
  sampleNet: string;
  sampleTax: string;
  placeholderName: string;
}

export const TENANT_BUSINESS_OPTIONS: TenantBusinessOption[] = [
  {
    id: 'generic',
    label: 'Tienda / Mini Market',
    shortLabel: 'Minimarket',
    tagline: 'Venta rápida, balanza y facturas',
    description: 'Ideal para almacenes, abarrotes, minimarkets y comercios con alto flujo en caja.',
    image: minimarketImg,
    imageAlt: 'Escáner de productos en mostrador de minimarket',
    icon: Store,
    defaultPalette: 'market-emerald',
    modules: [
      'POS con escáner de cámara y código de barras',
      'Venta fraccionada por peso y granel',
      'Importación de facturas a stock y márgenes',
    ],
    sampleReceiptItems: [
      { qty: '0,85 kg', name: 'Pan Masa Madre', price: '$3.145' },
      { qty: '2x', name: 'Leche Entera 1L', price: '$2.380' },
    ],
    sampleNet: '$4.643',
    sampleTax: '$882',
    sampleTotal: '$5.525',
    placeholderName: 'Ej. Mercado del Barrio',
  },
  {
    id: 'pharmacy',
    label: 'Farmacia',
    shortLabel: 'Farmacia',
    tagline: 'Recetas, lotes y vencimientos',
    description: 'Control clínico de inventario, búsqueda por principio activo y trazabilidad sanitaria.',
    image: pharmacyImg,
    imageAlt: 'Control de medicamentos y estantería de farmacia',
    icon: Pill,
    defaultPalette: 'pharmacy-teal',
    modules: [
      'Búsqueda por principio activo y SKU',
      'Control de recetas médicas y lotes',
      'Alertas de vencimiento y stock crítico',
    ],
    sampleReceiptItems: [
      { qty: '1x', name: 'Paracetamol 500 mg', price: '$2.990' },
      { qty: '1x', name: 'Vitamina C Eferv.', price: '$4.500' },
    ],
    sampleNet: '$6.294',
    sampleTax: '$1.196',
    sampleTotal: '$7.490',
    placeholderName: 'Ej. Farmacia Salud+',
  },
  {
    id: 'restaurant',
    label: 'Restaurante / Comida',
    shortLabel: 'Restaurante',
    tagline: 'Mesas, cocina y recetas',
    description: 'Diseñado para salones, cafeterías, bares y dark kitchens con atención en mesa o mostrador.',
    image: restaurantImg,
    imageAlt: 'Atención de mesas y punto de venta en restaurante',
    icon: ChefHat,
    defaultPalette: 'bistro-terracotta',
    modules: [
      'Plano de mesas y comandas en vivo (KDS)',
      'Descuento automático de insumos por receta',
      'División de cuentas, propinas y caja',
    ],
    sampleReceiptItems: [
      { qty: '2x', name: 'Hamburguesa Clásica', price: '$13.000' },
      { qty: '1x', name: 'Papas Artesanales', price: '$3.500' },
    ],
    sampleNet: '$13.866',
    sampleTax: '$2.634',
    sampleTotal: '$16.500',
    placeholderName: 'Ej. Bistró Central',
  },
];

export function getTenantBusinessOption(id: string | undefined): TenantBusinessOption {
  return TENANT_BUSINESS_OPTIONS.find((opt) => opt.id === id) || TENANT_BUSINESS_OPTIONS[0];
}

export function getRecommendedPaletteForType(type: BusinessType): ColorPaletteId {
  const recommended = COLOR_PALETTES.find((p) => p.recommendedFor.includes(type));
  return recommended?.id || 'classic-gold';
}

export function buildStoreInitials(name: string, fallback: string): string {
  const cleaned = name.trim();
  if (!cleaned) return fallback.slice(0, 2).toUpperCase();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}
