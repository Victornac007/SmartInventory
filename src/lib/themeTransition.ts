import { flushSync } from 'react-dom';

type Point = { x: number; y: number };

let lastInteractionOrigin: Point | null = null;
let trackerInstalled = false;

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (updateCallback: () => void) => ViewTransitionLike;
};

const WAVE_DURATION_MS = 720;
const FALLBACK_COLOR_DURATION_MS = 560;

/**
 * Tracks the last clicked control's center (or pointer coordinates) so every
 * theme toggle in the app radiates its circular reveal cleanly from the button.
 */
export function installThemeOriginTracker(): void {
  if (trackerInstalled || typeof window === 'undefined') return;
  trackerInstalled = true;

  const captureOrigin = (event: MouseEvent | PointerEvent) => {
    const target = event.target instanceof Element ? event.target.closest('button, [role="switch"], [role="button"]') : null;
    if (target) {
      const rect = target.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        lastInteractionOrigin = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
        return;
      }
    }
    if (event.clientX > 0 || event.clientY > 0) {
      lastInteractionOrigin = { x: event.clientX, y: event.clientY };
    }
  };

  window.addEventListener('pointerdown', captureOrigin, { capture: true, passive: true });
  window.addEventListener('click', captureOrigin, { capture: true, passive: true });
}

function resolveOrigin(explicitOrigin?: Point): Point {
  if (explicitOrigin) return explicitOrigin;
  if (lastInteractionOrigin) return lastInteractionOrigin;
  return {
    x: typeof window !== 'undefined' ? window.innerWidth / 2 : 0,
    y: typeof window !== 'undefined' ? window.innerHeight / 2 : 0,
  };
}

function spawnThemeWaveOverlay(
  x: number,
  y: number,
  maxRadius: number,
  nextTheme: 'light' | 'dark',
  withSurfaceWash: boolean
): void {
  const wave = document.createElement('div');
  wave.className = 'theme-wave-ring';
  wave.setAttribute('aria-hidden', 'true');
  wave.dataset.targetTheme = nextTheme;
  wave.dataset.wash = withSurfaceWash ? 'true' : 'false';

  const diameter = maxRadius * 2;
  wave.style.width = `${diameter}px`;
  wave.style.height = `${diameter}px`;
  wave.style.left = `${x - maxRadius}px`;
  wave.style.top = `${y - maxRadius}px`;

  document.body.appendChild(wave);

  window.setTimeout(() => {
    wave.remove();
  }, WAVE_DURATION_MS + 140);
}

let fallbackTimer: number | null = null;

function runSmoothFallbackTransition(
  applyChange: () => void,
  x: number,
  y: number,
  maxRadius: number,
  nextTheme: 'light' | 'dark'
): void {
  const root = document.documentElement;
  root.classList.add('theme-transitioning');
  spawnThemeWaveOverlay(x, y, maxRadius, nextTheme, true);

  // Defer one frame so the browser registers the previous colors before transitioning
  window.requestAnimationFrame(() => {
    applyChange();
  });

  if (fallbackTimer !== null) {
    window.clearTimeout(fallbackTimer);
  }
  fallbackTimer = window.setTimeout(() => {
    root.classList.remove('theme-transitioning');
    fallbackTimer = null;
  }, FALLBACK_COLOR_DURATION_MS + 120);
}

let cleanupVtTimer: number | null = null;

/**
 * Transitions cleanly between light and dark mode with an unmistakable circular
 * reveal radiating from the clicked toggle button plus a smooth glowing edge wave.
 * Falls back gracefully to a full-page color cross-fade + radial wave if the
 * browser or iframe skips View Transitions.
 */
export function applyThemeWithTransition(
  nextTheme: 'light' | 'dark',
  commitThemeState: () => void,
  explicitOrigin?: Point
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    commitThemeState();
    return;
  }

  const prefersReducedMotion =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const commitNow = () => {
    document.documentElement.classList.toggle('dark', nextTheme === 'dark');
    commitThemeState();
  };

  if (prefersReducedMotion) {
    commitNow();
    return;
  }

  const { x, y } = resolveOrigin(explicitOrigin);
  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  const root = document.documentElement;
  root.style.setProperty('--theme-tx-x', `${Math.round(x)}px`);
  root.style.setProperty('--theme-tx-y', `${Math.round(y)}px`);
  root.style.setProperty('--theme-tx-r', `${Math.ceil(maxRadius)}px`);

  const doc = document as DocumentWithViewTransition;
  if (typeof doc.startViewTransition !== 'function') {
    runSmoothFallbackTransition(commitNow, x, y, maxRadius, nextTheme);
    return;
  }

  // Clear any prior fallback class so View Transition captures exact crisp colors
  root.classList.remove('theme-transitioning');
  root.classList.add('theme-view-transition');

  let viewTransitionFailed = false;

  try {
    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        commitNow();
      });
    });

    transition.ready.catch(() => {
      viewTransitionFailed = true;
      root.classList.remove('theme-view-transition');
      runSmoothFallbackTransition(commitNow, x, y, maxRadius, nextTheme);
    });

    if (cleanupVtTimer !== null) {
      window.clearTimeout(cleanupVtTimer);
    }

    transition.finished
      .finally(() => {
        if (!viewTransitionFailed) {
          root.classList.remove('theme-view-transition');
        }
      })
      .catch(() => {
        root.classList.remove('theme-view-transition');
      });

    // Safety net cleanup in case a browser stalls transition.finished
    cleanupVtTimer = window.setTimeout(() => {
      root.classList.remove('theme-view-transition');
      cleanupVtTimer = null;
    }, WAVE_DURATION_MS + 400);
  } catch {
    root.classList.remove('theme-view-transition');
    runSmoothFallbackTransition(commitNow, x, y, maxRadius, nextTheme);
  }
}
