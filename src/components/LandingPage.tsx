import React, { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import {
  Loader2,
  ArrowRight,
  ChevronDown,
  ScanBarcode,
  ReceiptText,
  ChefHat,
  Store,
  Wallet,
  ShieldCheck,
  Palette,
  WifiOff,
  Check,
  Scale,
  Users,
  FileSpreadsheet,
  Camera,
  MonitorPlay,
  CreditCard,
  Gift,
  BarChart3,
  Clock,
} from 'lucide-react';
import { auth } from '../firebase';
import { BrandLogo } from './BrandLogo';
import { cn } from '../lib/utils';

import heroCommerceImg from '../assets/images/hero_si360_commerce_1798242743048.jpg';
import restaurantPosImg from '../assets/images/vertical_restaurant_pos_1798242743633.jpg';
import minimarketScannerImg from '../assets/images/vertical_minimarket_scanner_1798242745397.jpg';
import pharmacyControlImg from '../assets/images/vertical_pharmacy_control_1798242743151.jpg';

type VerticalId = 'restaurant' | 'retail' | 'pharmacy';
type FinanceTabId = 'cash' | 'agreements' | 'loyalty';
type LandingPaletteId = 'gold' | 'terracotta' | 'emerald' | 'teal' | 'indigo';

interface VerticalConfig {
  id: VerticalId;
  tabLabel: string;
  headline: string;
  summary: string;
  image: string;
  imageAlt: string;
  fallbackLabel: string;
  modules: string[];
  outcomes: Array<{ title: string; detail: string }>;
}

const LANDING_PALETTES: Array<{
  id: LandingPaletteId;
  label: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  onAccent: string;
}> = [
  {
    id: 'gold',
    label: 'Oro Clásico',
    accent: '#f5b014',
    accentSoft: 'rgba(245, 176, 20, 0.14)',
    accentBorder: 'rgba(245, 176, 20, 0.34)',
    onAccent: '#0f172a',
  },
  {
    id: 'terracotta',
    label: 'Bistró',
    accent: '#fb923c',
    accentSoft: 'rgba(251, 146, 60, 0.14)',
    accentBorder: 'rgba(251, 146, 60, 0.34)',
    onAccent: '#0f172a',
  },
  {
    id: 'emerald',
    label: 'Market',
    accent: '#34d399',
    accentSoft: 'rgba(52, 211, 153, 0.14)',
    accentBorder: 'rgba(52, 211, 153, 0.34)',
    onAccent: '#062016',
  },
  {
    id: 'teal',
    label: 'Farmacia',
    accent: '#22d3ee',
    accentSoft: 'rgba(34, 211, 238, 0.14)',
    accentBorder: 'rgba(34, 211, 238, 0.34)',
    onAccent: '#042029',
  },
  {
    id: 'indigo',
    label: 'Índigo',
    accent: '#818cf8',
    accentSoft: 'rgba(129, 140, 248, 0.16)',
    accentBorder: 'rgba(129, 140, 248, 0.38)',
    onAccent: '#0f172a',
  },
];

const VERTICALS: VerticalConfig[] = [
  {
    id: 'restaurant',
    tabLabel: 'Restaurantes y cafeterías',
    headline: 'Del salón a la cocina sin perder ni una comanda',
    summary:
      'Organiza mesas, pedidos para llevar, delivery y pantallas de cocina sincronizadas al segundo. Descuenta recetas e ingredientes automáticamente en cada venta.',
    image: restaurantPosImg,
    imageAlt: 'Cocina de restaurante con monitor digital de pedidos y garzón tomando comanda en tablet',
    fallbackLabel: 'Operación de restaurante y cocina digital',
    modules: ['Plano de mesas', 'Monitor KDS', 'Recetas e insumos', 'Mostrador y delivery', 'Cartelería digital'],
    outcomes: [
      {
        title: 'Enrutamiento automático por estación',
        detail: 'Cada plato o bebida llega al instante a cocina, barra o parrilla con alertas visuales de tiempo.',
      },
      {
        title: 'Control real de mermas y costos',
        detail: 'Define recetas por plato para descontar gramos, mililitros o unidades al momento del cobro.',
      },
      {
        title: 'Cuentas divididas y múltiples pagos',
        detail: 'Cobra efectivo, tarjeta, transferencias o convenios corporativos sin frenar el servicio.',
      },
    ],
  },
  {
    id: 'retail',
    tabLabel: 'Tiendas y mini markets',
    headline: 'Cobra más rápido con tu celular y repón en minutos',
    summary:
      'Escanea códigos de barras desde la cámara del teléfono o con lector USB/Bluetooth, vende productos a granel por peso y carga tus facturas de compra en foto o PDF.',
    image: minimarketScannerImg,
    imageAlt: 'Dueña de mini market escaneando un código de barras con la cámara del celular en el mostrador',
    fallbackLabel: 'Cobro rápido y control para mini markets',
    modules: ['Escáner de cámara', 'Venta por peso (kg/g)', 'Importar facturas', 'Impresión térmica', 'Stock mínimo'],
    outcomes: [
      {
        title: 'Sin hardware costoso para empezar',
        detail: 'Convierte cualquier teléfono en lector de código de barras continuo para caja o inventario.',
      },
      {
        title: 'Actualiza stock desde la factura',
        detail: 'Fotografía o sube el PDF del proveedor, revisa cantidades y costos, y suma el stock en un clic.',
      },
      {
        title: 'Vende por unidad o por peso',
        detail: 'Configura productos en kilos o gramos para fiambres, frutas, panadería o frutos secos.',
      },
    ],
  },
  {
    id: 'pharmacy',
    tabLabel: 'Farmacias y salud',
    headline: 'Trazabilidad por lote, vencimiento y receta en un solo panel',
    summary:
      'Registra principios activos, laboratorios, presentaciones y lotes desde cada ingreso de factura para vender con orden, cumplir requerimientos y evitar pérdidas por vencimiento.',
    image: pharmacyControlImg,
    imageAlt: 'Profesional de farmacia revisando existencias en tablet frente a estanterías ordenadas',
    fallbackLabel: 'Control de inventario y vencimientos para farmacia',
    modules: ['Lotes y vencimientos', 'Principio activo', 'Laboratorios', 'Alertas de reposición', 'Auditoría de caja'],
    outcomes: [
      {
        title: 'Fichas diseñadas para salud',
        detail: 'Marca productos con receta, laboratorio, presentación y búsqueda instantánea por principio activo.',
      },
      {
        title: 'Registro exacto de cada ingreso',
        detail: 'Asocia número de lote y fecha de vencimiento al actualizar existencias manualmente o por factura.',
      },
      {
        title: 'Permisos separados por rol',
        detail: 'Define exactamente quién puede vender, ajustar inventario, modificar precios o cerrar turnos.',
      },
    ],
  },
];

const FINANCE_TABS: Array<{
  id: FinanceTabId;
  label: string;
  icon: React.FC<{ size?: number; className?: string; style?: React.CSSProperties }>;
  title: string;
  description: string;
  points: string[];
}> = [
  {
    id: 'cash',
    label: 'Cajas y turnos',
    icon: Wallet,
    title: 'Aperturas, arqueos y cierres sin sorpresas',
    description:
      'Lleva cada peso desde el inicio del turno hasta el cierre diario. Registra retiros, ingresos extraordinarios, gastos operativos y compara el esperado contra el efectivo contado.',
    points: ['Sesiones por cajero y caja', 'Gastos operativos clasificados', 'Exportación CSV de resumen fiscal'],
  },
  {
    id: 'agreements',
    label: 'Convenios y créditos',
    icon: CreditCard,
    title: 'Cuentas corrientes para clientes y empresas',
    description:
      'Gestiona líneas de crédito personal y convenios corporativos con vales o cuenta corriente, políticas de exceso y conciliación clara de cargos y abonos.',
    points: ['Límites de crédito por cliente', 'Control de vales y empresas', 'Historial claro de movimientos'],
  },
  {
    id: 'loyalty',
    label: 'Lealtad y analíticas',
    icon: Gift,
    title: 'Premia la recompra y decide con datos reales',
    description:
      'Activa campañas de fidelización acumulando progreso por cliente mientras consultas tus productos más vendidos, horas punta, márgenes e historial de costos.',
    points: ['Campañas de premios configurables', 'Historial automático de costos', 'Comparativas por periodo y categoría'],
  },
];

const ONBOARDING_STEPS = [
  {
    number: '01',
    title: 'Crea tu cuenta y elige tu rubro',
    desc: 'Inicia con Google en segundos y selecciona restaurante, mini market o farmacia. El sistema adapta los módulos y el diseño al instante.',
  },
  {
    number: '02',
    title: 'Carga tu inventario sin digitación eterna',
    desc: 'Agrega productos con la cámara del celular o sube fotos y PDFs de tus facturas de proveedor para poblar existencias y costos.',
  },
  {
    number: '03',
    title: 'Abre caja y opera con tu equipo',
    desc: 'Asigna roles a cajeros, bodega, garzones o cocina. Cada venta descuenta stock y alimenta tus reportes financieros en tiempo real.',
  },
];

const PLAN_TIERS = [
  {
    name: 'Inicio',
    audience: 'Para un local que quiere dejar el papel y las planillas',
    highlights: [
      'Punto de venta (POS) y caja diaria',
      'Inventario con alertas de stock mínimo',
      'Escáner de código de barras con cámara',
      'Importación de facturas (foto o PDF)',
      'Modo claro/oscuro y 5 paletas de color',
    ],
    ctaLabel: 'Empezar con Inicio',
    featured: false,
  },
  {
    name: 'Operación completa',
    audience: 'Para negocios con alto movimiento, equipo y turnos',
    highlights: [
      'Todo lo incluido en Inicio',
      'Gestión de mesas y monitor de cocina (KDS)',
      'Mostrador, delivery e impresión térmica',
      'Control de flujo de caja y gastos operativos',
      'Clientes, créditos, convenios y lealtad',
    ],
    ctaLabel: 'Probar operación completa',
    featured: true,
  },
  {
    name: 'Multi-local',
    audience: 'Para marcas y cadenas que administran varias sucursales',
    highlights: [
      'Todo lo incluido en Operación completa',
      'Panel de administración por sucursal',
      'Roles y permisos personalizados por usuario',
      'Bitácora de auditoría y reportes comparativos',
      'Cartelería digital sincronizada para pantallas',
    ],
    ctaLabel: 'Crear cuenta multi-local',
    featured: false,
  },
];

const FAQS = [
  {
    q: '¿Necesito comprar lectores o computadores especiales?',
    a: 'No. SI360 funciona en cualquier navegador moderno (computador, tablet o teléfono). Puedes escanear códigos de barras directamente con la cámara del celular, y si ya tienes lectores USB/Bluetooth o impresoras térmicas, también son compatibles.',
  },
  {
    q: '¿Cómo funciona la carga de facturas de proveedores?',
    a: 'Toma una foto desde tu teléfono o sube el archivo PDF de la factura. El sistema extrae proveedor, folio, fecha, productos, cantidades, costos y lotes/vencimientos cuando aparecen. Siempre revisas y vinculas cada línea antes de modificar tu inventario.',
  },
  {
    q: '¿Sirve solo para restaurantes o también para tiendas y farmacias?',
    a: 'Está diseñado para los tres rubros. Al configurar tu local puedes activar mesas y cocina (KDS) para restaurantes; escáner continuo y venta por peso para tiendas y mini markets; o lotes, vencimientos y principio activo para farmacias.',
  },
  {
    q: '¿Qué pasa si se corta internet durante el turno?',
    a: 'SI360 mantiene caché local persistente en tu dispositivo para que la interfaz siga respondiendo y se sincronice automáticamente con la nube en cuanto regrese la conexión.',
  },
  {
    q: '¿Puedo limitar qué ve cada empleado?',
    a: 'Sí. Incluye roles como administrador, cajero, bodega, cocina, garzón y reparto, además de permisos personalizables por módulo y registro de auditoría de cambios.',
  },
];

function ResilientImage({
  src,
  alt,
  fallbackLabel,
  className,
}: {
  src: string;
  alt: string;
  fallbackLabel: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={cn(
          'w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center bg-slate-900 text-slate-300',
          className
        )}
      >
        <Store size={32} className="opacity-60" />
        <span className="text-sm font-medium">{fallbackLabel}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function LandingPage({ error }: { error?: string | null }) {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [activeVertical, setActiveVertical] = useState<VerticalId>('retail');
  const [activeFinanceTab, setActiveFinanceTab] = useState<FinanceTabId>('cash');
  const [activePaletteId, setActivePaletteId] = useState<LandingPaletteId>('gold');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const palette = LANDING_PALETTES.find((p) => p.id === activePaletteId) || LANDING_PALETTES[0];
  const currentVertical = VERTICALS.find((v) => v.id === activeVertical) || VERTICALS[0];
  const currentFinance = FINANCE_TABS.find((t) => t.id === activeFinanceTab) || FINANCE_TABS[0];

  const handleSignIn = () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    signInWithPopup(auth, new GoogleAuthProvider())
      .catch((err) => {
        if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
          console.error('Sign in error:', err);
        }
      })
      .finally(() => {
        setIsSigningIn(false);
      });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const paletteVars = {
    '--lp-accent': palette.accent,
    '--lp-accent-soft': palette.accentSoft,
    '--lp-accent-border': palette.accentBorder,
    '--lp-on-accent': palette.onAccent,
  } as React.CSSProperties;

  return (
    <div
      style={paletteVars}
      className="min-h-screen bg-[#0a0f1c] text-slate-100 font-sans overflow-x-hidden flex flex-col selection:bg-[var(--lp-accent)] selection:text-[var(--lp-on-accent)]"
    >
      {/* Top Bar Contract: exactly 3 zones (wordmark — 4 concise links — 1 primary action) */}
      <header className="sticky top-0 z-50 w-full bg-[#0a0f1c]/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 md:h-20 flex items-center justify-between gap-8">
          <a
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            <BrandLogo size="sm" />
            <span>SI360</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            {[
              { id: 'rubros', label: 'Rubros' },
              { id: 'capacidades', label: 'Capacidades' },
              { id: 'como-funciona', label: 'Cómo funciona' },
              { id: 'planes', label: 'Planes' },
            ].map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollToSection(link.id)}
                className="hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer relative group py-1"
              >
                {link.label}
                <span className="block h-[1px] w-0 group-hover:w-full bg-[var(--lp-accent)] transition-all duration-200 mt-0.5" />
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={handleSignIn}
            disabled={isSigningIn}
            style={{ backgroundColor: 'var(--lp-accent)', color: 'var(--lp-on-accent)' }}
            className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-transform duration-150 hover:brightness-105 active:scale-[0.97] disabled:opacity-60 flex items-center gap-2 cursor-pointer"
          >
            {isSigningIn ? <Loader2 size={15} className="animate-spin" /> : 'Comenzar gratis'}
          </button>
        </div>
      </header>

      <main id="inicio" className="flex-1">
        {error && (
          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-6">
            <div className="p-4 bg-red-500/10 border border-red-500/25 text-red-300 rounded-xl text-sm font-medium text-center">
              {error}
            </div>
          </div>
        )}

        {/* HERO: balanced 2-column split with dominant 16:9 editorial visual */}
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="text-xs sm:text-sm font-medium text-slate-400 mb-5 flex flex-wrap items-center gap-x-2.5 gap-y-1"
              >
                <span>Restaurantes</span>
                <span aria-hidden="true">·</span>
                <span>Mini Markets</span>
                <span aria-hidden="true">·</span>
                <span>Farmacias</span>
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
                style={{ fontSize: 'clamp(2.35rem, 4.1vw, 3.75rem)', textWrap: 'balance' }}
                className="font-extrabold tracking-tight text-white leading-[1.08] max-w-2xl"
              >
                Vende, controla tu stock y cuadra tu caja desde un solo lugar
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="mt-6 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl"
              >
                SI360 reúne punto de venta, escáner de código de barras con la cámara del celular, carga de facturas por foto o PDF, monitor de cocina y control financiero en la nube.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={isSigningIn}
                  style={{ backgroundColor: 'var(--lp-accent)', color: 'var(--lp-on-accent)' }}
                  className="px-7 py-3.5 rounded-xl text-sm sm:text-base font-bold transition-transform duration-150 hover:brightness-105 active:scale-[0.97] disabled:opacity-60 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  {isSigningIn ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Conectando...
                    </>
                  ) : (
                    <>
                      Crear cuenta gratis con Google
                      <ArrowRight size={17} />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('capacidades')}
                  className="px-4 py-3 text-sm font-semibold text-slate-300 hover:text-white transition-colors duration-150 whitespace-nowrap cursor-pointer flex items-center justify-center gap-1.5"
                >
                  Ver todas las funciones
                  <ChevronDown size={15} />
                </button>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.24 }}
                className="mt-9 pt-6 border-t border-white/[0.08] flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs sm:text-sm text-slate-400"
              >
                <span className="flex items-center gap-1.5">
                  <Check size={14} style={{ color: 'var(--lp-accent)' }} />
                  Sin hardware obligatorio
                </span>
                <span className="flex items-center gap-1.5">
                  <Check size={14} style={{ color: 'var(--lp-accent)' }} />
                  Caché offline automática
                </span>
                <span className="flex items-center gap-1.5">
                  <Check size={14} style={{ color: 'var(--lp-accent)' }} />
                  Multi-usuario y roles
                </span>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-white/10 min-h-[280px] sm:min-h-[380px] lg:min-h-[460px]"
            >
              <ResilientImage
                src={heroCommerceImg}
                alt="Mostrador moderno con terminal tablet de punto de venta, impresora térmica y lectura de código de barras con celular"
                fallbackLabel="SI360 para tiendas, cafés y farmacias"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0f1c]/90 via-[#0a0f1c]/20 to-transparent pointer-events-none" />
              <div className="absolute bottom-0 inset-x-0 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-300 mb-1">
                    Operación real en un navegador
                  </p>
                  <p className="text-base sm:text-lg font-bold text-white leading-snug max-w-sm">
                    Tablet en caja, celular como escáner e impresora térmica sincronizados al instante.
                  </p>
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-200 whitespace-nowrap shrink-0">
                  POS · Stock · Facturas
                </div>
              </div>
            </motion.div>
          </div>

          {/* Full-width 4-column capability strip below the hero split */}
          <div className="mt-12 lg:mt-16 pt-8 border-t border-white/[0.08] grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {[
              { value: '3 rubros', label: 'Restaurante, mini market y farmacia en la misma plataforma' },
              { value: 'Foto o PDF', label: 'Importa facturas de proveedor y suma stock en segundos' },
              { value: '5 paletas', label: 'Identidad visual adaptable con modo claro y oscuro' },
              { value: '7 roles', label: 'Admin, cajero, bodega, cocina, garzón, delivery y más' },
            ].map((item) => (
              <div key={item.value} className="space-y-1.5">
                <p
                  style={{ color: 'var(--lp-accent)' }}
                  className="text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums"
                >
                  {item.value}
                </p>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* INDUSTRIES: Interactive vertical selector with high-res photography */}
        <section id="rubros" className="scroll-mt-20 py-20 lg:py-28 border-t border-white/[0.06] bg-[#0d1424]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-slate-400 mb-3">
                  Adaptado a tu forma de trabajar
                </p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight"
                >
                  Una sola plataforma que se moldea según el tipo de local
                </h2>
              </div>

              {/* Interactive segmented control (functional buttons allowed) */}
              <div
                role="tablist"
                aria-label="Seleccionar rubro de negocio"
                className="flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-xl bg-white/[0.05] border border-white/[0.08] self-start lg:self-auto"
              >
                {VERTICALS.map((vertical) => {
                  const active = activeVertical === vertical.id;
                  return (
                    <button
                      key={vertical.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveVertical(vertical.id)}
                      className={cn(
                        'relative px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer',
                        active ? 'text-[var(--lp-on-accent)]' : 'text-slate-300 hover:text-white'
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="landing-rubro-tab"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          style={{ backgroundColor: 'var(--lp-accent)' }}
                          className="absolute inset-0 rounded-lg"
                        />
                      )}
                      <span className="relative z-10">{vertical.tabLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentVertical.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch"
              >
                <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-white/10 aspect-[4/3] lg:aspect-auto lg:min-h-[420px]">
                  <ResilientImage
                    src={currentVertical.image}
                    alt={currentVertical.imageAlt}
                    fallbackLabel={currentVertical.fallbackLabel}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="lg:col-span-6 flex flex-col justify-between gap-8">
                  <div className="space-y-6">
                    <div>
                      <h3
                        style={{ textWrap: 'balance' }}
                        className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-snug"
                      >
                        {currentVertical.headline}
                      </h3>
                      <p className="mt-3 text-base text-slate-300 leading-relaxed max-w-xl">
                        {currentVertical.summary}
                      </p>
                    </div>

                    <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                      {currentVertical.outcomes.map((outcome) => (
                        <div key={outcome.title} className="py-4">
                          <h4 className="text-sm sm:text-base font-semibold text-white">
                            {outcome.title}
                          </h4>
                          <p className="mt-1 text-sm text-slate-400 leading-relaxed">
                            {outcome.detail}
                          </p>
                        </div>
                      ))}
                    </div>

                    <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                      <span className="text-slate-200 font-semibold">Módulos incluidos: </span>
                      {currentVertical.modules.join(' · ')}
                    </p>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={handleSignIn}
                      disabled={isSigningIn}
                      style={{ color: 'var(--lp-accent)' }}
                      className="inline-flex items-center gap-2 text-sm font-bold hover:opacity-80 transition-opacity cursor-pointer"
                    >
                      Probar modo {currentVertical.tabLabel.toLowerCase()}
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* CAPABILITIES: Asymmetric editorial bento grid */}
        <section id="capacidades" className="scroll-mt-20 py-20 lg:py-28 border-t border-white/[0.06]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-14">
              <p className="text-xs font-medium text-slate-400 mb-3">
                Capacidades principales
              </p>
              <h2
                style={{ textWrap: 'balance' }}
                className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight"
              >
                Todo lo que tu equipo necesita para vender rápido y comprar mejor
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* 01. Spotlight: Invoice Photo/PDF import */}
              <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-white/[0.025] p-6 sm:p-8 flex flex-col justify-between gap-8">
                <div className="max-w-2xl space-y-3">
                  <p className="text-xs font-semibold text-slate-400">
                    01. Ingreso de mercadería
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    De la factura del proveedor al inventario actualizado en segundos
                  </h3>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                    Deja de digitar renglón por renglón. Sube una foto desde tu teléfono o un PDF digital: SI360 identifica proveedor, folio, fecha, productos, cantidades, costos unitarios y lotes o vencimientos para que solo revises y confirmes.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-white/[0.08]">
                  {[
                    {
                      icon: Camera,
                      step: 'Paso 1',
                      label: 'Fotografía o sube PDF',
                      detail: 'JPG, PNG, WEBP, HEIC o PDF hasta 10 MB',
                    },
                    {
                      icon: ReceiptText,
                      step: 'Paso 2',
                      label: 'Revisa y vincula',
                      detail: 'Coincidencia automática por código o nombre',
                    },
                    {
                      icon: FileSpreadsheet,
                      step: 'Paso 3',
                      label: 'Actualiza stock y costo',
                      detail: 'Registra historial de costos y movimientos',
                    },
                  ].map((s) => (
                    <div key={s.step} className="space-y-2">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                        <s.icon size={15} style={{ color: 'var(--lp-accent)' }} />
                        <span>{s.step}</span>
                      </div>
                      <p className="text-sm font-bold text-white">{s.label}</p>
                      <p className="text-xs text-slate-400 leading-relaxed">{s.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 02. Camera Barcode Scanner */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-400">
                    02. Lectura veloz
                  </p>
                  <h3 className="text-xl font-bold text-white tracking-tight">
                    Escáner con la cámara del celular
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Modo continuo para vender sin pausas en caja, búsqueda instantánea en inventario y compatibilidad total con lectores USB/Bluetooth.
                  </p>
                </div>
                <div className="pt-5 border-t border-white/[0.08] space-y-2 text-xs text-slate-400">
                  <p className="flex items-center gap-2 text-slate-200 font-medium">
                    <ScanBarcode size={15} style={{ color: 'var(--lp-accent)' }} />
                    EAN-13, UPC, Code 128 y QR
                  </p>
                  <p className="flex items-center gap-2">
                    <Scale size={15} style={{ color: 'var(--lp-accent)' }} />
                    Venta fraccionada por kilo o gramos
                  </p>
                </div>
              </div>

              {/* 03. POS, Tables & KDS */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-400">
                    03. Servicio en vivo
                  </p>
                  <h3 className="text-xl font-bold text-white tracking-tight">
                    POS, mesas y monitor de cocina
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Vende en mostrador, salón o delivery con comandas digitales por área, variantes de productos, modificadores e impresión de tickets.
                  </p>
                </div>
                <div className="pt-5 border-t border-white/[0.08] space-y-2 text-xs text-slate-400">
                  <p className="flex items-center gap-2 text-slate-200 font-medium">
                    <ChefHat size={15} style={{ color: 'var(--lp-accent)' }} />
                    Envío directo a cocina y barra
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock size={15} style={{ color: 'var(--lp-accent)' }} />
                    Control de tiempos de preparación
                  </p>
                </div>
              </div>

              {/* 04. Spotlight: Interactive Finance / Agreements / Loyalty Switcher */}
              <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-white/[0.025] p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 max-w-md">
                    <p className="text-xs font-semibold text-slate-400">
                      04. Finanzas y clientes
                    </p>
                    <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                      Control completo del dinero que entra y sale
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white/[0.05] border border-white/[0.08] self-start">
                    {FINANCE_TABS.map((tab) => {
                      const active = activeFinanceTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveFinanceTab(tab.id)}
                          className={cn(
                            'relative px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                            active ? 'text-[var(--lp-on-accent)]' : 'text-slate-300 hover:text-white'
                          )}
                        >
                          {active && (
                            <motion.span
                              layoutId="landing-finance-tab"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              style={{ backgroundColor: 'var(--lp-accent)' }}
                              className="absolute inset-0 rounded-md"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-5 border-t border-white/[0.08]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentFinance.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
                    >
                      <div className="md:col-span-7 space-y-2">
                        <p className="text-base font-bold text-white flex items-center gap-2">
                          <currentFinance.icon size={18} style={{ color: 'var(--lp-accent)' }} />
                          {currentFinance.title}
                        </p>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          {currentFinance.description}
                        </p>
                      </div>
                      <ul className="md:col-span-5 space-y-2 text-sm text-slate-300">
                        {currentFinance.points.map((point) => (
                          <li key={point} className="flex items-start gap-2">
                            <Check size={15} className="shrink-0 mt-0.5" style={{ color: 'var(--lp-accent)' }} />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              {/* 05. Roles, permissions & audit */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-400">
                    05. Seguridad operativa
                  </p>
                  <h3 className="text-xl font-bold text-white tracking-tight">
                    Roles, permisos y auditoría
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Invita a tu equipo por correo, asigna accesos exactos por módulo y revisa quién registró cada ajuste, venta o cierre de caja.
                  </p>
                </div>
                <div className="pt-5 border-t border-white/[0.08] flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-400">
                  <span className="flex items-center gap-1.5 text-slate-200 font-medium">
                    <Users size={14} style={{ color: 'var(--lp-accent)' }} />
                    Equipos por sucursal
                  </span>
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck size={14} style={{ color: 'var(--lp-accent)' }} />
                    Bitácora de acciones
                  </span>
                </div>
              </div>

              {/* 06. Interactive Theme/Palette + Offline + Digital Signage */}
              <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-white/[0.025] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-8">
                <div className="space-y-3 max-w-xl">
                  <p className="text-xs font-semibold text-slate-400">
                    06. Diseño adaptable y continuidad
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    Personaliza los colores de tu marca y opera incluso sin conexión
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Elige entre 5 paletas profesionales, alterna entre modo claro u oscuro, publica promociones en cartelería digital y trabaja con caché local sincronizada automáticamente en la nube.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <WifiOff size={14} style={{ color: 'var(--lp-accent)' }} />
                      Caché local persistente
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MonitorPlay size={14} style={{ color: 'var(--lp-accent)' }} />
                      Cartelería digital
                    </span>
                    <span className="flex items-center gap-1.5">
                      <BarChart3 size={14} style={{ color: 'var(--lp-accent)' }} />
                      Reportes en tiempo real
                    </span>
                  </div>
                </div>

                {/* Real interactive palette preview */}
                <div className="space-y-2.5 shrink-0">
                  <p className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                    <Palette size={13} />
                    Prueba las 5 paletas aquí
                  </p>
                  <div className="flex items-center gap-2">
                    {LANDING_PALETTES.map((p) => {
                      const selected = activePaletteId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setActivePaletteId(p.id)}
                          aria-label={`Probar paleta ${p.label}`}
                          title={p.label}
                          className={cn(
                            'w-9 h-9 rounded-full flex items-center justify-center border transition-transform duration-150 cursor-pointer hover:scale-105 active:scale-95',
                            selected ? 'border-white scale-105' : 'border-white/20'
                          )}
                          style={{ backgroundColor: p.accent }}
                        >
                          {selected && <Check size={15} style={{ color: p.onAccent }} />}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs font-semibold text-slate-300">{palette.label}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS: Clean 3-step horizontal flow */}
        <section id="como-funciona" className="scroll-mt-20 py-20 lg:py-24 border-t border-white/[0.06] bg-[#0d1424]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-14">
              <p className="text-xs font-medium text-slate-400 mb-3">
                Puesta en marcha rápida
              </p>
              <h2
                style={{ textWrap: 'balance' }}
                className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight"
              >
                Tres pasos para operar con orden desde hoy
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
              {ONBOARDING_STEPS.map((step) => (
                <div key={step.number} className="pt-6 border-t border-white/15 space-y-3">
                  <p
                    style={{ color: 'var(--lp-accent)' }}
                    className="text-sm font-mono font-semibold tabular-nums"
                  >
                    {step.number}
                  </p>
                  <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PLANS: Clear honest capability tiers */}
        <section id="planes" className="scroll-mt-20 py-20 lg:py-28 border-t border-white/[0.06]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-14">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-slate-400 mb-3">
                  Escala según tu negocio
                </p>
                <h2
                  style={{ textWrap: 'balance' }}
                  className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight"
                >
                  Activa solo los módulos que tu operación necesita
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 max-w-xs">
                Todos los planes incluyen actualizaciones continuas y sincronización en la nube.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {PLAN_TIERS.map((tier) => (
                <div
                  key={tier.name}
                  style={
                    tier.featured
                      ? { borderColor: 'var(--lp-accent-border)', backgroundColor: 'var(--lp-accent-soft)' }
                      : undefined
                  }
                  className={cn(
                    'rounded-2xl p-6 sm:p-8 border flex flex-col justify-between gap-8',
                    tier.featured ? '' : 'border-white/10 bg-white/[0.025]'
                  )}
                >
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-slate-300">
                        {tier.featured ? 'Plan más elegido' : 'Modalidad'}
                      </p>
                      <h3 className="text-2xl font-extrabold text-white tracking-tight">
                        {tier.name}
                      </h3>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {tier.audience}
                      </p>
                    </div>

                    <ul className="space-y-3 pt-5 border-t border-white/10 text-sm text-slate-200">
                      {tier.highlights.map((line) => (
                        <li key={line} className="flex items-start gap-2.5">
                          <Check
                            size={16}
                            className="shrink-0 mt-0.5"
                            style={{ color: 'var(--lp-accent)' }}
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={handleSignIn}
                    disabled={isSigningIn}
                    style={
                      tier.featured
                        ? { backgroundColor: 'var(--lp-accent)', color: 'var(--lp-on-accent)' }
                        : undefined
                    }
                    className={cn(
                      'w-full py-3 rounded-xl text-sm font-bold transition-all duration-150 active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2',
                      tier.featured
                        ? 'hover:brightness-105'
                        : 'border border-white/15 bg-white/5 text-white hover:bg-white/10'
                    )}
                  >
                    {tier.ctaLabel}
                    <ArrowRight size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ ACCORDION */}
        <section className="py-20 border-t border-white/[0.06] bg-[#0d1424]">
          <div className="max-w-3xl mx-auto px-5 sm:px-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-10 text-center">
              Preguntas frecuentes
            </h2>

            <div className="divide-y divide-white/10 border-y border-white/10">
              {FAQS.map((faq, idx) => {
                const open = openFaqIndex === idx;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(open ? null : idx)}
                      aria-expanded={open}
                      className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                    >
                      <span className="text-sm sm:text-base font-semibold text-white group-hover:text-[var(--lp-accent)] transition-colors">
                        {faq.q}
                      </span>
                      <ChevronDown
                        size={18}
                        className={cn(
                          'shrink-0 text-slate-400 transition-transform duration-200',
                          open && 'rotate-180 text-white'
                        )}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                          className="overflow-hidden"
                        >
                          <p className="pb-5 text-sm text-slate-300 leading-relaxed pr-8">
                            {faq.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="py-24 lg:py-32 border-t border-white/[0.06]">
          <div className="max-w-4xl mx-auto px-5 sm:px-8 text-center">
            <h2
              style={{ fontSize: 'clamp(2rem, 3.8vw, 3.25rem)', textWrap: 'balance' }}
              className="font-extrabold tracking-tight text-white leading-tight"
            >
              Lleva el control diario de tu negocio en una sola pantalla
            </h2>
            <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Crea tu cuenta con Google, configura tu rubro y empieza a vender, escanear productos e importar tus facturas sin instalaciones complicadas.
            </p>
            <div className="mt-9 flex justify-center">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={isSigningIn}
                style={{ backgroundColor: 'var(--lp-accent)', color: 'var(--lp-on-accent)' }}
                className="px-8 py-4 rounded-xl text-base font-bold transition-transform duration-150 hover:brightness-105 active:scale-[0.97] disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
              >
                {isSigningIn ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Conectando...
                  </>
                ) : (
                  <>
                    Crear mi cuenta en SI360
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-white/[0.08] bg-[#080c16] py-10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" />
            <span className="text-base font-bold text-white">SI360</span>
            <span className="text-xs text-slate-500 ml-2">
              Restaurantes · Mini Markets · Farmacias
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
            <button type="button" onClick={() => scrollToSection('rubros')} className="hover:text-white transition-colors cursor-pointer">
              Rubros
            </button>
            <button type="button" onClick={() => scrollToSection('capacidades')} className="hover:text-white transition-colors cursor-pointer">
              Capacidades
            </button>
            <button type="button" onClick={() => scrollToSection('planes')} className="hover:text-white transition-colors cursor-pointer">
              Planes
            </button>
            <span className="text-slate-500">
              © {new Date().getFullYear()} SI360
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
