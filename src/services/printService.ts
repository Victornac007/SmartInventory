// Shared Print Service with dynamic qz-tray loading (keeps qz-tray out of the initial bundle)
// and Web Locks API cross-tab coordination.

type QzModule = typeof import('qz-tray');

let qzModuleCache: QzModule | null = null;
let qzLoadPromise: Promise<QzModule> | null = null;

export async function loadQzTray(): Promise<QzModule> {
  if (qzModuleCache) return qzModuleCache;
  if (!qzLoadPromise) {
    qzLoadPromise = import('qz-tray').then(mod => {
      const resolved = ((mod as any).websocket ? mod : (mod as any).default || mod) as QzModule;
      qzModuleCache = resolved;
      return resolved;
    });
  }
  return qzLoadPromise;
}

export function getLoadedQz(): QzModule | null {
  return qzModuleCache;
}

export function isQzActive(): boolean {
  try {
    return Boolean(qzModuleCache?.websocket?.isActive?.());
  } catch {
    return false;
  }
}

export function withQzTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout (${label})`)), ms);
    promise
      .then(val => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch(err => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * Coordinates cross-tab print job claiming using the Web Locks API when available,
 * with a safe localStorage fallback for older browsers.
 */
export async function withCrossTabPrintLock<T>(
  lockId: string,
  stationId: string,
  fn: () => Promise<T>
): Promise<T | null> {
  const nav = typeof navigator !== 'undefined' ? (navigator as any) : null;
  if (nav?.locks?.request) {
    return nav.locks.request(
      `si360_print_${lockId}`,
      { ifAvailable: true },
      async (lock: any) => {
        if (!lock) return null;
        return fn();
      }
    );
  }

  try {
    const key = `si360_qz_lock_${lockId}`;
    const existingRaw = localStorage.getItem(key);
    const nowMs = Date.now();
    if (existingRaw) {
      const parsed = JSON.parse(existingRaw);
      if (parsed?.owner !== stationId && nowMs - (parsed?.at || 0) < 30000) {
        return null;
      }
    }
    localStorage.setItem(key, JSON.stringify({ owner: stationId, at: nowMs }));
  } catch {
    // Ignore storage access errors
  }

  return fn();
}

export const DEFAULT_KITCHEN_BLOCKS = ['header', 'orderInfo', 'items', 'notes', 'footer'];
export const DEFAULT_RECEIPT_BLOCKS = ['logo', 'header', 'orderInfo', 'items', 'totals', 'footer'];
