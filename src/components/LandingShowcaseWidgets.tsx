import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Minus,
  X,
} from 'lucide-react';
import { cn } from '../lib/utils';
import type { LandingEnhancementsCopy } from '../lib/landingEnhancementsCopy';

type BusinessModeId = 'restaurante' | 'minimarket' | 'farmacia';

/**
 * Reusable scroll-triggered blur-out reveal matching the LandingPage editorial motion language.
 */
export function ScrollBlurReveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, filter: 'blur(8px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.62, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Compact illustrative animation showing a supplier invoice photo scanned into structured stock lines.
 */
export function InvoiceScanPreview({
  copy,
  isDark,
}: {
  copy: LandingEnhancementsCopy['invoiceDemo'];
  isDark: boolean;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <div
      className={cn(
        'rounded-xl border p-4 grid grid-cols-1 sm:grid-cols-[150px_auto_1fr] items-center gap-4',
        isDark ? 'bg-[#080c15]/70 border-white/10' : 'bg-white border-slate-200'
      )}
    >
      {/* Left: Miniature invoice with subtle laser sweep */}
      <div
        className={cn(
          'relative rounded-lg border p-3 overflow-hidden h-[112px] flex flex-col justify-between',
          isDark ? 'bg-[#0f172a] border-white/15' : 'bg-slate-50 border-slate-200'
        )}
      >
        <div className="flex items-center justify-between text-[11px] font-semibold">
          <span className={cn('flex items-center gap-1.5', isDark ? 'text-slate-200' : 'text-slate-700')}>
            <FileText size={13} style={{ color: 'var(--lp-accent-text)' }} />
            PDF / JPG
          </span>
          <span className="font-mono text-[10px] opacity-60">#0481</span>
        </div>

        <div className="space-y-1.5" aria-hidden="true">
          <div className={cn('h-1.5 w-4/5 rounded-full', isDark ? 'bg-white/15' : 'bg-slate-300/80')} />
          <div className={cn('h-1.5 w-3/5 rounded-full', isDark ? 'bg-white/10' : 'bg-slate-200')} />
          <div className={cn('h-1.5 w-5/6 rounded-full', isDark ? 'bg-white/15' : 'bg-slate-300/80')} />
          <div className={cn('h-1.5 w-2/3 rounded-full', isDark ? 'bg-white/10' : 'bg-slate-200')} />
        </div>

        <span className={cn('text-[10px] truncate', isDark ? 'text-slate-400' : 'text-slate-500')}>
          {copy.sourceLabel}
        </span>

        {!prefersReduced && (
          <motion.div
            aria-hidden="true"
            initial={{ top: '6%' }}
            animate={{ top: ['6%', '90%', '6%'] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              backgroundColor: 'var(--lp-accent)',
              boxShadow: '0 0 12px var(--lp-accent)',
            }}
            className="absolute inset-x-0 h-[2px] opacity-85 pointer-events-none"
          />
        )}
      </div>

      {/* Middle arrow */}
      <div className="flex justify-center">
        <ArrowRight
          size={18}
          className="rotate-90 sm:rotate-0 opacity-60"
          style={{ color: 'var(--lp-accent-text)' }}
        />
      </div>

      {/* Right: Structured stock lines */}
      <div className="min-w-0 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className={cn('font-semibold', isDark ? 'text-slate-200' : 'text-slate-800')}>
            {copy.targetLabel}
          </span>
          <span className={cn('text-[10px]', isDark ? 'text-slate-500' : 'text-slate-400')}>
            {copy.exampleNote}
          </span>
        </div>

        <div className={cn('divide-y rounded-lg border', isDark ? 'divide-white/10 border-white/10' : 'divide-slate-100 border-slate-200')}>
          {copy.rows.map((row, idx) => (
            <motion.div
              key={row.name}
              initial={prefersReduced ? false : { opacity: 0.4, x: -4 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
              className="px-3 py-2 flex items-center justify-between gap-3 text-xs"
            >
              <span className={cn('truncate font-medium', isDark ? 'text-slate-200' : 'text-slate-800')}>
                {row.name}
              </span>
              <span className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                <span className="font-bold" style={{ color: 'var(--lp-accent-text)' }}>
                  {row.qty}
                </span>
                <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>{row.cost}</span>
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive mini thermal receipt showcasing the brand palette and store logo toggle.
 */
export function LiveReceiptBrandPreview({
  copy,
  isDark,
}: {
  copy: LandingEnhancementsCopy['receiptPreview'];
  isDark: boolean;
}) {
  const [mode, setMode] = useState<BusinessModeId>('restaurante');
  const [showLogo, setShowLogo] = useState(true);
  const active = copy.businessModes[mode];

  return (
    <div className="space-y-3 shrink-0 w-full md:w-[310px]">
      <div className="flex items-center justify-between gap-2">
        <span className={cn('text-xs font-semibold', isDark ? 'text-slate-300' : 'text-slate-700')}>
          {copy.heading}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={showLogo}
          onClick={() => setShowLogo((v) => !v)}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium cursor-pointer shrink-0"
        >
          <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>{copy.logoToggle}</span>
          <span
            style={showLogo ? { backgroundColor: 'var(--lp-accent)' } : undefined}
            className={cn(
              'switch-track relative inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors',
              !showLogo && (isDark ? 'bg-white/15' : 'bg-slate-300')
            )}
          >
            <span
              className={cn(
                'switch-thumb h-4 w-4 rounded-full bg-white shadow-sm',
                showLogo ? 'translate-x-4' : 'translate-x-0'
              )}
            />
          </span>
        </button>
      </div>

      {/* Mode segmented selector */}
      <div
        className={cn(
          'grid grid-cols-3 gap-1 p-1 rounded-lg border',
          isDark ? 'bg-white/[0.04] border-white/10' : 'bg-white border-slate-200'
        )}
      >
        {(['restaurante', 'minimarket', 'farmacia'] as BusinessModeId[]).map((id) => {
          const isCurrent = mode === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={cn(
                'relative py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer truncate px-1',
                isCurrent
                  ? 'text-[var(--lp-on-accent)]'
                  : isDark
                    ? 'text-slate-400 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
              )}
            >
              {isCurrent && (
                <motion.span
                  layoutId="landing-receipt-mode"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  style={{ backgroundColor: 'var(--lp-accent)' }}
                  className="absolute inset-0 rounded-md"
                />
              )}
              <span className="relative z-10">{copy.businessModes[id].label}</span>
            </button>
          );
        })}
      </div>

      {/* Paper thermal receipt mockup */}
      <div className="rounded-xl border border-slate-200 bg-white text-slate-900 p-4 font-mono text-[11px] shadow-md">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${mode}-${showLogo ? 'logo' : 'nologo'}`}
            initial={{ opacity: 0, y: 4, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -4, filter: 'blur(4px)' }}
            transition={{ duration: 0.22 }}
            className="space-y-2.5"
          >
            <div className="text-center space-y-1.5">
              {showLogo && (
                <div
                  style={{ backgroundColor: 'var(--lp-accent)', color: 'var(--lp-on-accent)' }}
                  className="w-9 h-9 mx-auto rounded-lg flex items-center justify-center font-sans font-extrabold text-xs tracking-tight transition-colors duration-200"
                >
                  {active.logoInitials}
                </div>
              )}
              <p className="font-sans font-bold text-xs tracking-tight text-slate-900">
                {active.storeName}
              </p>
              <p className="text-[10px] text-slate-500">
                {copy.ticketPrefix}00428
              </p>
            </div>

            <div className="border-t border-dashed border-slate-300 pt-2 space-y-1">
              {active.items.map((item) => (
                <div key={item.name} className="flex items-center justify-between gap-2 tabular-nums">
                  <span className="truncate">
                    <span className="font-semibold">{item.qty}</span> {item.name}
                  </span>
                  <span className="shrink-0">{item.price}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-slate-300 pt-2 space-y-0.5 text-[10px] text-slate-600 tabular-nums">
              <div className="flex justify-between">
                <span>Neto</span>
                <span>{active.net}</span>
              </div>
              <div className="flex justify-between">
                <span>{copy.taxLabel}</span>
                <span>{active.tax}</span>
              </div>
              <div className="flex justify-between text-xs font-bold text-slate-900 pt-1">
                <span>{copy.totalLabel}</span>
                <span style={{ color: 'var(--lp-accent-text)' }}>{active.total}</span>
              </div>
            </div>

            <p className="text-center text-[10px] italic text-slate-500 pt-1 border-t border-dashed border-slate-200">
              {copy.thanksLine}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/**
 * Clean, honest side-by-side comparison table showing what each business mode activates.
 */
export function BusinessComparisonSection({
  copy,
  isDark,
  langKey,
}: {
  copy: LandingEnhancementsCopy['comparison'];
  isDark: boolean;
  langKey: string;
}) {
  const renderCell = (value: boolean | string) => {
    if (value === true) {
      return (
        <span className="inline-flex items-center justify-center" style={{ color: 'var(--lp-accent-text)' }}>
          <Check size={17} strokeWidth={2.5} aria-label="Incluido" />
        </span>
      );
    }
    if (value === false) {
      return (
        <span className={cn('inline-flex items-center justify-center', isDark ? 'text-slate-600' : 'text-slate-300')}>
          <Minus size={15} aria-label="No activo" />
        </span>
      );
    }
    return (
      <span className={cn('text-xs font-medium', isDark ? 'text-slate-300' : 'text-slate-600')}>
        {value}
      </span>
    );
  };

  return (
    <section
      id="comparativa"
      className={cn(
        'scroll-mt-20 py-20 lg:py-24 border-t',
        isDark ? 'bg-[#080c15] border-white/[0.06]' : 'bg-[#f8fafc] border-slate-200'
      )}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`cmp-${langKey}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            <ScrollBlurReveal className="max-w-2xl mb-12">
              <p className={cn('text-xs font-medium mb-3', isDark ? 'text-slate-400' : 'text-slate-500')}>
                {copy.kicker}
              </p>
              <h2
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', textWrap: 'balance' }}
                className={cn('font-extrabold tracking-tight leading-tight', isDark ? 'text-white' : 'text-slate-900')}
              >
                {copy.title}
              </h2>
              <p className={cn('mt-3 text-sm sm:text-base leading-relaxed', isDark ? 'text-slate-400' : 'text-slate-600')}>
                {copy.subtitle}
              </p>
            </ScrollBlurReveal>

            <ScrollBlurReveal delay={0.08}>
              <div
                className={cn(
                  'rounded-2xl border overflow-x-auto',
                  isDark ? 'bg-[#0b111d] border-white/10' : 'bg-white border-slate-200'
                )}
              >
                <table className="w-full min-w-[600px] text-left border-collapse">
                  <thead>
                    <tr className={cn('border-b text-xs font-bold', isDark ? 'border-white/10 text-slate-300' : 'border-slate-200 text-slate-700')}>
                      <th className="py-4 px-5 w-[46%]">{copy.columns.feature}</th>
                      <th className="py-4 px-4 text-center">{copy.columns.restaurante}</th>
                      <th className="py-4 px-4 text-center">{copy.columns.minimarket}</th>
                      <th className="py-4 px-4 text-center">{copy.columns.farmacia}</th>
                    </tr>
                  </thead>
                  <tbody className={cn('divide-y text-sm', isDark ? 'divide-white/[0.07]' : 'divide-slate-100')}>
                    {copy.rows.map((row) => (
                      <tr
                        key={row.label}
                        className={cn(
                          'transition-colors',
                          isDark ? 'hover:bg-white/[0.02]' : 'hover:bg-slate-50/70'
                        )}
                      >
                        <td className={cn('py-3.5 px-5 font-medium', isDark ? 'text-slate-200' : 'text-slate-800')}>
                          {row.label}
                        </td>
                        <td className="py-3.5 px-4 text-center">{renderCell(row.restaurante)}</td>
                        <td className="py-3.5 px-4 text-center">{renderCell(row.minimarket)}</td>
                        <td className="py-3.5 px-4 text-center">{renderCell(row.farmacia)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </ScrollBlurReveal>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

/**
 * Full-screen lightbox viewer for carousel reference photographs with blur-out transition & keyboard support.
 */
export function CarouselLightbox({
  isOpen,
  images,
  slides,
  activeIndex,
  onChangeIndex,
  onClose,
  prevLabel,
  nextLabel,
  closeLabel,
}: {
  isOpen: boolean;
  images: string[];
  slides: Array<{ caption: string; alt: string }>;
  activeIndex: number;
  onChangeIndex: (next: number) => void;
  onClose: () => void;
  prevLabel: string;
  nextLabel: string;
  closeLabel: string;
}) {
  const prefersReduced = useReducedMotion();
  const count = Math.min(images.length, slides.length);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') onChangeIndex((activeIndex - 1 + count) % count);
      else if (e.key === 'ArrowRight') onChangeIndex((activeIndex + 1) % count);
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, activeIndex, count, onChangeIndex, onClose]);

  const currentSlide = slides[activeIndex] || slides[0];
  const currentImage = images[activeIndex] || images[0];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={currentSlide.caption}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] bg-black/88 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="absolute top-4 right-4 z-10 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl flex flex-col gap-4"
          >
            <div className="relative aspect-[4/3] max-h-[76vh] w-full mx-auto rounded-2xl overflow-hidden bg-black border border-white/15 shadow-2xl">
              <AnimatePresence initial={false}>
                <motion.img
                  key={currentImage}
                  src={currentImage}
                  alt={currentSlide.alt}
                  initial={
                    prefersReduced
                      ? { opacity: 0 }
                      : { opacity: 0, filter: 'blur(14px)', scale: 1.04 }
                  }
                  animate={
                    prefersReduced
                      ? { opacity: 1 }
                      : { opacity: 1, filter: 'blur(0px)', scale: 1 }
                  }
                  exit={
                    prefersReduced
                      ? { opacity: 0 }
                      : { opacity: 0, filter: 'blur(10px)', scale: 1.02 }
                  }
                  transition={{ duration: prefersReduced ? 0.2 : 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 w-full h-full object-contain"
                />
              </AnimatePresence>

              {count > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => onChangeIndex((activeIndex - 1 + count) % count)}
                    aria-label={prevLabel}
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/55 hover:bg-black/75 text-white border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeIndex((activeIndex + 1) % count)}
                    aria-label={nextLabel}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-black/55 hover:bg-black/75 text-white border border-white/20 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-4 px-1 text-white">
              <span className="text-sm sm:text-base font-medium truncate">
                {currentSlide.caption}
              </span>
              <span className="text-xs font-mono tabular-nums text-white/75 shrink-0">
                {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
