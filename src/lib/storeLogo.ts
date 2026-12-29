export const STORE_LOGO_ALLOWED_MIME = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const STORE_LOGO_MAX_RAW_BYTES = 5 * 1024 * 1024; // 5 MB raw upload ceiling
export const STORE_LOGO_MAX_DATA_URL_CHARS = 95_000; // ~70 KB decoded ceiling for compact Firestore docs
export const STORE_LOGO_MAX_WIDTH = 360;
export const STORE_LOGO_MAX_HEIGHT = 220;

export interface ProcessedStoreLogo {
  dataUrl: string;
  width: number;
  height: number;
  sizeKb: number;
  format: 'png' | 'webp' | 'jpeg';
}

function detectImageMimeFromMagicBytes(bytes: Uint8Array): 'image/png' | 'image/jpeg' | 'image/webp' | null {
  if (bytes.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // WEBP: "RIFF"...."WEBP"
  const isRiff =
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
  const isWebp =
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  if (isRiff && isWebp) {
    return 'image/webp';
  }

  return null;
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer la imagen.'));
      }
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo de imagen.'));
    reader.readAsDataURL(blob);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('El archivo no es una imagen válida o está dañado.'));
    img.src = src;
  });
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64Len = commaIdx >= 0 ? dataUrl.length - commaIdx - 1 : dataUrl.length;
  return Math.round((base64Len * 3) / 4);
}

/**
 * Validates and compresses a store logo entirely client-side so it prints sharply
 * on receipts/invoices and stays compact inside Firestore tenant settings.
 */
export async function processStoreLogoFile(file: File): Promise<ProcessedStoreLogo> {
  if (!file) {
    throw new Error('No se seleccionó ningún archivo.');
  }

  if (file.size > STORE_LOGO_MAX_RAW_BYTES) {
    throw new Error('La imagen supera el máximo permitido de 5 MB.');
  }

  if (!STORE_LOGO_ALLOWED_MIME.includes(file.type as (typeof STORE_LOGO_ALLOWED_MIME)[number])) {
    throw new Error('Formato no compatible. Sube una imagen PNG, JPG o WebP (sin SVG).');
  }

  const headerSlice = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const detectedMime = detectImageMimeFromMagicBytes(headerSlice);
  if (!detectedMime) {
    throw new Error('El contenido del archivo no coincide con una imagen PNG, JPG o WebP válida.');
  }

  const rawDataUrl = await readBlobAsDataUrl(file);
  const img = await loadHtmlImage(rawDataUrl);

  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (srcW < 16 || srcH < 16) {
    throw new Error('La imagen es demasiado pequeña. Usa un logo de al menos 16×16 píxeles.');
  }

  // Fit inside max bounds while preserving aspect ratio (never upscale small logos)
  const scale = Math.min(1, STORE_LOGO_MAX_WIDTH / srcW, STORE_LOGO_MAX_HEIGHT / srcH);
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const renderToCanvas = (w: number, h: number, fillWhite: boolean): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Tu navegador no permite procesar la imagen.');
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (fillWhite) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);
    return canvas;
  };

  // Prefer PNG for PNG/transparent sources if compact enough
  const tryOrder: Array<{ mime: 'image/png' | 'image/webp' | 'image/jpeg'; format: 'png' | 'webp' | 'jpeg'; fillWhite: boolean; qualities: Array<number | undefined>; factor: number }> = [
    ...(detectedMime === 'image/png'
      ? [{ mime: 'image/png' as const, format: 'png' as const, fillWhite: false, qualities: [undefined], factor: 1 }]
      : []),
    { mime: 'image/webp', format: 'webp', fillWhite: false, qualities: [0.88, 0.78, 0.66], factor: 1 },
    { mime: 'image/jpeg', format: 'jpeg', fillWhite: true, qualities: [0.86, 0.76, 0.64], factor: 1 },
    { mime: 'image/webp', format: 'webp', fillWhite: false, qualities: [0.76, 0.6], factor: 0.72 },
    { mime: 'image/jpeg', format: 'jpeg', fillWhite: true, qualities: [0.72, 0.56], factor: 0.65 },
  ];

  for (const step of tryOrder) {
    const w = Math.max(1, Math.round(targetW * step.factor));
    const h = Math.max(1, Math.round(targetH * step.factor));
    const canvas = renderToCanvas(w, h, step.fillWhite);
    for (const q of step.qualities) {
      const candidate = q !== undefined ? canvas.toDataURL(step.mime, q) : canvas.toDataURL(step.mime);
      if (candidate.startsWith(`data:${step.mime}`) && candidate.length <= STORE_LOGO_MAX_DATA_URL_CHARS) {
        return {
          dataUrl: candidate,
          width: w,
          height: h,
          sizeKb: Math.max(1, Math.round(estimateDataUrlBytes(candidate) / 1024)),
          format: step.format,
        };
      }
    }
  }

  throw new Error('No se pudo optimizar el logo para impresión. Prueba con una imagen más simple o liviana.');
}

export function estimateLogoSizeKb(dataUrl?: string): number | null {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return null;
  return Math.max(1, Math.round(estimateDataUrlBytes(dataUrl) / 1024));
}

export function isSafeLogoDataUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  return (
    url.startsWith('data:image/png;base64,') ||
    url.startsWith('data:image/jpeg;base64,') ||
    url.startsWith('data:image/webp;base64,')
  );
}

/**
 * Computes a printSettings patch that enables or disables the logo block on receipts
 * without overwriting unrelated receipt configuration.
 */
export function buildReceiptLogoVisibilityPatch(
  prevPs: Record<string, any> | undefined,
  visible: boolean,
  defaultBlocks: string[] = ['logo', 'header', 'meta', 'items', 'totals', 'tip', 'footer']
): Record<string, any> {
  const rawBlocks = Array.isArray(prevPs?.receiptBlocks) && prevPs.receiptBlocks.length > 0
    ? [...prevPs.receiptBlocks]
    : [...defaultBlocks];

  if (visible && !rawBlocks.includes('logo')) {
    rawBlocks.unshift('logo');
  }

  const rawHidden = Array.isArray(prevPs?.receiptHiddenBlocks) ? prevPs.receiptHiddenBlocks : [];
  const nextHidden = visible
    ? rawHidden.filter((b: string) => b !== 'logo')
    : Array.from(new Set([...rawHidden, 'logo']));

  return {
    ...(prevPs || {}),
    receiptShowLogo: visible,
    receiptBlocks: rawBlocks,
    receiptHiddenBlocks: nextHidden,
  };
}

const escPosLogoCache = new Map<string, string>();
const ESC_POS_LOGO_CACHE_LIMIT = 12;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function loadImageWithTimeout(src: string, timeoutMs = 2500): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const timer = setTimeout(() => {
      reject(new Error('Tiempo agotado al cargar logo'));
    }, timeoutMs);
    if (src.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      reject(new Error('No se pudo decodificar el logo'));
    };
    img.src = src;
  });
}

/**
 * Converts a store logo (data URL or HTTPS image) into a standard ESC/POS
 * GS v 0 monochrome raster command encoded as base64 for QZ Tray raw printing.
 * Returns null gracefully if the image cannot be loaded or read.
 */
export async function encodeLogoToEscPosRasterBase64(
  logoUrl: string | undefined,
  options: { paperSize: '58mm' | '80mm'; logoSize: 'sm' | 'md' | 'lg' }
): Promise<string | null> {
  if (!logoUrl || typeof document === 'undefined') return null;
  if (!isSafeLogoDataUrl(logoUrl) && !logoUrl.startsWith('https://')) return null;

  const boundsByPaper = {
    '58mm': {
      sm: { maxW: 160, maxH: 64 },
      md: { maxW: 224, maxH: 96 },
      lg: { maxW: 304, maxH: 136 },
    },
    '80mm': {
      sm: { maxW: 200, maxH: 72 },
      md: { maxW: 288, maxH: 112 },
      lg: { maxW: 384, maxH: 160 },
    },
  };
  const bounds = boundsByPaper[options.paperSize][options.logoSize];
  const cacheKey = `${options.paperSize}:${options.logoSize}:${logoUrl.length}:${logoUrl.slice(0, 64)}`;
  const cached = escPosLogoCache.get(cacheKey);
  if (cached) return cached;

  try {
    const img = await loadImageWithTimeout(logoUrl);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (srcW < 4 || srcH < 4) return null;

    const scale = Math.min(1, bounds.maxW / srcW, bounds.maxH / srcH);
    const rawW = Math.max(8, Math.round(srcW * scale));
    const widthBytes = Math.ceil(rawW / 8);
    const targetW = widthBytes * 8;
    const targetH = Math.max(8, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const drawX = Math.floor((targetW - rawW) / 2);
    ctx.drawImage(img, drawX, 0, rawW, targetH);

    const imgData = ctx.getImageData(0, 0, targetW, targetH).data;
    const headerLen = 8;
    const output = new Uint8Array(headerLen + widthBytes * targetH);
    output[0] = 0x1d; // GS
    output[1] = 0x76; // v
    output[2] = 0x30; // 0
    output[3] = 0x00; // normal raster density
    output[4] = widthBytes & 0xff;
    output[5] = (widthBytes >> 8) & 0xff;
    output[6] = targetH & 0xff;
    output[7] = (targetH >> 8) & 0xff;

    const threshold = 180;
    for (let y = 0; y < targetH; y++) {
      for (let xb = 0; xb < widthBytes; xb++) {
        let byteVal = 0;
        for (let bit = 0; bit < 8; bit++) {
          const x = xb * 8 + bit;
          const idx = (y * targetW + x) * 4;
          const r = imgData[idx];
          const g = imgData[idx + 1];
          const b = imgData[idx + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          if (lum < threshold) {
            byteVal |= 1 << (7 - bit);
          }
        }
        output[headerLen + y * widthBytes + xb] = byteVal;
      }
    }

    const base64 = bytesToBase64(output);
    if (escPosLogoCache.size >= ESC_POS_LOGO_CACHE_LIMIT) {
      const oldestKey = escPosLogoCache.keys().next().value;
      if (oldestKey) escPosLogoCache.delete(oldestKey);
    }
    escPosLogoCache.set(cacheKey, base64);
    return base64;
  } catch (err) {
    console.warn('No se pudo convertir el logo para impresión térmica:', err);
    return null;
  }
}
