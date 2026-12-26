export const PRODUCT_IMAGE_ALLOWED_MIME = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const PRODUCT_IMAGE_MAX_RAW_BYTES = 8 * 1024 * 1024; // 8 MB ceiling for raw phone camera photos
export const PRODUCT_IMAGE_MAX_DIM = 360; // Crisp square thumbnails for POS, cart & inventory
export const PRODUCT_IMAGE_MAX_DATA_URL_CHARS = 52_000; // ~38 KB binary ceiling keeps Firestore docs ultra-light

export interface ProcessedProductImage {
  dataUrl: string;
  width: number;
  height: number;
  sizeKb: number;
  originalSizeKb: number;
  savedPct: number;
  format: 'webp' | 'jpeg';
}

function detectImageMimeFromMagicBytes(bytes: Uint8Array): 'image/png' | 'image/jpeg' | 'image/webp' | null {
  if (bytes.length < 12) return null;

  // PNG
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

  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // WEBP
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
    reader.onerror = () => reject(new Error('Error al leer la imagen seleccionada.'));
    reader.readAsDataURL(blob);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('La imagen está dañada o usa un formato no compatible.'));
    img.src = src;
  });
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64Len = commaIdx >= 0 ? dataUrl.length - commaIdx - 1 : dataUrl.length;
  return Math.round((base64Len * 3) / 4);
}

/**
 * Validates, center-crops to a square thumbnail (max 360×360), and aggressively
 * compresses a product photo entirely in the browser so POS loads fast and
 * Firestore documents stay compact.
 */
export async function processProductImageFile(file: File): Promise<ProcessedProductImage> {
  if (!file) {
    throw new Error('No se seleccionó ninguna imagen.');
  }

  if (file.size > PRODUCT_IMAGE_MAX_RAW_BYTES) {
    throw new Error('La foto supera el límite de 8 MB. Elige una imagen más liviana.');
  }

  // Some mobile browsers leave file.type empty on camera captures; rely on magic bytes too.
  if (
    file.type &&
    !PRODUCT_IMAGE_ALLOWED_MIME.includes(file.type as (typeof PRODUCT_IMAGE_ALLOWED_MIME)[number])
  ) {
    throw new Error('Formato no compatible. Usa una foto JPG, PNG o WebP.');
  }

  const headerSlice = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const detectedMime = detectImageMimeFromMagicBytes(headerSlice);
  if (!detectedMime) {
    throw new Error('El archivo no es una imagen JPG, PNG o WebP válida.');
  }

  const rawDataUrl = await readBlobAsDataUrl(file);
  const img = await loadHtmlImage(rawDataUrl);

  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (srcW < 32 || srcH < 32) {
    throw new Error('La imagen es demasiado pequeña (mínimo 32×32 px).');
  }

  // Center-crop square region so every POS/inventory card looks uniform
  const cropSide = Math.min(srcW, srcH);
  const sx = Math.round((srcW - cropSide) / 2);
  const sy = Math.round((srcH - cropSide) / 2);

  const baseSize = Math.min(PRODUCT_IMAGE_MAX_DIM, cropSide);
  const originalSizeKb = Math.max(1, Math.round(file.size / 1024));

  const renderSquare = (dim: number, fillWhite: boolean): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = dim;
    canvas.height = dim;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Tu navegador no permite optimizar imágenes.');
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (fillWhite) {
      ctx.fillStyle = '#f4f4f5';
      ctx.fillRect(0, 0, dim, dim);
    }
    ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, dim, dim);
    return canvas;
  };

  const trySteps: Array<{
    dim: number;
    mime: 'image/webp' | 'image/jpeg';
    format: 'webp' | 'jpeg';
    fillWhite: boolean;
    qualities: number[];
  }> = [
    { dim: baseSize, mime: 'image/webp', format: 'webp', fillWhite: false, qualities: [0.78, 0.66, 0.54, 0.44] },
    { dim: baseSize, mime: 'image/jpeg', format: 'jpeg', fillWhite: true, qualities: [0.74, 0.62, 0.5] },
    { dim: Math.min(280, baseSize), mime: 'image/webp', format: 'webp', fillWhite: false, qualities: [0.64, 0.5, 0.4] },
    { dim: Math.min(260, baseSize), mime: 'image/jpeg', format: 'jpeg', fillWhite: true, qualities: [0.6, 0.46] },
  ];

  for (const step of trySteps) {
    const canvas = renderSquare(step.dim, step.fillWhite);
    for (const q of step.qualities) {
      const candidate = canvas.toDataURL(step.mime, q);
      if (candidate.startsWith(`data:${step.mime}`) && candidate.length <= PRODUCT_IMAGE_MAX_DATA_URL_CHARS) {
        const sizeKb = Math.max(1, Math.round(estimateDataUrlBytes(candidate) / 1024));
        const savedPct = Math.max(0, Math.min(99, Math.round((1 - sizeKb / originalSizeKb) * 100)));
        return {
          dataUrl: candidate,
          width: step.dim,
          height: step.dim,
          sizeKb,
          originalSizeKb,
          savedPct,
          format: step.format,
        };
      }
    }
  }

  throw new Error('No se pudo comprimir la foto lo suficiente. Intenta con una toma más simple.');
}

export function estimateProductImageSizeKb(imageUrl?: string): number | null {
  if (!imageUrl || !imageUrl.startsWith('data:image/')) return null;
  return Math.max(1, Math.round(estimateDataUrlBytes(imageUrl) / 1024));
}

export function isCompressedUploadUrl(imageUrl?: string): boolean {
  return Boolean(imageUrl && imageUrl.startsWith('data:image/'));
}
