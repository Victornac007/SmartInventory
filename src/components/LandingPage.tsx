import React, { useEffect, useRef, useState } from 'react';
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
  ChevronLeft,
  ChevronRight,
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
  Sun,
  Moon,
  Globe,
  Menu,
  X,
  Maximize2,
} from 'lucide-react';
import { auth } from '../firebase';
import { BrandLogo } from './BrandLogo';
import { cn } from '../lib/utils';
import { applyThemeWithTransition, installThemeOriginTracker } from '../lib/themeTransition';
import {
  LANDING_LANGUAGES,
  LANDING_TRANSLATIONS,
  type LandingLang,
} from '../lib/landingTranslations';
import { LANDING_ENHANCEMENTS_COPY } from '../lib/landingEnhancementsCopy';
import {
  ScrollBlurReveal,
  InvoiceScanPreview,
  LiveReceiptBrandPreview,
  BusinessComparisonSection,
  CarouselLightbox,
} from './LandingShowcaseWidgets';

// Primary hero & close-up editorial photos
import heroCommerceImg from '../assets/images/hero_si360_commerce_1798242743048.jpg';
import restaurantCardImg from '../assets/images/vertical_restaurant_pos_1798242743633.jpg';
import minimarketCardImg from '../assets/images/vertical_minimarket_scanner_1798242745397.jpg';
import pharmacyCardImg from '../assets/images/vertical_pharmacy_control_1798242743151.jpg';

// Full-bleed widescreen parallax backdrops for the 3 business chapters
import restaurantBgImg from '../assets/images/parallax_restaurant_scene_1798243717549.jpg';
import minimarketBgImg from '../assets/images/parallax_minimarket_scene_1798243718513.jpg';
import pharmacyBgImg from '../assets/images/parallax_pharmacy_scene_1798243716915.jpg';

// Additional editorial capability slides for each business chapter carousel
import restaurantTablesImg from '../assets/images/carousel_rest_tables_1798244904268.jpg';
import restaurantRecipesImg from '../assets/images/carousel_rest_recipes_1798244904500.jpg';
import minimarketInvoiceImg from '../assets/images/carousel_mkt_invoice_1798244905107.jpg';
import minimarketWeightImg from '../assets/images/carousel_mkt_weight_1798244905427.jpg';
import pharmacyScannerImg from '../assets/images/carousel_pharm_scanner_1798244906254.jpg';
import pharmacyCounterImg from '../assets/images/carousel_pharm_counter_1798244906705.jpg';

type FinanceTabId = 'cash' | 'agreements' | 'loyalty';
type LandingPaletteId = 'gold' | 'terracotta' | 'emerald' | 'teal' | 'indigo';
type ThemeMode = 'light' | 'dark';

const LANDING_PALETTES: Array<{
  id: LandingPaletteId;
  lightAccent: string;
  lightTextAccent: string;
  lightOnAccent: string;
  darkAccent: string;
  darkTextAccent: string;
  darkOnAccent: string;
}> = [
  {
    id: 'gold',
    lightAccent: '#d97706',
    lightTextAccent: '#b45309',
    lightOnAccent: '#ffffff',
    darkAccent: '#f5b014',
    darkTextAccent: '#fbbf24',
    darkOnAccent: '#0f172a',
  },
  {
    id: 'terracotta',
    lightAccent: '#c2410c',
    lightTextAccent: '#9a3412',
    lightOnAccent: '#ffffff',
    darkAccent: '#fb923c',
    darkTextAccent: '#fdba74',
    darkOnAccent: '#0f172a',
  },
  {
    id: 'emerald',
    lightAccent: '#047857',
    lightTextAccent: '#065f46',
    lightOnAccent: '#ffffff',
    darkAccent: '#34d399',
    darkTextAccent: '#6ee7b7',
    darkOnAccent: '#062016',
  },
  {
    id: 'teal',
    lightAccent: '#0e7490',
    lightTextAccent: '#155e75',
    lightOnAccent: '#ffffff',
    darkAccent: '#22d3ee',
    darkTextAccent: '#67e8f9',
    darkOnAccent: '#042029',
  },
  {
    id: 'indigo',
    lightAccent: '#4338ca',
    lightTextAccent: '#3730a3',
    lightOnAccent: '#ffffff',
    darkAccent: '#818cf8',
    darkTextAccent: '#a5b4fc',
    darkOnAccent: '#0f172a',
  },
];

const CHAPTER_MEDIA: Record<
  'restaurante' | 'minimarket' | 'farmacia',
  {
    bgImage: string;
    cardImages: string[];
    intervalMs: number;
    scrimClass: string;
    reverse?: boolean;
    icon: React.FC<{ size?: number; className?: string; style?: React.CSSProperties }>;
  }
> = {
  restaurante: {
    bgImage: restaurantBgImg,
    cardImages: [restaurantCardImg, restaurantTablesImg, restaurantRecipesImg],
    intervalMs: 3000,
    scrimClass: 'bg-gradient-to-r from-[#090d16]/94 via-[#090d16]/82 to-[#090d16]/60',
    icon: ChefHat,
  },
  minimarket: {
    bgImage: minimarketBgImg,
    cardImages: [minimarketCardImg, minimarketInvoiceImg, minimarketWeightImg],
    intervalMs: 3000,
    scrimClass: 'bg-gradient-to-l from-[#090d16]/94 via-[#090d16]/84 to-[#090d16]/60',
    reverse: true,
    icon: Store,
  },
  farmacia: {
    bgImage: pharmacyBgImg,
    cardImages: [pharmacyCardImg, pharmacyScannerImg, pharmacyCounterImg],
    intervalMs: 3000,
    scrimClass: 'bg-gradient-to-r from-[#090d16]/94 via-[#090d16]/85 to-[#090d16]/62',
    icon: Pill,
  },
};

const FINANCE_ICONS: Record<
  FinanceTabId,
  React.FC<{ size?: number; className?: string; style?: React.CSSProperties }>
> = {
  cash: Wallet,
  agreements: CreditCard,
  loyalty: Gift,
};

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

function LanguageSwitcher({
  lang,
  onChange,
  isDark,
  ariaLabel,
}: {
  lang: LandingLang;
  onChange: (next: LandingLang) => void;
  isDark: boolean;
  ariaLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const current = LANDING_LANGUAGES.find((item) => item.id === lang) || LANDING_LANGUAGES[0];

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={cn(
          'h-9 px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.96]',
          isDark
            ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
            : 'border-slate-200 bg-slate-100/80 text-slate-700 hover:bg-slate-200/70'
        )}
      >
        <Globe size={14} className="shrink-0 opacity-80" />
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={current.shortLabel}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.14 }}
          >
            {current.shortLabel}
          </motion.span>
        </AnimatePresence>
        <ChevronDown
          size={13}
          className={cn('transition-transform duration-200 opacity-70', open && 'rotate-180')}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            aria-label={ariaLabel}
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'absolute right-0 mt-2 w-40 rounded-xl border p-1.5 shadow-xl z-50 origin-top-right',
              isDark
                ? 'bg-[#0f172a] border-white/15 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            )}
          >
            {LANDING_LANGUAGES.map((item) => {
              const active = item.id === lang;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(item.id);
                    setOpen(false);
                  }}
                  className={cn(
                    'w-full px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer',
                    active
                      ? isDark
                        ? 'bg-white/10 text-white'
                        : 'bg-slate-100 text-slate-900'
                      : isDark
                        ? 'text-slate-300 hover:bg-white/5 hover:text-white'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span className="font-mono text-[11px] opacity-65">{item.shortLabel}</span>
                    <span>{item.nativeName}</span>
                  </span>
                  {active && (
                    <motion.span
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                    >
                      <Check size={13} style={{ color: 'var(--lp-accent-text)' }} />
                    </motion.span>
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ThemeSwitchButton({
  isDark,
  onToggle,
  ariaLabel,
}: {
  isDark: boolean;
  onToggle: () => void;
  ariaLabel: string;
}) {
  const prefersReduced = useReducedMotion();
  const [toggleCount, setToggleCount] = useState(0);

  const handleClick = () => {
    setToggleCount((c) => c + 1);
    onToggle();
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={ariaLabel}
      title={ariaLabel}
      onClick={handleClick}
      className={cn(
        'theme-switch-live relative inline-flex h-9 w-[64px] shrink-0 items-center rounded-full border p-1 overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 active:scale-[0.95] transition-transform duration-150',
        isDark
          ? 'border-indigo-300/25 focus-visible:ring-indigo-300/50 focus-visible:ring-offset-[#080c15]'
          : 'border-sky-300/80 focus-visible:ring-amber-400/70 focus-visible:ring-offset-white'
      )}
    >
      {/* Daylight sky backdrop */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{ opacity: isDark ? 0 : 1 }}
        transition={{ duration: prefersReduced ? 0 : 0.48, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 bg-gradient-to-br from-sky-200 via-sky-100 to-amber-100"
      />

      {/* Deep twilight sky backdrop */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{ opacity: isDark ? 1 : 0 }}
        transition={{ duration: prefersReduced ? 0 : 0.48, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 bg-gradient-to-br from-[#0b132b] via-[#132043] to-[#1e293b]"
      />

      {/* Subtle cloud wisps (visible in light mode) */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={
          isDark
            ? { opacity: 0, x: 8, y: 2, scale: 0.75 }
            : { opacity: 1, x: 0, y: 0, scale: 1 }
        }
        transition={{ duration: prefersReduced ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute right-[9px] top-1/2 -translate-y-1/2 flex flex-col items-end gap-[3px]"
      >
        <span className="h-[4px] w-[14px] rounded-full bg-white/90 shadow-xs" />
        <span className="h-[3.5px] w-[10px] rounded-full bg-white/75 mr-[2px]" />
      </motion.span>

      {/* Subtle twinkling stars (visible in dark mode) */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={isDark ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: prefersReduced ? 0 : 0.36 }}
        className="pointer-events-none absolute left-[8px] inset-y-0 w-6"
      >
        <motion.span
          animate={
            prefersReduced
              ? { opacity: isDark ? 1 : 0 }
              : isDark
                ? { opacity: [0.5, 1, 0.65], scale: [0.85, 1.15, 1] }
                : { opacity: 0, scale: 0.2 }
          }
          transition={
            isDark && !prefersReduced
              ? { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.25 }
          }
          className="absolute left-[2px] top-[9px] h-[3px] w-[3px] rounded-full bg-amber-100 shadow-[0_0_5px_rgba(254,243,199,0.9)]"
        />
        <motion.span
          animate={
            prefersReduced
              ? { opacity: isDark ? 0.9 : 0 }
              : isDark
                ? { opacity: [0.4, 0.95, 0.5], scale: [0.8, 1.1, 0.9] }
                : { opacity: 0, scale: 0.2 }
          }
          transition={
            isDark && !prefersReduced
              ? { duration: 2.6, delay: 0.35, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.25 }
          }
          className="absolute left-[11px] top-[20px] h-[2.5px] w-[2.5px] rounded-full bg-indigo-100 shadow-[0_0_4px_rgba(224,231,255,0.85)]"
        />
        <motion.span
          animate={
            prefersReduced
              ? { opacity: isDark ? 0.75 : 0 }
              : isDark
                ? { opacity: [0.3, 0.85, 0.4], scale: [0.7, 1.1, 0.8] }
                : { opacity: 0, scale: 0.2 }
          }
          transition={
            isDark && !prefersReduced
              ? { duration: 2.9, delay: 0.65, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.25 }
          }
          className="absolute left-[14px] top-[9px] h-[2px] w-[2px] rounded-full bg-white"
        />
      </motion.span>

      {/* Spring-sliding celestial orb with elastic stretch & blur-out icon morph */}
      <motion.span
        initial={false}
        animate={{
          x: isDark ? 28 : 0,
        }}
        transition={
          prefersReduced
            ? { duration: 0 }
            : { type: 'spring', stiffness: 420, damping: 28, mass: 0.85 }
        }
        className="relative z-10 h-[26px] w-[26px] shrink-0"
      >
        {/* Inner pulse & squash-stretch wrapper triggered on each toggle */}
        <motion.span
          key={toggleCount}
          initial={false}
          animate={
            prefersReduced || toggleCount === 0
              ? { scaleX: 1, scaleY: 1 }
              : {
                  scaleX: [1, 1.22, 0.94, 1],
                  scaleY: [1, 0.86, 1.06, 1],
                }
          }
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            'relative flex h-full w-full items-center justify-center rounded-full shadow-sm overflow-hidden transition-[background,box-shadow] duration-300',
            isDark
              ? 'bg-gradient-to-br from-slate-100 via-indigo-100 to-slate-300 text-[#0f172a] shadow-[0_0_12px_rgba(165,180,252,0.55)]'
              : 'bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-white shadow-[0_0_12px_rgba(245,158,11,0.55)]'
          )}
        >
          {/* Subtle inner radial glow flash on toggle */}
          {!prefersReduced && toggleCount > 0 && (
            <motion.span
              aria-hidden="true"
              initial={{ opacity: 0.75, scale: 0.4 }}
              animate={{ opacity: 0, scale: 1.9 }}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                'pointer-events-none absolute inset-0 rounded-full',
                isDark ? 'bg-indigo-200' : 'bg-white'
              )}
            />
          )}

          {/* Simultaneous blur-out & rotation morph between Sun and Moon */}
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={isDark ? 'moon-active' : 'sun-active'}
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, rotate: isDark ? -90 : 90, scale: 0.35, filter: 'blur(3px)' }
              }
              animate={
                prefersReduced
                  ? { opacity: 1 }
                  : { opacity: 1, rotate: 0, scale: 1, filter: 'blur(0px)' }
              }
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, rotate: isDark ? 90 : -90, scale: 0.35, filter: 'blur(3px)' }
              }
              transition={{ duration: prefersReduced ? 0.1 : 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 flex items-center justify-center"
            >
              {isDark ? <Moon size={13} strokeWidth={2.2} /> : <Sun size={14} strokeWidth={2.2} />}
            </motion.span>
          </AnimatePresence>
        </motion.span>
      </motion.span>
    </button>
  );
}

function BusinessCapabilityCarousel({
  images,
  slides,
  intervalMs,
  prevLabel,
  nextLabel,
  goToLabel,
  expandLabel,
  closeLabel,
  isDark,
}: {
  images: string[];
  slides: Array<{ caption: string; alt: string }>;
  intervalMs: number;
  prevLabel: string;
  nextLabel: string;
  goToLabel: string;
  expandLabel: string;
  closeLabel: string;
  isDark: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(() =>
    typeof document === 'undefined' ? true : !document.hidden
  );
  const [viewEpoch, setViewEpoch] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const pointerStartX = useRef<number | null>(null);
  const isActive = isInView && isTabVisible;
  const effectivelyPaused = isPaused || lightboxOpen || !isActive;

  const count = Math.min(images.length, slides.length);
  const remainingRef = useRef(intervalMs);
  const startedAtRef = useRef(0);

  const wasInViewRef = useRef(false);

  // Activate carousel only while visibly on screen and deactivate when scrolled away
  useEffect(() => {
    const node = carouselRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      wasInViewRef.current = true;
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting && entry.intersectionRatio >= 0.35;
        if (visible !== wasInViewRef.current) {
          wasInViewRef.current = visible;
          remainingRef.current = intervalMs;
          setIsInView(visible);
          if (visible) {
            setViewEpoch((e) => e + 1);
          }
        }
      },
      { threshold: [0, 0.35, 0.6] }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [intervalMs]);

  // Also pause when the browser tab is hidden
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibilityChange = () => {
      const visible = !document.hidden;
      setIsTabVisible(visible);
      if (visible) {
        remainingRef.current = intervalMs;
        setViewEpoch((e) => e + 1);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [intervalMs]);

  // Preload sibling slides so every blur-out transition renders instantly
  useEffect(() => {
    images.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [images]);

  // Reset remaining time whenever slide or interval changes
  useEffect(() => {
    remainingRef.current = intervalMs;
  }, [activeIndex, intervalMs]);

  // Automatic progression only while visible, unpaused, and tab is active
  useEffect(() => {
    if (count <= 1 || effectivelyPaused || prefersReduced) return;
    startedAtRef.current = Date.now();
    const waitMs = Math.max(80, remainingRef.current);
    const timer = window.setTimeout(() => {
      remainingRef.current = intervalMs;
      setActiveIndex((prev) => (prev + 1) % count);
    }, waitMs);
    return () => {
      window.clearTimeout(timer);
      if (isActive) {
        const elapsed = Date.now() - startedAtRef.current;
        remainingRef.current = Math.max(80, waitMs - elapsed);
      } else {
        remainingRef.current = intervalMs;
      }
    };
  }, [activeIndex, count, intervalMs, effectivelyPaused, isActive, viewEpoch, prefersReduced]);

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + count) % count);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % count);

  const currentSlide = slides[activeIndex] || slides[0];
  const currentImage = images[activeIndex] || images[0];

  return (
    <>
    <div
      ref={carouselRef}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label={currentSlide.caption}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goPrev();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          goNext();
        }
      }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      onPointerDown={(e) => {
        pointerStartX.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (pointerStartX.current === null) return;
        const delta = e.clientX - pointerStartX.current;
        pointerStartX.current = null;
        if (Math.abs(delta) > 48) {
          if (delta < 0) goNext();
          else goPrev();
        }
      }}
      className={cn(
        'group rounded-2xl overflow-hidden border shadow-2xl select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lp-accent-on-photo)]',
        isDark ? 'border-white/15 bg-[#0b111d]/90' : 'border-white/30 bg-white'
      )}
    >
      {/* Image stage with simultaneous blur-out / blur-in reveal */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-950">
        <AnimatePresence initial={false}>
          <motion.div
            key={currentImage}
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, filter: 'blur(18px)', scale: 1.07 }
            }
            animate={
              prefersReduced
                ? { opacity: 1 }
                : { opacity: 1, filter: 'blur(0px)', scale: 1 }
            }
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, filter: 'blur(14px)', scale: 1.03 }
            }
            transition={{
              opacity: { duration: prefersReduced ? 0.35 : 0.72, ease: [0.22, 1, 0.36, 1] },
              filter: { duration: prefersReduced ? 0 : 0.82, ease: [0.22, 1, 0.36, 1] },
              scale: { duration: prefersReduced ? 0 : 0.92, ease: [0.22, 1, 0.36, 1] },
            }}
            className="absolute inset-0 will-change-[transform,opacity,filter]"
          >
            <ResilientImage
              src={currentImage}
              alt={currentSlide.alt}
              fallbackLabel={currentSlide.caption}
              className="w-full h-full object-cover"
            />
          </motion.div>
        </AnimatePresence>

        {/* Subtle bottom vignette so controls stay legible */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/35 to-transparent pointer-events-none"
        />

        {/* Expand to fullscreen lightbox button */}
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label={expandLabel}
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/45 hover:bg-black/65 text-white backdrop-blur-sm border border-white/15 flex items-center justify-center opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-200 cursor-pointer active:scale-95"
        >
          <Maximize2 size={15} />
        </button>

        {/* Manual navigation arrows (reveal smoothly on hover/focus) */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label={prevLabel}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/45 hover:bg-black/65 text-white backdrop-blur-sm border border-white/15 flex items-center justify-center opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-200 cursor-pointer active:scale-95"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={nextLabel}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/45 hover:bg-black/65 text-white backdrop-blur-sm border border-white/15 flex items-center justify-center opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-all duration-200 cursor-pointer active:scale-95"
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}
      </div>

      {/* Hairline auto-progress segments */}
      <div
        className={cn(
          'grid gap-1 px-5 pt-3',
          isDark ? 'bg-[#0b111d]/90' : 'bg-white'
        )}
        style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
      >
        {slides.slice(0, count).map((slide, idx) => {
          const isCurrent = idx === activeIndex;
          const isPast = idx < activeIndex;
          return (
            <button
              key={slide.caption}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`${goToLabel} ${idx + 1}: ${slide.caption}`}
              aria-current={isCurrent ? 'true' : undefined}
              className="py-1.5 cursor-pointer group/seg focus-visible:outline-none"
            >
              <span
                className={cn(
                  'block h-[2px] w-full rounded-full overflow-hidden transition-colors',
                  isDark ? 'bg-white/15 group-hover/seg:bg-white/25' : 'bg-slate-200 group-hover/seg:bg-slate-300'
                )}
              >
                {isCurrent && !prefersReduced && isActive ? (
                  <span
                    key={`progress-${activeIndex}-${intervalMs}-${viewEpoch}`}
                    style={{
                      backgroundColor: isDark ? 'var(--lp-accent-on-photo)' : 'var(--lp-accent)',
                      animationDuration: `${intervalMs}ms`,
                      animationPlayState: effectivelyPaused ? 'paused' : 'running',
                    }}
                    className="carousel-progress-fill block h-full w-full"
                  />
                ) : (
                  <span
                    style={{
                      backgroundColor: isDark ? 'var(--lp-accent-on-photo)' : 'var(--lp-accent)',
                    }}
                    className={cn(
                      'block h-full w-full transition-opacity duration-200',
                      isPast || (isCurrent && prefersReduced) ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Caption footer with soft blur-out text reveal */}
      <div
        className={cn(
          'px-5 pb-4 pt-2 flex items-center justify-between gap-4',
          isDark ? 'text-white' : 'text-slate-900'
        )}
      >
        <div className="min-w-0 flex-1 overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={`${activeIndex}-${currentSlide.caption}`}
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, y: 4, filter: 'blur(6px)' }
              }
              animate={
                prefersReduced
                  ? { opacity: 1 }
                  : { opacity: 1, y: 0, filter: 'blur(0px)' }
              }
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, y: -4, filter: 'blur(6px)' }
              }
              transition={{ duration: prefersReduced ? 0.2 : 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="block text-xs sm:text-sm font-semibold truncate"
            >
              {currentSlide.caption}
            </motion.span>
          </AnimatePresence>
        </div>
        <span
          style={{ color: isDark ? 'var(--lp-accent-on-photo)' : 'var(--lp-accent-text)' }}
          className="text-xs font-mono font-semibold tabular-nums shrink-0"
        >
          {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
        </span>
      </div>
    </div>

    <CarouselLightbox
      isOpen={lightboxOpen}
      images={images}
      slides={slides}
      activeIndex={activeIndex}
      onChangeIndex={setActiveIndex}
      onClose={() => setLightboxOpen(false)}
      prevLabel={prevLabel}
      nextLabel={nextLabel}
      closeLabel={closeLabel}
    />
    </>
  );
}

function ParallaxBusinessSection({
  chapter,
  langKey,
  includesLabel,
  carouselPrev,
  carouselNext,
  carouselGoTo,
  lightboxOpenAria,
  lightboxCloseAria,
  connectingLabel,
  onStart,
  isSigningIn,
  isDark,
}: {
  chapter: {
    id: 'restaurante' | 'minimarket' | 'farmacia';
    chapterNumber: string;
    kicker: string;
    title: string;
    description: string;
    bgAlt: string;
    cardAlt: string;
    cardCaption: string;
    slides: Array<{ caption: string; alt: string }>;
    ctaLabel: string;
    features: Array<{ title: string; detail: string }>;
    modulesLine: string;
  };
  langKey: string;
  includesLabel: string;
  carouselPrev: string;
  carouselNext: string;
  carouselGoTo: string;
  lightboxOpenAria: string;
  lightboxCloseAria: string;
  connectingLabel: string;
  onStart: (mode: 'restaurante' | 'minimarket' | 'farmacia') => void;
  isSigningIn: boolean;
  isDark: boolean;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();
  const media = CHAPTER_MEDIA[chapter.id];
  const Icon = media.icon;

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], prefersReduced ? ['0%', '0%'] : ['-14%', '14%']);
  const bgScale = useTransform(scrollYProgress, [0, 0.5, 1], prefersReduced ? [1.02, 1.02, 1.02] : [1.14, 1.06, 1.12]);
  const cardY = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [36, -36]);
  const copyY = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [16, -16]);

  return (
    <section
      id={chapter.id}
      ref={sectionRef}
      className={cn(
        'scroll-mt-16 relative min-h-[82vh] lg:min-h-[88vh] flex items-center overflow-hidden border-t',
        isDark ? 'border-white/[0.08]' : 'border-slate-200/80'
      )}
    >
      {/* Full-bleed parallax background */}
      <motion.div
        aria-hidden="true"
        style={{ y: bgY, scale: bgScale }}
        className="absolute inset-0 -top-[16%] -bottom-[16%] will-change-transform pointer-events-none"
      >
        <ResilientImage
          src={media.bgImage}
          alt={chapter.bgAlt}
          fallbackLabel={chapter.kicker}
          className="w-full h-full object-cover"
        />
      </motion.div>

      {/* Measured dark contrast scrim so photography and text always stay razor sharp */}
      <div className={cn('absolute inset-0 pointer-events-none', media.scrimClass)} />
      <div
        className={cn(
          'absolute inset-x-0 top-0 h-24 pointer-events-none bg-gradient-to-b to-transparent',
          isDark ? 'from-[#080c15]/90' : 'from-[#080c15]/50'
        )}
      />
      <div
        className={cn(
          'absolute inset-x-0 bottom-0 h-24 pointer-events-none bg-gradient-to-t to-transparent',
          isDark ? 'from-[#080c15]/90' : 'from-[#080c15]/50'
        )}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-24 lg:py-32 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <motion.div
            style={{ y: copyY }}
            className={cn(
              'lg:col-span-6 space-y-6 will-change-transform',
              media.reverse ? 'lg:order-2' : 'lg:order-1'
            )}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${chapter.id}-${langKey}`}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10, filter: 'blur(5px)' }}
                animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6, filter: 'blur(4px)' }}
                transition={{ duration: prefersReduced ? 0.16 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-6"
              >
                <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-200">
                  <span className="font-mono tabular-nums" style={{ color: 'var(--lp-accent-on-photo)' }}>
                    {chapter.chapterNumber}.
                  </span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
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

                <div className="divide-y divide-white/15 border-y border-white/15">
                  {chapter.features.map((feat) => (
                    <div key={feat.title} className="py-4">
                      <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                        <Check size={15} style={{ color: 'var(--lp-accent-on-photo)' }} className="shrink-0" />
                        {feat.title}
                      </h3>
                      <p className="mt-1 pl-[23px] text-sm text-slate-200/90 leading-relaxed">
                        {feat.detail}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
                  <span className="text-white font-semibold">{includesLabel} </span>
                  {chapter.modulesLine}
                </p>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onStart(chapter.id)}
                    disabled={isSigningIn}
                    style={{ backgroundColor: 'var(--lp-accent-on-photo)', color: 'var(--lp-on-accent-photo)' }}
                    className="px-6 py-3.5 rounded-xl text-sm font-bold transition-transform duration-150 hover:brightness-105 active:scale-[0.97] disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
                  >
                    {isSigningIn ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        {connectingLabel}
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
            </AnimatePresence>
          </motion.div>

          <motion.div
            style={{ y: cardY }}
            className={cn(
              'lg:col-span-6 will-change-transform',
              media.reverse ? 'lg:order-1' : 'lg:order-2'
            )}
          >
            <BusinessCapabilityCarousel
              images={media.cardImages}
              slides={chapter.slides}
              intervalMs={media.intervalMs}
              prevLabel={carouselPrev}
              nextLabel={carouselNext}
              goToLabel={carouselGoTo}
              expandLabel={lightboxOpenAria}
              closeLabel={lightboxCloseAria}
              isDark={isDark}
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export function LandingPage({ error }: { error?: string | null }) {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    }
    return 'light'; // Default to light mode
  });

  const [lang, setLang] = useState<LandingLang>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('si360_landing_lang');
      if (saved === 'es' || saved === 'pt' || saved === 'en') {
        return saved;
      }
    }
    return 'es';
  });

  const [activeFinanceTab, setActiveFinanceTab] = useState<FinanceTabId>('cash');
  const [activePaletteId, setActivePaletteId] = useState<LandingPaletteId>('gold');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [activeNavId, setActiveNavId] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showMobileFloatingCta, setShowMobileFloatingCta] = useState(false);

  const isDark = theme === 'dark';
  const copy = LANDING_TRANSLATIONS[lang];
  const extraCopy = LANDING_ENHANCEMENTS_COPY[lang];

  useEffect(() => {
    installThemeOriginTracker();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem('si360_landing_lang', lang);
  }, [lang]);

  // Scroll Spy for active desktop nav link
  useEffect(() => {
    const ids = ['restaurante', 'minimarket', 'farmacia', 'capacidades', 'comparativa'];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveNavId(visible[0].target.id);
        }
      },
      { rootMargin: '-30% 0px -50% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Show compact sticky mobile CTA only after scrolling past the hero
  useEffect(() => {
    const handleScroll = () => {
      setShowMobileFloatingCta(window.scrollY > 560);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleToggleTheme = () => {
    const nextTheme: ThemeMode = isDark ? 'light' : 'dark';
    applyThemeWithTransition(nextTheme, () => {
      setTheme(nextTheme);
    });
  };

  const heroRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroBgY = useTransform(heroScroll, [0, 1], prefersReduced ? ['0%', '0%'] : ['0%', '22%']);
  const heroBgScale = useTransform(heroScroll, [0, 1], prefersReduced ? [1.02, 1.02] : [1.02, 1.12]);
  const heroTextY = useTransform(heroScroll, [0, 1], prefersReduced ? [0, 0] : [0, 46]);
  const heroOpacity = useTransform(heroScroll, [0, 0.85], prefersReduced ? [1, 1] : [1, 0.25]);

  const { scrollYProgress: pageProgress } = useScroll();
  const progressScaleX = useSpring(pageProgress, { stiffness: 160, damping: 28, restDelta: 0.001 });

  const palette = LANDING_PALETTES.find((p) => p.id === activePaletteId) || LANDING_PALETTES[0];
  const currentFinance =
    copy.capabilities.finance.tabs.find((t) => t.id === activeFinanceTab) ||
    copy.capabilities.finance.tabs[0];
  const FinanceIcon = FINANCE_ICONS[currentFinance.id];

  const handleSignIn = (preselectedMode?: 'restaurante' | 'minimarket' | 'farmacia') => {
    if (isSigningIn) return;
    if (preselectedMode) {
      const mapped =
        preselectedMode === 'restaurante'
          ? 'restaurant'
          : preselectedMode === 'farmacia'
            ? 'pharmacy'
            : 'generic';
      try {
        localStorage.setItem('si360_preselected_business_type', mapped);
      } catch {}
    }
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
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const navLinks = [
    { id: 'restaurante', label: copy.nav.restaurant },
    { id: 'minimarket', label: copy.nav.minimarket },
    { id: 'farmacia', label: copy.nav.pharmacy },
    { id: 'capacidades', label: copy.nav.capabilities },
    { id: 'comparativa', label: extraCopy.navComparison },
  ];

  const paletteVars = {
    '--lp-accent': isDark ? palette.darkAccent : palette.lightAccent,
    '--lp-accent-text': isDark ? palette.darkTextAccent : palette.lightTextAccent,
    '--lp-on-accent': isDark ? palette.darkOnAccent : palette.lightOnAccent,
    '--lp-accent-on-photo': palette.darkAccent,
    '--lp-on-accent-photo': palette.darkOnAccent,
  } as React.CSSProperties;

  return (
    <div
      style={paletteVars}
      className={cn(
        'min-h-screen font-sans overflow-x-clip flex flex-col selection:bg-[var(--lp-accent)] selection:text-[var(--lp-on-accent)]',
        isDark ? 'bg-[#080c15] text-slate-100' : 'bg-[#f8fafc] text-slate-900'
      )}
    >
      {/* Top Bar: Wordmark — 4 single-line links — Language + Theme Switch + CTA */}
      <header
        className={cn(
          'sticky top-0 z-50 w-full backdrop-blur-md border-b',
          isDark
            ? 'bg-[#080c15]/88 border-white/[0.08]'
            : 'bg-white/92 border-slate-200/90'
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 md:h-20 flex items-center justify-between gap-4 lg:gap-8">
          <a
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={cn(
              'flex items-center gap-2.5 text-lg sm:text-xl font-bold tracking-tight whitespace-nowrap shrink-0',
              isDark ? 'text-white' : 'text-slate-900'
            )}
          >
            <BrandLogo size="sm" />
            <span>SI360</span>
          </a>

          <nav
            className={cn(
              'hidden lg:flex items-center gap-6 text-sm font-medium',
              isDark ? 'text-slate-300' : 'text-slate-600'
            )}
          >
            {navLinks.map((link) => {
              const isActive = activeNavId === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => scrollToSection(link.id)}
                  aria-current={isActive ? 'location' : undefined}
                  className={cn(
                    'transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer relative py-1',
                    isActive
                      ? isDark ? 'text-white font-semibold' : 'text-slate-950 font-semibold'
                      : isDark ? 'hover:text-white' : 'hover:text-slate-950'
                  )}
                >
                  {link.label}
                  {isActive && (
                    <motion.span
                      layoutId="landing-nav-underline"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      style={{ backgroundColor: 'var(--lp-accent)' }}
                      className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <LanguageSwitcher
              lang={lang}
              onChange={setLang}
              isDark={isDark}
              ariaLabel={copy.nav.languageAria}
            />

            <ThemeSwitchButton
              isDark={isDark}
              onToggle={handleToggleTheme}
              ariaLabel={isDark ? copy.nav.themeSwitchToLight : copy.nav.themeSwitchToDark}
            />

            <button
              type="button"
              onClick={() => handleSignIn()}
              disabled={isSigningIn}
              style={{ backgroundColor: 'var(--lp-accent)', color: 'var(--lp-on-accent)' }}
              className="hidden sm:flex px-4 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-transform duration-150 hover:brightness-105 active:scale-[0.97] disabled:opacity-60 items-center gap-2 cursor-pointer"
            >
              {isSigningIn ? <Loader2 size={15} className="animate-spin" /> : copy.nav.startFree}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? extraCopy.closeMenuAria : extraCopy.openMenuAria}
              className={cn(
                'lg:hidden w-9 h-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0',
                isDark
                  ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                  : 'border-slate-200 bg-slate-100/80 text-slate-700 hover:bg-slate-200/70'
              )}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Animated Mobile Dropdown Navigation */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                'lg:hidden overflow-hidden border-t',
                isDark ? 'bg-[#080c15] border-white/[0.08]' : 'bg-white border-slate-200'
              )}
            >
              <div className="px-5 py-4 space-y-1">
                {navLinks.map((link) => {
                  const isActive = activeNavId === link.id;
                  return (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => scrollToSection(link.id)}
                      className={cn(
                        'w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer',
                        isActive
                          ? isDark
                            ? 'bg-white/10 text-white'
                            : 'bg-slate-100 text-slate-950'
                          : isDark
                            ? 'text-slate-300 hover:bg-white/5 hover:text-white'
                            : 'text-slate-700 hover:bg-slate-50 hover:text-slate-950'
                      )}
                    >
                      <span>{link.label}</span>
                      <ArrowRight size={14} className="opacity-50" />
                    </button>
                  );
                })}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleSignIn();
                    }}
                    disabled={isSigningIn}
                    style={{ backgroundColor: 'var(--lp-accent)', color: 'var(--lp-on-accent)' }}
                    className="w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isSigningIn ? <Loader2 size={16} className="animate-spin" /> : copy.nav.startFree}
                    {!isSigningIn && <ArrowRight size={15} />}
                  </button>
                </div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>

        {/* Hairline scroll progress bar */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: progressScaleX, backgroundColor: 'var(--lp-accent)', transformOrigin: '0% 50%' }}
          className="h-[2px] w-full"
        />
      </header>

      <main id="inicio" className="flex-1">
        {error && (
          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-6 relative z-30">
            <div className="p-4 bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-300 rounded-xl text-sm font-medium text-center">
              {error}
            </div>
          </div>
        )}

        {/* HERO: Full-bleed cinematic parallax welcome */}
        <section
          ref={heroRef}
          className="relative min-h-[calc(100vh-4rem)] md:min-h-[calc(100vh-5rem)] flex flex-col justify-between overflow-hidden"
        >
          <motion.div
            aria-hidden="true"
            style={{ y: heroBgY, scale: heroBgScale }}
            className="absolute inset-0 will-change-transform pointer-events-none"
          >
            <ResilientImage
              src={heroCommerceImg}
              alt={copy.hero.imageAlt}
              fallbackLabel={copy.hero.imageFallback}
              className="w-full h-full object-cover"
            />
          </motion.div>

          {/* Editorial scrim maintaining WCAG AA+ contrast in both themes */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#080c15]/90 via-[#080c15]/68 to-[#080c15]/36 pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#080c15]/92 via-[#080c15]/65 to-transparent pointer-events-none" />

          <motion.div
            style={{ y: heroTextY, opacity: heroOpacity }}
            className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-16 pb-12 lg:pt-28 lg:pb-16 w-full my-auto will-change-transform"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={`hero-copy-${lang}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="max-w-3xl"
              >
                <p className="text-xs sm:text-sm font-medium text-slate-200 mb-6 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span>{copy.hero.eyebrow[0]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{copy.hero.eyebrow[1]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{copy.hero.eyebrow[2]}</span>
                </p>

                <h1
                  style={{ fontSize: 'clamp(2.4rem, 5vw, 4.4rem)', textWrap: 'balance' }}
                  className="font-extrabold tracking-tight text-white leading-[1.05]"
                >
                  {copy.hero.headline}
                </h1>

                <p className="mt-6 text-base sm:text-xl text-slate-200 leading-relaxed max-w-2xl">
                  {copy.hero.subtitle}
                </p>

                <div className="mt-9 flex flex-col sm:flex-row sm:items-center gap-4">
                  <button
                    type="button"
                    onClick={() => handleSignIn()}
                    disabled={isSigningIn}
                    style={{ backgroundColor: 'var(--lp-accent-on-photo)', color: 'var(--lp-on-accent-photo)' }}
                    className="px-7 py-4 rounded-xl text-sm sm:text-base font-bold transition-transform duration-150 hover:brightness-105 active:scale-[0.97] disabled:opacity-60 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    {isSigningIn ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        {copy.nav.connecting}
                      </>
                    ) : (
                      <>
                        {copy.hero.primaryCta}
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToSection('restaurante')}
                    className="px-5 py-3.5 text-sm sm:text-base font-semibold text-white/95 hover:text-white transition-colors duration-150 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    {copy.hero.secondaryCta}
                    <ArrowDown size={16} />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </motion.div>

          {/* Bottom interactive chapter selector */}
          <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pb-8 lg:pb-12 w-full">
            <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-white/20 pt-5 gap-4 sm:gap-8">
              {copy.hero.jumps.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="group text-left flex items-center justify-between gap-4 py-2 cursor-pointer"
                >
                  <div>
                    <p className="text-sm sm:text-base font-bold text-white flex items-center gap-2 group-hover:text-[var(--lp-accent-on-photo)] transition-colors">
                      <span className="font-mono text-xs tabular-nums text-slate-300">{item.num}</span>
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-200/85 mt-0.5 pl-6">{item.sub}</p>
                  </div>
                  <ArrowDown
                    size={16}
                    className="text-slate-300 group-hover:text-[var(--lp-accent-on-photo)] group-hover:translate-y-0.5 transition-all shrink-0"
                  />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* THREE FULL-BLEED PARALLAX BUSINESS CHAPTERS */}
        {copy.chapters.items.map((chapter) => (
          <ParallaxBusinessSection
            key={chapter.id}
            chapter={chapter}
            includesLabel={copy.chapters.includesLabel}
            carouselPrev={copy.chapters.carouselPrev}
            carouselNext={copy.chapters.carouselNext}
            carouselGoTo={copy.chapters.carouselGoTo}
            connectingLabel={copy.nav.connecting}
            onStart={handleSignIn}
            isSigningIn={isSigningIn}
            isDark={isDark}
            langKey={lang}
            lightboxOpenAria={extraCopy.lightboxOpenAria}
            lightboxCloseAria={extraCopy.lightboxCloseAria}
          />
        ))}

        {/* CAPABILITIES: Dual-theme editorial bento grid */}
        <section
          id="capacidades"
          className={cn(
            'scroll-mt-20 py-24 lg:py-32 border-t',
            isDark ? 'bg-[#0b111d] border-white/[0.08]' : 'bg-white border-slate-200'
          )}
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`cap-body-${lang}`}
                initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -6, filter: 'blur(4px)' }}
                transition={{ duration: 0.22 }}
              >
                <ScrollBlurReveal className="max-w-2xl mb-14">
                  <p className={cn('text-xs font-medium mb-3', isDark ? 'text-slate-400' : 'text-slate-500')}>
                    {copy.capabilities.kicker}
                  </p>
                  <h2
                    style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)', textWrap: 'balance' }}
                    className={cn('font-extrabold tracking-tight leading-tight', isDark ? 'text-white' : 'text-slate-900')}
                  >
                    {copy.capabilities.title}
                  </h2>
                </ScrollBlurReveal>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* 01. Invoice import spotlight */}
                  <div
                    className={cn(
                      'lg:col-span-2 rounded-2xl border p-6 sm:p-8 flex flex-col justify-between gap-8',
                      isDark ? 'border-white/10 bg-white/[0.025]' : 'border-slate-200 bg-slate-50/70'
                    )}
                  >
                    <div className="max-w-2xl space-y-3">
                      <p className={cn('text-xs font-semibold', isDark ? 'text-slate-400' : 'text-slate-500')}>
                        {copy.capabilities.invoice.kicker}
                      </p>
                      <h3 className={cn('text-xl sm:text-2xl font-bold tracking-tight', isDark ? 'text-white' : 'text-slate-900')}>
                        {copy.capabilities.invoice.title}
                      </h3>
                      <p className={cn('text-sm sm:text-base leading-relaxed', isDark ? 'text-slate-300' : 'text-slate-600')}>
                        {copy.capabilities.invoice.description}
                      </p>
                    </div>

                    <InvoiceScanPreview copy={extraCopy.invoiceDemo} isDark={isDark} />

                    <div
                      className={cn(
                        'grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t',
                        isDark ? 'border-white/[0.08]' : 'border-slate-200'
                      )}
                    >
                      {copy.capabilities.invoice.steps.map((s, idx) => {
                        const StepIcon = [Camera, ReceiptText, FileSpreadsheet][idx];
                        return (
                          <div key={s.step} className="space-y-2">
                            <div className={cn('flex items-center gap-2 text-xs font-semibold', isDark ? 'text-slate-400' : 'text-slate-500')}>
                              <StepIcon size={15} style={{ color: 'var(--lp-accent-text)' }} />
                              <span>{s.step}</span>
                            </div>
                            <p className={cn('text-sm font-bold', isDark ? 'text-white' : 'text-slate-900')}>{s.label}</p>
                            <p className={cn('text-xs leading-relaxed', isDark ? 'text-slate-400' : 'text-slate-600')}>{s.detail}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 02. Camera Barcode Scanner */}
                  <div
                    className={cn(
                      'rounded-2xl border p-6 sm:p-8 flex flex-col justify-between gap-6',
                      isDark ? 'border-white/10 bg-white/[0.025]' : 'border-slate-200 bg-slate-50/70'
                    )}
                  >
                    <div className="space-y-3">
                      <p className={cn('text-xs font-semibold', isDark ? 'text-slate-400' : 'text-slate-500')}>
                        {copy.capabilities.scanner.kicker}
                      </p>
                      <h3 className={cn('text-xl font-bold tracking-tight', isDark ? 'text-white' : 'text-slate-900')}>
                        {copy.capabilities.scanner.title}
                      </h3>
                      <p className={cn('text-sm leading-relaxed', isDark ? 'text-slate-300' : 'text-slate-600')}>
                        {copy.capabilities.scanner.description}
                      </p>
                    </div>
                    <div
                      className={cn(
                        'pt-5 border-t space-y-2.5 text-xs',
                        isDark ? 'border-white/[0.08] text-slate-400' : 'border-slate-200 text-slate-600'
                      )}
                    >
                      <p className={cn('flex items-center gap-2 font-medium', isDark ? 'text-slate-200' : 'text-slate-800')}>
                        <ScanBarcode size={15} style={{ color: 'var(--lp-accent-text)' }} />
                        {copy.capabilities.scanner.points[0]}
                      </p>
                      <p className="flex items-center gap-2">
                        <Scale size={15} style={{ color: 'var(--lp-accent-text)' }} />
                        {copy.capabilities.scanner.points[1]}
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock size={15} style={{ color: 'var(--lp-accent-text)' }} />
                        {copy.capabilities.scanner.points[2]}
                      </p>
                    </div>
                  </div>

                  {/* 03. Roles & Audit */}
                  <div
                    className={cn(
                      'rounded-2xl border p-6 sm:p-8 flex flex-col justify-between gap-6',
                      isDark ? 'border-white/10 bg-white/[0.025]' : 'border-slate-200 bg-slate-50/70'
                    )}
                  >
                    <div className="space-y-3">
                      <p className={cn('text-xs font-semibold', isDark ? 'text-slate-400' : 'text-slate-500')}>
                        {copy.capabilities.roles.kicker}
                      </p>
                      <h3 className={cn('text-xl font-bold tracking-tight', isDark ? 'text-white' : 'text-slate-900')}>
                        {copy.capabilities.roles.title}
                      </h3>
                      <p className={cn('text-sm leading-relaxed', isDark ? 'text-slate-300' : 'text-slate-600')}>
                        {copy.capabilities.roles.description}
                      </p>
                    </div>
                    <div
                      className={cn(
                        'pt-5 border-t space-y-2 text-xs',
                        isDark ? 'border-white/[0.08] text-slate-400' : 'border-slate-200 text-slate-600'
                      )}
                    >
                      <p className={cn('flex items-center gap-2 font-medium', isDark ? 'text-slate-200' : 'text-slate-800')}>
                        <Users size={15} style={{ color: 'var(--lp-accent-text)' }} />
                        {copy.capabilities.roles.points[0]}
                      </p>
                      <p className="flex items-center gap-2">
                        <ShieldCheck size={15} style={{ color: 'var(--lp-accent-text)' }} />
                        {copy.capabilities.roles.points[1]}
                      </p>
                    </div>
                  </div>

                  {/* 04. Interactive Finance / Agreements / Loyalty Switcher */}
                  <div
                    className={cn(
                      'lg:col-span-2 rounded-2xl border p-6 sm:p-8 flex flex-col justify-between gap-6',
                      isDark ? 'border-white/10 bg-white/[0.025]' : 'border-slate-200 bg-slate-50/70'
                    )}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-2 max-w-md">
                        <p className={cn('text-xs font-semibold', isDark ? 'text-slate-400' : 'text-slate-500')}>
                          {copy.capabilities.finance.kicker}
                        </p>
                        <h3 className={cn('text-xl sm:text-2xl font-bold tracking-tight', isDark ? 'text-white' : 'text-slate-900')}>
                          {copy.capabilities.finance.title}
                        </h3>
                      </div>

                      <div
                        className={cn(
                          'flex flex-wrap items-center gap-1 p-1 rounded-lg border self-start',
                          isDark ? 'bg-white/[0.05] border-white/[0.08]' : 'bg-white border-slate-200'
                        )}
                      >
                        {copy.capabilities.finance.tabs.map((tab) => {
                          const active = activeFinanceTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setActiveFinanceTab(tab.id)}
                              className={cn(
                                'relative px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer',
                                active
                                  ? 'text-[var(--lp-on-accent)]'
                                  : isDark
                                    ? 'text-slate-300 hover:text-white'
                                    : 'text-slate-600 hover:text-slate-900'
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

                    <div className={cn('pt-5 border-t', isDark ? 'border-white/[0.08]' : 'border-slate-200')}>
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={`${lang}-${currentFinance.id}`}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.2 }}
                          className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
                        >
                          <div className="md:col-span-7 space-y-2">
                            <p className={cn('text-base font-bold flex items-center gap-2', isDark ? 'text-white' : 'text-slate-900')}>
                              <FinanceIcon size={18} style={{ color: 'var(--lp-accent-text)' }} />
                              {currentFinance.title}
                            </p>
                            <p className={cn('text-sm leading-relaxed', isDark ? 'text-slate-300' : 'text-slate-600')}>
                              {currentFinance.description}
                            </p>
                          </div>
                          <ul className={cn('md:col-span-5 space-y-2 text-sm', isDark ? 'text-slate-300' : 'text-slate-700')}>
                            {currentFinance.points.map((point) => (
                              <li key={point} className="flex items-start gap-2">
                                <Check size={15} className="shrink-0 mt-0.5" style={{ color: 'var(--lp-accent-text)' }} />
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* 05. Live palette preview + interactive branded receipt + offline + signage */}
                  <div
                    className={cn(
                      'lg:col-span-3 rounded-2xl border p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8',
                      isDark ? 'border-white/10 bg-white/[0.025]' : 'border-slate-200 bg-slate-50/70'
                    )}
                  >
                    <div className="space-y-6 max-w-2xl min-w-0">
                      <div className="space-y-3">
                        <p className={cn('text-xs font-semibold', isDark ? 'text-slate-400' : 'text-slate-500')}>
                          {copy.capabilities.branding.kicker}
                        </p>
                        <h3 className={cn('text-xl sm:text-2xl font-bold tracking-tight', isDark ? 'text-white' : 'text-slate-900')}>
                          {copy.capabilities.branding.title}
                        </h3>
                        <p className={cn('text-sm leading-relaxed', isDark ? 'text-slate-300' : 'text-slate-600')}>
                          {copy.capabilities.branding.description}
                        </p>
                        <div className={cn('pt-1 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs', isDark ? 'text-slate-400' : 'text-slate-600')}>
                          <span className="flex items-center gap-1.5">
                            <WifiOff size={14} style={{ color: 'var(--lp-accent-text)' }} />
                            {copy.capabilities.branding.tags[0]}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <MonitorPlay size={14} style={{ color: 'var(--lp-accent-text)' }} />
                            {copy.capabilities.branding.tags[1]}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <BarChart3 size={14} style={{ color: 'var(--lp-accent-text)' }} />
                            {copy.capabilities.branding.tags[2]}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2.5 pt-2 border-t border-slate-200/70 dark:border-white/[0.08]">
                        <p className={cn('text-xs font-medium flex items-center gap-1.5', isDark ? 'text-slate-400' : 'text-slate-600')}>
                          <Palette size={13} />
                          {copy.capabilities.branding.tryPalettes}
                        </p>
                        <div className="flex flex-wrap items-center gap-2.5">
                          {LANDING_PALETTES.map((p) => {
                            const selected = activePaletteId === p.id;
                            const swatchBg = isDark ? p.darkAccent : p.lightAccent;
                            const swatchCheck = isDark ? p.darkOnAccent : p.lightOnAccent;
                            return (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => setActivePaletteId(p.id)}
                                aria-label={copy.capabilities.branding.paletteNames[p.id]}
                                title={copy.capabilities.branding.paletteNames[p.id]}
                                className={cn(
                                  'w-10 h-10 rounded-full flex items-center justify-center border-2 transition-transform duration-150 cursor-pointer hover:scale-105 active:scale-95',
                                  selected
                                    ? isDark
                                      ? 'border-white scale-105'
                                      : 'border-slate-900 scale-105'
                                    : 'border-transparent'
                                )}
                                style={{ backgroundColor: swatchBg }}
                              >
                                {selected && <Check size={16} style={{ color: swatchCheck }} />}
                              </button>
                            );
                          })}
                        </div>
                        <p className={cn('text-xs font-semibold', isDark ? 'text-slate-200' : 'text-slate-800')}>
                          {copy.capabilities.branding.paletteNames[palette.id]}
                        </p>
                      </div>
                    </div>

                    <LiveReceiptBrandPreview copy={extraCopy.receiptPreview} isDark={isDark} />
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* HONEST SIDE-BY-SIDE BUSINESS COMPARISON */}
        <BusinessComparisonSection copy={extraCopy.comparison} isDark={isDark} langKey={lang} />

        {/* HOW IT WORKS */}
        <section
          className={cn(
            'py-20 lg:py-24 border-t',
            isDark ? 'bg-[#0b111d] border-white/[0.06]' : 'bg-white border-slate-200'
          )}
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`onboarding-${lang}`}
                initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -6, filter: 'blur(4px)' }}
                transition={{ duration: 0.22 }}
              >
                <ScrollBlurReveal className="max-w-2xl mb-14">
                  <p className={cn('text-xs font-medium mb-3', isDark ? 'text-slate-400' : 'text-slate-500')}>
                    {copy.onboarding.kicker}
                  </p>
                  <h2
                    style={{ textWrap: 'balance' }}
                    className={cn('text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight', isDark ? 'text-white' : 'text-slate-900')}
                  >
                    {copy.onboarding.title}
                  </h2>
                </ScrollBlurReveal>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8">
                  {copy.onboarding.steps.map((step, idx) => (
                    <ScrollBlurReveal
                      key={step.number}
                      delay={idx * 0.08}
                      className={cn('pt-6 border-t space-y-3', isDark ? 'border-white/15' : 'border-slate-300')}
                    >
                      <p
                        style={{ color: 'var(--lp-accent-text)' }}
                        className="text-sm font-mono font-semibold tabular-nums"
                      >
                        {step.number}
                      </p>
                      <h3 className={cn('text-lg sm:text-xl font-bold tracking-tight', isDark ? 'text-white' : 'text-slate-900')}>
                        {step.title}
                      </h3>
                      <p className={cn('text-sm leading-relaxed', isDark ? 'text-slate-400' : 'text-slate-600')}>
                        {step.desc}
                      </p>
                    </ScrollBlurReveal>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* FAQ */}
        <section
          className={cn(
            'py-20 border-t',
            isDark ? 'bg-[#080c15] border-white/[0.06]' : 'bg-[#f8fafc] border-slate-200'
          )}
        >
          <div className="max-w-3xl mx-auto px-5 sm:px-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`faq-${lang}`}
                initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -6, filter: 'blur(4px)' }}
                transition={{ duration: 0.22 }}
              >
                <ScrollBlurReveal>
                  <h2 className={cn('text-2xl sm:text-3xl font-extrabold tracking-tight mb-10 text-center', isDark ? 'text-white' : 'text-slate-900')}>
                    {copy.faq.title}
                  </h2>
                </ScrollBlurReveal>

                <ScrollBlurReveal delay={0.06}>
                  <div className={cn('divide-y border-y', isDark ? 'divide-white/10 border-white/10' : 'divide-slate-200 border-slate-200')}>
                    {copy.faq.items.map((faq, idx) => {
                      const open = openFaqIndex === idx;
                      return (
                        <div key={`${lang}-${idx}`}>
                          <button
                            type="button"
                            onClick={() => setOpenFaqIndex(open ? null : idx)}
                            aria-expanded={open}
                            className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                          >
                            <span
                              className={cn(
                                'text-sm sm:text-base font-semibold transition-colors',
                                isDark
                                  ? 'text-white group-hover:text-[var(--lp-accent-text)]'
                                  : 'text-slate-900 group-hover:text-[var(--lp-accent-text)]'
                              )}
                            >
                              {faq.q}
                            </span>
                            <ChevronDown
                              size={18}
                              className={cn(
                                'shrink-0 transition-transform duration-200',
                                isDark ? 'text-slate-400' : 'text-slate-500',
                                open && (isDark ? 'rotate-180 text-white' : 'rotate-180 text-slate-900')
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
                                <p className={cn('pb-5 text-sm leading-relaxed pr-8', isDark ? 'text-slate-300' : 'text-slate-600')}>
                                  {faq.a}
                                </p>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </ScrollBlurReveal>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

        {/* FINAL CTA */}
        <section
          className={cn(
            'py-24 lg:py-32 border-t',
            isDark ? 'bg-[#0b111d] border-white/[0.06]' : 'bg-white border-slate-200'
          )}
        >
          <div className="max-w-4xl mx-auto px-5 sm:px-8 text-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`final-cta-${lang}`}
                initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -6, filter: 'blur(4px)' }}
                transition={{ duration: 0.22 }}
              >
                <ScrollBlurReveal>
                  <h2
                    style={{ fontSize: 'clamp(2rem, 3.8vw, 3.35rem)', textWrap: 'balance' }}
                    className={cn('font-extrabold tracking-tight leading-tight', isDark ? 'text-white' : 'text-slate-900')}
                  >
                    {copy.finalCta.title}
                  </h2>
                  <p className={cn('mt-5 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed', isDark ? 'text-slate-300' : 'text-slate-600')}>
                    {copy.finalCta.subtitle}
                  </p>
                  <div className="mt-9 flex justify-center">
                    <button
                      type="button"
                      onClick={() => handleSignIn()}
                      disabled={isSigningIn}
                      style={{ backgroundColor: 'var(--lp-accent)', color: 'var(--lp-on-accent)' }}
                      className="px-8 py-4 rounded-xl text-base font-bold transition-transform duration-150 hover:brightness-105 active:scale-[0.97] disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer shadow-sm"
                    >
                      {isSigningIn ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          {copy.nav.connecting}
                        </>
                      ) : (
                        <>
                          {copy.finalCta.button}
                          <ArrowRight size={18} />
                        </>
                      )}
                    </button>
                  </div>
                </ScrollBlurReveal>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer
        className={cn(
          'border-t pt-10 pb-24 sm:pb-10',
          isDark ? 'bg-[#060910] border-white/[0.08]' : 'bg-white border-slate-200'
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`footer-${lang}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-6"
          >
            <div className="flex items-center gap-2.5">
              <BrandLogo size="sm" />
              <span className={cn('text-base font-bold', isDark ? 'text-white' : 'text-slate-900')}>SI360</span>
              <span className={cn('text-xs ml-2', isDark ? 'text-slate-500' : 'text-slate-500')}>
                {copy.footer.summary}
              </span>
            </div>

            <div className={cn('flex flex-wrap items-center justify-center gap-6 text-xs', isDark ? 'text-slate-400' : 'text-slate-600')}>
              <button type="button" onClick={() => scrollToSection('restaurante')} className={cn('transition-colors cursor-pointer', isDark ? 'hover:text-white' : 'hover:text-slate-950')}>
                {copy.footer.restaurant}
              </button>
              <button type="button" onClick={() => scrollToSection('minimarket')} className={cn('transition-colors cursor-pointer', isDark ? 'hover:text-white' : 'hover:text-slate-950')}>
                {copy.footer.minimarket}
              </button>
              <button type="button" onClick={() => scrollToSection('farmacia')} className={cn('transition-colors cursor-pointer', isDark ? 'hover:text-white' : 'hover:text-slate-950')}>
                {copy.footer.pharmacy}
              </button>
              <button type="button" onClick={() => scrollToSection('capacidades')} className={cn('transition-colors cursor-pointer', isDark ? 'hover:text-white' : 'hover:text-slate-950')}>
                {copy.footer.capabilities}
              </button>
              <button type="button" onClick={() => scrollToSection('comparativa')} className={cn('transition-colors cursor-pointer', isDark ? 'hover:text-white' : 'hover:text-slate-950')}>
                {extraCopy.navComparison}
              </button>
              <span className="text-slate-500">
                © {new Date().getFullYear()} SI360
              </span>
            </div>
          </motion.div>
        </AnimatePresence>
      </footer>

      {/* Sticky Floating Mobile CTA */}
      <AnimatePresence>
        {showMobileFloatingCta && !mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="sm:hidden fixed bottom-4 inset-x-4 z-40 pointer-events-none"
          >
            <button
              type="button"
              onClick={() => handleSignIn()}
              disabled={isSigningIn}
              style={{ backgroundColor: 'var(--lp-accent)', color: 'var(--lp-on-accent)' }}
              className="pointer-events-auto w-full py-3.5 px-5 rounded-xl font-bold text-sm shadow-xl flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer"
            >
              {isSigningIn ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  {copy.nav.connecting}
                </>
              ) : (
                <>
                  {extraCopy.mobileStartCta}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
