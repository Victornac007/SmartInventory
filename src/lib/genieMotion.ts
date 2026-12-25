import { useState, useEffect, useRef } from 'react';

export interface GenieOrigin {
  x: number;
  y: number;
  width: number;
  height: number;
  timestamp: number;
}

const ORIGIN_MAX_AGE_MS = 1400;
const EXIT_LAYER_ID = 'genie-exit-layer';

let lastOrigin: GenieOrigin | null = null;
let engineInstalled = false;

const dialogOriginMap = new WeakMap<Element, GenieOrigin | null>();
const dialogPartsMap = new WeakMap<
  Element,
  { backdrop: HTMLElement | null; panel: HTMLElement | null }
>();
const activeDialogs = new Set<HTMLElement>();

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isPrinting(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('print').matches;
}

function recordOriginFromElement(el: Element | null) {
  if (!el || typeof el.getBoundingClientRect !== 'function') return;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  lastOrigin = {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    width: rect.width,
    height: rect.height,
    timestamp: performance.now(),
  };
}

export function getLastGenieOrigin(): GenieOrigin | null {
  if (!lastOrigin) return null;
  if (performance.now() - lastOrigin.timestamp > ORIGIN_MAX_AGE_MS) {
    return null;
  }
  return lastOrigin;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export interface GenieVector {
  dx: number;
  dy: number;
  scaleX: number;
  scaleY: number;
  tiltX: number;
  skewX: number;
  hasOrigin: boolean;
}

/**
 * Computes the translation, bottle-neck scale, and subtle perspective tilt
 * from a trigger button center to the modal panel center.
 */
export function computeGenieVector(
  origin: GenieOrigin | null,
  panelRect: DOMRect | { left: number; top: number; width: number; height: number }
): GenieVector {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;

  const panelCx = panelRect.left + panelRect.width / 2;
  const panelCy = panelRect.top + panelRect.height / 2;

  if (!origin) {
    return {
      dx: 0,
      dy: 18,
      scaleX: 0.9,
      scaleY: 0.86,
      tiltX: 4,
      skewX: 0,
      hasOrigin: false,
    };
  }

  const dx = clamp(origin.x - panelCx, -vw * 0.9, vw * 0.9);
  const dy = clamp(origin.y - panelCy, -vh * 0.9, vh * 0.9);

  const rawSx = origin.width / Math.max(panelRect.width, 1);
  const rawSy = origin.height / Math.max(panelRect.height, 1);

  const scaleX = clamp(rawSx * 0.85, 0.08, 0.34);
  const scaleY = clamp(rawSy * 0.72, 0.06, 0.24);

  // Subtle genie funnel tilt pointing toward the bottle mouth
  const tiltX = dy >= 0 ? 11 : -11;
  const skewX = clamp((dx / Math.max(vw, 1)) * 10, -6, 6);

  return {
    dx,
    dy,
    scaleX,
    scaleY,
    tiltX,
    skewX,
    hasOrigin: true,
  };
}

/**
 * React hook for Framer Motion (`AnimatePresence`) modals to animate natively
 * out from and back into the exact trigger button with a genie-in-a-bottle curve.
 */
export function useGenieMotion(isOpen: boolean) {
  const originRef = useRef<GenieOrigin | null>(null);
  const [capturedOrigin, setCapturedOrigin] = useState<GenieOrigin | null>(null);

  useEffect(() => {
    if (isOpen) {
      const next = getLastGenieOrigin();
      originRef.current = next;
      setCapturedOrigin(next);
    }
  }, [isOpen]);

  const activeOrigin = isOpen ? (capturedOrigin ?? getLastGenieOrigin()) : originRef.current;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;

  const estimatedPanelRect = {
    left: vw * 0.25,
    top: vh * 0.2,
    width: Math.min(vw * 0.6, 560),
    height: Math.min(vh * 0.6, 480),
  };

  const vec = computeGenieVector(activeOrigin, estimatedPanelRect);

  const collapsedState = prefersReducedMotion()
    ? { opacity: 0 }
    : {
        opacity: 0,
        x: vec.dx,
        y: vec.dy,
        scaleX: vec.scaleX,
        scaleY: vec.scaleY,
        skewX: vec.skewX,
        rotateX: vec.tiltX,
        transformPerspective: 1000,
      };

  const expandedState = {
    opacity: 1,
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    skewX: 0,
    rotateX: 0,
    transformPerspective: 1000,
  };

  const openTransition = {
    duration: vec.hasOrigin ? 0.32 : 0.22,
    ease: [0.18, 0.96, 0.32, 1] as const,
  };

  const closeTransition = {
    duration: vec.hasOrigin ? 0.23 : 0.16,
    ease: [0.55, 0, 0.78, 0.15] as const,
  };

  return {
    origin: activeOrigin,
    backdropInitial: { opacity: 0 },
    backdropAnimate: { opacity: 1, transition: { duration: 0.2, ease: 'easeOut' as const } },
    backdropExit: { opacity: 0, transition: { duration: 0.18, ease: 'easeIn' as const } },
    panelInitial: collapsedState,
    panelAnimate: { ...expandedState, transition: openTransition },
    panelExit: { ...collapsedState, transition: closeTransition },
    panelProps: {
      'data-genie-native': 'true' as const,
      style: { transformOrigin: 'center center' as const },
    },
  };
}

function getOrCreateExitLayer(): HTMLElement {
  let layer = document.getElementById(EXIT_LAYER_ID);
  if (!layer) {
    layer = document.createElement('div');
    layer.id = EXIT_LAYER_ID;
    layer.className = 'genie-exit-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
  }
  return layer;
}

function isModalOverlay(el: Element): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.id === EXIT_LAYER_ID) return false;
  if (el.hasAttribute('data-genie-ignore')) return false;
  if (el.classList.contains('genie-exit-ghost')) return false;

  const className = typeof el.className === 'string' ? el.className : '';
  if (!className.includes('fixed') || !className.includes('inset-0')) return false;

  // Exclude non-modal overlays such as drawers, bottom sheets, toasts, and signage viewers
  if (className.includes('pointer-events-none')) return false;
  if (className.includes('justify-end') && className.includes('flex-col')) return false; // bottom sheet
  if (el.getAttribute('aria-live') === 'polite') return false;
  if (el.classList.contains('kitchen-ticket-print-area')) return false;

  // Only target centered modal overlays
  if (
    el.getAttribute('role') === 'dialog' ||
    (className.includes('items-center') && className.includes('justify-center'))
  ) {
    return true;
  }

  return false;
}

function findModalParts(overlay: HTMLElement): {
  backdrop: HTMLElement | null;
  panel: HTMLElement | null;
} {
  const children = Array.from(overlay.children).filter(
    (c): c is HTMLElement => c instanceof HTMLElement
  );

  if (children.length === 0) {
    return { backdrop: null, panel: null };
  }

  let backdrop: HTMLElement | null = null;
  let panel: HTMLElement | null = null;

  for (const child of children) {
    const cls = typeof child.className === 'string' ? child.className : '';
    const isFullCoverBackdrop =
      cls.includes('absolute') && cls.includes('inset-0');
    if (isFullCoverBackdrop) {
      backdrop = child;
    } else if (!panel) {
      panel = child;
    }
  }

  // If the overlay itself has the dimmed backdrop color (no separate backdrop child)
  if (!panel && children.length === 1 && !backdrop) {
    panel = children[0];
  }

  // Ignore if panel is managed natively by Framer Motion
  if (panel && panel.hasAttribute('data-genie-native')) {
    return { backdrop: null, panel: null };
  }

  return { backdrop, panel };
}

function hasNativeMotionChild(overlay: HTMLElement): boolean {
  return Boolean(
    overlay.hasAttribute('data-genie-native') ||
      overlay.querySelector('[data-genie-native="true"]')
  );
}

function playGenieOpen(overlay: HTMLElement) {
  if (prefersReducedMotion() || isPrinting()) return;
  if (hasNativeMotionChild(overlay)) return;

  const { backdrop, panel } = findModalParts(overlay);
  if (!panel) return;

  const origin = getLastGenieOrigin();
  dialogOriginMap.set(overlay, origin);
  dialogPartsMap.set(overlay, { backdrop, panel });
  activeDialogs.add(overlay);

  // Measure on next layout pass (synchronous getBoundingClientRect forces clean rect)
  const rect = panel.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  // Skip full-screen viewers
  if (rect.width >= vw * 0.98 && rect.height >= vh * 0.98) return;

  const vec = computeGenieVector(origin, rect);

  if (backdrop && typeof backdrop.animate === 'function') {
    backdrop.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 210,
      easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      fill: 'none',
    });
  }

  if (typeof panel.animate === 'function') {
    panel.style.transformOrigin = 'center center';
    const keyframes: Keyframe[] = vec.hasOrigin
      ? [
          {
            opacity: 0.18,
            transform: `translate3d(${vec.dx}px, ${vec.dy}px, 0) scale(${vec.scaleX}, ${vec.scaleY}) perspective(1000px) rotateX(${vec.tiltX}deg) skewX(${vec.skewX}deg)`,
          },
          {
            offset: 0.48,
            opacity: 0.94,
            transform: `translate3d(${vec.dx * 0.16}px, ${vec.dy * 0.16}px, 0) scale(0.92, 0.86) perspective(1000px) rotateX(${vec.tiltX * 0.3}deg) skewX(${vec.skewX * 0.25}deg)`,
          },
          {
            opacity: 1,
            transform: 'translate3d(0px, 0px, 0) scale(1, 1) perspective(1000px) rotateX(0deg) skewX(0deg)',
          },
        ]
      : [
          {
            opacity: 0,
            transform: 'translate3d(0px, 16px, 0) scale(0.92, 0.88) perspective(1000px) rotateX(5deg)',
          },
          {
            opacity: 1,
            transform: 'translate3d(0px, 0px, 0) scale(1, 1) perspective(1000px) rotateX(0deg)',
          },
        ];

    panel.animate(keyframes, {
      duration: vec.hasOrigin ? 320 : 220,
      easing: 'cubic-bezier(0.18, 0.96, 0.32, 1)',
      fill: 'none',
    });
  }
}

function sanitizeGhostClone(clone: HTMLElement) {
  clone.classList.add('genie-exit-ghost');
  clone.setAttribute('aria-hidden', 'true');
  clone.removeAttribute('id');
  clone.removeAttribute('role');
  clone.removeAttribute('aria-modal');
  clone.removeAttribute('aria-labelledby');
  clone.removeAttribute('tabindex');
  clone.style.pointerEvents = 'none';

  const nested = clone.querySelectorAll('[id], [name], [autofocus], [tabindex]');
  nested.forEach((node) => {
    node.removeAttribute('id');
    node.removeAttribute('name');
    node.removeAttribute('autofocus');
    node.removeAttribute('tabindex');
  });
}

function copyScrollPositions(source: HTMLElement, target: HTMLElement) {
  const srcList = source.querySelectorAll('*');
  const dstList = target.querySelectorAll('*');
  const len = Math.min(srcList.length, dstList.length);
  for (let i = 0; i < len; i++) {
    const s = srcList[i];
    const d = dstList[i];
    if (s instanceof HTMLElement && d instanceof HTMLElement) {
      if (s.scrollTop > 0) d.scrollTop = s.scrollTop;
      if (s.scrollLeft > 0) d.scrollLeft = s.scrollLeft;
    }
  }
}

function playGenieCloseGhost(overlay: HTMLElement) {
  if (!activeDialogs.has(overlay)) return;
  activeDialogs.delete(overlay);

  if (prefersReducedMotion() || isPrinting()) return;
  if (hasNativeMotionChild(overlay)) return;

  // Skip if Framer Motion already animated this overlay out
  const inlineOpacity = parseFloat(overlay.style.opacity || '1');
  if (!Number.isNaN(inlineOpacity) && inlineOpacity < 0.3) return;

  const storedOrigin = dialogOriginMap.get(overlay) ?? null;
  dialogOriginMap.delete(overlay);
  dialogPartsMap.delete(overlay);

  const ghost = overlay.cloneNode(true) as HTMLElement;
  sanitizeGhostClone(ghost);
  copyScrollPositions(overlay, ghost);

  const exitLayer = getOrCreateExitLayer();
  exitLayer.appendChild(ghost);

  const { backdrop: ghostBackdrop, panel: ghostPanel } = findModalParts(ghost);
  if (!ghostPanel) {
    ghost.remove();
    return;
  }

  const rect = ghostPanel.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    ghost.remove();
    return;
  }

  const vec = computeGenieVector(storedOrigin, rect);
  const duration = vec.hasOrigin ? 245 : 170;

  // If the overlay itself carried the backdrop background, fade the overlay background
  if (ghostBackdrop && typeof ghostBackdrop.animate === 'function') {
    ghostBackdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 210,
      easing: 'ease-in',
      fill: 'forwards',
    });
  } else {
    ghost.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration,
      easing: 'ease-in',
      fill: 'forwards',
    });
  }

  ghostPanel.style.transformOrigin = 'center center';
  const closeKeyframes: Keyframe[] = vec.hasOrigin
    ? [
        {
          opacity: 1,
          transform: 'translate3d(0px, 0px, 0) scale(1, 1) perspective(1000px) rotateX(0deg) skewX(0deg)',
        },
        {
          offset: 0.45,
          opacity: 0.86,
          transform: `translate3d(${vec.dx * 0.28}px, ${vec.dy * 0.28}px, 0) scale(0.72, 0.56) perspective(1000px) rotateX(${vec.tiltX * 0.45}deg) skewX(${vec.skewX * 0.5}deg)`,
        },
        {
          opacity: 0,
          transform: `translate3d(${vec.dx}px, ${vec.dy}px, 0) scale(${vec.scaleX}, ${vec.scaleY}) perspective(1000px) rotateX(${vec.tiltX}deg) skewX(${vec.skewX}deg)`,
        },
      ]
    : [
        {
          opacity: 1,
          transform: 'translate3d(0px, 0px, 0) scale(1, 1)',
        },
        {
          opacity: 0,
          transform: 'translate3d(0px, 14px, 0) scale(0.9, 0.86)',
        },
      ];

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    ghost.remove();
  };

  if (typeof ghostPanel.animate === 'function') {
    const anim = ghostPanel.animate(closeKeyframes, {
      duration,
      easing: 'cubic-bezier(0.55, 0, 0.78, 0.15)',
      fill: 'forwards',
    });
    anim.onfinish = cleanup;
    anim.oncancel = cleanup;
  }

  window.setTimeout(cleanup, duration + 140);
}

function collectModalOverlays(node: Node): HTMLElement[] {
  const found: HTMLElement[] = [];
  if (!(node instanceof HTMLElement)) return found;
  const root: HTMLElement = node;
  if (isModalOverlay(root)) {
    found.push(root);
    return found;
  }
  const candidates = root.querySelectorAll('.fixed.inset-0, [role="dialog"]');
  candidates.forEach((cand) => {
    if (cand instanceof HTMLElement && isModalOverlay(cand)) {
      found.push(cand);
    }
  });
  return found;
}

/**
 * Installs a lightweight global observer so every modal across the app
 * opens out from its trigger button and closes back into it like a genie.
 */
export function installGenieModalEngine(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }
  if (engineInstalled) {
    return () => {};
  }
  engineInstalled = true;

  const onPointerDown = (event: PointerEvent) => {
    const target = event.target as Element | null;
    if (!target) return;
    const interactive = target.closest(
      'button, a, [role="button"], [tabindex]:not([tabindex="-1"]), [data-genie-source]'
    );
    if (interactive) {
      recordOriginFromElement(interactive);
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const active = document.activeElement;
    if (active && active !== document.body) {
      recordOriginFromElement(active);
    }
  };

  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('keydown', onKeyDown, true);

  const observer = new MutationObserver((mutations) => {
    if (isPrinting()) return;

    for (const mutation of mutations) {
      if (mutation.type !== 'childList') continue;

      mutation.addedNodes.forEach((node) => {
        const overlays = collectModalOverlays(node);
        overlays.forEach((overlay) => {
          playGenieOpen(overlay);
        });
      });

      mutation.removedNodes.forEach((node) => {
        const overlays = collectModalOverlays(node);
        overlays.forEach((overlay) => {
          playGenieCloseGhost(overlay);
        });
      });
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  return () => {
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('keydown', onKeyDown, true);
    observer.disconnect();
    engineInstalled = false;
  };
}
