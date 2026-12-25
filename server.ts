import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';
const MAX_DECODED_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_EXTRACTED_ITEMS = 250;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'application/pdf',
]);

const JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

interface FirebaseAppletConfig {
  projectId?: string;
}

interface JwkKey {
  kid?: string;
  kty?: string;
  use?: string;
  alg?: string;
  n?: string;
  e?: string;
}

interface JwksResponse {
  keys?: JwkKey[];
}

interface VerifiedUser {
  uid: string;
  email?: string;
}

interface AuthedRequest extends Request {
  authUser?: VerifiedUser;
}

interface ParsedInvoiceItem {
  name: string;
  sku: string;
  barcode: string;
  quantity: number;
  unitCost: number;
  lineTotal: number;
  unit: string;
  expirationDate: string;
  batchNumber: string;
}

interface ParsedInvoice {
  supplierName: string;
  supplierTaxId: string;
  supplierPhone: string;
  invoiceNumber: string;
  invoiceDate: string;
  currency: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  notes: string;
  items: ParsedInvoiceItem[];
}

function resolveFirebaseProjectId(): string {
  const fromEnv =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    process.env.GOOGLE_CLOUD_PROJECT;
  if (fromEnv && fromEnv.trim()) {
    return fromEnv.trim();
  }
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as FirebaseAppletConfig;
      if (parsed.projectId && parsed.projectId.trim()) {
        return parsed.projectId.trim();
      }
    }
  } catch {
    // Ignore config read errors and return empty string
  }
  return '';
}

const FIREBASE_PROJECT_ID = resolveFirebaseProjectId();

let cachedJwks: { keys: Map<string, JwkKey>; expiresAt: number } = {
  keys: new Map(),
  expiresAt: 0,
};

async function fetchFirebasePublicKeys(forceRefresh = false): Promise<Map<string, JwkKey>> {
  const now = Date.now();
  if (!forceRefresh && cachedJwks.keys.size > 0 && now < cachedJwks.expiresAt) {
    return cachedJwks.keys;
  }

  const response = await fetch(JWKS_URL, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error('No se pudieron obtener las claves públicas de autenticación.');
  }

  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlSeconds = maxAgeMatch ? Math.min(Math.max(Number(maxAgeMatch[1]), 60), 86400) : 3600;

  const data = (await response.json()) as JwksResponse;
  const keyMap = new Map<string, JwkKey>();
  if (Array.isArray(data.keys)) {
    for (const key of data.keys) {
      if (typeof key.kid === 'string' && key.kid.length > 0 && key.kty === 'RSA') {
        keyMap.set(key.kid, key);
      }
    }
  }

  if (keyMap.size === 0) {
    throw new Error('No se encontraron claves públicas válidas para verificar la sesión.');
  }

  cachedJwks = {
    keys: keyMap,
    expiresAt: now + ttlSeconds * 1000,
  };

  return keyMap;
}

function decodeBase64UrlToBuffer(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, 'base64');
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedUser> {
  if (!FIREBASE_PROJECT_ID) {
    throw new Error('Configuración de autenticación incompleta en el servidor.');
  }

  const segments = token.split('.');
  if (segments.length !== 3) {
    throw new Error('Token de sesión inválido.');
  }

  const [headerB64, payloadB64, signatureB64] = segments;
  if (!headerB64 || !payloadB64 || !signatureB64) {
    throw new Error('Token de sesión malformado.');
  }

  const header = JSON.parse(decodeBase64UrlToBuffer(headerB64).toString('utf-8')) as {
    alg?: string;
    kid?: string;
  };
  const payload = JSON.parse(decodeBase64UrlToBuffer(payloadB64).toString('utf-8')) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    firebase?: { sign_in_provider?: string };
  };

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new Error('Algoritmo o identificador de clave no válido.');
  }

  let keys = await fetchFirebasePublicKeys(false);
  let jwk = keys.get(header.kid);
  if (!jwk) {
    keys = await fetchFirebasePublicKeys(true);
    jwk = keys.get(header.kid);
  }
  if (!jwk) {
    throw new Error('La firma del token no coincide con las claves activas.');
  }

  const publicKey = crypto.createPublicKey({
    key: jwk as unknown as crypto.JsonWebKey,
    format: 'jwk',
  });

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const signatureBuffer = decodeBase64UrlToBuffer(signatureB64);
  const isSignatureValid = verifier.verify(publicKey, signatureBuffer);
  if (!isSignatureValid) {
    throw new Error('Firma de sesión inválida.');
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;

  if (payload.aud !== FIREBASE_PROJECT_ID) {
    throw new Error('Audiencia de sesión no autorizada.');
  }
  if (payload.iss !== expectedIssuer) {
    throw new Error('Emisor de sesión no válido.');
  }
  if (typeof payload.sub !== 'string' || payload.sub.length === 0 || payload.sub.length > 128) {
    throw new Error('Identificador de usuario no válido.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSeconds) {
    throw new Error('Tu sesión ha expirado. Vuelve a iniciar sesión.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSeconds + 300) {
    throw new Error('Marca de tiempo de sesión inválida.');
  }
  if (typeof payload.auth_time === 'number' && payload.auth_time > nowSeconds + 300) {
    throw new Error('Hora de autenticación inválida.');
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : undefined,
  };
}

async function requireFirebaseAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Debes iniciar sesión para analizar facturas.',
    });
    return;
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 8192) {
    res.status(401).json({
      error: 'Token de autenticación no válido.',
    });
    return;
  }

  try {
    req.authUser = await verifyFirebaseIdToken(idToken);
    next();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Sesión no válida.';
    res.status(401).json({ error: message });
  }
}

const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const userRateBuckets = new Map<string, number[]>();

function checkUserRateLimit(uid: string): boolean {
  const now = Date.now();
  const timestamps = userRateBuckets.get(uid) || [];
  const active = timestamps.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (active.length >= RATE_LIMIT_MAX_REQUESTS) {
    userRateBuckets.set(uid, active);
    return false;
  }
  active.push(now);
  userRateBuckets.set(uid, active);

  // Prevent unbounded growth
  if (userRateBuckets.size > 500) {
    for (const [key, list] of userRateBuckets.entries()) {
      const pruned = list.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
      if (pruned.length === 0) {
        userRateBuckets.delete(key);
      } else {
        userRateBuckets.set(key, pruned);
      }
    }
  }

  return true;
}

function matchesMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;

  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }
  if (mimeType === 'image/heic' || mimeType === 'image/heif') {
    return buffer.subarray(4, 8).toString('ascii') === 'ftyp';
  }
  return false;
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeNonNegativeNumber(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(String(value ?? '').replace(/[^0-9.-]/g, ''));
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(Math.min(num, 1_000_000_000) * 1000) / 1000;
}

function sanitizeDateString(value: unknown): string {
  const raw = sanitizeString(value, 32);
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const dmyMatch = raw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    return `${dmyMatch[3]}-${month}-${day}`;
  }
  return '';
}

function sanitizeParsedInvoice(raw: unknown): ParsedInvoice {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const rawItems = Array.isArray(obj.items) ? obj.items.slice(0, MAX_EXTRACTED_ITEMS) : [];

  const items: ParsedInvoiceItem[] = rawItems
    .map((entry): ParsedInvoiceItem | null => {
      if (!entry || typeof entry !== 'object') return null;
      const item = entry as Record<string, unknown>;
      const name = sanitizeString(item.name, 180);
      if (!name) return null;

      const quantity = sanitizeNonNegativeNumber(item.quantity);
      const rawUnitCost = sanitizeNonNegativeNumber(item.unitCost);
      const rawLineTotal = sanitizeNonNegativeNumber(item.lineTotal);
      const effectiveQuantity = quantity > 0 ? quantity : 1;

      const unitCost =
        rawUnitCost > 0
          ? rawUnitCost
          : rawLineTotal > 0
            ? Math.round((rawLineTotal / effectiveQuantity) * 100) / 100
            : 0;
      const lineTotal =
        rawLineTotal > 0
          ? rawLineTotal
          : Math.round(effectiveQuantity * unitCost * 100) / 100;

      return {
        name,
        sku: sanitizeString(item.sku, 64),
        barcode: sanitizeString(item.barcode, 64),
        quantity: effectiveQuantity,
        unitCost,
        lineTotal,
        unit: sanitizeString(item.unit, 24) || 'un',
        expirationDate: sanitizeDateString(item.expirationDate),
        batchNumber: sanitizeString(item.batchNumber, 64),
      };
    })
    .filter((item): item is ParsedInvoiceItem => item !== null);

  const computedSubtotal =
    Math.round(items.reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100;
  const subtotal = sanitizeNonNegativeNumber(obj.subtotal) || computedSubtotal;
  const taxAmount = sanitizeNonNegativeNumber(obj.taxAmount);
  const totalAmount =
    sanitizeNonNegativeNumber(obj.totalAmount) || Math.round((subtotal + taxAmount) * 100) / 100;

  return {
    supplierName: sanitizeString(obj.supplierName, 140),
    supplierTaxId: sanitizeString(obj.supplierTaxId, 48),
    supplierPhone: sanitizeString(obj.supplierPhone, 40),
    invoiceNumber: sanitizeString(obj.invoiceNumber, 64),
    invoiceDate: sanitizeDateString(obj.invoiceDate),
    currency: sanitizeString(obj.currency, 8).toUpperCase() || 'CLP',
    subtotal,
    taxAmount,
    totalAmount,
    notes: sanitizeString(obj.notes, 400),
    items,
  };
}

const INVOICE_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    supplierName: { type: 'string' },
    supplierTaxId: { type: 'string' },
    supplierPhone: { type: 'string' },
    invoiceNumber: { type: 'string' },
    invoiceDate: { type: 'string', description: 'Formato YYYY-MM-DD si aparece en la factura.' },
    currency: { type: 'string', description: 'Código ISO como CLP, USD, EUR, MXN, ARS, COP, PEN.' },
    subtotal: { type: 'number' },
    taxAmount: { type: 'number' },
    totalAmount: { type: 'number' },
    notes: { type: 'string' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          name: { type: 'string' },
          sku: { type: 'string' },
          barcode: { type: 'string' },
          quantity: { type: 'number' },
          unitCost: { type: 'number' },
          lineTotal: { type: 'number' },
          unit: { type: 'string', description: 'Ej: un, kg, lt, caja, pack, disp, bot.' },
          expirationDate: { type: 'string', description: 'Formato YYYY-MM-DD si aparece.' },
          batchNumber: { type: 'string' },
        },
        required: [
          'name',
          'sku',
          'barcode',
          'quantity',
          'unitCost',
          'lineTotal',
          'unit',
          'expirationDate',
          'batchNumber',
        ],
      },
    },
  },
  required: [
    'supplierName',
    'supplierTaxId',
    'supplierPhone',
    'invoiceNumber',
    'invoiceDate',
    'currency',
    'subtotal',
    'taxAmount',
    'totalAmount',
    'notes',
    'items',
  ],
};

const INVOICE_EXTRACTION_PROMPT = [
  'Eres un experto en lectura contable de facturas, boletas de compra y guías de despacho de proveedores en español.',
  'Analiza el documento adjunto (imagen o PDF) y extrae con máxima precisión:',
  '- Datos del proveedor: nombre/razón social (supplierName), RUT/NIF/RUC/RFC/tax ID (supplierTaxId), teléfono (supplierPhone).',
  '- Datos del documento: folio o número de factura (invoiceNumber), fecha en formato YYYY-MM-DD (invoiceDate), moneda ISO (currency, por defecto CLP si usa pesos chilenos sin otro símbolo).',
  '- Totales: subtotal neto (subtotal), impuesto/IVA (taxAmount) y total final (totalAmount).',
  '- Cada línea de producto comprada (items):',
  '  * name: descripción limpia y comercial del producto.',
  '  * sku: código interno del proveedor si aparece, sino cadena vacía.',
  '  * barcode: código EAN/UPC/barras numérico si aparece explícitamente, sino cadena vacía.',
  '  * quantity: cantidad numérica exacta (ej: 12, 2.5). Si no es legible, usa 1.',
  '  * unitCost: precio/costo unitario numérico neto sin símbolos ni separadores de miles ambiguos.',
  '  * lineTotal: total numérico de esa línea.',
  '  * unit: unidad breve (ej: un, kg, lt, caja, pack).',
  '  * expirationDate: fecha de vencimiento YYYY-MM-DD si aparece en la línea, sino cadena vacía.',
  '  * batchNumber: número de lote si aparece en la línea, sino cadena vacía.',
  'Reglas importantes:',
  '- Ignora líneas de subtotales, IVA, descuentos globales o fletes al listar items (puedes mencionarlos en notes si aplica).',
  '- Respeta los formatos numéricos locales: en Chile/Latinoamérica el punto suele ser separador de miles (ej: 1.500 = 1500) y la coma decimal.',
  '- Si un campo de texto no existe o no es legible, devuelve "". Si un número no existe, devuelve 0.',
  '- No inventes productos que no estén presentes en el documento.',
].join('\n');

function extractErrorStatus(err: unknown): number {
  if (err && typeof err === 'object') {
    const record = err as Record<string, unknown>;
    if (typeof record.status === 'number') return record.status;
    if (typeof record.statusCode === 'number') return record.statusCode;
  }
  return 500;
}

async function runGeminiInvoiceExtraction(
  apiKey: string,
  mimeType: string,
  base64Data: string
): Promise<ParsedInvoice> {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const mediaBlock =
    mimeType === 'application/pdf'
      ? {
          type: 'document' as const,
          mime_type: 'application/pdf' as const,
          data: base64Data,
        }
      : {
          type: 'image' as const,
          mime_type: mimeType,
          data: base64Data,
        };

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [mediaBlock, { type: 'text', text: INVOICE_EXTRACTION_PROMPT }],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: INVOICE_JSON_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text;
      if (!rawText || typeof rawText !== 'string') {
        throw new Error('El modelo no devolvió texto legible para la factura.');
      }

      const jsonText = rawText
        .trim()
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      const parsedJson = JSON.parse(jsonText);
      return sanitizeParsedInvoice(parsedJson);
    } catch (err: unknown) {
      lastError = err;
      const status = extractErrorStatus(err);
      const isRetryable = status === 429 || status === 503 || status === 504;
      if (!isRetryable || attempt === 1) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 1100 * (attempt + 1)));
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Error al analizar la factura.');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '15mb' }));

  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/invoices/parse', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    const uid = req.authUser?.uid || '';
    if (!checkUserRateLimit(uid)) {
      res.status(429).json({
        error: 'Demasiadas solicitudes en pocos minutos. Espera un momento e inténtalo de nuevo.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'El servicio de lectura inteligente de facturas no está configurado todavía en el servidor.',
      });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    const rawBase64Input = typeof body.fileBase64 === 'string' ? body.fileBase64.trim() : '';

    if (!ALLOWED_MIME_TYPES.has(rawMime)) {
      res.status(400).json({
        error: 'Formato de archivo no admitido. Usa una foto (JPG, PNG, WEBP, HEIC) o un PDF.',
      });
      return;
    }

    if (!rawBase64Input) {
      res.status(400).json({
        error: 'No se recibió el contenido del archivo de la factura.',
      });
      return;
    }

    // Strip optional data URL prefix if client sent one
    const cleanedBase64 = rawBase64Input
      .replace(/^data:[^;]+;base64,/i, '')
      .replace(/\s+/g, '');

    if (!cleanedBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanedBase64)) {
      res.status(400).json({
        error: 'El archivo enviado no tiene una codificación válida.',
      });
      return;
    }

    const fileBuffer = Buffer.from(cleanedBase64, 'base64');
    if (fileBuffer.length === 0) {
      res.status(400).json({
        error: 'El archivo de la factura está vacío.',
      });
      return;
    }

    if (fileBuffer.length > MAX_DECODED_FILE_BYTES) {
      res.status(413).json({
        error: 'El archivo supera el límite máximo permitido de 10 MB.',
      });
      return;
    }

    if (!matchesMagicBytes(fileBuffer, rawMime)) {
      res.status(400).json({
        error: 'El contenido del archivo no coincide con el formato de imagen o PDF declarado.',
      });
      return;
    }

    try {
      const invoice = await runGeminiInvoiceExtraction(apiKey, rawMime, cleanedBase64);
      res.json({ invoice });
    } catch (err: unknown) {
      const status = extractErrorStatus(err);
      const rawMessage = err instanceof Error ? err.message : '';
      console.error('Error al analizar factura con Gemini:', status, rawMessage);

      if (status === 401 || status === 403) {
        res.status(502).json({
          error: 'La credencial del servicio de lectura no tiene permisos o no es válida.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error: 'Se alcanzó el límite temporal de lectura de facturas. Intenta nuevamente en unos segundos.',
        });
        return;
      }
      if (rawMessage.includes('JSON')) {
        res.status(422).json({
          error: 'No se pudo interpretar claramente el documento. Intenta con una foto más nítida o iluminada.',
        });
        return;
      }

      res.status(500).json({
        error: 'No pudimos leer la factura en este momento. Intenta con otra imagen o PDF más claro.',
      });
    }
  });

  // Handle oversized JSON payloads cleanly
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.too.large') {
      res.status(413).json({
        error: 'El archivo supera el límite máximo permitido de 10 MB.',
      });
      return;
    }
    next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Ruta de API no encontrada.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Servidor activo en http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Error fatal al iniciar el servidor:', err);
  process.exit(1);
});
