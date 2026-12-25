import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Upload,
  Camera,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  Package,
  Truck,
  RefreshCw,
  Receipt,
  Calendar,
  Hash,
  Search,
  Check,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useGenieMotion } from '../lib/genieMotion';
import { auth } from '../firebase';
import type {
  Product,
  Category,
  Supplier,
  StockMovement,
  CostHistoryEntry,
  BusinessType,
} from '../types';

export interface ParsedInvoiceItem {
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

export interface ParsedInvoice {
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

type MatchAction = 'match' | 'create' | 'ignore';

interface ReviewInvoiceItem extends ParsedInvoiceItem {
  rowId: string;
  action: MatchAction;
  matchedProductId: string;
  matchReason: string;
  newCategoryId: string;
  newSalePrice: number;
  newMinStock: number;
  showExtra: boolean;
}

interface InvoiceImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  products: Product[];
  categories: Category[];
  suppliers: Supplier[];
  businessType?: BusinessType;
  currencyDecimals?: number;
  addProduct: (product: Product) => Promise<unknown> | unknown;
  updateProduct: (id: string, data: Partial<Product>) => Promise<unknown> | unknown;
  addSupplier: (supplier: Supplier) => Promise<unknown> | unknown;
  addCategory: (category: Category) => Promise<unknown> | unknown;
  addMovement: (movement: StockMovement) => Promise<unknown> | unknown;
  onComplete?: (summary: {
    updated: number;
    created: number;
    unitsAdded: number;
    invoiceNumber: string;
  }) => void;
}

type ModalStep = 'upload' | 'review' | 'done';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'application/pdf',
]);

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreNameSimilarity(a: string, b: string): number {
  const normA = normalizeText(a);
  const normB = normalizeText(b);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;
  if (normA.includes(normB) || normB.includes(normA)) {
    const shorter = Math.min(normA.length, normB.length);
    const longer = Math.max(normA.length, normB.length);
    return 0.72 + (shorter / longer) * 0.25;
  }

  const tokensA = new Set(normA.split(' ').filter((t) => t.length >= 2));
  const tokensB = new Set(normB.split(' ').filter((t) => t.length >= 2));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let overlap = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) overlap += 1;
  }
  const union = new Set([...tokensA, ...tokensB]).size;
  return overlap / union;
}

function findBestProductMatch(
  item: ParsedInvoiceItem,
  products: Product[]
): { product: Product | null; reason: string } {
  const barcode = item.barcode.trim().toLowerCase();
  if (barcode) {
    const byBarcode = products.find((p) => p.barcode?.trim().toLowerCase() === barcode);
    if (byBarcode) return { product: byBarcode, reason: 'Código de barras' };
  }

  const sku = item.sku.trim().toLowerCase();
  if (sku) {
    const bySku = products.find(
      (p) => p.id.trim().toLowerCase() === sku || p.barcode?.trim().toLowerCase() === sku
    );
    if (bySku) return { product: bySku, reason: 'Código / SKU' };
  }

  let bestProduct: Product | null = null;
  let bestScore = 0;
  for (const product of products) {
    const score = scoreNameSimilarity(item.name, product.name);
    if (score > bestScore) {
      bestScore = score;
      bestProduct = product;
    }
  }

  if (bestProduct && bestScore >= 0.56) {
    return { product: bestProduct, reason: 'Nombre similar' };
  }

  return { product: null, reason: '' };
}

function findBestSupplierMatch(name: string, suppliers: Supplier[]): Supplier | null {
  if (!name.trim()) return null;
  let best: Supplier | null = null;
  let bestScore = 0;
  for (const supplier of suppliers) {
    const score = scoreNameSimilarity(name, supplier.name);
    if (score > bestScore) {
      bestScore = score;
      best = supplier;
    }
  }
  return bestScore >= 0.6 ? best : null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function fileToBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.readAsDataURL(file);
  });
}

async function compressImageIfNeeded(file: File): Promise<{ mimeType: string; base64: string; previewUrl: string }> {
  const isCompressible =
    file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp';
  const previewUrl = URL.createObjectURL(file);

  if (!isCompressible || file.size <= 1.8 * 1024 * 1024) {
    const base64 = await fileToBase64(file);
    return { mimeType: file.type, base64, previewUrl };
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = async () => {
      try {
        const maxSide = 2000;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const fallback = await fileToBase64(file);
          resolve({ mimeType: file.type, base64: fallback, previewUrl });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
        const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        resolve({ mimeType: 'image/jpeg', base64, previewUrl });
      } catch {
        const fallback = await fileToBase64(file);
        resolve({ mimeType: file.type, base64: fallback, previewUrl });
      }
    };
    img.onerror = async () => {
      const fallback = await fileToBase64(file);
      resolve({ mimeType: file.type, base64: fallback, previewUrl });
    };
    img.src = previewUrl;
  });
}

function inferMimeType(file: File): string {
  if (file.type && ALLOWED_TYPES.has(file.type.toLowerCase())) {
    return file.type.toLowerCase();
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.heic')) return 'image/heic';
  if (lower.endsWith('.heif')) return 'image/heif';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  return file.type.toLowerCase();
}

export function InvoiceImportModal({
  isOpen,
  onClose,
  isDark,
  products,
  categories,
  suppliers,
  businessType = 'generic',
  currencyDecimals = 0,
  addProduct,
  updateProduct,
  addSupplier,
  addCategory,
  addMovement,
  onComplete,
}: InvoiceImportModalProps) {
  const genie = useGenieMotion(isOpen);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<ModalStep>('upload');
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    size: number;
    mimeType: string;
    base64: string;
    previewUrl: string | null;
  } | null>(null);

  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  // Parsed header state
  const [supplierName, setSupplierName] = useState('');
  const [supplierTaxId, setSupplierTaxId] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [selectedSupplierId, setSelectedSupplierId] = useState('CREATE_NEW');
  const [createSupplierIfMissing, setCreateSupplierIfMissing] = useState(true);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');
  const [invoiceCurrency, setInvoiceCurrency] = useState('CLP');
  const [taxAmount, setTaxAmount] = useState(0);
  const [invoiceNotes, setInvoiceNotes] = useState('');

  // Review options
  const [updateExistingCosts, setUpdateExistingCosts] = useState(true);
  const [itemSearch, setItemSearch] = useState('');
  const [items, setItems] = useState<ReviewInvoiceItem[]>([]);

  // Applying state
  const [isApplying, setIsApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applyProgress, setApplyProgress] = useState({ current: 0, total: 0 });
  const [applySummary, setApplySummary] = useState<{
    updated: number;
    created: number;
    unitsAdded: number;
    supplierLabel: string;
    invoiceNumber: string;
  } | null>(null);

  const defaultCategoryId = useMemo(() => {
    const general = categories.find(
      (c) => c.name.toLowerCase() === 'general' || c.id === 'cat_general'
    );
    return general?.id || categories[0]?.id || 'cat_general';
  }, [categories]);

  const formatMoney = useCallback(
    (value: number) => {
      const code = /^[A-Z]{3}$/.test(invoiceCurrency) ? invoiceCurrency : 'CLP';
      try {
        return new Intl.NumberFormat('es-CL', {
          style: 'currency',
          currency: code,
          maximumFractionDigits: code === 'CLP' ? currencyDecimals : 2,
        }).format(Number.isFinite(value) ? value : 0);
      } catch {
        return `$${Math.round(value).toLocaleString('es-CL')}`;
      }
    },
    [invoiceCurrency, currencyDecimals]
  );

  // Revoke object URL on change or unmount
  useEffect(() => {
    return () => {
      if (selectedFile?.previewUrl) {
        URL.revokeObjectURL(selectedFile.previewUrl);
      }
    };
  }, [selectedFile?.previewUrl]);

  const resetAll = useCallback(() => {
    setSelectedFile((prev) => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
    setStep('upload');
    setIsParsing(false);
    setParseError(null);
    setSupplierName('');
    setSupplierTaxId('');
    setSupplierPhone('');
    setSelectedSupplierId('CREATE_NEW');
    setCreateSupplierIfMissing(true);
    setInvoiceNumber('');
    setInvoiceDate('');
    setInvoiceCurrency('CLP');
    setTaxAmount(0);
    setInvoiceNotes('');
    setUpdateExistingCosts(true);
    setItemSearch('');
    setItems([]);
    setIsApplying(false);
    setApplyError(null);
    setApplyProgress({ current: 0, total: 0 });
    setApplySummary(null);
  }, []);

  const handleClose = useCallback(() => {
    if (isApplying) return;
    onClose();
  }, [isApplying, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isApplying) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isApplying, onClose]);

  const handleFilePicked = useCallback(async (file: File | null | undefined) => {
    if (!file) return;
    setParseError(null);

    const mimeType = inferMimeType(file);
    if (!ALLOWED_TYPES.has(mimeType)) {
      setParseError('Formato no compatible. Sube una foto (JPG, PNG, WEBP, HEIC) o un PDF.');
      return;
    }

    if (file.size === 0) {
      setParseError('El archivo seleccionado está vacío.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setParseError('El archivo supera el límite máximo permitido de 10 MB.');
      return;
    }

    try {
      if (mimeType === 'application/pdf') {
        const base64 = await fileToBase64(file);
        setSelectedFile((prev) => {
          if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
          return {
            name: file.name,
            size: file.size,
            mimeType,
            base64,
            previewUrl: null,
          };
        });
      } else {
        const processed = await compressImageIfNeeded(file);
        setSelectedFile((prev) => {
          if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
          return {
            name: file.name,
            size: file.size,
            mimeType: processed.mimeType,
            base64: processed.base64,
            previewUrl: processed.previewUrl,
          };
        });
      }
    } catch (err: unknown) {
      setParseError(err instanceof Error ? err.message : 'No se pudo cargar el archivo.');
    }
  }, []);

  const handleAnalyzeInvoice = async () => {
    if (!selectedFile || isParsing) return;
    setIsParsing(true);
    setParseError(null);

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('Debes tener una sesión activa para analizar facturas.');
      }
      const idToken = await currentUser.getIdToken();

      const response = await fetch('/api/invoices/parse', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          mimeType: selectedFile.mimeType,
          fileBase64: selectedFile.base64,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        invoice?: ParsedInvoice;
        error?: string;
      };

      if (!response.ok || !payload.invoice) {
        throw new Error(
          payload.error || 'No se pudo leer la factura. Intenta con una imagen más nítida.'
        );
      }

      const invoice = payload.invoice;
      setSupplierName(invoice.supplierName || '');
      setSupplierTaxId(invoice.supplierTaxId || '');
      setSupplierPhone(invoice.supplierPhone || '');
      setInvoiceNumber(invoice.invoiceNumber || '');
      setInvoiceDate(invoice.invoiceDate || new Date().toISOString().slice(0, 10));
      setInvoiceCurrency(invoice.currency || 'CLP');
      setTaxAmount(invoice.taxAmount || 0);
      setInvoiceNotes(invoice.notes || '');

      const matchedSup = findBestSupplierMatch(invoice.supplierName || '', suppliers);
      if (matchedSup) {
        setSelectedSupplierId(matchedSup.id);
        setCreateSupplierIfMissing(false);
      } else {
        setSelectedSupplierId('CREATE_NEW');
        setCreateSupplierIfMissing(Boolean(invoice.supplierName?.trim()));
      }

      const mappedRows: ReviewInvoiceItem[] = (invoice.items || []).map((item, idx) => {
        const match = findBestProductMatch(item, products);
        const suggestedSalePrice =
          item.unitCost > 0 ? Math.round(item.unitCost * 1.3) : 0;
        return {
          ...item,
          rowId: `inv_row_${Date.now()}_${idx}`,
          action: match.product ? 'match' : 'create',
          matchedProductId: match.product?.id || '',
          matchReason: match.reason,
          newCategoryId: defaultCategoryId,
          newSalePrice: suggestedSalePrice,
          newMinStock: 5,
          showExtra: Boolean(item.batchNumber || item.expirationDate),
        };
      });

      setItems(mappedRows);
      setStep('review');
    } catch (err: unknown) {
      setParseError(
        err instanceof Error
          ? err.message
          : 'Error de conexión al analizar la factura. Intenta nuevamente.'
      );
    } finally {
      setIsParsing(false);
    }
  };

  const updateRow = (rowId: string, patch: Partial<ReviewInvoiceItem>) => {
    setItems((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row))
    );
  };

  const removeRow = (rowId: string) => {
    setItems((prev) => prev.filter((row) => row.rowId !== rowId));
  };

  const addEmptyRow = () => {
    setItems((prev) => [
      ...prev,
      {
        rowId: `inv_row_manual_${Date.now()}`,
        name: '',
        sku: '',
        barcode: '',
        quantity: 1,
        unitCost: 0,
        lineTotal: 0,
        unit: 'un',
        expirationDate: '',
        batchNumber: '',
        action: 'create',
        matchedProductId: '',
        matchReason: '',
        newCategoryId: defaultCategoryId,
        newSalePrice: 0,
        newMinStock: 5,
        showExtra: false,
      },
    ]);
  };

  const filteredItems = useMemo(() => {
    const q = normalizeText(itemSearch);
    if (!q) return items;
    return items.filter(
      (row) =>
        normalizeText(row.name).includes(q) ||
        normalizeText(row.sku).includes(q) ||
        normalizeText(row.barcode).includes(q)
    );
  }, [items, itemSearch]);

  const sortedProducts = useMemo(
    () => [...products].sort((a, b) => a.name.localeCompare(b.name, 'es')),
    [products]
  );

  const reviewStats = useMemo(() => {
    let matchedCount = 0;
    let createCount = 0;
    let ignoredCount = 0;
    let totalUnits = 0;
    let subtotal = 0;

    for (const row of items) {
      if (row.action === 'ignore') {
        ignoredCount += 1;
        continue;
      }
      if (row.action === 'match' && row.matchedProductId) {
        matchedCount += 1;
      } else {
        createCount += 1;
      }
      totalUnits += Number(row.quantity) || 0;
      subtotal += (Number(row.quantity) || 0) * (Number(row.unitCost) || 0);
    }

    return {
      matchedCount,
      createCount,
      ignoredCount,
      totalUnits: Math.round(totalUnits * 100) / 100,
      subtotal: Math.round(subtotal * 100) / 100,
      grandTotal: Math.round((subtotal + (Number(taxAmount) || 0)) * 100) / 100,
    };
  }, [items, taxAmount]);

  const handleApplyToInventory = async () => {
    const actionable = items.filter(
      (row) => row.action !== 'ignore' && row.name.trim().length > 0 && Number(row.quantity) > 0
    );
    if (actionable.length === 0) {
      setApplyError('No hay productos válidos seleccionados para actualizar el inventario.');
      return;
    }

    setIsApplying(true);
    setApplyError(null);
    setApplyProgress({ current: 0, total: actionable.length });

    try {
      // 1. Resolve Supplier
      let finalSupplierId = selectedSupplierId;
      let supplierLabel = 'General';

      if (selectedSupplierId !== 'CREATE_NEW') {
        const existingSup = suppliers.find((s) => s.id === selectedSupplierId);
        if (existingSup) {
          supplierLabel = existingSup.name;
        }
      } else if (createSupplierIfMissing && supplierName.trim()) {
        const newSupId = `sup_${Date.now()}`;
        const contactDetail = supplierTaxId.trim()
          ? `RUT/ID: ${supplierTaxId.trim()}`
          : 'Proveedor factura';
        await addSupplier({
          id: newSupId,
          name: supplierName.trim(),
          contactName: contactDetail,
          phone: supplierPhone.trim() || '000000000',
        });
        finalSupplierId = newSupId;
        supplierLabel = supplierName.trim();
      } else {
        const existingGeneral = suppliers.find(
          (s) => s.name.toLowerCase() === 'general' || s.id === 'sup_general'
        );
        if (existingGeneral) {
          finalSupplierId = existingGeneral.id;
          supplierLabel = existingGeneral.name;
        } else {
          finalSupplierId = 'sup_general';
          await addSupplier({
            id: finalSupplierId,
            name: 'General',
            contactName: 'Administrador',
            phone: '000000000',
          });
          supplierLabel = 'General';
        }
      }

      // 2. Ensure at least a default category exists if creating new products
      const needsCategory = actionable.some(
        (row) => row.action === 'create' || !row.matchedProductId
      );
      let fallbackCategoryId = defaultCategoryId;
      if (needsCategory && !categories.some((c) => c.id === fallbackCategoryId)) {
        const existingGen = categories.find(
          (c) => c.name.toLowerCase() === 'general' || c.id === 'cat_general'
        );
        if (existingGen) {
          fallbackCategoryId = existingGen.id;
        } else {
          fallbackCategoryId = 'cat_general';
          await addCategory({ id: fallbackCategoryId, name: 'General' });
        }
      }

      const invoiceRef = invoiceNumber.trim()
        ? `Factura #${invoiceNumber.trim()}`
        : 'Factura proveedor';
      const movementNote = `${invoiceRef} · ${supplierLabel}`;
      const nowIso = new Date().toISOString();

      let updatedCount = 0;
      let createdCount = 0;
      let totalUnitsAdded = 0;

      // Track cumulative stock changes in case multiple invoice rows map to the same product
      const stockOverrides = new Map<string, number>();
      const costOverrides = new Map<string, { cost: number; history: CostHistoryEntry[] }>();

      for (let i = 0; i < actionable.length; i += 1) {
        const row = actionable[i];
        const qty = Math.max(0, Number(row.quantity) || 0);
        const unitCost = Math.max(0, Number(row.unitCost) || 0);
        const existingProduct =
          row.action === 'match' && row.matchedProductId
            ? products.find((p) => p.id === row.matchedProductId)
            : undefined;

        if (existingProduct) {
          const previousStock = stockOverrides.has(existingProduct.id)
            ? (stockOverrides.get(existingProduct.id) as number)
            : Number(existingProduct.currentStock) || 0;
          const newStock = Math.round((previousStock + qty) * 1000) / 1000;
          stockOverrides.set(existingProduct.id, newStock);

          const prevCostState = costOverrides.get(existingProduct.id);
          const previousCost = prevCostState
            ? prevCostState.cost
            : Number(existingProduct.cost) || 0;
          const currentHistory = prevCostState
            ? [...prevCostState.history]
            : [...(existingProduct.costHistory || [])];

          const patch: Partial<Product> = {
            currentStock: newStock,
          };

          if (updateExistingCosts && unitCost > 0) {
            patch.cost = unitCost;
            if (unitCost !== previousCost) {
              currentHistory.push({
                date: nowIso,
                previousCost,
                newCost: unitCost,
                previousPrice: existingProduct.price,
                newPrice: existingProduct.price,
              });
              patch.costHistory = currentHistory;
            }
            costOverrides.set(existingProduct.id, { cost: unitCost, history: currentHistory });
          }

          if (
            finalSupplierId &&
            (!existingProduct.supplierId || existingProduct.supplierId === 'sup_general')
          ) {
            patch.supplierId = finalSupplierId;
          }

          if (!existingProduct.barcode && row.barcode.trim()) {
            patch.barcode = row.barcode.trim();
          }

          await updateProduct(existingProduct.id, patch);

          const movement: StockMovement = {
            id: `m_inv_${Date.now()}_${i}`,
            productId: existingProduct.id,
            date: nowIso,
            type: 'In',
            quantity: qty,
            previousStock,
            newStock,
            note: movementNote,
            batchNumber: row.batchNumber.trim() || undefined,
            expiryDate: row.expirationDate.trim() || undefined,
          };
          await addMovement(movement);

          updatedCount += 1;
          totalUnitsAdded += qty;
        } else {
          const newProductId = `p_inv_${Date.now()}_${i}`;
          const salePrice = Math.max(0, Number(row.newSalePrice) || 0);
          const costHistory: CostHistoryEntry[] =
            unitCost > 0 || salePrice > 0
              ? [
                  {
                    date: nowIso,
                    previousCost: 0,
                    newCost: unitCost,
                    previousPrice: 0,
                    newPrice: salePrice,
                  },
                ]
              : [];

          const categoryId =
            row.newCategoryId && categories.some((c) => c.id === row.newCategoryId)
              ? row.newCategoryId
              : fallbackCategoryId;

          const newProduct: Product = {
            id: newProductId,
            name: row.name.trim(),
            categoryId,
            type: 'No perecedero',
            unit: row.unit.trim() || 'un',
            minStock: Math.max(0, Number(row.newMinStock) || 5),
            currentStock: qty,
            supplierId: finalSupplierId,
            barcode: row.barcode.trim() || undefined,
            cost: unitCost,
            price: salePrice,
            costHistory,
          };

          await addProduct(newProduct);

          const movement: StockMovement = {
            id: `m_inv_${Date.now()}_${i}`,
            productId: newProductId,
            date: nowIso,
            type: 'In',
            quantity: qty,
            previousStock: 0,
            newStock: qty,
            note: `${movementNote} (Nuevo producto)`,
            batchNumber: row.batchNumber.trim() || undefined,
            expiryDate: row.expirationDate.trim() || undefined,
          };
          await addMovement(movement);

          createdCount += 1;
          totalUnitsAdded += qty;
        }

        setApplyProgress({ current: i + 1, total: actionable.length });
      }

      const summary = {
        updated: updatedCount,
        created: createdCount,
        unitsAdded: Math.round(totalUnitsAdded * 100) / 100,
        supplierLabel,
        invoiceNumber: invoiceNumber.trim(),
      };
      setApplySummary(summary);
      setStep('done');
      onComplete?.({
        updated: summary.updated,
        created: summary.created,
        unitsAdded: summary.unitsAdded,
        invoiceNumber: summary.invoiceNumber,
      });
    } catch (err: unknown) {
      setApplyError(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al actualizar el inventario. Verifica tu conexión.'
      );
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          key="invoice-import-modal-root"
          className="fixed inset-0 z-[110] flex items-center justify-center p-2 sm:p-4"
        >
          <motion.div
            initial={genie.backdropInitial}
            animate={genie.backdropAnimate}
            exit={genie.backdropExit}
            onClick={handleClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="invoice-import-title"
            initial={genie.panelInitial}
            animate={genie.panelAnimate}
            exit={genie.panelExit}
            {...genie.panelProps}
            className={cn(
              'relative z-10 w-full max-w-5xl max-h-[92vh] rounded-3xl overflow-hidden flex flex-col border shadow-2xl',
              isDark
                ? 'bg-brand-blue-dark border-white/10 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            )}
          >
        {/* Header */}
        <div
          className={cn(
            'px-5 sm:px-6 py-4 border-b flex items-center justify-between gap-4 shrink-0',
            isDark ? 'border-white/10 bg-brand-blue/40' : 'border-slate-100 bg-slate-50/70'
          )}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-brand-gold text-on-accent flex items-center justify-center shrink-0 shadow-sm">
              <Receipt size={20} />
            </div>
            <div className="min-w-0">
              <h2 id="invoice-import-title" className="text-base sm:text-lg font-extrabold tracking-tight truncate">
                Importar Factura de Proveedor
              </h2>
              <p className={cn('text-xs truncate', isDark ? 'text-slate-400' : 'text-slate-500')}>
                Sube una foto o PDF para extraer productos y actualizar el inventario al instante
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isApplying}
            aria-label="Cerrar importación de factura"
            className={cn(
              'p-2 rounded-xl transition-colors cursor-pointer shrink-0 disabled:opacity-40',
              isDark ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-200/70 text-slate-600'
            )}
          >
            <X size={20} />
          </button>
        </div>

        {/* Stepper */}
        <div
          className={cn(
            'px-5 sm:px-6 py-3 border-b flex items-center gap-2 sm:gap-4 text-xs font-bold shrink-0 overflow-x-auto',
            isDark ? 'border-white/5 bg-black/15' : 'border-slate-100 bg-white'
          )}
        >
          {(
            [
              { id: 'upload', label: '1. Subir o fotografiar' },
              { id: 'review', label: '2. Revisar y vincular' },
              { id: 'done', label: '3. Confirmación' },
            ] as const
          ).map((s) => {
            const active = step === s.id;
            const passed =
              (s.id === 'upload' && (step === 'review' || step === 'done')) ||
              (s.id === 'review' && step === 'done');
            return (
              <div
                key={s.id}
                className={cn(
                  'relative px-3.5 py-2 rounded-xl flex items-center gap-2 shrink-0 transition-colors',
                  active
                    ? 'text-on-accent'
                    : passed
                      ? isDark
                        ? 'text-emerald-400'
                        : 'text-emerald-600'
                      : isDark
                        ? 'text-slate-400'
                        : 'text-slate-500'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="invoice-step-indicator"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-brand-gold shadow-sm"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {passed && <CheckCircle2 size={14} />}
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5">
          <AnimatePresence mode="wait">
            {step === 'upload' && (
              <motion.div
                key="invoice-step-upload"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                {/* Hidden inputs */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    handleFilePicked(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    handleFilePicked(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />

                {!selectedFile ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      handleFilePicked(e.dataTransfer.files?.[0]);
                    }}
                    className={cn(
                      'rounded-3xl border-2 border-dashed p-8 sm:p-12 text-center transition-all flex flex-col items-center justify-center gap-4',
                      isDragging
                        ? 'border-brand-gold bg-brand-gold/10 scale-[1.01]'
                        : isDark
                          ? 'border-white/15 bg-brand-blue/25 hover:border-brand-gold/50'
                          : 'border-slate-200 bg-slate-50 hover:border-brand-gold/60'
                    )}
                  >
                    <div className="w-16 h-16 rounded-2xl bg-brand-gold/15 text-brand-gold flex items-center justify-center">
                      <Upload size={30} />
                    </div>
                    <div className="space-y-1 max-w-md">
                      <p className="text-base sm:text-lg font-extrabold">
                        Arrastra tu factura aquí o elige cómo subirla
                      </p>
                      <p className={cn('text-xs sm:text-sm', isDark ? 'text-slate-400' : 'text-slate-500')}>
                        Acepta fotos (JPG, PNG, WEBP, HEIC) o archivos PDF de hasta 10 MB.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto mt-2">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => cameraInputRef.current?.click()}
                        className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-brand-gold text-on-accent font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm hover:brightness-105 transition-all cursor-pointer"
                      >
                        <Camera size={18} />
                        Tomar foto de factura
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => fileInputRef.current?.click()}
                        className={cn(
                          'w-full sm:w-auto px-5 py-3 rounded-2xl border font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer',
                          isDark
                            ? 'border-white/15 bg-white/5 hover:bg-white/10 text-white'
                            : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-800'
                        )}
                      >
                        <FileText size={18} />
                        Seleccionar archivo / PDF
                      </motion.button>
                    </div>
                  </div>
                ) : (
                  <div
                    className={cn(
                      'rounded-3xl border overflow-hidden grid grid-cols-1 md:grid-cols-2',
                      isDark ? 'border-white/10 bg-brand-blue/30' : 'border-slate-200 bg-slate-50'
                    )}
                  >
                    {/* Preview panel */}
                    <div className="relative min-h-[260px] max-h-[380px] flex items-center justify-center bg-black/80 overflow-hidden">
                      {selectedFile.previewUrl ? (
                        <img
                          src={selectedFile.previewUrl}
                          alt="Vista previa de factura"
                          className="w-full h-full object-contain max-h-[380px]"
                        />
                      ) : (
                        <div className="text-center p-8 text-white space-y-3">
                          <div className="w-16 h-16 rounded-2xl bg-brand-gold/20 text-brand-gold flex items-center justify-center mx-auto">
                            <FileText size={32} />
                          </div>
                          <p className="font-bold text-sm break-all">{selectedFile.name}</p>
                          <p className="text-xs text-slate-300">
                            Documento PDF · {formatFileSize(selectedFile.size)}
                          </p>
                        </div>
                      )}

                      <AnimatePresence>
                        {isParsing && (
                          <motion.div
                            key="invoice-parsing-overlay"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="absolute inset-0 bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-center p-6 text-center text-white overflow-hidden"
                          >
                            <motion.div
                              aria-hidden="true"
                              initial={{ top: '10%', opacity: 0.75 }}
                              animate={{ top: ['10%', '88%', '10%'], opacity: [0.75, 1, 0.75] }}
                              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                              className="w-[82%] h-[2px] rounded-full absolute left-[9%] bg-brand-gold shadow-[0_0_16px_var(--app-brand-gold)]"
                            />
                            <Loader2 size={32} className="animate-spin text-brand-gold mb-3 relative z-10" />
                            <p className="font-extrabold text-sm sm:text-base relative z-10">
                              Analizando factura...
                            </p>
                            <p className="text-xs text-slate-200 mt-1 max-w-xs relative z-10">
                              Extrayendo proveedor, cantidades, códigos y costos unitarios.
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Actions panel */}
                    <div className="p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-bold uppercase tracking-wider text-brand-gold">
                              {isParsing ? 'Escaneando documento' : 'Archivo listo'}
                            </p>
                            <p className="font-extrabold text-sm sm:text-base truncate mt-0.5">
                              {selectedFile.name}
                            </p>
                            <p className={cn('text-xs mt-0.5', isDark ? 'text-slate-400' : 'text-slate-500')}>
                              {formatFileSize(selectedFile.size)} ·{' '}
                              {selectedFile.mimeType === 'application/pdf' ? 'PDF' : 'Imagen'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setParseError(null);
                              setSelectedFile(null);
                            }}
                            disabled={isParsing}
                            className={cn(
                              'px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors disabled:opacity-40',
                              isDark
                                ? 'bg-white/10 hover:bg-white/15 text-slate-200'
                                : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                            )}
                          >
                            Cambiar
                          </button>
                        </div>

                        <AnimatePresence mode="wait">
                          {isParsing ? (
                            <motion.div
                              key="invoice-parsing-skeleton"
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.2 }}
                              className={cn(
                                'rounded-2xl p-4 space-y-3 border',
                                isDark ? 'bg-black/25 border-white/10' : 'bg-white border-slate-200'
                              )}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="h-3.5 w-36 rounded-lg skeleton-shimmer" />
                                <div className="h-3.5 w-16 rounded-lg skeleton-shimmer" />
                              </div>
                              {[1, 2, 3].map((idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center justify-between gap-3 pt-1"
                                >
                                  <div className="space-y-1.5 flex-1">
                                    <div className="h-3 w-3/4 rounded-md skeleton-shimmer" />
                                    <div className="h-2.5 w-1/3 rounded-md skeleton-shimmer" />
                                  </div>
                                  <div className="h-6 w-14 rounded-lg skeleton-shimmer shrink-0" />
                                </div>
                              ))}
                            </motion.div>
                          ) : (
                            <motion.div
                              key="invoice-ready-checklist"
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.2 }}
                              className={cn(
                                'rounded-2xl p-4 space-y-2 text-xs',
                                isDark ? 'bg-black/25 text-slate-300' : 'bg-white border border-slate-200 text-slate-600'
                              )}
                            >
                              <p className="font-bold flex items-center gap-1.5 text-brand-gold">
                                <Sparkles size={14} /> Qué revisaremos por ti
                              </p>
                              <p>• Datos del proveedor, folio y fecha de emisión.</p>
                              <p>• Productos, cantidades, costos unitarios y vencimientos/lotes si aparecen.</p>
                              <p>• Podrás editar cada línea y vincularla antes de modificar tu stock.</p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="space-y-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isParsing}
                            onClick={() => cameraInputRef.current?.click()}
                            className={cn(
                              'px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer disabled:opacity-40',
                              isDark ? 'border-white/10 hover:bg-white/10' : 'border-slate-300 hover:bg-slate-100'
                            )}
                          >
                            <Camera size={14} /> Otra foto
                          </button>
                          <button
                            type="button"
                            disabled={isParsing}
                            onClick={() => fileInputRef.current?.click()}
                            className={cn(
                              'px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer disabled:opacity-40',
                              isDark ? 'border-white/10 hover:bg-white/10' : 'border-slate-300 hover:bg-slate-100'
                            )}
                          >
                            <FileText size={14} /> Otro archivo
                          </button>
                        </div>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={handleAnalyzeInvoice}
                          disabled={isParsing}
                          className="w-full py-3.5 rounded-2xl bg-brand-gold text-on-accent font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm hover:brightness-105 transition-all cursor-pointer disabled:opacity-60"
                        >
                          {isParsing ? (
                            <>
                              <Loader2 size={18} className="animate-spin" />
                              Leyendo factura...
                            </>
                          ) : (
                            <>
                              <Sparkles size={18} />
                              Analizar factura y extraer productos
                              <ArrowRight size={16} />
                            </>
                          )}
                        </motion.button>
                      </div>
                    </div>
                  </div>
                )}

                {parseError && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      'rounded-2xl p-4 border flex items-start gap-3 text-sm',
                      isDark
                        ? 'bg-red-500/10 border-red-500/30 text-red-200'
                        : 'bg-red-50 border-red-200 text-red-700'
                    )}
                  >
                    <AlertCircle size={18} className="shrink-0 mt-0.5" />
                    <p className="leading-snug font-medium">{parseError}</p>
                  </motion.div>
                )}

                {/* Tips strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { title: 'Buena iluminación', desc: 'Evita sombras fuertes o reflejos sobre los precios.' },
                    { title: 'Encuadre completo', desc: 'Asegura que se vea el proveedor, cantidades y totales.' },
                    { title: 'PDFs digitales', desc: 'Si tu proveedor envía factura electrónica PDF, súbela directa.' },
                  ].map((tip) => (
                    <div
                      key={tip.title}
                      className={cn(
                        'rounded-2xl p-3.5 border text-xs',
                        isDark ? 'border-white/5 bg-white/[0.03]' : 'border-slate-100 bg-slate-50'
                      )}
                    >
                      <p className="font-bold mb-0.5">{tip.title}</p>
                      <p className={isDark ? 'text-slate-400' : 'text-slate-500'}>{tip.desc}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 'review' && (
              <motion.div
                key="invoice-step-review"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                {/* Header Metadata Card */}
                <div
                  className={cn(
                    'rounded-2xl p-4 sm:p-5 border space-y-4',
                    isDark ? 'border-white/10 bg-brand-blue/30' : 'border-slate-200 bg-slate-50/70'
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold flex items-center gap-2">
                      <Truck size={16} className="text-brand-gold" />
                      Datos de la factura y proveedor
                    </h3>
                    <button
                      type="button"
                      onClick={() => setStep('upload')}
                      className={cn(
                        'text-xs font-bold flex items-center gap-1 cursor-pointer',
                        isDark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                      )}
                    >
                      <ArrowLeft size={13} /> Cambiar archivo
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className={cn('text-[11px] font-bold block mb-1', isDark ? 'text-slate-400' : 'text-slate-600')}>
                        Vincular a proveedor
                      </label>
                      <select
                        value={selectedSupplierId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSelectedSupplierId(val);
                          if (val === 'CREATE_NEW') {
                            setCreateSupplierIfMissing(Boolean(supplierName.trim()));
                          }
                        }}
                        className={cn(
                          'w-full px-3 py-2 rounded-xl border text-xs font-semibold outline-none focus:border-brand-gold',
                          isDark
                            ? 'bg-brand-blue-dark border-white/10 text-white'
                            : 'bg-white border-slate-200 text-slate-900'
                        )}
                      >
                        <option value="CREATE_NEW">+ Crear / Usar nombre detectado</option>
                        {suppliers.map((sup) => (
                          <option key={sup.id} value={sup.id}>
                            {sup.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className={cn('text-[11px] font-bold block mb-1', isDark ? 'text-slate-400' : 'text-slate-600')}>
                        Nombre proveedor
                      </label>
                      <input
                        type="text"
                        value={supplierName}
                        onChange={(e) => setSupplierName(e.target.value)}
                        placeholder="Ej: Distribuidora Central"
                        className={cn(
                          'w-full px-3 py-2 rounded-xl border text-xs font-semibold outline-none focus:border-brand-gold',
                          isDark
                            ? 'bg-brand-blue-dark border-white/10 text-white'
                            : 'bg-white border-slate-200 text-slate-900'
                        )}
                      />
                    </div>

                    <div>
                      <label className={cn('text-[11px] font-bold flex items-center gap-1 mb-1', isDark ? 'text-slate-400' : 'text-slate-600')}>
                        <Hash size={11} /> N° / Folio Factura
                      </label>
                      <input
                        type="text"
                        value={invoiceNumber}
                        onChange={(e) => setInvoiceNumber(e.target.value)}
                        placeholder="Ej: 45892"
                        className={cn(
                          'w-full px-3 py-2 rounded-xl border text-xs font-semibold outline-none focus:border-brand-gold',
                          isDark
                            ? 'bg-brand-blue-dark border-white/10 text-white'
                            : 'bg-white border-slate-200 text-slate-900'
                        )}
                      />
                    </div>

                    <div>
                      <label className={cn('text-[11px] font-bold flex items-center gap-1 mb-1', isDark ? 'text-slate-400' : 'text-slate-600')}>
                        <Calendar size={11} /> Fecha emisión
                      </label>
                      <input
                        type="date"
                        value={invoiceDate}
                        onChange={(e) => setInvoiceDate(e.target.value)}
                        className={cn(
                          'w-full px-3 py-2 rounded-xl border text-xs font-semibold outline-none focus:border-brand-gold',
                          isDark
                            ? 'bg-brand-blue-dark border-white/10 text-white'
                            : 'bg-white border-slate-200 text-slate-900'
                        )}
                      />
                    </div>
                  </div>

                  {/* Switches row */}
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1">
                    {selectedSupplierId === 'CREATE_NEW' && supplierName.trim() && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={createSupplierIfMissing}
                        onClick={() => setCreateSupplierIfMissing((v) => !v)}
                        className="flex items-center gap-2.5 text-xs font-semibold cursor-pointer"
                      >
                        <span
                          className={cn(
                            'switch-track',
                            createSupplierIfMissing
                              ? 'bg-brand-gold'
                              : isDark
                                ? 'bg-white/15'
                                : 'bg-slate-300'
                          )}
                        >
                          <span
                            className={cn(
                              'switch-thumb',
                              createSupplierIfMissing ? 'translate-x-5' : 'translate-x-0.5'
                            )}
                          />
                        </span>
                        <span>Crear proveedor &ldquo;{supplierName.trim()}&rdquo;</span>
                      </button>
                    )}

                    <button
                      type="button"
                      role="switch"
                      aria-checked={updateExistingCosts}
                      onClick={() => setUpdateExistingCosts((v) => !v)}
                      className="flex items-center gap-2.5 text-xs font-semibold cursor-pointer"
                    >
                      <span
                        className={cn(
                          'switch-track',
                          updateExistingCosts
                            ? 'bg-brand-gold'
                            : isDark
                              ? 'bg-white/15'
                              : 'bg-slate-300'
                        )}
                      >
                        <span
                          className={cn(
                            'switch-thumb',
                            updateExistingCosts ? 'translate-x-5' : 'translate-x-0.5'
                          )}
                        />
                      </span>
                      <span>Actualizar costo unitario en productos existentes</span>
                    </button>
                  </div>

                  {invoiceNotes && (
                    <p className={cn('text-[11px] italic', isDark ? 'text-slate-400' : 'text-slate-500')}>
                      Nota detectada: {invoiceNotes}
                    </p>
                  )}
                </div>

                {/* Stats Summary Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Vincular existentes', value: reviewStats.matchedCount, tone: 'text-emerald-500' },
                    { label: 'Crear nuevos', value: reviewStats.createCount, tone: 'text-brand-gold' },
                    { label: 'Unidades a sumar', value: reviewStats.totalUnits, tone: '' },
                    { label: 'Total estimado', value: formatMoney(reviewStats.grandTotal), tone: '' },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className={cn(
                        'rounded-2xl px-3.5 py-2.5 border',
                        isDark ? 'border-white/10 bg-white/[0.03]' : 'border-slate-200 bg-white'
                      )}
                    >
                      <p className={cn('text-[11px] font-semibold', isDark ? 'text-slate-400' : 'text-slate-500')}>
                        {stat.label}
                      </p>
                      <p className={cn('text-sm sm:text-base font-extrabold mt-0.5', stat.tone)}>
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Filter & Add row toolbar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                  <div
                    className={cn(
                      'flex items-center gap-2 px-3.5 py-2 rounded-xl border flex-1 sm:max-w-xs',
                      isDark ? 'border-white/10 bg-brand-blue-dark' : 'border-slate-200 bg-white'
                    )}
                  >
                    <Search size={14} className="text-slate-400 shrink-0" />
                    <input
                      type="text"
                      value={itemSearch}
                      onChange={(e) => setItemSearch(e.target.value)}
                      placeholder="Filtrar líneas..."
                      className="bg-transparent outline-none text-xs w-full"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={addEmptyRow}
                    className={cn(
                      'px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors',
                      isDark
                        ? 'border-white/15 bg-white/5 hover:bg-white/10'
                        : 'border-slate-300 bg-white hover:bg-slate-50'
                    )}
                  >
                    <Plus size={14} /> Agregar línea manual
                  </button>
                </div>

                {/* Items List */}
                <div className="space-y-3">
                  {filteredItems.length === 0 ? (
                    <div
                      className={cn(
                        'rounded-2xl p-8 text-center border text-sm',
                        isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'
                      )}
                    >
                      No hay líneas de productos para mostrar.
                    </div>
                  ) : (
                    <AnimatePresence initial={false}>
                    {filteredItems.map((row, rowIndex) => {
                      const matchedProd =
                        row.action === 'match'
                          ? products.find((p) => p.id === row.matchedProductId)
                          : undefined;
                      const currentStock = Number(matchedProd?.currentStock) || 0;
                      const nextStock =
                        Math.round((currentStock + (Number(row.quantity) || 0)) * 1000) / 1000;

                      return (
                        <motion.div
                          key={row.rowId}
                          layout="position"
                          initial={{ opacity: 0, y: 12, scale: 0.99 }}
                          animate={{ opacity: 1, y: 0, scale: 1, transitionEnd: { transform: 'none' } }}
                          exit={{ opacity: 0, scale: 0.96, height: 0, marginTop: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0, overflow: 'hidden' }}
                          transition={{
                            duration: 0.24,
                            delay: Math.min(rowIndex * 0.03, 0.21),
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className={cn(
                            'rounded-2xl p-3.5 sm:p-4 border transition-colors space-y-3',
                            row.action === 'ignore'
                              ? isDark
                                ? 'border-white/5 bg-white/[0.02] opacity-55'
                                : 'border-slate-200 bg-slate-50 opacity-60'
                              : row.action === 'match' && matchedProd
                                ? isDark
                                  ? 'border-emerald-500/30 bg-emerald-500/[0.05]'
                                  : 'border-emerald-200 bg-emerald-50/40'
                                : isDark
                                  ? 'border-brand-gold/30 bg-brand-gold/[0.04]'
                                  : 'border-amber-200 bg-amber-50/40'
                          )}
                        >
                          {/* Top row: name + action selector + delete */}
                          <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
                            <div className="flex-1 min-w-0">
                              <input
                                type="text"
                                value={row.name}
                                onChange={(e) => updateRow(row.rowId, { name: e.target.value })}
                                placeholder="Nombre del producto"
                                className={cn(
                                  'w-full px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold outline-none focus:border-brand-gold',
                                  isDark
                                    ? 'bg-brand-blue-dark/80 border-white/10 text-white'
                                    : 'bg-white border-slate-200 text-slate-900'
                                )}
                              />
                              <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] font-semibold">
                                {row.barcode && (
                                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>
                                    Cód: {row.barcode}
                                  </span>
                                )}
                                {row.sku && (
                                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>
                                    SKU: {row.sku}
                                  </span>
                                )}
                                {row.matchReason && row.action === 'match' && matchedProd && (
                                  <span className="text-emerald-500 flex items-center gap-0.5">
                                    <Check size={11} /> Coincidencia por {row.matchReason}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <select
                                value={row.action}
                                onChange={(e) => {
                                  const nextAction = e.target.value as MatchAction;
                                  updateRow(row.rowId, {
                                    action: nextAction,
                                    matchedProductId:
                                      nextAction === 'match' && !row.matchedProductId
                                        ? sortedProducts[0]?.id || ''
                                        : row.matchedProductId,
                                  });
                                }}
                                className={cn(
                                  'px-2.5 py-2 rounded-xl border text-xs font-bold outline-none focus:border-brand-gold cursor-pointer',
                                  isDark
                                    ? 'bg-brand-blue-dark border-white/10 text-white'
                                    : 'bg-white border-slate-200 text-slate-900'
                                )}
                              >
                                <option value="match">Vincular existente</option>
                                <option value="create">+ Crear nuevo</option>
                                <option value="ignore">Ignorar</option>
                              </select>

                              <button
                                type="button"
                                onClick={() => updateRow(row.rowId, { showExtra: !row.showExtra })}
                                title="Lote, vencimiento y código"
                                className={cn(
                                  'p-2 rounded-xl border cursor-pointer transition-colors',
                                  isDark
                                    ? 'border-white/10 hover:bg-white/10 text-slate-300'
                                    : 'border-slate-200 hover:bg-slate-100 text-slate-600'
                                )}
                              >
                                {row.showExtra ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                              </button>

                              <button
                                type="button"
                                onClick={() => removeRow(row.rowId)}
                                aria-label="Quitar línea"
                                className={cn(
                                  'p-2 rounded-xl border cursor-pointer transition-colors',
                                  isDark
                                    ? 'border-red-500/20 text-red-400 hover:bg-red-500/15'
                                    : 'border-red-200 text-red-600 hover:bg-red-50'
                                )}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>

                          {/* Numbers & link target row */}
                          <AnimatePresence initial={false}>
                          {row.action !== 'ignore' && (
                            <motion.div
                              key="row-numbers-panel"
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                              className="overflow-hidden"
                            >
                            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 items-end pt-0.5">
                              <div className="col-span-2 sm:col-span-3">
                                {row.action === 'match' ? (
                                  <div>
                                    <label
                                      className={cn(
                                        'text-[10px] font-bold block mb-1',
                                        isDark ? 'text-slate-400' : 'text-slate-600'
                                      )}
                                    >
                                      Producto en tu inventario
                                    </label>
                                    <select
                                      value={row.matchedProductId}
                                      onChange={(e) =>
                                        updateRow(row.rowId, {
                                          matchedProductId: e.target.value,
                                          matchReason: 'Manual',
                                        })
                                      }
                                      className={cn(
                                        'w-full px-2.5 py-2 rounded-xl border text-xs font-semibold outline-none focus:border-brand-gold',
                                        isDark
                                          ? 'bg-brand-blue-dark border-white/10 text-white'
                                          : 'bg-white border-slate-200 text-slate-900'
                                      )}
                                    >
                                      <option value="">Selecciona producto...</option>
                                      {sortedProducts.map((p) => (
                                        <option key={p.id} value={p.id}>
                                          {p.name} (Stock: {p.currentStock} {p.unit})
                                        </option>
                                      ))}
                                    </select>
                                    {matchedProd && (
                                      <p className="text-[10px] font-bold text-emerald-500 mt-1">
                                        Stock: {currentStock} → {nextStock} {matchedProd.unit}
                                      </p>
                                    )}
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <label
                                        className={cn(
                                          'text-[10px] font-bold block mb-1',
                                          isDark ? 'text-slate-400' : 'text-slate-600'
                                        )}
                                      >
                                        Categoría
                                      </label>
                                      <select
                                        value={row.newCategoryId}
                                        onChange={(e) =>
                                          updateRow(row.rowId, { newCategoryId: e.target.value })
                                        }
                                        className={cn(
                                          'w-full px-2 py-2 rounded-xl border text-xs font-semibold outline-none focus:border-brand-gold',
                                          isDark
                                            ? 'bg-brand-blue-dark border-white/10 text-white'
                                            : 'bg-white border-slate-200 text-slate-900'
                                        )}
                                      >
                                        {categories.length === 0 && (
                                          <option value="cat_general">General</option>
                                        )}
                                        {categories.map((cat) => (
                                          <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                    <div>
                                      <label
                                        className={cn(
                                          'text-[10px] font-bold block mb-1',
                                          isDark ? 'text-slate-400' : 'text-slate-600'
                                        )}
                                      >
                                        Precio venta
                                      </label>
                                      <input
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={row.newSalePrice}
                                        onChange={(e) =>
                                          updateRow(row.rowId, {
                                            newSalePrice: Number(e.target.value) || 0,
                                          })
                                        }
                                        className={cn(
                                          'w-full px-2.5 py-2 rounded-xl border text-xs font-semibold outline-none focus:border-brand-gold',
                                          isDark
                                            ? 'bg-brand-blue-dark border-white/10 text-white'
                                            : 'bg-white border-slate-200 text-slate-900'
                                        )}
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div>
                                <label
                                  className={cn(
                                    'text-[10px] font-bold block mb-1',
                                    isDark ? 'text-slate-400' : 'text-slate-600'
                                  )}
                                >
                                  Cantidad
                                </label>
                                <input
                                  type="number"
                                  min="0.01"
                                  step="any"
                                  value={row.quantity}
                                  onChange={(e) =>
                                    updateRow(row.rowId, {
                                      quantity: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                  className={cn(
                                    'w-full px-2.5 py-2 rounded-xl border text-xs font-bold outline-none focus:border-brand-gold',
                                    isDark
                                      ? 'bg-brand-blue-dark border-white/10 text-white'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  )}
                                />
                              </div>

                              <div>
                                <label
                                  className={cn(
                                    'text-[10px] font-bold block mb-1',
                                    isDark ? 'text-slate-400' : 'text-slate-600'
                                  )}
                                >
                                  Costo unit.
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={row.unitCost}
                                  onChange={(e) =>
                                    updateRow(row.rowId, {
                                      unitCost: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                  className={cn(
                                    'w-full px-2.5 py-2 rounded-xl border text-xs font-bold outline-none focus:border-brand-gold',
                                    isDark
                                      ? 'bg-brand-blue-dark border-white/10 text-white'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  )}
                                />
                              </div>

                              <div className="col-span-2 sm:col-span-1 text-right sm:pb-2">
                                <span
                                  className={cn(
                                    'text-[10px] font-semibold block',
                                    isDark ? 'text-slate-400' : 'text-slate-500'
                                  )}
                                >
                                  Subtotal
                                </span>
                                <span className="text-xs font-extrabold">
                                  {formatMoney((Number(row.quantity) || 0) * (Number(row.unitCost) || 0))}
                                </span>
                              </div>
                            </div>
                            </motion.div>
                          )}
                          </AnimatePresence>

                          {/* Optional extra details */}
                          <AnimatePresence initial={false}>
                          {row.action !== 'ignore' && row.showExtra && (
                            <motion.div
                              key="row-extra-panel"
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                              className="overflow-hidden"
                            >
                            <div
                              className={cn(
                                'grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2.5 border-t',
                                isDark ? 'border-white/10' : 'border-slate-200/70'
                              )}
                            >
                              <div>
                                <label className={cn('text-[10px] font-bold block mb-1', isDark ? 'text-slate-400' : 'text-slate-600')}>
                                  Código de barras
                                </label>
                                <input
                                  type="text"
                                  value={row.barcode}
                                  onChange={(e) => updateRow(row.rowId, { barcode: e.target.value })}
                                  placeholder="EAN / UPC"
                                  className={cn(
                                    'w-full px-2.5 py-1.5 rounded-xl border text-xs outline-none focus:border-brand-gold',
                                    isDark
                                      ? 'bg-brand-blue-dark border-white/10 text-white'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  )}
                                />
                              </div>
                              <div>
                                <label className={cn('text-[10px] font-bold block mb-1', isDark ? 'text-slate-400' : 'text-slate-600')}>
                                  Unidad
                                </label>
                                <input
                                  type="text"
                                  value={row.unit}
                                  onChange={(e) => updateRow(row.rowId, { unit: e.target.value })}
                                  placeholder="un, kg, lt..."
                                  className={cn(
                                    'w-full px-2.5 py-1.5 rounded-xl border text-xs outline-none focus:border-brand-gold',
                                    isDark
                                      ? 'bg-brand-blue-dark border-white/10 text-white'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  )}
                                />
                              </div>
                              <div>
                                <label className={cn('text-[10px] font-bold block mb-1', isDark ? 'text-slate-400' : 'text-slate-600')}>
                                  Lote {businessType === 'pharmacy' ? '(Farmacia)' : '(opcional)'}
                                </label>
                                <input
                                  type="text"
                                  value={row.batchNumber}
                                  onChange={(e) =>
                                    updateRow(row.rowId, { batchNumber: e.target.value })
                                  }
                                  placeholder="Lote..."
                                  className={cn(
                                    'w-full px-2.5 py-1.5 rounded-xl border text-xs outline-none focus:border-brand-gold',
                                    isDark
                                      ? 'bg-brand-blue-dark border-white/10 text-white'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  )}
                                />
                              </div>
                              <div>
                                <label className={cn('text-[10px] font-bold block mb-1', isDark ? 'text-slate-400' : 'text-slate-600')}>
                                  Vencimiento (opcional)
                                </label>
                                <input
                                  type="date"
                                  value={row.expirationDate}
                                  onChange={(e) =>
                                    updateRow(row.rowId, { expirationDate: e.target.value })
                                  }
                                  className={cn(
                                    'w-full px-2.5 py-1.5 rounded-xl border text-xs outline-none focus:border-brand-gold',
                                    isDark
                                      ? 'bg-brand-blue-dark border-white/10 text-white'
                                      : 'bg-white border-slate-200 text-slate-900'
                                  )}
                                />
                              </div>
                            </div>
                            </motion.div>
                          )}
                          </AnimatePresence>
                        </motion.div>
                      );
                    })}
                    </AnimatePresence>
                  )}
                </div>

                {applyError && (
                  <div
                    className={cn(
                      'rounded-2xl p-3.5 border flex items-start gap-2.5 text-xs font-medium',
                      isDark
                        ? 'bg-red-500/10 border-red-500/30 text-red-200'
                        : 'bg-red-50 border-red-200 text-red-700'
                    )}
                  >
                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                    <p>{applyError}</p>
                  </div>
                )}
              </motion.div>
            )}

            {step === 'done' && applySummary && (
              <motion.div
                key="invoice-step-done"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1, transitionEnd: { transform: 'none' } }}
                transition={{ duration: 0.25 }}
                className="py-10 text-center space-y-6 max-w-lg mx-auto"
              >
                <motion.div
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 0.08 }}
                  className="w-20 h-20 rounded-3xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto"
                >
                  <CheckCircle2 size={42} />
                </motion.div>
                <div className="space-y-1.5">
                  <h3 className="text-xl sm:text-2xl font-extrabold">
                    ¡Inventario actualizado con éxito!
                  </h3>
                  <p className={cn('text-sm', isDark ? 'text-slate-400' : 'text-slate-500')}>
                    {applySummary.invoiceNumber
                      ? `Factura #${applySummary.invoiceNumber}`
                      : 'Factura'}{' '}
                    de <strong className={isDark ? 'text-white' : 'text-slate-800'}>{applySummary.supplierLabel}</strong>{' '}
                    procesada y registrada en el historial de movimientos.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Actualizados', value: applySummary.updated, icon: RefreshCw },
                    { label: 'Nuevos creados', value: applySummary.created, icon: Package },
                    { label: 'Unidades +', value: applySummary.unitsAdded, icon: Plus },
                  ].map((item, idx) => (
                    <motion.div
                      key={item.label}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: 0.14 + idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                      className={cn(
                        'rounded-2xl p-4 border',
                        isDark ? 'border-white/10 bg-white/[0.04]' : 'border-slate-200 bg-slate-50'
                      )}
                    >
                      <item.icon size={18} className="text-brand-gold mx-auto mb-1.5" />
                      <p className="text-xl font-extrabold">{item.value}</p>
                      <p className={cn('text-[11px] font-semibold', isDark ? 'text-slate-400' : 'text-slate-500')}>
                        {item.label}
                      </p>
                    </motion.div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={resetAll}
                    className={cn(
                      'w-full sm:w-auto px-5 py-3 rounded-2xl border font-bold text-sm cursor-pointer transition-colors',
                      isDark ? 'border-white/15 hover:bg-white/10' : 'border-slate-300 hover:bg-slate-100'
                    )}
                  >
                    Cargar otra factura
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetAll();
                      onClose();
                    }}
                    className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-brand-gold text-on-accent font-extrabold text-sm cursor-pointer hover:brightness-105 transition-all"
                  >
                    Listo, volver al inventario
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Sticky Footer for Review Step */}
        {step === 'review' && (
          <div
            className={cn(
              'px-5 sm:px-6 py-4 border-t flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0',
              isDark ? 'border-white/10 bg-brand-blue/50' : 'border-slate-200 bg-slate-50'
            )}
          >
            <div className="text-xs space-y-1.5 min-w-0 flex-1 sm:max-w-md">
              {isApplying ? (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-brand-gold">
                    <Loader2 size={14} className="animate-spin shrink-0" />
                    <span>
                      Actualizando {applyProgress.current} de {applyProgress.total} productos...
                    </span>
                  </div>
                  <div className={cn('h-1.5 w-full rounded-full overflow-hidden', isDark ? 'bg-white/10' : 'bg-slate-200')}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${applyProgress.total > 0 ? Math.min(100, Math.round((applyProgress.current / applyProgress.total) * 100)) : 0}%`,
                      }}
                      transition={{ duration: 0.25, ease: 'easeOut' }}
                      className="h-full rounded-full bg-brand-gold"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <p className="font-bold">
                    {reviewStats.matchedCount + reviewStats.createCount} líneas activas ·{' '}
                    {reviewStats.totalUnits} unidades a ingresar
                  </p>
                  <p className={isDark ? 'text-slate-400' : 'text-slate-500'}>
                    IVA/Impuesto: {formatMoney(taxAmount)} · Total factura:{' '}
                    {formatMoney(reviewStats.grandTotal)}
                  </p>
                </>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={isApplying}
                onClick={handleClose}
                className={cn(
                  'px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-40',
                  isDark ? 'border-white/15 hover:bg-white/10' : 'border-slate-300 bg-white hover:bg-slate-100'
                )}
              >
                Cancelar
              </button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                disabled={
                  isApplying || reviewStats.matchedCount + reviewStats.createCount === 0
                }
                onClick={handleApplyToInventory}
                className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-brand-gold text-on-accent text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm hover:brightness-105 transition-all cursor-pointer disabled:opacity-50"
              >
                {isApplying ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    Actualizar inventario
                  </>
                )}
              </motion.button>
            </div>
          </div>
        )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
