import React, { useRef, useState } from 'react';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion,
} from 'motion/react';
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
  Pill,
  Clock,
  ArrowDown,
} from 'lucide-react';
import { auth } from '../firebase';
import { BrandLogo } from './BrandLogo';
import { cn } from '../lib/utils';

// Primary hero & close-up editorial photos
import heroCommerceImg from '../assets/images/hero_si360_commerce_1798242743048.jpg';
import restaurantCardImg from '../assets/images/vertical_restaurant_pos_1798242743633.jpg';
import minimarketCardImg from '../assets/images/vertical_minimarket_scanner_1798242745397.jpg';
import pharmacyCardImg from '../assets/images/vertical_pharmacy_control_1798242743151.jpg';

// Full-bleed widescreen parallax backdrops for the 3 business chapters
import restaurantBgImg from '../assets/images/parallax_restaurant_scene_1798243717549.jpg';
import minimarketBgImg from '../assets/images/parallax_minimarket_scene_1798243718513.jpg';
import pharmacyBgImg from '../assets/images/parallax_pharmacy_scene_1798243716915.jpg';

type FinanceTabId = 'cash' | 'agreements' | 'loyalty';
type LandingPaletteId = 'gold' | 'terracotta' | 'emerald' | 'teal' | 'indigo';

interface BusinessChapter {
  id: string;
  chapterNumber: string;
  kicker: string;
  title: string;
  description: string;
  bgImage: string;
  bgAlt: string;
  cardImage: string;
  cardAlt: string;
  cardCaption: string;
  ctaLabel: string;
  scrimClass: string;
  reverse?: boolean;
  accentIcon: React.FC<{ size?: number; className?: string; style?: React.CSSProperties }>;
  features: Array<{ title: string; detail: string }>;
  modulesLine: string;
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
    accentBorder: 'rgba(245, 176, 20, 0.36)',
    onAccent: '#0f172a',
  },
  {
    id: 'terracotta',
    label: 'Bistró',
    accent: '#fb923c',
    accentSoft: 'rgba(251, 146, 60, 0.14)',
    accentBorder: 'rgba(251, 146, 60, 0.36)',
    onAccent: '#0f172a',
  },
  {
    id: 'emerald',
    label: 'Market',
    accent: '#34d399',
    accentSoft: 'rgba(52, 211, 153, 0.14)',
    accentBorder: 'rgba(52, 211, 153, 0.36)',
    onAccent: '#062016',
  },
  {
    id: 'teal',
    label: 'Farmacia',
    accent: '#22d3ee',
    accentSoft: 'rgba(34, 211, 238, 0.14)',
    accentBorder: 'rgba(34, 211, 238, 0.36)',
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

const BUSINESS_CHAPTERS: BusinessChapter[] = [
  {
    id: 'restaurante',
    chapterNumber: '01',
    kicker: 'Restaurantes, cafeterías y dark kitchens',
    title: 'Salón, cocina y despacho sincronizados al segundo',
    description:
      'Cada comanda tomada en mesa, mostrador o delivery llega al instante a la estación correcta. Controla recetas, mermas, cuentas divididas y tiempos de entrega sin tickets perdidos.',
    bgImage: restaurantBgImg,
    bgAlt: 'Salón de restaurante contemporáneo con cocina abierta iluminada al atardecer',
    cardImage: restaurantCardImg,
    cardAlt: 'Chef emplatando junto a pantalla digital de cocina KDS y garzón con tablet',
    cardCaption: 'Monitor de cocina KDS · Enrutamiento por área',
    ctaLabel: 'Empezar con modo Restaurante',
    scrimClass: 'bg-gradient-to-r from-[#090d16]/94 via-[#090d16]/82 to-[#090d16]/62',
    accentIcon: ChefHat,
    features: [
      {
        title: 'Plano visual de mesas y estados',
        detail: 'Identifica mesas libres, ocupadas o listas para cobrar desde tablet o computador.',
      },
      {
        title: 'Comandas digitales (KDS) por estación',
        detail: 'Separa cocina, barra y parrilla con alertas claras de demora en cada pedido.',
      },
      {
        title: 'Recetas que descuentan stock real',
        detail: 'Al vender un plato se rebajan automáticamente gramos, mililitros o unidades de insumos.',
      },
    ],
    modulesLine: 'Mesas · Monitor KDS · Recetas e insumos · Mostrador y delivery · Cartelería digital',
  },
  {
    id: 'minimarket',
    chapterNumber: '02',
    kicker: 'Tiendas de abarrotes y minimarkets',
    title: 'Vende rápido con la cámara del celular y repón desde tus facturas',
    description:
      'Diseñado para el ritmo real de una tienda de barrio o minimarket. Convierte cualquier teléfono en escáner continuo, vende a granel por peso y suma stock fotografiando la factura del proveedor.',
    bgImage: minimarketBgImg,
    bgAlt: 'Tienda de abarrotes y minimarket moderno con estanterías de madera y luz natural',
    cardImage: minimarketCardImg,
    cardAlt: 'Comerciante escaneando un código de barras con la cámara del teléfono en caja',
    cardCaption: 'Escáner de cámara continuo · Venta por peso',
    ctaLabel: 'Empezar con modo Minimarket',
    scrimClass: 'bg-gradient-to-l from-[#090d16]/94 via-[#090d16]/84 to-[#090d16]/62',
    reverse: true,
    accentIcon: Store,
    features: [
      {
        title: 'Lectura de código de barras sin pistola extra',
        detail: 'Usa la cámara trasera del celular en modo continuo para cobrar o buscar productos, más soporte USB/Bluetooth.',
      },
      {
        title: 'Facturas de proveedor a inventario (foto o PDF)',
        detail: 'Extrae cantidades, códigos y costos unitarios, vincula productos existentes o crea nuevos antes de confirmar.',
      },
      {
        title: 'Cobro por unidad o fraccionado en kg/g',
        detail: 'Ideal para fiambres, panadería, frutas, verduras y productos a granel con cierre de caja exacto.',
      },
    ],
    modulesLine: 'Escáner cámara · Importar facturas · Venta por peso · Stock mínimo · Impresión térmica',
  },
  {
    id: 'farmacia',
    chapterNumber: '03',
    kicker: 'Farmacias y tiendas de salud',
    title: 'Trazabilidad por lote, vencimiento y principio activo',
    description:
      'Mantén cada estantería bajo control con fichas preparadas para salud, búsqueda instantánea por laboratorio o compuesto, alertas de stock crítico y permisos separados por rol.',
    bgImage: pharmacyBgImg,
    bgAlt: 'Interior arquitectónico de farmacia moderna con estanterías minimalistas iluminadas',
    cardImage: pharmacyCardImg,
    cardAlt: 'Farmacéutica revisando inventario en una tablet frente a estanterías ordenadas',
    cardCaption: 'Control por lote y vencimiento · Principio activo',
    ctaLabel: 'Empezar con modo Farmacia',
    scrimClass: 'bg-gradient-to-r from-[#090d16]/95 via-[#090d16]/86 to-[#090d16]/64',
    accentIcon: Pill,
    features: [
      {
        title: 'Fichas técnicas de salud',
        detail: 'Registra principio activo, laboratorio, presentación y si el producto requiere receta.',
      },
      {
        title: 'Lote y vencimiento en cada ingreso',
        detail: 'Asocia fecha de expiración y número de lote al actualizar stock manualmente o desde una factura.',
      },
      {
        title: 'Auditoría y accesos diferenciados',
        detail: 'Separa permisos entre administrador, bodega y caja con registro claro de movimientos.',
      },
    ],
    modulesLine: 'Lotes y vencimientos · Principio activo · Laboratorios · Alertas mínimas · Bitácora de auditoría',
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
      'Registra cada turno por caja y cajero, ingresos extraordinarios, retiros y gastos operativos, comparando el efectivo esperado contra el contado.',
    points: ['Sesiones por cajero y caja', 'Gastos operativos clasificados', 'Resumen fiscal exportable en CSV'],
  },
  {
    id: 'agreements',
    label: 'Convenios y créditos',
    icon: CreditCard,
    title: 'Cuentas corrientes para clientes y empresas',
    description:
      'Administra créditos personales con límite configurable y convenios corporativos por vales o cuenta corriente con conciliación clara de cargos y abonos.',
    points: ['Límite de crédito por cliente', 'Control de vales empresariales', 'Historial transparente de saldos'],
  },
  {
    id: 'loyalty',
    label: 'Lealtad y analíticas',
    icon: Gift,
    title: 'Premia la recompra y decide con datos reales',
    description:
      'Configura campañas de fidelización por compras acumuladas mientras analizas productos más vendidos, horas punta, márgenes e historial de costos.',
    points: ['Campañas de premios configurables', 'Historial automático de costos', 'Reportes por periodo y categoría'],
  },
];

const ONBOARDING_STEPS = [
  {
    number: '01',
    title: 'Crea tu cuenta y elige tu rubro',
    desc: 'Entra con Google en segundos y selecciona restaurante, minimarket o farmacia. El sistema activa los módulos exactos para tu operación.',
  },
  {
    number: '02',
    title: 'Carga tu catálogo sin digitar de más',
    desc: 'Escanea códigos de barras con la cámara del celular o importa fotos y PDFs de facturas de proveedores para poblar stock y costos.',
  },
  {
    number: '03',
    title: 'Abre caja y trabaja con tu equipo',
    desc: 'Invita a cajeros, garzones, bodega o cocina con permisos propios. Cada venta actualiza existencias y finanzas en tiempo real.',
  },
];

const FAQS = [
  {
    q: '¿Necesito comprar lectores o equipos especiales para empezar?',
    a: 'No. SI360 corre en cualquier navegador moderno (computador, tablet o celular). Puedes escanear códigos de barras con la cámara del teléfono y, si ya usas lectores USB/Bluetooth o impresoras térmicas, también funcionan sin problema.',
  },
  {
    q: '¿Cómo funciona la importación de facturas por foto o PDF?',
    a: 'Tomas una foto o subes el archivo PDF de tu proveedor. El sistema extrae datos del proveedor, folio, fecha, productos, cantidades, costos y lotes/vencimientos si aparecen. Siempre revisas y vinculas cada línea antes de actualizar el inventario.',
  },
  {
    q: '¿Puedo cambiar el tipo de negocio o personalizar los colores?',
    a: 'Sí. El sistema cuenta con configuraciones dedicadas para restaurante, tienda/minimarket y farmacia, además de modo claro/oscuro y 5 paletas de color profesionales.',
  },
  {
    q: '¿Qué ocurre si se cae internet durante el turno?',
    a: 'SI360 mantiene caché local persistente en el dispositivo para conservar fluidez y se sincroniza automáticamente con la nube al recuperar la conexión.',
  },
  {
    q: '¿Puedo controlar qué acciones realiza cada persona de mi equipo?',
    a: 'Sí. Dispones de roles definidos (administrador, cajero, bodega, cocina, garzón y delivery), permisos ajustables por módulo y registro de auditoría.',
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

/**
 * Full-bleed parallax chapter for each business vertical.
 * Uses GPU compositor-only transform (y + scale) tied to scroll progress,
 * working seamlessly on both window scroll and overflow-y-auto preview containers.
 */
function ParallaxBusinessSection({
  chapter,
  onStart,
  isSigningIn,
}: {
  chapter: BusinessChapter;
  onStart: () => void;
  isSigningIn: boolean;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], prefersReduced ? ['0%', '0%'] : ['-14%', '14%']);
  const bgScale = useTransform(scrollYProgress, [0, 0.5, 1], prefersReduced ? [1.02, 1.02, 1.02] : [1.14, 1.06, 1.12]);
  const cardY = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [38, -38]);
  const copyY = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [18, -18]);

  const Icon = chapter.accentIcon;

  return (
    <section
      id={chapter.id}
      ref={sectionRef}
      className="scroll-mt-16 relative min-h-[82vh] lg:min-h-[88vh] flex items-center overflow-hidden border-t border-white/[0.08]"
    >
      {/* Parallax background layer */}
      <motion.div
        aria-hidden="true"
        style={{ y: bgY, scale: bgScale }}
        className="absolute inset-0 -top-[16%] -bottom-[16%] will-change-transform pointer-events-none"
      >
        <ResilientImage
          src={chapter.bgImage}
          alt={chapter.bgAlt}
          fallbackLabel={chapter.kicker}
          className="w-full h-full object-cover"
        />
      </motion.div>

      {/* Measured contrast scrim + soft top/bottom vignette for seamless chapter blending */}
      <div className={cn('absolute inset-0 pointer-events-none', chapter.scrimClass)} />
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#080c15] to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#080c15] to-transparent pointer-events-none" />

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-24 lg:py-32 w-full">
        <div
          className={cn(
            'grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center'
          )}
        >
          {/* Text column */}
          <motion.div
            style={{ y: copyY }}
            className={cn(
              'lg:col-span-6 space-y-6 will-change-transform',
              chapter.reverse ? 'lg:order-2' : 'lg:order-1'
            )}
          >
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-300">
              <span className="font-mono tabular-nums" style={{ color: 'var(--lp-accent)' }}>
                {chapter.chapterNumber}.
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span>{chapter.kicker}</span>
            </div>

            <h2
              style={{ fontSize: 'clamp(1.9rem, 3.6vw, 3.1rem)', textWrap: 'balance' }}
              className="font-extrabold tracking-tight text-white leading-[1.1]"
            >
              {chapter.title}
            </h2>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
              {chapter.description}
            </p>

            <div className="divide-y divide-white/12 border-y border-white/12">
              {chapter.features.map((feat) => (
                <div key={feat.title} className="py-4">
                  <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                    <Check size={15} style={{ color: 'var(--lp-accent)' }} className="shrink-0" />
                    {feat.title}
                  </h3>
                  <p className="mt-1 pl-[23px] text-sm text-slate-300 leading-relaxed">
                    {feat.detail}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              <span className="text-white font-semibold">Incluye: </span>
              {chapter.modulesLine}
            </p>

            <div className="pt-1">
              <button
                type="button"
                onClick={onStart}
                disabled={isSigningIn}
                style={{ backgroundColor: 'var(--lp-accent)', color: 'var(--lp-on-accent)' }}
                className="px-6 py-3.5 rounded-xl text-sm font-bold transition-transform duration-150 hover:brightness-105 active:scale-[0.97] disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
              >
                {isSigningIn ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Conectando...
                  </>
                ) : (
                  <>
                    <Icon size={16} />
                    {chapter.ctaLabel}
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>
          </motion.div>

          {/* Counter-parallax editorial close-up frame */}
          <motion.div
            style={{ y: cardY }}
            className={cn(
              'lg:col-span-6 will-change-transform',
              chapter.reverse ? 'lg:order-1' : 'lg:order-2'
            )}
          >
            <div className="rounded-2xl overflow-hidden border border-white/15 bg-[#0b111d]/80 shadow-2xl">
              <div className="aspect-[4/3] w-full overflow-hidden">
                <ResilientImage
                  src={chapter.cardImage}
                  alt={chapter.cardAlt}
                  fallbackLabel={chapter.cardCaption}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="px-5 py-4 flex items-center justify-between gap-4 border-t border-white/10">
                <span className="text-xs sm:text-sm font-semibold text-white truncate">
                  {chapter.cardCaption}
                </span>
                <span
                  style={{ color: 'var(--lp-accent)' }}
                  className="text-xs font-mono font-semibold tabular-nums shrink-0"
                >
                  {chapter.chapterNumber} / 03
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export function LandingPage({ error }: { error?: string | null }) {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [activeFinanceTab, setActiveFinanceTab] = useState<FinanceTabId>('cash');
  const [activePaletteId, setActivePaletteId] = useState<LandingPaletteId>('gold');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const heroRef = useRef<HTMLElement | null>(null);
  const pageRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroBgY = useTransform(heroScroll, [0, 1], prefersReduced ? ['0%', '0%'] : ['0%', '22%']);
  const heroBgScale = useTransform(heroScroll, [0, 1], prefersReduced ? [1.02, 1.02] : [1.02, 1.12]);
  const heroTextY = useTransform(heroScroll, [0, 1], prefersReduced ? [0, 0] : [0, 48]);
  const heroOpacity = useTransform(heroScroll, [0, 0.85], prefersReduced ? [1, 1] : [1, 0.25]);

  const { scrollYProgress: pageProgress } = useScroll();
  const progressScaleX = useSpring(pageProgress, { stiffness: 160, damping: 28, restDelta: 0.001 });

  const palette = LANDING_PALETTES.find((p) => p.id === activePaletteId) || LANDING_PALETTES[0];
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
      ref={pageRef}
      style={paletteVars}
      className="min-h-screen bg-[#080c15] text-slate-100 font-sans overflow-x-clip flex flex-col selection:bg-[var(--lp-accent)] selection:text-[var(--lp-on-accent)]"
    >
      {/* Top Bar Contract: exactly 3 zones (wordmark — 4 single-line links — 1 primary CTA) */}
      <header className="sticky top-0 z-50 w-full bg-[#080c15]/85 backdrop-blur-md border-b border-white/[0.08]">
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
              { id: 'restaurante', label: 'Restaurante' },
              { id: 'minimarket', label: 'Minimarket' },
              { id: 'farmacia', label: 'Farmacia' },
              { id: 'capacidades', label: 'Capacidades' },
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

        {/* Hairline scroll progress indicator */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: progressScaleX, backgroundColor: 'var(--lp-accent)', transformOrigin: '0% 50%' }}
          className="h-[2px] w-full"
        />
      </header>

      <main id="inicio" className="flex-1">
        {error && (
          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-6 relative z-30">
            <div className="p-4 bg-red-500/10 border border-red-500/25 text-red-300 rounded-xl text-sm font-medium text-center">
              {error}
            </div>
          </div>
        )}

        {/* HERO: Full-bleed cinematic parallax welcome */}
        <section
          ref={heroRef}
          className="relative min-h-[calc(100vh-4rem)] md:min-h-[calc(100vh-5rem)] flex flex-col justify-between overflow-hidden"
        >
          {/* Full-bleed parallax photograph */}
          <motion.div
            aria-hidden="true"
            style={{ y: heroBgY, scale: heroBgScale }}
            className="absolute inset-0 will-change-transform pointer-events-none"
          >
            <ResilientImage
              src={heroCommerceImg}
              alt="Mostrador moderno con terminal tablet de punto de venta, impresora térmica y lectura de código de barras con celular"
              fallbackLabel="SI360 para restaurantes, minimarkets y farmacias"
              className="w-full h-full object-cover"
            />
          </motion.div>

          {/* Measured editorial scrims */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#080c15]/92 via-[#080c15]/70 to-[#080c15]/38 pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#080c15] via-[#080c15]/70 to-transparent pointer-events-none" />

          {/* Main hero statement */}
          <motion.div
            style={{ y: heroTextY, opacity: heroOpacity }}
            className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-20 pb-12 lg:pt-28 lg:pb-16 w-full my-auto will-change-transform"
          >
            <div className="max-w-3xl">
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="text-xs sm:text-sm font-medium text-slate-300 mb-6 flex flex-wrap items-center gap-x-2.5 gap-y-1"
              >
                <span>Restaurante</span>
                <span aria-hidden="true">·</span>
                <span>Tienda de abarrotes (Minimarket)</span>
                <span aria-hidden="true">·</span>
                <span>Farmacia</span>
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                style={{ fontSize: 'clamp(2.5rem, 5.1vw, 4.45rem)', textWrap: 'balance' }}
                className="font-extrabold tracking-tight text-white leading-[1.05]"
              >
                Un solo sistema para operar tu negocio de principio a fin
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.46, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="mt-6 text-base sm:text-xl text-slate-200 leading-relaxed max-w-2xl"
              >
                Punto de venta, escáner con la cámara del celular, carga de facturas por foto o PDF, monitor de cocina, inventario y caja cuadrada en la nube.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.44, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="mt-9 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={isSigningIn}
                  style={{ backgroundColor: 'var(--lp-accent)', color: 'var(--lp-on-accent)' }}
                  className="px-7 py-4 rounded-xl text-sm sm:text-base font-bold transition-transform duration-150 hover:brightness-105 active:scale-[0.97] disabled:opacity-60 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  {isSigningIn ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Conectando...
                    </>
                  ) : (
                    <>
                      Comenzar gratis con Google
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('restaurante')}
                  className="px-5 py-3.5 text-sm sm:text-base font-semibold text-white/90 hover:text-white transition-colors duration-150 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  Explorar los 3 rubros
                  <ArrowDown size={16} />
                </button>
              </motion.div>
            </div>
          </motion.div>

          {/* Bottom interactive chapter selector row */}
          <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pb-8 lg:pb-12 w-full">
            <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-white/15 pt-5 gap-4 sm:gap-8">
              {[
                { id: 'restaurante', num: '01', name: 'Restaurante', sub: 'Mesas, KDS y recetas' },
                { id: 'minimarket', num: '02', name: 'Minimarket', sub: 'Cámara, facturas y peso' },
                { id: 'farmacia', num: '03', name: 'Farmacia', sub: 'Lotes, vencimientos y receta' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="group text-left flex items-center justify-between gap-4 py-2 cursor-pointer"
                >
                  <div>
                    <p className="text-sm sm:text-base font-bold text-white flex items-center gap-2 group-hover:text-[var(--lp-accent)] transition-colors">
                      <span className="font-mono text-xs tabular-nums text-slate-400">{item.num}</span>
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-300 mt-0.5 pl-6">{item.sub}</p>
                  </div>
                  <ArrowDown
                    size={16}
                    className="text-slate-400 group-hover:text-[var(--lp-accent)] group-hover:translate-y-0.5 transition-all shrink-0"
                  />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* THREE FULL-BLEED PARALLAX BUSINESS CHAPTERS */}
        {BUSINESS_CHAPTERS.map((chapter) => (
          <ParallaxBusinessSection
            key={chapter.id}
            chapter={chapter}
            onStart={handleSignIn}
            isSigningIn={isSigningIn}
          />
        ))}

        {/* CAPABILITIES: Asymmetric editorial grid */}
        <section id="capacidades" className="scroll-mt-20 py-24 lg:py-32 border-t border-white/[0.08] bg-[#0b111d]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-14">
              <p className="text-xs font-medium text-slate-400 mb-3">
                Herramientas transversales
              </p>
              <h2
                style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)', textWrap: 'balance' }}
                className="font-extrabold tracking-tight text-white leading-tight"
              >
                El respaldo completo que comparten los tres rubros
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* 01. Invoice import spotlight */}
              <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-white/[0.025] p-6 sm:p-8 flex flex-col justify-between gap-8">
                <div className="max-w-2xl space-y-3">
                  <p className="text-xs font-semibold text-slate-400">
                    01. Ingreso automático de mercadería
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    De la factura del proveedor al stock actualizado en segundos
                  </h3>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                    Toma una foto desde tu teléfono o sube el PDF del proveedor: SI360 extrae productos, cantidades, códigos, costos y vencimientos para que solo revises, vincules y actualices el inventario.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-white/[0.08]">
                  {[
                    {
                      icon: Camera,
                      step: 'Paso 1',
                      label: 'Foto o PDF',
                      detail: 'JPG, PNG, WEBP, HEIC o PDF hasta 10 MB',
                    },
                    {
                      icon: ReceiptText,
                      step: 'Paso 2',
                      label: 'Revisa y vincula',
                      detail: 'Empareja por código de barras o nombre',
                    },
                    {
                      icon: FileSpreadsheet,
                      step: 'Paso 3',
                      label: 'Actualiza stock',
                      detail: 'Suma unidades y registra historial de costos',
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
                    Modo continuo para vender sin pausas en caja, búsqueda rápida en inventario y compatibilidad con lectores USB/Bluetooth.
                  </p>
                </div>
                <div className="pt-5 border-t border-white/[0.08] space-y-2.5 text-xs text-slate-400">
                  <p className="flex items-center gap-2 text-slate-200 font-medium">
                    <ScanBarcode size={15} style={{ color: 'var(--lp-accent)' }} />
                    EAN-13, UPC, Code 128 y QR
                  </p>
                  <p className="flex items-center gap-2">
                    <Scale size={15} style={{ color: 'var(--lp-accent)' }} />
                    Venta fraccionada por kilo o gramos
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock size={15} style={{ color: 'var(--lp-accent)' }} />
                    Sonido y respuesta inmediata al leer
                  </p>
                </div>
              </div>

              {/* 03. Roles & Audit */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-400">
                    03. Equipo y control
                  </p>
                  <h3 className="text-xl font-bold text-white tracking-tight">
                    Roles, permisos y auditoría
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Invita a tu equipo por correo, asigna accesos por módulo y consulta quién realizó cada venta, ajuste o cierre de caja.
                  </p>
                </div>
                <div className="pt-5 border-t border-white/[0.08] space-y-2 text-xs text-slate-400">
                  <p className="flex items-center gap-2 text-slate-200 font-medium">
                    <Users size={15} style={{ color: 'var(--lp-accent)' }} />
                    Admin, cajero, bodega, cocina, garzón y reparto
                  </p>
                  <p className="flex items-center gap-2">
                    <ShieldCheck size={15} style={{ color: 'var(--lp-accent)' }} />
                    Bitácora de acciones por usuario
                  </p>
                </div>
              </div>

              {/* 04. Interactive Finance / Agreements / Loyalty Switcher */}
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

              {/* 05. Live palette preview + offline + signage */}
              <div className="lg:col-span-3 rounded-2xl border border-white/10 bg-white/[0.025] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-8">
                <div className="space-y-3 max-w-2xl">
                  <p className="text-xs font-semibold text-slate-400">
                    05. Identidad visual y continuidad operativa
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    Ajusta la paleta a la imagen de tu marca y sigue operando sin interrupciones
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Incluye modo claro y oscuro con transición circular fluida, 5 paletas profesionales, cartelería digital para pantallas de salón y caché local persistente sincronizada en la nube.
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <WifiOff size={14} style={{ color: 'var(--lp-accent)' }} />
                      Caché offline persistente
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

                <div className="space-y-2.5 shrink-0">
                  <p className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                    <Palette size={13} />
                    Prueba las 5 paletas aquí
                  </p>
                  <div className="flex items-center gap-2.5">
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
                            'w-10 h-10 rounded-full flex items-center justify-center border transition-transform duration-150 cursor-pointer hover:scale-105 active:scale-95',
                            selected ? 'border-white scale-105' : 'border-white/20'
                          )}
                          style={{ backgroundColor: p.accent }}
                        >
                          {selected && <Check size={16} style={{ color: p.onAccent }} />}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs font-semibold text-slate-200">{palette.label}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section className="py-20 lg:py-24 border-t border-white/[0.06] bg-[#080c15]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-14">
              <p className="text-xs font-medium text-slate-400 mb-3">
                Puesta en marcha rápida
              </p>
              <h2
                style={{ textWrap: 'balance' }}
                className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight"
              >
                Tres pasos para empezar a operar hoy mismo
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

        {/* FAQ */}
        <section className="py-20 border-t border-white/[0.06] bg-[#0b111d]">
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
        <section className="py-24 lg:py-32 border-t border-white/[0.06] bg-[#080c15]">
          <div className="max-w-4xl mx-auto px-5 sm:px-8 text-center">
            <h2
              style={{ fontSize: 'clamp(2rem, 3.8vw, 3.35rem)', textWrap: 'balance' }}
              className="font-extrabold tracking-tight text-white leading-tight"
            >
              Lleva tu restaurante, minimarket o farmacia en una sola pantalla
            </h2>
            <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Ingresa con tu cuenta de Google, elige el formato de tu negocio y comienza a vender, escanear productos e importar facturas al instante.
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
      <footer className="border-t border-white/[0.08] bg-[#060910] py-10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" />
            <span className="text-base font-bold text-white">SI360</span>
            <span className="text-xs text-slate-500 ml-2">
              Restaurante · Minimarket · Farmacia
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
            <button type="button" onClick={() => scrollToSection('restaurante')} className="hover:text-white transition-colors cursor-pointer">
              Restaurante
            </button>
            <button type="button" onClick={() => scrollToSection('minimarket')} className="hover:text-white transition-colors cursor-pointer">
              Minimarket
            </button>
            <button type="button" onClick={() => scrollToSection('farmacia')} className="hover:text-white transition-colors cursor-pointer">
              Farmacia
            </button>
            <button type="button" onClick={() => scrollToSection('capacidades')} className="hover:text-white transition-colors cursor-pointer">
              Capacidades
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
