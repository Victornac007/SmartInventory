import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import * as qz from 'qz-tray';
import { X, Printer, Usb, Wifi, Settings as SettingsIcon, AlertCircle, CheckCircle, Save, GripVertical, MonitorSmartphone, Minus, Plus, Type, Eye, EyeOff, RotateCcw, Scissors, LayoutTemplate, ArrowUp, ArrowDown, Info } from 'lucide-react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { cn } from '../lib/utils';
import { StoreSettings, PrintSettings, Order, PrinterConfig, Product } from '../types';
import { KitchenTicketModal } from './KitchenTicketModal';
import { appConfirm, appPrompt, appToast } from './AppFeedbackProvider';
import {
  KitchenFontScale,
  KITCHEN_FONT_LEVEL_LIST,
  resolveKitchenFontScale,
  getKitchenFontConfig,
  clampKitchenFontScale,
  scaleToLegacyKitchenFontSize,
} from '../lib/kitchenFontScale';
import {
  DEFAULT_RECEIPT_BLOCKS,
  RECEIPT_BLOCK_LABELS,
  RECEIPT_PRESETS,
  ReceiptDensity,
  ReceiptFontSize,
  ReceiptHeaderLayout,
  ReceiptItemLayout,
  ReceiptLogoSize,
  ReceiptPresetDefinition,
  buildEscPosReceiptData,
  estimateReceiptLengthMm,
  resolveReceiptConfig,
} from '../lib/receiptLayout';
import { ReceiptTemplateView, ReceiptViewItem } from './ReceiptTemplateView';
import { StoreLogoUploader } from './StoreLogoUploader';
import { buildReceiptLogoVisibilityPatch, encodeLogoToEscPosRasterBase64 } from '../lib/storeLogo';
import { useModalAccessibility } from '../hooks/useModalAccessibility';

interface PrinterSettingsProps {
  isDark: boolean;
  onClose: () => void;
  onStatusChange: (status: 'disconnected' | 'connected' | 'error') => void;
  currentStatus: 'disconnected' | 'connected' | 'error';
  storeSettings: StoreSettings;
  onUpdateSettings: (val: Partial<StoreSettings>) => Promise<boolean | void> | void;
  products?: Product[];
  inline?: boolean;
  businessType?: 'generic' | 'pharmacy' | 'restaurant';
}

const availableKitchenBlocks: Record<string, string> = {
  header: 'Título / Encabezado',
  meta: 'Datos (Mesa, Fecha)',
  items: 'Lista de Productos',
  footer: 'Pie de Página'
};

const SAMPLE_SHORT_ITEMS: ReceiptViewItem[] = [
  { quantity: 2, name: 'Hamburguesa Clásica', unitPrice: 6500, modifiers: [{ optionName: 'Queso cheddar' }] },
  { quantity: 1, name: 'Papas Fritas Medianas', unitPrice: 2500 },
];

const SAMPLE_LONG_ITEMS: ReceiptViewItem[] = [
  { quantity: 2, name: 'Hamburguesa Clásica', unitPrice: 6500, modifiers: [{ optionName: 'Queso cheddar' }, { optionName: 'Palta' }], notes: 'Sin cebolla' },
  { quantity: 1, name: 'Papas Fritas Grandes', unitPrice: 3500 },
  { quantity: 2, name: 'Bebida Lata 350cc', unitPrice: 1800, modifiers: [{ optionName: 'Helada' }] },
  { quantity: 1, name: 'Empanada de Pino', unitPrice: 2400 },
  { quantity: 1, name: 'Completo Italiano', unitPrice: 2900, notes: 'Poca mayo' },
  { quantity: 1, name: 'Brownie Casero', unitPrice: 2200 },
];

export function PrinterSettings({ isDark, onClose, onStatusChange, currentStatus, storeSettings, onUpdateSettings, products = [], inline = false, businessType = 'restaurant' }: PrinterSettingsProps) {
  const isRestaurantMode = businessType === 'restaurant';
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'connection' | 'areas' | 'kitchen' | 'receipt' | 'cashier' | 'logs'>('connection');
  useModalAccessibility(!inline, onClose);
  useEffect(() => {
    if (!isRestaurantMode && !['connection', 'receipt', 'cashier'].includes(activeTab)) {
      setActiveTab('connection');
    }
  }, [isRestaurantMode, activeTab]);
  const [receiptPreviewMode, setReceiptPreviewMode] = useState<'short' | 'long'>('long');
  const [showPosGuide, setShowPosGuide] = useState(true);
  const [message, setMessage] = useState('');
  const [isCloudPrintServer, setIsCloudPrintServer] = useState(() => {
    return localStorage.getItem('isCloudPrintServer') === 'true';
  });

  const handleCloudPrintServerChange = (val: boolean) => {
    setIsCloudPrintServer(val);
    localStorage.setItem('isCloudPrintServer', val ? 'true' : 'false');
    window.dispatchEvent(new Event('cloudPrintServerSettingsChanged'));
  };

  // Default print settings if none exist
  const defaultPrintSettings: PrintSettings = {
    paperSize: '80mm',
    kitchenHeaderText: 'COMANDA COCINA',
    kitchenFooterText: '-- FIN DE COMANDA --',
    kitchenFontSize: 'xl',
    kitchenFontScale: 4,
    kitchenBlocks: ['header', 'meta', 'items', 'footer'],
    receiptHeaderText: 'MINIMARKET',
    receiptFooterText: '¡Gracias por su compra!',
    receiptShowSuggestedTip: true,
    receiptShowTaxDetails: true,
    receiptBlocks: DEFAULT_RECEIPT_BLOCKS,
    printers: []
  };

  const [printConfig, setPrintConfig] = useState<PrintSettings>({
    ...defaultPrintSettings,
    ...(storeSettings.printSettings || {})
  });

  const hasUnsavedTemplateRef = useRef(false);
  const isSavingTemplateRef = useRef(0);
  const printConfigRef = useRef<PrintSettings>(printConfig);
  const [hasUnsavedTemplate, setHasUnsavedTemplate] = useState(false);

  useEffect(() => {
    printConfigRef.current = printConfig;
  }, [printConfig]);

  const sanitizePrintConfig = (cfg: PrintSettings): PrintSettings => {
    const cleanMapping: NonNullable<PrintSettings['printerMapping']> = {};
    if (cfg.printerMapping) {
      if (cfg.printerMapping.cashier) cleanMapping.cashier = cfg.printerMapping.cashier;
      if (cfg.printerMapping.kitchen) cleanMapping.kitchen = cfg.printerMapping.kitchen;
      if (cfg.printerMapping.bar) cleanMapping.bar = cfg.printerMapping.bar;
    }
    const cleanObj: Record<string, any> = {};
    for (const [k, v] of Object.entries(cfg)) {
      if (v !== undefined) cleanObj[k] = v;
    }
    cleanObj.printerMapping = cleanMapping;
    return cleanObj as PrintSettings;
  };

  useEffect(() => {
    if (storeSettings?.printSettings && !hasUnsavedTemplateRef.current && isSavingTemplateRef.current === 0) {
      const synced: PrintSettings = {
        ...defaultPrintSettings,
        ...storeSettings.printSettings,
      };
      printConfigRef.current = synced;
      setPrintConfig(synced);
    }
  }, [storeSettings?.printSettings]);

  const currentFontScale: KitchenFontScale = resolveKitchenFontScale(printConfig);
  const currentFontCfg = getKitchenFontConfig(currentFontScale);

  const handleKitchenFontScaleChange = (nextScale: number) => {
    const clamped = clampKitchenFontScale(nextScale);
    const updated: PrintSettings = {
      ...printConfig,
      kitchenFontScale: clamped,
      kitchenFontSize: scaleToLegacyKitchenFontSize(clamped),
    };
    setPrintConfig(updated);
    onUpdateSettings({ printSettings: updated });
  };

  const currentAreas = React.useMemo(
    () =>
      storeSettings?.kitchenAreas && storeSettings.kitchenAreas.length > 0
        ? storeSettings.kitchenAreas
        : [
            { id: 'general', name: 'General' },
            { id: 'caja', name: 'Caja' },
            { id: 'kitchen', name: 'Cocina' },
            { id: 'bar', name: 'Bar / Bebidas' },
            { id: 'sushi', name: 'Barra de Sushi' },
            { id: 'grill', name: 'Parrilla' }
          ],
    [storeSettings?.kitchenAreas]
  );

  const [qzPrinters, setQzPrinters] = useState<string[]>([]);
  const [testOrdersToPrint, setTestOrdersToPrint] = useState<{order: Order, tableName: string, area: string, printerName?: string}[]>([]);
  const [ipStatus, setIpStatus] = useState<'idle' | 'checking' | 'online' | 'offline'>('idle');
  const [printLogs, setPrintLogs] = useState<any[]>([]);
  const [activePrintTabsCount, setActivePrintTabsCount] = useState<number>(1);

  useEffect(() => {
    const checkTabs = () => {
      try {
        const raw = localStorage.getItem('si360_active_print_tabs_v1');
        if (!raw) {
          setActivePrintTabsCount(1);
          return;
        }
        const map: Record<string, number> = JSON.parse(raw);
        const nowMs = Date.now();
        const active = Object.values(map).filter(ts => nowMs - ts < 12000).length;
        setActivePrintTabsCount(Math.max(1, active));
      } catch {
        setActivePrintTabsCount(1);
      }
    };
    checkTabs();
    const interval = setInterval(checkTabs, 4000);
    return () => clearInterval(interval);
  }, []);

  const areaRoutingAudit = React.useMemo(() => {
    const printers = (printConfig.printers || []).filter(p => p.name && p.name.trim() !== '');
    const areaRows = currentAreas.map(area => {
      const matchingPrinters = printers.filter(p => p.areas?.includes(area.id));
      const fallbackPrinter =
        printers.find(p => p.areas?.includes('general') || p.areas?.includes('kitchen')) ||
        printers[0];
      const effectivePrinter =
        matchingPrinters[0]?.name?.trim() ||
        fallbackPrinter?.name?.trim() ||
        printConfig.printerMapping?.kitchen?.trim() ||
        printConfig.kitchenPrinterIp?.trim() ||
        printConfig.cashierPrinterName?.trim() ||
        '';
      const productCount = products.filter(
        p => (p.routingArea || 'general') === area.id || p.routingArea2 === area.id
      ).length;
      return {
        area,
        matchingPrinters,
        effectivePrinter,
        usesFallback: matchingPrinters.length === 0 && !!effectivePrinter,
        productCount,
      };
    });

    const dualAreaProducts = products.filter(
      p => p.routingArea && p.routingArea2 && p.routingArea2 !== p.routingArea
    );

    return { areaRows, dualAreaProducts };
  }, [currentAreas, printConfig, products]);

  useEffect(() => {
    if (activeTab === 'logs') {
      const loadLogs = () => {
        try {
          const logs = JSON.parse(localStorage.getItem('printerLogs') || '[]');
          setPrintLogs(logs);
        } catch (e) {}
      };
      loadLogs();
      window.addEventListener('printerLogUpdated', loadLogs);
      return () => window.removeEventListener('printerLogUpdated', loadLogs);
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'connection') return;
    const ip = printConfig.kitchenPrinterIp?.trim();
    if (!ip || !/^(\d{1,3}\.){3}\d{1,3}$/.test(ip)) {
      setIpStatus('idle');
      return;
    }

    let isMounted = true;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let checkTimeoutId: ReturnType<typeof setTimeout> | null = null;

    const checkPrinterIp = async () => {
      if (!isMounted) return;

      // Avoid Mixed Content false-positives when app runs over HTTPS
      if (typeof window !== 'undefined' && window.location.protocol === 'https:') {
        setIpStatus('idle');
        return;
      }

      const controller = new AbortController();
      checkTimeoutId = setTimeout(() => controller.abort(), 2000);

      let nextStatus: 'online' | 'offline' = 'offline';

      try {
        await fetch(`http://${ip}`, {
          mode: 'no-cors',
          signal: controller.signal,
          credentials: 'omit'
        });
        nextStatus = 'online';
      } catch {
        nextStatus = 'offline';
      } finally {
        if (checkTimeoutId) clearTimeout(checkTimeoutId);
      }

      if (isMounted) {
        setIpStatus(nextStatus);
        const nextDelay = nextStatus === 'offline' ? 10000 : 15000;
        timeoutId = setTimeout(checkPrinterIp, nextDelay);
      }
    };

    setIpStatus('checking');
    checkPrinterIp();

    return () => {
      isMounted = false;
      if (timeoutId) clearTimeout(timeoutId);
      if (checkTimeoutId) clearTimeout(checkTimeoutId);
    };
  }, [activeTab, printConfig.kitchenPrinterIp]);

  const handlePrintTest = () => {
    const testOrder: Order = {
      id: 'test-order-123456',
      tableId: 'test-table-12',
      waiterId: 'waiter-user-id',
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: [
        {
          productId: 'prod-test-burger',
          name: 'Hamburguesa Italiana XL',
          quantity: 2,
          price: 5500,
          notes: 'Sin cebolla, papas fritas rústicas bien doradas',
          routingArea: 'kitchen',
          modifiers: [
            {
              groupName: 'Adicionales',
              optionName: 'Palta Extra',
              priceModifier: 1200
            },
            {
              groupName: 'Salsas',
              optionName: 'Mayonesa Casera',
              priceModifier: 0
            }
          ]
        },
        {
          productId: 'prod-test-fries',
          name: 'Papas Fritas Medianas',
          quantity: 1,
          price: 2500,
          notes: 'Crujientes con sal moderada',
          routingArea: 'kitchen'
        },
        {
          productId: 'prod-test-soda',
          name: 'Bebida Coca-Cola Original Canasta',
          quantity: 2,
          price: 1500,
          routingArea: 'bar'
        }
      ]
    };
    // Trigger jobs per area configured
    const areas = ['kitchen', 'bar', 'general', 'sushi', 'grill', 'caja'];
    const activeAreas = areas.filter(area => storeSettings?.printSettings?.printers?.some(p => p.areas.includes(area)) || area === 'kitchen' || area === 'bar');
    
    // Only map activeAreas that make sense for this mock order
    const jobs = Array.from(new Set([...activeAreas])).map(area => {
      let printer = storeSettings?.printSettings?.printers?.find(p => p.areas.includes(area));
      if (!printer && storeSettings?.printSettings?.printers && storeSettings.printSettings.printers.length > 0) {
        printer = storeSettings.printSettings.printers.find(p => p.areas.includes('general')) || storeSettings.printSettings.printers[0];
      }
      return { order: testOrder, tableName: 'TEST-12', area, printerName: printer?.name };
    });
    
    setTestOrdersToPrint(jobs);
  };

  const handleBasicTestPrint = async (printerName: string) => {
    try {
      if (!qz.websocket.isActive()) {
        qz.security.setCertificatePromise((resolve: (cert: string) => void) => resolve(""));
        qz.security.setSignaturePromise(() => (resolve: (sig: string) => void) => resolve(""));
        await qz.websocket.connect({ retries: 2, delay: 1 });
      }
      const isIP = /^(\d{1,3}\.){3}\d{1,3}$/.test(printerName);
      const config = qz.configs.create(isIP ? { host: printerName, port: 9100 } : printerName);
      const data = [
        '\x1B\x40',          // Init
        '\x1B\x61\x01',      // Center justify
        'PRUEBA DE IMPRESION\n',
        '=================\n',
        `FECHA: ${new Date().toLocaleString()}\n`,
        'La comunicacion con la\n',
        'impresora funciona\n',
        'correctamente.\n',
        '=================\n',
        '\n\n\n\n\n',
        '\x1D\x56\x00'       // Default cut
      ];
      await qz.print(config, data);
      setMessage(`Prueba enviada a la impresora ${printerName}`); setTimeout(() => setMessage(""), 5000);
    } catch (e: any) {
      console.warn('Error al imprimir prueba básica', e);
      setMessage('Error en impresión: ' + e.message); setTimeout(() => setMessage(""), 5000);
    }
  };

  const connectQZTray = async () => {
    setLoading(true);
    try {
      qz.security.setCertificatePromise((resolve: (cert: string) => void) => resolve(""));
      qz.security.setSignaturePromise(() => (resolve: (sig: string) => void) => resolve(""));

      if (!qz.websocket.isActive()) {
        await qz.websocket.connect({ retries: 2, delay: 1 });
      }
      const printers = await qz.printers.find();
      setQzPrinters(printers);
      
      onStatusChange('connected');
      setMessage(`¡Conectado exitosamente a QZ Tray!\nSe detectaron ${printers.length} impresoras en este equipo. Ahora puedes asignar cada impresora a un área específica (Caja, Cocina, Bar).`); setTimeout(() => setMessage(''), 5000);
    } catch (err: any) {
      console.warn('Error con QZ Tray:', err);
      setMessage('No se pudo conectar a QZ Tray. Asegúrate de que el programa QZ Tray esté descargado e iniciado en tu PC.\n\nError: ' + (err.message || 'Desconocido')); setTimeout(() => setMessage(''), 5000);
      onStatusChange('error');
    } finally {
      setLoading(false);
    }
  };

  const updatePrinterMapping = (roleKey: 'cashier' | 'kitchen' | 'bar', selectedPrinterName: string) => {
    const nextMapping: NonNullable<PrintSettings['printerMapping']> = {
      ...(printConfig.printerMapping || {}),
    };
    if (selectedPrinterName) {
      nextMapping[roleKey] = selectedPrinterName;
    } else {
      delete nextMapping[roleKey];
    }

    const nextPrinters = [...(printConfig.printers || [])];
    if (selectedPrinterName) {
      const targetAreas =
        roleKey === 'cashier'
          ? ['caja']
          : roleKey === 'bar'
            ? ['bar']
            : currentAreas.filter(a => a.id !== 'caja').map(a => a.id);

      const existingIdx = nextPrinters.findIndex(p => p.name === selectedPrinterName);
      if (existingIdx >= 0) {
        const mergedAreas = Array.from(new Set([...(nextPrinters[existingIdx].areas || []), ...targetAreas]));
        nextPrinters[existingIdx] = { ...nextPrinters[existingIdx], areas: mergedAreas };
      } else {
        nextPrinters.push({
          id: Date.now().toString(),
          name: selectedPrinterName,
          type: roleKey === 'cashier' ? 'receipt' : 'kitchen',
          areas: targetAreas,
          paperSize: printConfig.paperSize || '80mm'
        });
      }
    }

    const updated: PrintSettings = {
      ...printConfig,
      printerMapping: nextMapping,
      ...(roleKey === 'cashier' && selectedPrinterName ? { cashierPrinterName: selectedPrinterName } : {}),
      printers: nextPrinters
    };
    setPrintConfig(updated);
    onUpdateSettings({ printSettings: updated });
  };

  const simulateConnection = async (type: 'usb' | 'network' | 'bluetooth') => {
    setLoading(true);
    try {
      if (type === 'usb') {
        if ('serial' in navigator) {
          // Actual Web Serial API implementation
          try {
            const port = await (navigator as any).serial.requestPort();
            await port.open({ baudRate: 9600 });
            onStatusChange('connected');
            setMessage(`¡Conectado exitosamente al puerto serie/USB!\n\nNota: Para imprimir datos reales ESC/POS se requiere codificar la salida. El estado ahora es "Conectado".`); setTimeout(() => setMessage(""), 5000);
          } catch (e: any) {
            console.warn(e);
            if (e.name === 'NotFoundError') {
              setMessage('Cancelaste la selección del dispositivo USB/Serie.'); setTimeout(() => setMessage(""), 5000);
            } else if (e.name === 'InvalidStateError' || (e.message || '').toLowerCase().includes('already open')) {
              onStatusChange('connected');
              setMessage(`¡La impresora ya está conectada al puerto serie/USB y el puerto está abierto!\n\nNota: Se ha configurado el estado como "Conectado".`); setTimeout(() => setMessage(""), 5000);
            } else {
              setMessage('Error al acceder al puerto Serie/USB: ' + e.message); setTimeout(() => setMessage(""), 5000);
              onStatusChange('error');
            }
          }
        } else {
          setMessage('Tu navegador no soporta la API de Web Serial (requiere Chrome o Edge en escritorio). Para instalar impresoras del sistema sin diálogos deberás instalar un agente local (como QZ Tray).'); setTimeout(() => setMessage(''), 5000);
          onStatusChange('error');
        }
      } else if (type === 'network') {
        qz.security.setCertificatePromise((resolve: (cert: string) => void) => resolve(""));
        qz.security.setSignaturePromise(() => (resolve: (sig: string) => void) => resolve(""));
        if (!qz.websocket.isActive()) {
          await qz.websocket.connect({ retries: 2, delay: 1 });
        }
        onStatusChange('connected');
        setMessage('¡Conexión mediante Agente de Red (QZ) establecida!\n\nAhora puedes escribir manualmente las direcciones IP locales (ej: 192.168.1.100) en el nombre de la impresora para imprimir directamente a impresoras de red simultáneamente.'); setTimeout(() => setMessage(''), 5000);
      } else {
        // Bluetooth simulated
        await new Promise(resolve => setTimeout(resolve, 1500));
        onStatusChange('connected');
        setMessage(`Simulación: Impresora conectada exitosamente vía BOLETOOTH.`); setTimeout(() => setMessage(""), 5000);
      }
    } catch (err) {
      onStatusChange('error');
    } finally {
      setLoading(false);
    }
  };

  const persistPrintConfig = async (nextCfg: PrintSettings, successMsg: string) => {
    const previousPersisted: PrintSettings = {
      ...defaultPrintSettings,
      ...(storeSettings?.printSettings || {}),
    };
    const cleanCfg = sanitizePrintConfig(nextCfg);
    isSavingTemplateRef.current += 1;
    printConfigRef.current = cleanCfg;
    setPrintConfig(cleanCfg);
    let result: boolean | void = undefined;
    try {
      result = await onUpdateSettings({ printSettings: cleanCfg });
    } finally {
      isSavingTemplateRef.current = Math.max(0, isSavingTemplateRef.current - 1);
    }
    if (result === false) {
      printConfigRef.current = previousPersisted;
      setPrintConfig(previousPersisted);
      hasUnsavedTemplateRef.current = false;
      setHasUnsavedTemplate(false);
      const errMsg = 'Error: No se pudo guardar la plantilla de boleta. Verifica tus permisos de administrador o tu conexión.';
      setMessage(errMsg);
      appToast(errMsg, 'error');
      setTimeout(() => setMessage(''), 6000);
      return false;
    }
    hasUnsavedTemplateRef.current = false;
    setHasUnsavedTemplate(false);
    setMessage(successMsg);
    appToast(successMsg, 'success');
    setTimeout(() => setMessage(''), 5000);
    return true;
  };

  const handleSaveTemplate = () => {
    void persistPrintConfig(printConfigRef.current, 'Plantilla guardada correctamente');
  };

  const handlePrintReceiptTest = async () => {
    const cleanCfg = sanitizePrintConfig(printConfig);
    await persistPrintConfig(cleanCfg, 'Diseño guardado e imprimiendo prueba...');
    const targetPrinter =
      cleanCfg.cashierPrinterName?.trim() ||
      cleanCfg.printerMapping?.cashier?.trim() ||
      cleanCfg.printers?.find(p => p.areas?.includes('caja') && p.name?.trim())?.name?.trim() ||
      cleanCfg.printers?.find(p => p.name?.trim())?.name?.trim() ||
      '';
    const sampleItems = receiptPreviewMode === 'short' ? SAMPLE_SHORT_ITEMS : SAMPLE_LONG_ITEMS;
    const sampleTotal = sampleItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

    try {
      if (!(window as any).__qzSecurityConfigured) {
        qz.security.setCertificatePromise((resolve: (cert: string) => void) => resolve(''));
        qz.security.setSignaturePromise(() => (resolve: (sig: string) => void) => resolve(''));
        (window as any).__qzSecurityConfigured = true;
      }
      if (!qz.websocket.isActive()) {
        await qz.websocket.connect({ retries: 1, delay: 0 } as any);
      }
      let resolvedPrinter = targetPrinter;
      if (!resolvedPrinter) {
        const def = await qz.printers.getDefault();
        if (def) resolvedPrinter = String(def);
      }
      if (resolvedPrinter) {
        const isIP = /^(\d{1,3}\.){3}\d{1,3}$/.test(resolvedPrinter);
        const config = qz.configs.create(isIP ? { host: resolvedPrinter, port: 9100 } : resolvedPrinter);
        const resolvedTestCfg = resolveReceiptConfig(cleanCfg, storeSettings);
        const logoEscPosBase64 =
          resolvedTestCfg.showLogo && storeSettings.logoUrl
            ? await encodeLogoToEscPosRasterBase64(storeSettings.logoUrl, {
                paperSize: resolvedTestCfg.paperSize,
                logoSize: resolvedTestCfg.logoSize,
              })
            : null;
        const data = buildEscPosReceiptData({
          printSettings: cleanCfg,
          storeSettings: { ...storeSettings, printSettings: cleanCfg },
          title: cleanCfg.receiptHeaderText || storeSettings.legalName || 'BOLETA DE PRUEBA',
          ticketLabel: 'PRUEBA #00001',
          dateStr: new Date().toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }),
          paymentMethod: 'Efectivo',
          items: sampleItems,
          total: sampleTotal,
          logoEscPosBase64,
        });
        await qz.print(config, data);
        setMessage(`Boleta de prueba enviada a ${resolvedPrinter} con el diseño actual.`);
        setTimeout(() => setMessage(''), 5000);
        return;
      }
    } catch (err) {
      console.warn('No se pudo imprimir prueba por QZ Tray:', err);
    }

    // Fallback: abrir vista previa de boleta en el modal térmico
    setTestOrdersToPrint([{
      order: {
        id: 'test_receipt_' + Date.now(),
        tableId: 'test',
        waiterId: 'admin',
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        orderNumber: 1,
        items: sampleItems.map((it, idx) => ({
          productId: `sample_${idx}`,
          name: it.name,
          quantity: it.quantity,
          price: it.unitPrice,
          notes: it.notes,
          modifiers: it.modifiers?.map(m => ({ groupName: 'Extra', optionName: m.optionName, priceModifier: 0 })),
        })),
      },
      tableName: 'Prueba de Boleta',
      area: 'Precuenta',
      printerName: targetPrinter || undefined,
    }]);
  };

  const resolvedReceiptCfg = resolveReceiptConfig(printConfig, storeSettings);

  const previewItems = receiptPreviewMode === 'short' ? SAMPLE_SHORT_ITEMS : SAMPLE_LONG_ITEMS;
  const previewTotal = previewItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const estimatedLengthMm = estimateReceiptLengthMm(resolvedReceiptCfg, previewItems.length);
  const standardPreset = RECEIPT_PRESETS.find(p => p.id === 'standard');
  const standardCfg = resolveReceiptConfig(
    { ...printConfig, ...(standardPreset?.settings || {}), cashierPaperSize: resolvedReceiptCfg.paperSize },
    storeSettings
  );
  const baselineLengthMm = estimateReceiptLengthMm(standardCfg, previewItems.length);
  const savingsPct = baselineLengthMm > 0 ? Math.round(((baselineLengthMm - estimatedLengthMm) / baselineLengthMm) * 100) : 0;

  const markTemplateDirty = () => {
    hasUnsavedTemplateRef.current = true;
    setHasUnsavedTemplate(true);
  };

  const updateReceiptField = (patch: Partial<PrintSettings>) => {
    markTemplateDirty();
    setPrintConfig(prev => ({
      ...prev,
      ...patch,
      receiptPreset: 'custom',
    }));
  };

  const applyReceiptPreset = (preset: ReceiptPresetDefinition) => {
    const baseCfg = printConfigRef.current;
    const presetWantsLogo = Boolean(preset.settings.receiptShowLogo);
    const keepLogoVisible =
      typeof baseCfg.receiptShowLogo === 'boolean'
        ? baseCfg.receiptShowLogo
        : presetWantsLogo;

    const rawPresetBlocks = Array.isArray(preset.settings.receiptBlocks)
      ? [...preset.settings.receiptBlocks]
      : [...DEFAULT_RECEIPT_BLOCKS];
    const rawPresetHidden = Array.isArray(preset.settings.receiptHiddenBlocks)
      ? [...preset.settings.receiptHiddenBlocks]
      : [];

    let nextBlocks = rawPresetBlocks;
    let nextHidden = rawPresetHidden;
    if (keepLogoVisible) {
      if (!nextBlocks.includes('logo')) nextBlocks.unshift('logo');
      nextHidden = nextHidden.filter(b => b !== 'logo');
    } else {
      nextHidden = Array.from(new Set([...nextHidden, 'logo']));
    }

    const nextCfg: PrintSettings = {
      ...baseCfg,
      ...preset.settings,
      receiptBlocks: nextBlocks,
      receiptHiddenBlocks: nextHidden,
      receiptShowLogo: keepLogoVisible,
      ...(baseCfg.receiptLogoSize ? { receiptLogoSize: baseCfg.receiptLogoSize } : {}),
      receiptHeaderText: baseCfg.receiptHeaderText,
      receiptFooterText: baseCfg.receiptFooterText,
      cashierPaperSize: baseCfg.cashierPaperSize,
      cashierPrinterName: baseCfg.cashierPrinterName,
      paperSize: baseCfg.paperSize,
      printers: baseCfg.printers,
    };
    void persistPrintConfig(nextCfg, `Diseño "${preset.name}" guardado y activo para imprimir`);
  };

  const toggleReceiptBlockVisibility = (blockId: string) => {
    markTemplateDirty();
    setPrintConfig(prev => {
      const cfg = resolveReceiptConfig(prev, storeSettings);
      const isCurrentlyVisible = cfg.visibleBlocks.includes(blockId);
      const nextHidden = isCurrentlyVisible
        ? Array.from(new Set([...cfg.hiddenBlocks, blockId]))
        : cfg.hiddenBlocks.filter(b => b !== blockId);

      const patch: Partial<PrintSettings> = {
        receiptBlocks: cfg.orderedBlocks,
        receiptHiddenBlocks: nextHidden,
        receiptPreset: 'custom',
      };
      if (blockId === 'logo') patch.receiptShowLogo = !isCurrentlyVisible;
      if (blockId === 'tip') patch.receiptShowSuggestedTip = !isCurrentlyVisible;
      return { ...prev, ...patch };
    });
  };

  const moveReceiptBlock = (blockId: string, direction: -1 | 1) => {
    markTemplateDirty();
    setPrintConfig(prev => {
      const cfg = resolveReceiptConfig(prev, storeSettings);
      const items = [...cfg.orderedBlocks];
      const idx = items.indexOf(blockId);
      const target = idx + direction;
      if (idx === -1 || target < 0 || target >= items.length) return prev;
      const [moved] = items.splice(idx, 1);
      items.splice(target, 0, moved);
      return { ...prev, receiptBlocks: items, receiptPreset: 'custom' };
    });
  };

  const onDragEnd = (result: DropResult, type: 'kitchen' | 'receipt') => {
    if (!result.destination) return;

    if (type === 'kitchen') {
      markTemplateDirty();
      const items = Array.from(printConfig.kitchenBlocks);
      const [reorderedItem] = items.splice(result.source.index, 1);
      items.splice(result.destination.index, 0, reorderedItem);
      setPrintConfig({ ...printConfig, kitchenBlocks: items });
      return;
    }

    // For receipts, drag happens over visibleBlocks; keep hidden blocks intact
    markTemplateDirty();
    const visible = Array.from(resolvedReceiptCfg.visibleBlocks);
    const [reorderedItem] = visible.splice(result.source.index, 1);
    visible.splice(result.destination.index, 0, reorderedItem);
    const hidden = resolvedReceiptCfg.orderedBlocks.filter(b => !visible.includes(b));
    setPrintConfig({
      ...printConfig,
      receiptBlocks: [...visible, ...hidden],
      receiptPreset: 'custom',
    });
  };

  const renderKitchenPreview = () => {
    return (
      <DragDropContext onDragEnd={(res) => onDragEnd(res, 'kitchen')}>
        <Droppable droppableId="kitchen-canvas">
          {(provided) => (
            <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-4">
              {printConfig.kitchenBlocks.map((block, index) => (
                <Draggable key={block} draggableId={block} index={index}>
                  {(provided, snapshot) => (
                    <div 
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      className={cn("relative group transition-colors", snapshot.isDragging && "opacity-80 scale-105 z-50 bg-white shadow-xl outline outline-2 outline-brand-gold")}
                    >
                      <div {...provided.dragHandleProps} className="absolute -left-8 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-1 bg-black/10 rounded cursor-grab">
                        <GripVertical size={16} />
                      </div>
                      <div className="pointer-events-none break-words">
                        {block === 'header' && (
                          <h2 className={cn("leading-tight uppercase font-black text-center mb-0 break-words", currentFontCfg.textClass)}>
                            {printConfig.kitchenHeaderText}
                          </h2>
                        )}
                        {block === 'meta' && (
                          <div className={cn("text-center border-b-2 border-dashed border-black pb-2 break-words leading-tight", currentFontCfg.textClass)}>
                            <div className="border-y-2 border-black border-dashed py-1.5 my-2 font-black">
                              <div>PEDIDO: #104</div>
                              <div className="mt-0.5">MESA: 12</div>
                            </div>
                            <p className="font-black break-words">{new Date().toLocaleDateString()} {new Date().toLocaleTimeString()}</p>
                          </div>
                        )}
                        {block === 'items' && (
                          <div className={cn("w-full text-left space-y-2 break-words leading-tight", currentFontCfg.textClass)}>
                            <div className="border-b-2 border-black pb-1 font-black uppercase">PRODUCTOS</div>
                            <div className="border-b-2 border-dotted border-gray-400 pb-2">
                              <div className="flex items-baseline gap-1.5 flex-wrap font-black uppercase">
                                <span>2x</span>
                                <span className="break-words">HAMBURGUESA CLÁSICA</span>
                              </div>
                              <div className="font-black uppercase mt-1 break-words">
                                + CON QUESO CHEDDAR
                              </div>
                              <div className="font-black uppercase mt-1 border-l-4 border-black pl-2 break-words">
                                ** NOTA: SIN CEBOLLA **
                              </div>
                            </div>
                          </div>
                        )}
                        {block === 'footer' && (
                          <div className={cn("text-center pt-2 border-t-2 border-dashed border-black font-black leading-tight break-words", currentFontCfg.textClass)}>
                            {printConfig.kitchenFooterText}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>
    );
  };

  const renderReceiptPreview = () => {
    return (
      <DragDropContext onDragEnd={(res) => onDragEnd(res, 'receipt')}>
        <ReceiptTemplateView
          storeSettings={{ ...storeSettings, printSettings: printConfig }}
          config={resolvedReceiptCfg}
          billingType="boleta"
          ticketNumber={42}
          dateStr={new Date().toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' })}
          items={previewItems}
          total={previewTotal}
          paymentMethod="card"
          className="shadow border border-gray-200 rounded-sm shrink-0"
          renderBlocksContainer={(children, containerClassName) => (
            <Droppable droppableId="receipt-canvas">
              {(provided) => (
                <div {...provided.droppableProps} ref={provided.innerRef} className={containerClassName}>
                  {children}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          )}
          renderBlockWrapper={(block, index, content) => (
            <Draggable key={block} draggableId={block} index={index}>
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.draggableProps}
                  className={cn(
                    "relative group transition-all rounded",
                    snapshot.isDragging && "opacity-90 scale-[1.03] z-50 bg-white shadow-xl outline outline-2 outline-brand-gold px-1"
                  )}
                >
                  <div
                    {...provided.dragHandleProps}
                    title={`Mover ${RECEIPT_BLOCK_LABELS[block] || block}`}
                    className="absolute -left-7 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 bg-black/15 hover:bg-brand-gold text-black rounded cursor-grab transition-opacity"
                  >
                    <GripVertical size={14} />
                  </div>
                  <div className="pointer-events-none">{content}</div>
                </div>
              )}
            </Draggable>
          )}
        />
      </DragDropContext>
    );
  };


  const mainContent = (
    <>
      <div className="flex justify-between items-center mb-6">
        <h3 className="font-display font-bold text-2xl flex items-center gap-2">
          <Printer className="text-brand-gold" />
          Configuración de Impresión
        </h3>
        {!inline && (
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={20} />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mb-6 border-b border-gray-200 dark:border-white/10 pb-4 shrink-0">
          {(
            [
              { id: 'connection', label: 'Conexión Física', visible: true },
              { id: 'areas', label: 'Áreas de Trabajo', visible: isRestaurantMode },
              { id: 'kitchen', label: 'Diseño de Comanda', visible: isRestaurantMode },
              { id: 'receipt', label: 'Diseño de Boleta', visible: true },
              { id: 'cashier', label: 'Caja / Gaveta', visible: true },
              { id: 'logs', label: 'Historial (Logs)', visible: isRestaurantMode },
            ] as const
          )
            .filter(t => t.visible)
            .map(tab => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative px-4 py-2 font-bold rounded-lg transition-colors cursor-pointer",
                    isActive ? "text-on-accent" : "hover:bg-black/5 dark:hover:bg-white/5"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="printer-active-tab"
                      aria-hidden="true"
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-brand-gold shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
        </div>

        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
          {activeTab === 'connection' && (
            <div className="space-y-6">
              {/* Contenido existente de conexión */}
              <div className={cn("p-5 rounded-2xl flex items-center gap-4 border", currentStatus === 'connected' ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600" : currentStatus === 'error' ? "bg-red-500/10 border-red-500/30 text-red-600" : isDark ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")}>
                <div className="p-3 rounded-full bg-current/10">
                  {currentStatus === 'connected' ? <CheckCircle size={28} /> : currentStatus === 'error' ? <AlertCircle size={28} /> : <Printer size={28} />}
                </div>
                <div>
                  <h4 className="font-bold text-lg">Estado Actual: {currentStatus === 'connected' ? 'Conectado' : currentStatus === 'error' ? 'Error' : 'Desconectada'}</h4>
                  <p className="opacity-80 text-sm">El módulo imprimirá silenciosamente al configurar kiosk-printing.</p>
                </div>
              </div>

              {/* Cloud Print Server Card */}
              <div className={cn(
                "p-5 rounded-2xl border flex flex-col gap-4 transition-all duration-200",
                isCloudPrintServer 
                  ? "bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300 shadow-md shadow-amber-500/5" 
                  : isDark ? "bg-white/5 border-white/10 text-slate-200" : "bg-gray-50 border-gray-200 text-slate-700"
              )}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
                      <MonitorSmartphone size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-base text-gray-900 dark:text-white">Estación de Impresión Central (Nube)</h4>
                      <p className={cn("text-xs mt-1 leading-relaxed", isDark ? "text-slate-300" : "text-slate-600")}>
                        Si está activado, esta computadora recibirá automáticamente las comandas de los mozos enviadas por Internet y las imprimirá automáticamente en las áreas físicas configuradas.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isCloudPrintServer}
                    aria-label="Activar modo Estación de Impresión en la Nube"
                    onClick={() => handleCloudPrintServerChange(!isCloudPrintServer)}
                    className={cn(
                      "switch-track relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent focus:outline-none",
                      isCloudPrintServer ? "bg-amber-500 justify-end" : "bg-gray-300 dark:bg-gray-600 justify-start"
                    )}
                  >
                    <motion.span
                      layout
                      transition={{ type: "spring", stiffness: 560, damping: 30 }}
                      className="pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm ring-0"
                    />
                  </button>
                </div>
                <AnimatePresence initial={false}>
                  {isCloudPrintServer && (
                    <motion.div
                      initial={{ opacity: 0, height: 0, y: -4 }}
                      animate={{ opacity: 1, height: 'auto', y: 0 }}
                      exit={{ opacity: 0, height: 0, y: -4 }}
                      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="text-xs bg-amber-500/10 p-3 rounded-xl border border-amber-500/20 text-amber-800 dark:text-amber-300 font-medium">
                        ⚡ Modo Estación Activo: Escuchando la cola de comandas en la nube en tiempo real. Mantenga abierta esta ventana para procesar impresiones de los mozos.
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

                <div className="flex justify-between items-center">
                  <h4 className="font-bold text-lg">Impresoras Configuradas</h4>
                  <button 
                    onClick={() => {
                        const newPrinter: PrinterConfig = {
                          id: Date.now().toString(),
                          name: qzPrinters[0] || '',
                          type: 'kitchen',
                          areas: currentAreas.map(a => a.id),
                          paperSize: '80mm'
                        };
                        const updated = { ...printConfig, printers: [...printConfig.printers, newPrinter] };
                        setPrintConfig(updated);
                        onUpdateSettings({ printSettings: updated });
                    }}
                    className="px-4 py-2 bg-brand-gold text-brand-blue-dark font-bold rounded-lg text-sm hover:opacity-90"
                  >
                    + Agregar Impresora
                  </button>
                </div>
                {printConfig.printers.map((printer) => (
                    <div key={printer.id} className={cn("p-4 rounded-2xl border mb-3", isDark ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")}>
                        <div className="flex flex-wrap items-center justify-between gap-3">
<div className="flex-1 w-full max-w-xs min-w-[200px]">
    <input 
        type="text"
        list={`printers-list-${printer.id}`}
        placeholder="Nombre printer o IP local..."
        value={printer.name}
        onChange={(e) => {
            const updated = {
            ...printConfig,
            printers: printConfig.printers.map(p => p.id === printer.id ? {...p, name: e.target.value} : p)
            };
            setPrintConfig(updated);
        }}
        onBlur={() => {
            onUpdateSettings({ printSettings: printConfig });
        }}
        className={cn(
          "border rounded-lg px-3 py-2 text-sm w-full",
          isDark ? "bg-black/40 border-white/15 text-white placeholder:text-slate-400" : "bg-white border-gray-300 text-gray-900 placeholder:text-slate-500"
        )}
    />
    <datalist id={`printers-list-${printer.id}`}>
        {qzPrinters.map(p => <option key={p} value={p}>{p}</option>)}
    </datalist>
    <div className={cn("text-[10px] mt-1.5 flex flex-col gap-0.5 font-sans", isDark ? "text-slate-300" : "text-slate-600")}>
        <span>🔌 <strong>USB Local:</strong> Escribe nombre de PC (ej. <em>POS-80</em> o <em>EPSON</em>)</span>
        <span>🌐 <strong>Cable LAN/IP:</strong> Escribe la IP de la red (ej. <em>192.168.1.100</em>)</span>
    </div>
</div>
<select 
    value={printer.paperSize}
    onChange={(e) => {
        const updated = {
        ...printConfig,
        printers: printConfig.printers.map(p => p.id === printer.id ? {...p, paperSize: e.target.value as '58mm' | '80mm'} : p)
        };
        setPrintConfig(updated);
        onUpdateSettings({ printSettings: updated });
    }}
    className={cn(
      "border rounded-lg px-3 py-2 text-sm",
      isDark ? "bg-black/40 border-white/15 text-white" : "bg-white border-gray-300 text-gray-900"
    )}
>
    <option value="58mm">58mm</option>
    <option value="80mm">80mm</option>
</select>
<button 
    onClick={() => { if (printer.name) handleBasicTestPrint(printer.name); else { setMessage('Selecciona una impresora primero'); setTimeout(() => setMessage(''), 5000); } } }
    className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-sm transition-colors"
>
    <Printer size={16} /> Imprimir Prueba
</button>
<button 
    onClick={() => {
        const newPrinters = printConfig.printers.filter(p => p.id !== printer.id);
        const updated = { ...printConfig, printers: newPrinters };
        setPrintConfig(updated);
        onUpdateSettings({ printSettings: updated });
    }}
    className="text-red-700 dark:text-red-400 font-bold text-sm hover:underline"
>
    Eliminar
</button>
                        </div>
                        <div className="flex flex-wrap gap-2 text-sm pt-3">
                          <span className={cn("text-[10px] uppercase font-bold self-center mr-1", isDark ? "text-slate-300" : "text-slate-600")}>Imprimir comanda de:</span>
                          {currentAreas.map(area => (
                            <button
                              type="button"
                              key={area.id}
                              onClick={() => {
                                const newAreas = printer.areas.includes(area.id) ? printer.areas.filter(a => a !== area.id) : [...printer.areas, area.id];
                                const updated = {
                                  ...printConfig,
                                  printers: printConfig.printers.map(p => p.id === printer.id ? {...p, areas: newAreas} : p)
                                };
                                setPrintConfig(updated);
                                onUpdateSettings({ printSettings: updated });
                              }}
                              className={cn(
                                "px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-all border",
                                printer.areas.includes(area.id) 
                                  ? "bg-brand-gold text-brand-blue-dark border-brand-gold font-black shadow-sm" 
                                  : (isDark ? "bg-white/10 border-white/15 text-slate-200 hover:bg-white/20" : "bg-white border-gray-300 text-slate-800 hover:bg-gray-100")
                              )}
                            >
                              {area.name}
                            </button>
                          ))}
                        </div>
                    </div>
                ))}

                <div className={cn("mb-6 p-4 rounded-xl border", isDark ? "bg-brand-gold/10 border-brand-gold/40" : "bg-amber-50 border-amber-300")}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h5 className="font-bold text-sm flex items-center gap-2">
                        <Type size={16} className="text-brand-gold" />
                        Tamaño de Letra en Comandas Impresas
                      </h5>
                      <p className={cn("text-xs mt-0.5", isDark ? "text-slate-300" : "text-slate-600")}>
                        Nivel actual: <strong className="text-brand-gold">{currentFontScale}/6 — {currentFontCfg.label} ({currentFontCfg.escPosRatio})</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleKitchenFontScaleChange(currentFontScale - 1)}
                        disabled={currentFontScale <= 1}
                        className={cn(
                          "px-3 py-2 rounded-lg font-black text-sm flex items-center gap-1 border transition-all disabled:opacity-35",
                          isDark ? "bg-white/10 border-white/15 hover:bg-white/20 text-white" : "bg-white border-gray-300 hover:bg-gray-100 text-gray-900"
                        )}
                      >
                        <Minus size={15} /> A-
                      </button>
                      <span className="px-3 py-1.5 rounded-lg bg-brand-gold text-brand-blue-dark font-black text-sm min-w-[56px] text-center">
                        {currentFontCfg.shortLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleKitchenFontScaleChange(currentFontScale + 1)}
                        disabled={currentFontScale >= 6}
                        className="px-3 py-2 rounded-lg font-black text-sm flex items-center gap-1 bg-brand-gold text-brand-blue-dark hover:brightness-105 transition-all disabled:opacity-35"
                      >
                        <Plus size={15} /> A+
                      </button>
                      <button
                        type="button"
                        onClick={handlePrintTest}
                        className="px-3 py-2 rounded-lg font-bold text-xs bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 transition-all"
                      >
                        <Printer size={14} /> Probar
                      </button>
                    </div>
                  </div>
                </div>

                <div className={cn("mb-6 p-4 rounded-xl border flex items-center justify-between", isDark ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")}>
                  <div>
                    <h5 className="font-bold text-sm">Keep-Alive (Ping TCP/IP)</h5>
                    <p className={cn("text-xs mt-1", isDark ? "text-slate-300" : "text-slate-600")}>Mantiene las conexiones LAN abiertas para evitar desconexiones por timeout del router.</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(printConfig.networkKeepAlive)}
                    aria-label="Activar Keep-Alive Ping TCP/IP"
                    onClick={() => {
                      const updated = { ...printConfig, networkKeepAlive: !printConfig.networkKeepAlive };
                      setPrintConfig(updated);
                      onUpdateSettings({ printSettings: updated });
                    }}
                    className={cn(
                      "switch-track relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent focus:outline-none focus:ring-2 focus:ring-brand-gold",
                      printConfig.networkKeepAlive ? "bg-emerald-500 justify-end" : "bg-gray-300 dark:bg-gray-700 justify-start"
                    )}
                  >
                    <motion.span
                      layout
                      transition={{ type: "spring", stiffness: 560, damping: 30 }}
                      className="pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm"
                    />
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <button disabled={loading} onClick={connectQZTray} className={cn("p-5 rounded-xl border-2 transition-all text-left flex flex-col hover:border-brand-gold relative overflow-hidden", isDark ? "bg-brand-gold/10 border-brand-gold text-white" : "bg-brand-gold/5 border-brand-gold text-gray-900")}>
                    <div className="absolute right-0 top-0 bottom-0 w-1 bg-brand-gold"></div>
                    <div className="flex items-center gap-2 font-bold mb-2"><MonitorSmartphone size={20} className="text-brand-gold"/> Agente QZ Tray</div>
                    <span className={cn("text-xs", isDark ? "text-slate-300" : "text-slate-600")}>Conecta con impresoras locales instaladas en Windows/Mac (Recomendado).</span>
                  </button>
                  <button disabled={loading} onClick={() => simulateConnection('usb')} className={cn("p-5 rounded-xl border-2 transition-all text-left flex flex-col hover:border-brand-gold", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
                    <div className="flex items-center gap-2 font-bold mb-2"><Usb size={20} className="text-brand-gold"/> Serial USB API</div>
                    <span className={cn("text-xs", isDark ? "text-slate-300" : "text-slate-600")}>Requiere Chrome o Edge. Solicita permiso automático.</span>
                  </button>
                  <button disabled={loading} onClick={() => simulateConnection('network')} className={cn("p-5 rounded-xl border-2 transition-all text-left flex flex-col hover:border-brand-gold", isDark ? "bg-white/5 border-white/10" : "bg-white border-gray-200")}>
                    <div className="flex items-center gap-2 font-bold mb-2"><Wifi size={20} className="text-brand-gold"/> Impresora LAN/WiFi</div>
                    <span className={cn("text-xs", isDark ? "text-slate-300" : "text-slate-600")}>Peticiones de red directas TCP/IP a la IP local.</span>
                  </button>
                </div>

                {/* Dirección IP de impresora de cocina */}
                <div className={cn("mt-6 p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4", isDark ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")}>
                  <div className="flex-1">
                    <h5 className="font-bold text-base flex items-center gap-2 font-sans">
                      <Wifi size={18} className="text-brand-gold" />
                      IP Estática de la Impresora de Cocina
                    </h5>
                    <p className={cn("text-xs mt-1", isDark ? "text-slate-300" : "text-slate-600")}>
                      Establezca la dirección IP local de su ticketera de cocina de forma estática para un enrutado directo en su red LAN.
                    </p>
                  </div>
                  <div className="w-full sm:w-80 flex flex-col gap-1.5">
                    <div className="relative flex items-center">
                      <input 
                        type="text"
                        placeholder="Ej: 192.168.1.100"
                        value={printConfig.kitchenPrinterIp || ''}
                        onChange={e => {
                          setPrintConfig(prev => ({ ...prev, kitchenPrinterIp: e.target.value }));
                        }}
                        onBlur={() => {
                          onUpdateSettings({ printSettings: printConfig });
                        }}
                        className={cn(
                          "ip-address-input rounded-xl pl-4 pr-24 py-2.5 text-sm w-full focus:outline-none focus:ring-2 focus:ring-brand-gold transition-all border font-mono",
                          isDark ? "bg-black/40 border-white/10 text-white" : "bg-white border-gray-300 text-gray-900"
                        )}
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-none select-none">
                        {ipStatus === 'idle' && (
                          <span className={cn("text-[11px] font-semibold", isDark ? "text-slate-400" : "text-slate-500")}>Sin asignar</span>
                        )}
                        {ipStatus === 'checking' && (
                          <>
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                            <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold uppercase tracking-wider">Probando</span>
                          </>
                        )}
                        {ipStatus === 'online' && (
                          <>
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-md shadow-emerald-500/50" aria-hidden="true" />
                            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold uppercase tracking-wider">En línea</span>
                          </>
                        )}
                        {ipStatus === 'offline' && (
                          <>
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                            <span className="text-[11px] text-rose-700 dark:text-rose-400 font-bold uppercase tracking-wider">Desconectado</span>
                          </>
                        )}
                      </div>
                    </div>
                    {ipStatus === 'offline' && (
                      <p className="text-[10px] text-rose-700 dark:text-rose-400 font-medium px-1">Dispositivo no responde en red local. Verifique cables / Wi-Fi.</p>
                    )}
                    {ipStatus === 'online' && (
                      <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium px-1">¡Éxito! Impresora detectada en la red local.</p>
                    )}
                  </div>
                </div>

                {/* Guía Específica para POS-8360 (USB/LAN) */}
                <div className={cn("mt-6 p-5 rounded-2xl border transition-all", isDark ? "bg-white/5 border-white/10" : "bg-brand-gold/5 border-brand-gold/30")}>
                  <div className="flex justify-between items-center mb-3">
                    <h5 className="font-bold text-lg flex items-center gap-2 text-brand-gold">
                      🔌 Guía de Conexión POS-8360 (Su Impresora en Foto)
                    </h5>
                    <button 
                      type="button"
                      onClick={() => setShowPosGuide(!showPosGuide)}
                      className="text-xs font-bold underline cursor-pointer px-2.5 py-1 rounded bg-black/10 hover:bg-black/20"
                    >
                      {showPosGuide ? 'Ocultar Guía' : 'Mostrar Guía'}
                    </button>
                  </div>

                  {showPosGuide && (
                    <div className="space-y-4 text-sm leading-relaxed mt-2 text-gray-700 dark:text-gray-300">
                      <p>
                        Su impresora <strong>Thermal Receipt Printer POS-8360</strong> cuenta con interfaz híbrida de <strong>USB y LAN (Ethernet)</strong>. De acuerdo a su fotografía, la tiene conectada con el cable de red blanco (LAN). Aquí tiene el paso a paso exacto para vincularla a la cocina:
                      </p>

                      <div className="grid md:grid-cols-2 gap-4 mt-3">
                        {/* Opción Ethernet */}
                        <div className={cn("p-4 rounded-xl border", isDark ? "bg-black/40 border-white/10" : "bg-white border-gray-200")}>
                          <span className="inline-block px-2 py-0.5 text-xs font-bold bg-brand-gold/20 text-brand-gold rounded mb-2 font-sans">OPCIÓN RECOMENDADA (LAN/RED)</span>
                          <h6 className="font-bold mb-2 flex items-center gap-1 font-sans"><Wifi size={16} /> Conexión por Red (Actual / Cable Blanco)</h6>
                          <ol className="list-decimal pl-4 space-y-1.5 text-xs">
                            <li><strong>Cable de Red:</strong> Asegúrese de que el extremo del cable blanco vaya conectado directamente a su <strong>Router de Internet</strong> o Switch de Red local.</li>
                            <li><strong>Obtener la IP de la Impresora:</strong> Apague la impresora. Mantenga presionado el botón <strong>FEED</strong> (Alimentar papel) en el frontal. Con el botón presionado, encienda la impresora, espere 3 segundos y suelte el botón FEED. Se imprimirá un ticket largo <i>(Self-Test / Autodiagnóstico)</i>. Busque donde dice <strong>IP Address</strong> (ej: <code>192.168.1.100</code>).</li>
                            <li><strong>Instalar en Windows/Mac:</strong> En su computadora de caja/POS, vaya a Configuración de Impresoras/Dispositivos, agregue una impresora manual seleccionando "Puerto TCP/IP" e introduzca la IP obtenida. Use el controlador POS-8360 o un driver genérico de 80mm.</li>
                            <li><strong>Vincular en SI360:</strong> Descargue e inicie el programa <strong>QZ Tray</strong> en su equipo Windows o Mac. En esta pantalla, haga clic en el botón superior <strong>"Agente QZ Tray"</strong>. El sistema listará automáticamente todas sus impresoras locales. Seleccione su impresora de cocina en el menú desplegable <strong>"Cocina"</strong> para imprimir comandas automáticamente sin ventanas emergentes.</li>
                          </ol>
                        </div>

                        {/* Opción USB */}
                        <div className={cn("p-4 rounded-xl border", isDark ? "bg-black/40 border-white/10" : "bg-white border-gray-200")}>
                          <span className="inline-block px-2 py-0.5 text-xs font-bold bg-blue-500/20 text-blue-500 dark:text-blue-400 rounded mb-2 font-sans font-sans">OPCIÓN ALTERNATIVA (USB)</span>
                          <h6 className="font-bold mb-2 flex items-center gap-1 font-sans"><Usb size={16} /> Conexión Física Directa (USB)</h6>
                          <ol className="list-decimal pl-4 space-y-1.5 text-xs">
                            <li><strong>Cable USB de Impresora:</strong> Consiga un cable USB de impresora estándar (tipo A a B) y conéctelo desde el puerto USB libre de la POS-8360 directamente a cualquier puerto USB libre de su computadora o terminal POS.</li>
                            <li><strong>Permiso desde el Navegador:</strong> Con la impresora encendida, haga clic arriba en el botón <strong>"Serial USB API"</strong> en esta sección "Conexión Física".</li>
                            <li><strong>Selección de Dispositivo:</strong> Su navegador web (Chrome o Edge recomendado) abrirá un cuadro de diálogo del sistema preguntando para permitir el acceso a su dispositivo Serie USB. Selecciónelo y dele clic en "Conectar".</li>
                            <li><strong>Formato Comanda:</strong> Recuerde ir a la pestaña <strong>"Diseño de Comanda"</strong> de este módulo y verificar que esté configurado el ancho en <strong>80mm</strong> (el tamaño nativo y correcto de su POS-8360) para optimizar el corte de papel de su cortador automático (<i>Cutter: Yes</i>).</li>
                          </ol>
                        </div>
                      </div>

                      {/* Sección de Compatibilidad Windows 7 */}
                      <div className={cn("mt-4 p-4 rounded-xl border border-dashed", isDark ? "bg-amber-500/5 border-amber-500/20 text-amber-200" : "bg-amber-500/5 border-amber-500/30 text-amber-900")}>
                        <h6 className="font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 text-amber-500 dark:text-amber-400 mb-2 font-sans">
                          💻 Solución Especial para Windows 7 (¡Muy Importante!)
                        </h6>
                        <p className="text-xs leading-relaxed">
                          La versión más nueva de <strong>QZ Tray (2.2 o superior)</strong> requiere tecnologías de Java modernas que <strong>no se inician ni abren en Windows 7</strong> por defecto. Si tiene Windows 7, tiene <u>tres opciones 100% probadas</u> para imprimir sin problemas:
                        </p>
                        <ul className="list-disc pl-4 mt-2 space-y-1.5 text-xs">
                          <li>
                            <strong>Método A (¡El más fácil, sin QZ Tray!): Impresión Silenciosa de Chrome ("Kiosk Printing"):</strong>
                            <ol className="list-decimal pl-4 mt-1 space-y-1">
                              <li>Instale en Windows 7 el driver oficial de la impresora (generalmente llamado "POS-80" o "POS-8360 80mm driver").</li>
                              <li>Establézcala como la <strong>Impresora Predeterminada</strong> de Windows.</li>
                              <li>Cierre todas las ventanas de Google Chrome.</li>
                              <li>Haga clic derecho en el ícono de acceso directo de Google Chrome, vaya a <em>Propiedades</em>, y en el campo <strong>Destino</strong> añada al final del texto un espacio seguido de: <code>--kiosk-printing</code> (ej: <code>..."chrome.exe" --kiosk-printing</code>).</li>
                              <li>Abra Chrome con ese ícono. ¡Ahora al presionar "Imprimir Ticket" o recibir comanda, el navegador imprimirá <strong>automáticamente y en silencio</strong> sin mostrar ventanas de impresión ni requerir QZ Tray!</li>
                            </ol>
                          </li>
                          <li>
                            <strong>Método B: Instalar QZ Tray Antiguo compatible con Windows 7:</strong>
                            <p className="mt-1">
                              Descargue e instale una versión previa como <strong>QZ Tray v2.1.2</strong> o <strong>QZ Tray v2.0</strong>, e instale <strong>Java Runtime Environment 8 (JRE 8) de 32 o 64 bits</strong>. Esta combinación heredada sí funciona perfectamente en Windows 7.
                            </p>
                          </li>
                          <li>
                            <strong>Método C: Usar Web Serial API (Físico USB):</strong>
                            <p className="mt-1">
                              Conecte la POS-8360 por cable USB. En Google Chrome para Windows 7 (versión 89 a 109, que es la última para Win 7) haga clic arriba en el botón <strong>"Serial USB API"</strong>. El navegador se comunicará directo con el puerto USB y podrá mandar sus tickets por puerto de comandos directo.
                            </p>
                          </li>
                        </ul>
                      </div>
                    </div>
                  )}
                </div>

                {qzPrinters.length > 0 && (
                  <div className={cn("mt-6 p-5 rounded-xl border-2 border-brand-gold/50", isDark ? "bg-black/30" : "bg-white")}>
                    <h5 className="font-bold mb-4 flex items-center gap-2">🖨️ Asignación de Impresoras Locales</h5>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className={cn("block text-xs font-bold uppercase tracking-widest mb-2", isDark ? "text-slate-300" : "text-slate-600")}>🏷️ CAJA (Boletas)</label>
                        <select 
                          value={printConfig.printerMapping?.cashier || ''} 
                          onChange={e => updatePrinterMapping('cashier', e.target.value)}
                          className={cn("w-full p-2.5 rounded-lg border text-sm", isDark ? "bg-gray-800 border-white/10 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                        >
                          <option value="">-- No Imprimir --</option>
                          {qzPrinters.map(p => (
                            <option key={`caja-${p}`} value={p}>{p}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={cn("block text-xs font-bold uppercase tracking-widest mb-2", isDark ? "text-slate-300" : "text-slate-600")}>🍳 COCINA</label>
                        <select 
                          value={printConfig.printerMapping?.kitchen || ''} 
                          onChange={e => updatePrinterMapping('kitchen', e.target.value)}
                          className={cn("w-full p-2.5 rounded-lg border text-sm", isDark ? "bg-gray-800 border-white/10 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                        >
                          <option value="">-- No Imprimir --</option>
                          {qzPrinters.map(p => (
                            <option key={`cocina-${p}`} value={p}>{p}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={cn("block text-xs font-bold uppercase tracking-widest mb-2", isDark ? "text-slate-300" : "text-slate-600")}>🍻 BAR</label>
                        <select 
                          value={printConfig.printerMapping?.bar || ''} 
                          onChange={e => updatePrinterMapping('bar', e.target.value)}
                          className={cn("w-full p-2.5 rounded-lg border text-sm", isDark ? "bg-gray-800 border-white/10 text-white" : "bg-gray-50 border-gray-300 text-gray-900")}
                        >
                          <option value="">-- No Imprimir --</option>
                          {qzPrinters.map(p => (
                            <option key={`bar-${p}`} value={p}>{p}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <p className="text-xs text-emerald-700 dark:text-emerald-400 font-bold mt-4 flex items-center gap-1.5"><CheckCircle size={14}/> Conectado con múltiples destinos</p>
                  </div>
                )}

                <div className={cn("mt-6 p-5 rounded-xl border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4", isDark ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")}>
                  <div className="flex-1">
                    <h5 className="font-bold text-base flex items-center gap-1.5"><Printer size={18} className="text-brand-gold"/> Realizar Prueba de Impresión</h5>
                    <p className="text-xs opacity-75 mt-1">Imprime una comanda de cocina de demostración a tu ticketera térmica para validar la conexión y márgenes de papel.</p>
                  </div>
                  <button 
                    onClick={handlePrintTest} 
                    className="shrink-0 flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg hover:scale-[1.02] active:scale-95 transition-all text-sm cursor-pointer"
                  >
                    <Printer size={16} /> Imprimir Comanda de Prueba
                  </button>
                </div>
            </div>
          )}

          {activeTab === 'areas' && (
            <div className="space-y-6">
              <div className={cn("p-6 rounded-2xl border", isDark ? "bg-white/5 border-white/10" : "bg-gray-50 border-gray-200")}>
                <div className="flex items-center gap-3 mb-3 pb-3 border-b border-gray-200 dark:border-white/10">
                  <div className="p-2 bg-brand-gold/10 text-brand-gold rounded-lg">
                    <SettingsIcon size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-lg">Gestión de Áreas de Trabajo / Comandera</h4>
                    <p className="text-xs opacity-80">
                      Crea, edita o elimina las áreas de preparación o envío de comandas de tu restaurante para mantener tu carta limpia y organizada.
                    </p>
                  </div>
                </div>
                
                {/* Form to Create Area */}
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const formData = new FormData(form);
                    const name = formData.get('areaName') as string;
                    if (name && name.trim()) {
                      const id = 'area_' + Date.now();
                      const updatedAreas = [...currentAreas, { id, name: name.trim() }];
                      // Auto-asociar la nueva área a la impresora principal/general si existe para que nunca quede huérfana
                      let updatedPrintSettings = printConfig;
                      if (printConfig.printers && printConfig.printers.length > 0) {
                        const nextPrinters = printConfig.printers.map((p, idx) => {
                          if (printConfig.printers.length === 1 || p.areas?.includes('general') || p.areas?.includes('kitchen') || idx === 0) {
                            return { ...p, areas: Array.from(new Set([...(p.areas || []), id])) };
                          }
                          return p;
                        });
                        updatedPrintSettings = { ...printConfig, printers: nextPrinters };
                        setPrintConfig(updatedPrintSettings);
                      }
                      onUpdateSettings({ kitchenAreas: updatedAreas, printSettings: updatedPrintSettings });
                      form.reset();
                    }
                  }}
                  className="flex flex-col sm:flex-row gap-3 max-w-lg mb-6"
                >
                  <input 
                    name="areaName"
                    type="text"
                    required
                    placeholder="Ej. Cafetería, Barra de Tragos, Cocina Fría..."
                    className={cn("flex-1 px-4 py-2.5 rounded-xl border focus:outline-none focus:border-brand-gold text-sm", isDark ? "bg-black/30 border-white/10 text-white" : "bg-white border-gray-200 text-gray-900")}
                  />
                  <button 
                    type="submit"
                    className="px-5 py-2.5 bg-brand-gold text-brand-blue-dark font-bold rounded-xl hover:scale-[1.02] active:scale-95 transition-all text-sm shrink-0"
                  >
                    + Agregar Área
                  </button>
                </form>

                {/* List of current areas */}
                <div className="space-y-2.5 max-w-3xl">
                  <span className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400 block mb-2">Áreas de Trabajo Activas</span>
                  {currentAreas.map((area) => (
                    <div 
                      key={area.id}
                      className={cn("flex items-center justify-between p-4 rounded-xl border transition-all", isDark ? "bg-white/5 border-white/5 hover:border-white/15" : "bg-white border-gray-100 hover:border-gray-200 shadow-sm")}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-brand-gold shrink-0" aria-hidden="true" />
                        <div>
                          <p className="font-bold text-sm tracking-wide">{area.name}</p>
                          <p className="text-[11px] opacity-70 font-mono mt-0.5">ID: {area.id}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {/* Inline edit */}
                        <button
                          type="button"
                          onClick={async () => {
                            const newName = await appPrompt({
                              title: 'Renombrar área de cocina',
                              message: `Editar nombre de área para "${area.name}":`,
                              defaultValue: area.name,
                              confirmLabel: 'Guardar',
                              required: true,
                            });
                            if (newName && newName.trim() && newName.trim() !== area.name) {
                              const updated = currentAreas.map(a => a.id === area.id ? { ...a, name: newName.trim() } : a);
                              onUpdateSettings({ kitchenAreas: updated });
                            }
                          }}
                          className={cn("px-3 py-1.5 text-xs font-bold border rounded-lg transition-all", isDark ? "border-white/15 text-white hover:bg-white/10" : "border-gray-300 text-gray-700 hover:bg-gray-50")}
                        >
                          Renombrar
                        </button>
                        
                        <button 
                          type="button"
                          onClick={async () => {
                            const confirmed = await appConfirm({
                              title: 'Eliminar área',
                              message: `¿Estás seguro de que deseas eliminar el área "${area.name}"? Los productos de esta área usarán "General" como predeterminado.`,
                              confirmLabel: 'Eliminar',
                              variant: 'warning',
                            });
                            if (confirmed) {
                              const updated = currentAreas.filter(a => a.id !== area.id);
                              onUpdateSettings({ kitchenAreas: updated });
                            }
                          }}
                          className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                          title="Eliminar Área"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Verificador de Enrutamiento por Área y Anti-Duplicados */}
              <div className={cn("p-6 rounded-2xl border space-y-4", isDark ? "bg-emerald-950/20 border-emerald-500/30" : "bg-emerald-50/70 border-emerald-200")}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-base flex items-center gap-2">
                      <CheckCircle size={18} className="text-emerald-500" />
                      Verificador de Áreas y Protección Anti-Duplicados
                    </h4>
                    <p className={cn("text-xs mt-0.5", isDark ? "text-slate-300" : "text-slate-600")}>
                      Cada envío genera exactamente <strong>1 comanda por área asignada</strong>, con bloqueo transaccional en la nube y filtro anti-doble clic.
                    </p>
                  </div>
                  {activePrintTabsCount > 1 && (
                    <span className="px-3 py-1 rounded-xl text-xs font-bold bg-amber-500 text-brand-blue-dark">
                      {activePrintTabsCount} pestañas activas (bloqueo mutuo activo)
                    </span>
                  )}
                </div>

                <div className={cn("rounded-xl border overflow-hidden", isDark ? "border-white/10 bg-black/25" : "border-slate-200 bg-white")}>
                  <div className="divide-y divide-gray-200 dark:divide-white/10">
                    {areaRoutingAudit.areaRows.map(row => (
                      <div key={row.area.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold">{row.area.name}</span>
                          <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-mono", isDark ? "bg-white/10 text-slate-300" : "bg-slate-100 text-slate-600")}>
                            {row.productCount} prod.
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold">
                            → {row.effectivePrinter || 'Sin impresora asignada'}
                          </span>
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                              !row.effectivePrinter
                                ? "bg-rose-500/20 text-rose-400"
                                : row.usesFallback
                                  ? "bg-amber-500/20 text-amber-400"
                                  : "bg-emerald-500/20 text-emerald-500"
                            )}
                          >
                            {!row.effectivePrinter ? 'Falta impresora' : row.usesFallback ? 'Por respaldo' : '1:1 Verificado'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {areaRoutingAudit.dualAreaProducts.length > 0 && (
                  <div className={cn("p-3.5 rounded-xl border text-xs space-y-1.5", isDark ? "bg-amber-950/40 border-amber-500/40 text-amber-100" : "bg-amber-50 border-amber-300 text-amber-950")}>
                    <p className="font-bold flex items-center gap-1.5">
                      <AlertCircle size={15} className="text-amber-500 shrink-0" />
                      Productos configurados para salir en 2 áreas al mismo tiempo ({areaRoutingAudit.dualAreaProducts.length}):
                    </p>
                    <p className="opacity-85">
                      Si alguno de estos productos solo debe imprimirse en una sección, edítalo en Inventario y deja su <strong>Área Secundaria</strong> en "Ninguna":
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {areaRoutingAudit.dualAreaProducts.slice(0, 12).map(prod => {
                        const a1 = currentAreas.find(a => a.id === prod.routingArea)?.name || prod.routingArea;
                        const a2 = currentAreas.find(a => a.id === prod.routingArea2)?.name || prod.routingArea2;
                        return (
                          <span key={prod.id} className={cn("px-2 py-1 rounded-lg font-semibold border", isDark ? "bg-black/30 border-amber-400/30" : "bg-white border-amber-300")}>
                            {prod.name} ({a1} + {a2})
                          </span>
                        );
                      })}
                      {areaRoutingAudit.dualAreaProducts.length > 12 && (
                        <span className="px-2 py-1 font-bold">+{areaRoutingAudit.dualAreaProducts.length - 12} más</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'kitchen' && (
            <div className="grid md:grid-cols-[1fr_350px] gap-8">
              <div className="space-y-5">
                <div>
                   <label className={cn("block text-xs font-bold uppercase tracking-widest mb-2", isDark ? "text-slate-300" : "text-slate-600")}>Tamaño de Papel</label>
                   <div className="flex gap-4">
                     <label className="flex items-center gap-2"><input type="radio" checked={printConfig.paperSize === '58mm'} onChange={() => setPrintConfig({...printConfig, paperSize: '58mm'})} className="accent-brand-gold"/> 58mm</label>
                     <label className="flex items-center gap-2"><input type="radio" checked={printConfig.paperSize === '80mm'} onChange={() => setPrintConfig({...printConfig, paperSize: '80mm'})} className="accent-brand-gold"/> 80mm</label>
                   </div>
                </div>

                <div className="p-3.5 rounded-xl border border-dashed border-brand-gold/60 bg-brand-gold/5 text-xs font-semibold text-brand-blue-dark dark:text-brand-gold flex items-start gap-2.5">
                  <Info size={16} className="shrink-0 mt-0.5 text-brand-gold" />
                  <span>Puedes reordenar la comanda arrastrando los elementos directamente sobre el papel térmico en la Vista Previa de la derecha.</span>
                </div>

                <div>
                  <label className={cn("block text-xs font-bold mb-2", isDark ? "text-slate-300" : "text-slate-600")}>Encabezado</label>
                  <input type="text" value={printConfig.kitchenHeaderText} onChange={e => setPrintConfig({...printConfig, kitchenHeaderText: e.target.value})} className={cn("w-full px-4 py-2.5 rounded-lg border focus:outline-none focus:border-brand-gold", isDark ? "bg-black/20 border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")} />
                </div>
                <div className={cn("p-4 rounded-2xl border space-y-4", isDark ? "bg-white/5 border-brand-gold/40" : "bg-amber-50/70 border-amber-300")}>
                  <div className="flex items-center justify-between gap-2">
                    <label className={cn("text-xs font-black uppercase tracking-wider flex items-center gap-2", isDark ? "text-brand-gold" : "text-brand-blue-dark")}>
                      <Type size={16} /> Control de Tamaño de Letra (Alta Visibilidad)
                    </label>
                    <span className="px-2.5 py-1 rounded-lg bg-brand-gold text-brand-blue-dark text-xs font-black">
                      Nivel {currentFontScale}/6 · {currentFontCfg.shortLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleKitchenFontScaleChange(currentFontScale - 1)}
                      disabled={currentFontScale <= 1}
                      className={cn(
                        "w-11 h-11 rounded-xl font-black flex items-center justify-center border transition-all disabled:opacity-35 shrink-0",
                        isDark ? "bg-white/10 border-white/15 hover:bg-white/20 text-white" : "bg-white border-gray-300 hover:bg-gray-100 text-gray-900"
                      )}
                      title="Reducir tamaño de letra"
                    >
                      <Minus size={18} />
                    </button>

                    <div className="flex-1 flex flex-col gap-1">
                      <input
                        type="range"
                        min={1}
                        max={6}
                        step={1}
                        value={currentFontScale}
                        onChange={(e) => handleKitchenFontScaleChange(Number(e.target.value))}
                        className="w-full accent-brand-gold cursor-pointer h-2.5"
                      />
                      <div className="flex justify-between text-[10px] font-bold opacity-70 px-0.5">
                        <span>1x1</span>
                        <span>1x2</span>
                        <span>2x2</span>
                        <span>2x3</span>
                        <span>3x3</span>
                        <span>4x4 Máx</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleKitchenFontScaleChange(currentFontScale + 1)}
                      disabled={currentFontScale >= 6}
                      className="w-11 h-11 rounded-xl font-black flex items-center justify-center bg-brand-gold text-brand-blue-dark hover:brightness-105 transition-all disabled:opacity-35 shrink-0 shadow-md"
                      title="Agrandar tamaño de letra"
                    >
                      <Plus size={18} />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {KITCHEN_FONT_LEVEL_LIST.map((lvl) => (
                      <button
                        key={lvl.level}
                        type="button"
                        onClick={() => handleKitchenFontScaleChange(lvl.level)}
                        className={cn(
                          "py-2 px-1 rounded-lg text-xs font-black border transition-all flex flex-col items-center",
                          currentFontScale === lvl.level
                            ? "bg-brand-gold text-brand-blue-dark border-brand-gold shadow-md scale-[1.03]"
                            : isDark
                              ? "bg-black/25 border-white/15 text-slate-200 hover:bg-white/10"
                              : "bg-white border-gray-300 text-gray-800 hover:bg-gray-100"
                        )}
                      >
                        <span>{lvl.shortLabel}</span>
                        <span className="text-[11px] font-semibold opacity-80">Nv.{lvl.level}</span>
                      </button>
                    ))}
                  </div>

                  <div className={cn("text-xs font-semibold leading-snug", isDark ? "text-slate-200" : "text-slate-700")}>
                    <strong>{currentFontCfg.label} ({currentFontCfg.escPosRatio}):</strong> {currentFontCfg.description} Se guarda automáticamente.
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button onClick={handleSaveTemplate} className="w-full flex items-center justify-center gap-2 py-3 bg-brand-gold text-brand-blue-dark font-bold rounded-xl shadow-xl hover:scale-[1.02] active:scale-95 transition-all"><Save size={18} /> Guardar Comanda</button>
                  <button onClick={handlePrintTest} className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-xl hover:scale-[1.02] active:scale-95 transition-all"><Printer size={18} /> Imprimir Comanda de Prueba</button>
                </div>
              </div>

              <div className="flex flex-col items-center overflow-x-auto w-full pb-4">
                <p className={cn("text-xs font-bold uppercase mb-4 self-start", isDark ? "text-slate-300" : "text-slate-600")}>Vista Previa - Comanda</p>
                <div className={cn("bg-white shadow border border-gray-200 text-black font-mono px-4 py-6 font-bold shrink-0 mx-auto", printConfig.paperSize === '80mm' ? "w-[300px] sm:text-sm text-xs" : "w-[220px] text-xs")}>
                  {renderKitchenPreview()}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'receipt' && (
            <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
              <div className="space-y-5">
                {/* 0. Logo del local para boletas y futuras facturas */}
                <div className="space-y-2.5">
                  <StoreLogoUploader
                    isDark={isDark}
                    compact
                    logoUrl={storeSettings.logoUrl}
                    businessName={printConfig.receiptHeaderText || storeSettings.legalName}
                    showOnReceipt={resolvedReceiptCfg.showLogo}
                    onToggleShowOnReceipt={(visible) => {
                      const nextPrint = buildReceiptLogoVisibilityPatch(printConfigRef.current, visible, DEFAULT_RECEIPT_BLOCKS) as PrintSettings;
                      void persistPrintConfig(
                        nextPrint,
                        visible ? 'Logo activado en todas las estructuras de boleta' : 'Logo oculto en las boletas'
                      );
                    }}
                    onSaveLogo={(dataUrl, updatedAt) => {
                      const nextPrint = buildReceiptLogoVisibilityPatch(printConfigRef.current, true, DEFAULT_RECEIPT_BLOCKS) as PrintSettings;
                      printConfigRef.current = nextPrint;
                      setPrintConfig(nextPrint);
                      onUpdateSettings({
                        logoUrl: dataUrl,
                        logoUpdatedAt: updatedAt,
                        printSettings: sanitizePrintConfig(nextPrint),
                      });
                    }}
                    onRemoveLogo={() => {
                      const nextPrint = buildReceiptLogoVisibilityPatch(printConfigRef.current, false, DEFAULT_RECEIPT_BLOCKS) as PrintSettings;
                      printConfigRef.current = nextPrint;
                      setPrintConfig(nextPrint);
                      onUpdateSettings({
                        logoUrl: '',
                        logoUpdatedAt: '',
                        printSettings: sanitizePrintConfig(nextPrint),
                      });
                    }}
                  />
                  {resolvedReceiptCfg.showLogo && (
                    <div className={cn("flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl border", isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200")}>
                      <span className={cn("text-xs font-bold", isDark ? "text-slate-300" : "text-slate-600")}>
                        Tamaño del logo en boleta
                      </span>
                      <div className="flex items-center gap-1.5">
                        {([
                          { id: 'sm', label: 'Pequeño' },
                          { id: 'md', label: 'Mediano' },
                          { id: 'lg', label: 'Grande' },
                        ] as Array<{ id: ReceiptLogoSize; label: string }>).map(opt => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              const nextPrint: PrintSettings = { ...printConfigRef.current, receiptLogoSize: opt.id };
                              void persistPrintConfig(nextPrint, `Tamaño de logo "${opt.label}" guardado`);
                            }}
                            className={cn(
                              "px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer",
                              resolvedReceiptCfg.logoSize === opt.id
                                ? "bg-brand-gold text-brand-blue-dark border-brand-gold"
                                : isDark ? "bg-black/20 border-white/10 text-slate-200 hover:bg-white/5" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* 1. Plantillas rápidas */}
                <section className={cn("p-4 rounded-2xl border", isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200")}>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h6 className="font-bold text-sm flex items-center gap-2">
                      <LayoutTemplate size={16} className="text-brand-gold" />
                      Plantillas de Estructura
                    </h6>
                    {printConfig.receiptPreset === 'custom' && (
                      <span className={cn("text-[11px] font-bold px-2 py-0.5 rounded-full", isDark ? "bg-white/10 text-slate-300" : "bg-slate-200 text-slate-700")}>
                        Personalizada
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2">
                    {RECEIPT_PRESETS.map(preset => {
                      const active = printConfig.receiptPreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyReceiptPreset(preset)}
                          className={cn(
                            "text-left p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-1",
                            active
                              ? "border-brand-gold bg-brand-gold/15 ring-1 ring-brand-gold/60"
                              : isDark
                                ? "border-white/10 bg-black/20 hover:border-white/25"
                                : "border-slate-200 bg-white hover:border-slate-300"
                          )}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span className="font-bold text-xs leading-tight">{preset.name}</span>
                          </div>
                          <span className={cn("text-[10px] leading-snug line-clamp-2", isDark ? "text-slate-300" : "text-slate-600")}>
                            {preset.shortDesc}
                          </span>
                          <span className={cn(
                            "mt-auto pt-1 text-[10px] font-bold tabular-nums",
                            preset.savingsBadge.includes('menos')
                              ? isDark ? "text-emerald-400" : "text-emerald-700"
                              : isDark ? "text-slate-400" : "text-slate-500"
                          )}>
                            {preset.savingsBadge}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* 2. Papel y distribución */}
                <section className={cn("p-4 rounded-2xl border space-y-4", isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200")}>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className={cn("block text-xs font-bold mb-1.5", isDark ? "text-slate-300" : "text-slate-600")}>Ancho de Papel</label>
                      <div className="grid grid-cols-2 gap-2">
                        {(['58mm', '80mm'] as const).map(size => {
                          const active = resolvedReceiptCfg.paperSize === size;
                          return (
                            <button
                              key={size}
                              type="button"
                              onClick={() => updateReceiptField({ cashierPaperSize: size })}
                              className={cn(
                                "py-2 px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer",
                                active
                                  ? "bg-brand-gold text-brand-blue-dark border-brand-gold"
                                  : isDark ? "bg-black/20 border-white/10 text-slate-200 hover:bg-white/5" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                              )}
                            >
                              {size} {size === '58mm' ? '(Angosto)' : '(Estándar)'}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className={cn("block text-xs font-bold mb-1.5", isDark ? "text-slate-300" : "text-slate-600")}>Tamaño de Letra</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {([
                          { id: 'xs', label: 'Pequeña' },
                          { id: 'sm', label: 'Normal' },
                          { id: 'base', label: 'Grande' },
                        ] as Array<{ id: ReceiptFontSize; label: string }>).map(opt => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateReceiptField({ receiptFontSize: opt.id })}
                            className={cn(
                              "py-2 px-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer",
                              resolvedReceiptCfg.fontSize === opt.id
                                ? "bg-brand-gold text-brand-blue-dark border-brand-gold"
                                : isDark ? "bg-black/20 border-white/10 text-slate-200 hover:bg-white/5" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className={cn("block text-xs font-bold mb-1.5", isDark ? "text-slate-300" : "text-slate-600")}>Densidad Vertical (Espaciado)</label>
                      <div className="grid grid-cols-4 gap-1.5">
                        {([
                          { id: 'ultra', label: 'Ultra' },
                          { id: 'compact', label: 'Compacta' },
                          { id: 'normal', label: 'Normal' },
                          { id: 'spacious', label: 'Amplia' },
                        ] as Array<{ id: ReceiptDensity; label: string }>).map(opt => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateReceiptField({ receiptDensity: opt.id })}
                            className={cn(
                              "py-2 px-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer truncate",
                              resolvedReceiptCfg.density === opt.id
                                ? "bg-brand-gold text-brand-blue-dark border-brand-gold"
                                : isDark ? "bg-black/20 border-white/10 text-slate-200 hover:bg-white/5" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className={cn("block text-xs font-bold mb-1.5", isDark ? "text-slate-300" : "text-slate-600")}>Formato de Productos</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {([
                          { id: 'single_line', label: '1 línea' },
                          { id: 'two_line', label: '2 líneas' },
                          { id: 'detailed', label: 'Detallado' },
                        ] as Array<{ id: ReceiptItemLayout; label: string }>).map(opt => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateReceiptField({ receiptItemLayout: opt.id })}
                            className={cn(
                              "py-2 px-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer",
                              resolvedReceiptCfg.itemLayout === opt.id
                                ? "bg-brand-gold text-brand-blue-dark border-brand-gold"
                                : isDark ? "bg-black/20 border-white/10 text-slate-200 hover:bg-white/5" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className={cn("block text-xs font-bold mb-1.5", isDark ? "text-slate-300" : "text-slate-600")}>Estilo de Encabezado</label>
                      <div className="grid grid-cols-2 gap-2">
                        {([
                          { id: 'centered', label: 'Centrado' },
                          { id: 'compact_inline', label: 'Inline compacto' },
                        ] as Array<{ id: ReceiptHeaderLayout; label: string }>).map(opt => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateReceiptField({ receiptHeaderLayout: opt.id })}
                            className={cn(
                              "py-2 px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer",
                              resolvedReceiptCfg.headerLayout === opt.id
                                ? "bg-brand-gold text-brand-blue-dark border-brand-gold"
                                : isDark ? "bg-black/20 border-white/10 text-slate-200 hover:bg-white/5" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                            )}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className={cn("flex items-center justify-between text-xs font-bold mb-1.5", isDark ? "text-slate-300" : "text-slate-600")}>
                        <span className="flex items-center gap-1.5"><Scissors size={13} /> Avance antes de corte</span>
                        <span className="font-mono tabular-nums text-brand-gold">{resolvedReceiptCfg.feedLines} lín.</span>
                      </label>
                      <div className="flex items-center gap-3 pt-1">
                        <input
                          type="range"
                          min={0}
                          max={6}
                          step={1}
                          value={resolvedReceiptCfg.feedLines}
                          onChange={e => updateReceiptField({ receiptFeedLines: Number(e.target.value) })}
                          className="flex-1 accent-brand-gold cursor-pointer"
                        />
                        <span className={cn("text-[11px] tabular-nums shrink-0", isDark ? "text-slate-400" : "text-slate-500")}>
                          {resolvedReceiptCfg.feedLines <= 1 ? 'Ahorro' : resolvedReceiptCfg.feedLines <= 3 ? 'Normal' : 'Holgado'}
                        </span>
                      </div>
                    </div>
                  </div>
                </section>

                {/* 3. Bloques (orden y visibilidad) */}
                <section className={cn("p-4 rounded-2xl border", isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200")}>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h6 className="font-bold text-sm">Bloques de la Boleta</h6>
                    <span className={cn("text-[11px]", isDark ? "text-slate-400" : "text-slate-500")}>
                      Oculta bloques o reordena aquí / arrastrando en la vista previa
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {resolvedReceiptCfg.orderedBlocks.map((blockId, idx) => {
                      const visible = resolvedReceiptCfg.visibleBlocks.includes(blockId);
                      return (
                        <div
                          key={blockId}
                          className={cn(
                            "flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-colors",
                            visible
                              ? isDark ? "bg-black/25 border-white/15 text-white" : "bg-white border-slate-200 text-slate-900"
                              : isDark ? "bg-black/10 border-white/5 text-slate-500 line-through" : "bg-slate-100 border-slate-200 text-slate-400 line-through"
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => toggleReceiptBlockVisibility(blockId)}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            {visible ? (
                              <Eye size={14} className="text-emerald-500 shrink-0" />
                            ) : (
                              <EyeOff size={14} className="opacity-60 shrink-0" />
                            )}
                            <span className="truncate">{RECEIPT_BLOCK_LABELS[blockId] || blockId}</span>
                          </button>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => moveReceiptBlock(blockId, -1)}
                              disabled={idx === 0}
                              aria-label="Subir bloque"
                              className={cn("p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-25 cursor-pointer")}
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveReceiptBlock(blockId, 1)}
                              disabled={idx === resolvedReceiptCfg.orderedBlocks.length - 1}
                              aria-label="Bajar bloque"
                              className={cn("p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-25 cursor-pointer")}
                            >
                              <ArrowDown size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* 4. Opciones de detalle */}
                <section className={cn("p-4 rounded-2xl border", isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200")}>
                  <h6 className="font-bold text-sm mb-3">Contenido y Ahorro de Líneas</h6>
                  <div className="grid sm:grid-cols-2 gap-x-4 gap-y-2.5">
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input type="checkbox" checked={resolvedReceiptCfg.showTaxDetails} onChange={e => updateReceiptField({ receiptShowTaxDetails: e.target.checked })} className="accent-brand-gold w-4 h-4" />
                      Mostrar desglose IVA
                    </label>
                    <label className={cn("flex items-center gap-2 text-xs font-bold cursor-pointer", !resolvedReceiptCfg.showTaxDetails && "opacity-45")}>
                      <input type="checkbox" disabled={!resolvedReceiptCfg.showTaxDetails} checked={resolvedReceiptCfg.showTaxInline} onChange={e => updateReceiptField({ receiptShowTaxInline: e.target.checked })} className="accent-brand-gold w-4 h-4" />
                      Neto e IVA en 1 línea
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={resolvedReceiptCfg.showSuggestedTip}
                        onChange={e => {
                          const checked = e.target.checked;
                          const nextHidden = checked
                            ? resolvedReceiptCfg.hiddenBlocks.filter(b => b !== 'tip')
                            : Array.from(new Set([...resolvedReceiptCfg.hiddenBlocks, 'tip']));
                          updateReceiptField({ receiptShowSuggestedTip: checked, receiptHiddenBlocks: nextHidden });
                        }}
                        className="accent-brand-gold w-4 h-4"
                      />
                      Mostrar propina sugerida (10%)
                    </label>
                    <label className={cn("flex items-center gap-2 text-xs font-bold cursor-pointer", !resolvedReceiptCfg.showSuggestedTip && "opacity-45")}>
                      <input type="checkbox" disabled={!resolvedReceiptCfg.showSuggestedTip} checked={resolvedReceiptCfg.showTipInline} onChange={e => updateReceiptField({ receiptShowTipInline: e.target.checked })} className="accent-brand-gold w-4 h-4" />
                      Propina en 1 línea
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input type="checkbox" checked={resolvedReceiptCfg.showLegalDetails} onChange={e => updateReceiptField({ receiptShowLegalDetails: e.target.checked })} className="accent-brand-gold w-4 h-4" />
                      Datos legales (Giro / Dirección / RUT)
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input type="checkbox" checked={resolvedReceiptCfg.showPaymentMethod} onChange={e => updateReceiptField({ receiptShowPaymentMethod: e.target.checked })} className="accent-brand-gold w-4 h-4" />
                      Mostrar método de pago
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input type="checkbox" checked={resolvedReceiptCfg.showItemModifiers} onChange={e => updateReceiptField({ receiptShowItemModifiers: e.target.checked })} className="accent-brand-gold w-4 h-4" />
                      Mostrar modificadores / agregados
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                      <input type="checkbox" checked={resolvedReceiptCfg.showItemNotes} onChange={e => updateReceiptField({ receiptShowItemNotes: e.target.checked })} className="accent-brand-gold w-4 h-4" />
                      Mostrar notas de producto
                    </label>
                  </div>
                </section>

                {/* 5. Textos y márgenes */}
                <section className={cn("p-4 rounded-2xl border space-y-4", isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200")}>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className={cn("block text-xs font-bold mb-1.5", isDark ? "text-slate-300" : "text-slate-600")}>Saludo / Nombre de Encabezado</label>
                      <input
                        type="text"
                        value={printConfig.receiptHeaderText}
                        onChange={e => { markTemplateDirty(); setPrintConfig({ ...printConfig, receiptHeaderText: e.target.value }); }}
                        className={cn("w-full px-3 py-2 rounded-lg border text-sm", isDark ? "bg-black/20 border-white/15 text-white" : "bg-white border-gray-300 text-gray-900")}
                      />
                    </div>
                    <div>
                      <label className={cn("block text-xs font-bold mb-1.5", isDark ? "text-slate-300" : "text-slate-600")}>Despedida / Pie de Página</label>
                      <input
                        type="text"
                        value={printConfig.receiptFooterText}
                        onChange={e => { markTemplateDirty(); setPrintConfig({ ...printConfig, receiptFooterText: e.target.value }); }}
                        className={cn("w-full px-3 py-2 rounded-lg border text-sm", isDark ? "bg-black/20 border-white/15 text-white" : "bg-white border-gray-300 text-gray-900")}
                      />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-200 dark:border-white/10">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div>
                        <h6 className="font-bold text-xs">Márgenes de Impresión Web (px)</h6>
                        <p className={cn("text-[11px]", isDark ? "text-slate-400" : "text-slate-500")}>Reduce los márgenes si tu impresora deja mucho borde blanco.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateReceiptField({ receiptMarginTop: 0, receiptMarginBottom: 0, receiptMarginLeft: 0, receiptMarginRight: 0 })}
                        className={cn("inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer shrink-0", isDark ? "border-white/15 hover:bg-white/10 text-slate-200" : "border-slate-300 hover:bg-slate-200 text-slate-700")}
                      >
                        <RotateCcw size={12} /> Poner en 0 px
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className={cn("block text-[11px] font-bold mb-1", isDark ? "text-slate-300" : "text-slate-600")}>Superior</label>
                        <input type="number" min={0} max={40} value={resolvedReceiptCfg.marginTop} onChange={e => updateReceiptField({ receiptMarginTop: Math.max(0, Number(e.target.value)) })} className={cn("w-full px-3 py-1.5 rounded-lg border text-sm tabular-nums", isDark ? "bg-black/20 border-white/15 text-white" : "bg-white border-gray-300 text-gray-900")} />
                      </div>
                      <div>
                        <label className={cn("block text-[11px] font-bold mb-1", isDark ? "text-slate-300" : "text-slate-600")}>Inferior</label>
                        <input type="number" min={0} max={40} value={resolvedReceiptCfg.marginBottom} onChange={e => updateReceiptField({ receiptMarginBottom: Math.max(0, Number(e.target.value)) })} className={cn("w-full px-3 py-1.5 rounded-lg border text-sm tabular-nums", isDark ? "bg-black/20 border-white/15 text-white" : "bg-white border-gray-300 text-gray-900")} />
                      </div>
                      <div>
                        <label className={cn("block text-[11px] font-bold mb-1", isDark ? "text-slate-300" : "text-slate-600")}>Izquierdo</label>
                        <input type="number" min={0} max={40} value={resolvedReceiptCfg.marginLeft} onChange={e => updateReceiptField({ receiptMarginLeft: Math.max(0, Number(e.target.value)) })} className={cn("w-full px-3 py-1.5 rounded-lg border text-sm tabular-nums", isDark ? "bg-black/20 border-white/15 text-white" : "bg-white border-gray-300 text-gray-900")} />
                      </div>
                      <div>
                        <label className={cn("block text-[11px] font-bold mb-1", isDark ? "text-slate-300" : "text-slate-600")}>Derecho</label>
                        <input type="number" min={0} max={40} value={resolvedReceiptCfg.marginRight} onChange={e => updateReceiptField({ receiptMarginRight: Math.max(0, Number(e.target.value)) })} className={cn("w-full px-3 py-1.5 rounded-lg border text-sm tabular-nums", isDark ? "bg-black/20 border-white/15 text-white" : "bg-white border-gray-300 text-gray-900")} />
                      </div>
                    </div>
                  </div>
                </section>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleSaveTemplate}
                    className="w-full flex items-center justify-center gap-2 py-3.5 bg-brand-gold text-brand-blue-dark font-bold rounded-xl shadow-lg hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <Save size={18} />
                    {hasUnsavedTemplate ? 'Guardar Cambios de Boleta' : 'Guardar Estructura de Boleta'}
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintReceiptTest}
                    className="w-full flex items-center justify-center gap-2 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <Printer size={18} /> Imprimir Boleta de Prueba
                  </button>
                </div>
              </div>

              {/* Sticky Live Preview */}
              <div className={cn("lg:sticky lg:top-4 rounded-2xl border p-4 flex flex-col items-center gap-3", isDark ? "bg-slate-950/50 border-white/10" : "bg-slate-100 border-slate-200")}>
                <div className="w-full flex items-center justify-between gap-2">
                  <p className={cn("text-xs font-bold uppercase tracking-wide", isDark ? "text-slate-300" : "text-slate-600")}>Vista Previa</p>
                  <div className={cn("inline-flex rounded-lg p-0.5 border text-[11px] font-bold", isDark ? "bg-black/30 border-white/10" : "bg-white border-slate-200")}>
                    <button
                      type="button"
                      onClick={() => setReceiptPreviewMode('short')}
                      className={cn("px-2.5 py-1 rounded-md cursor-pointer transition-colors", receiptPreviewMode === 'short' ? "bg-brand-gold text-brand-blue-dark" : isDark ? "text-slate-300" : "text-slate-600")}
                    >
                      Corta (2)
                    </button>
                    <button
                      type="button"
                      onClick={() => setReceiptPreviewMode('long')}
                      className={cn("px-2.5 py-1 rounded-md cursor-pointer transition-colors", receiptPreviewMode === 'long' ? "bg-brand-gold text-brand-blue-dark" : isDark ? "text-slate-300" : "text-slate-600")}
                    >
                      Larga (6)
                    </button>
                  </div>
                </div>

                {/* Paper Length Estimate Bar */}
                <div className={cn("w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-mono tabular-nums", isDark ? "bg-white/[0.04] border-white/10 text-slate-200" : "bg-white border-slate-200 text-slate-800")}>
                  <span>{resolvedReceiptCfg.paperSize} · ~{estimatedLengthMm} mm</span>
                  <span className={cn(
                    "font-sans font-bold text-[11px] px-2 py-0.5 rounded-full",
                    savingsPct > 0
                      ? isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-100 text-emerald-800"
                      : savingsPct < 0
                        ? isDark ? "bg-amber-500/20 text-amber-300" : "bg-amber-100 text-amber-800"
                        : isDark ? "bg-white/10 text-slate-300" : "bg-slate-100 text-slate-600"
                  )}>
                    {savingsPct > 0 ? `-${savingsPct}% papel` : savingsPct < 0 ? `+${Math.abs(savingsPct)}% papel` : 'Base Clásica'}
                  </span>
                </div>

                <div className="w-full overflow-x-auto py-2 px-6 flex justify-center">
                  {renderReceiptPreview()}
                </div>

                <p className={cn("text-[11px] text-center leading-tight", isDark ? "text-slate-400" : "text-slate-500")}>
                  Pasa el cursor sobre cualquier bloque para arrastrarlo y cambiar su orden. Se aplica igual a vista web e impresora térmica.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'cashier' && (
            <div className="space-y-6">
              <div className="p-3.5 rounded-xl border border-dashed border-brand-gold/60 bg-brand-gold/5 text-xs font-semibold text-brand-blue-dark dark:text-brand-gold flex items-start gap-2.5">
                <Info size={16} className="shrink-0 mt-0.5 text-brand-gold" />
                <span>Esta sección controla el hardware específico del área de Caja (gaveta de dinero y tickets de venta).</span>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className={cn("block text-xs font-bold uppercase mb-2", isDark ? "text-slate-300" : "text-slate-600")}>Nombre de la Impresora de Caja (QZ Tray)</label>
                    <input 
                      type="text" 
                      placeholder="Ej: EPSON TM-T20III Receipt" 
                      value={printConfig.cashierPrinterName || ''} 
                      onChange={e => {
                        const updated = { ...printConfig, cashierPrinterName: e.target.value };
                        setPrintConfig(updated);
                        onUpdateSettings({ printSettings: updated });
                      }} 
                      className={cn("w-full px-4 py-2.5 rounded-lg border", isDark ? "bg-black/20 border-white/15 text-white" : "bg-gray-50 border-gray-300 text-gray-900")} 
                    />
                    <p className="text-xs text-brand-gold mt-1 font-medium">Debe coincidir exactamente con el nombre de la impresora en tu sistema operativo, o puede ser una IP.</p>
                  </div>

                  <div>
                     <label className={cn("block text-xs font-bold uppercase tracking-widest mb-2 mt-4", isDark ? "text-slate-300" : "text-slate-600")}>Ancho de Papel (Boleta)</label>
                     <div className="flex gap-4">
                       <label className="flex items-center gap-2">
                         <input type="radio" checked={printConfig.cashierPaperSize === '58mm' || (!printConfig.cashierPaperSize && printConfig.paperSize === '58mm')} onChange={() => {
                           const updated = { ...printConfig, cashierPaperSize: '58mm' as const };
                           setPrintConfig(updated);
                           onUpdateSettings({ printSettings: updated });
                         }} className="accent-brand-gold"/> 58mm
                       </label>
                       <label className="flex items-center gap-2">
                         <input type="radio" checked={printConfig.cashierPaperSize === '80mm' || (!printConfig.cashierPaperSize && printConfig.paperSize === '80mm')} onChange={() => {
                           const updated = { ...printConfig, cashierPaperSize: '80mm' as const };
                           setPrintConfig(updated);
                           onUpdateSettings({ printSettings: updated });
                         }} className="accent-brand-gold"/> 80mm
                       </label>
                     </div>
                  </div>

                  <div className="pt-4 border-t border-gray-200 dark:border-white/10">
                    <label className="flex items-center gap-3 font-bold">
                      <input 
                        type="checkbox" 
                        checked={printConfig.cashierOpenDrawer || false} 
                        onChange={e => {
                          const updated = { ...printConfig, cashierOpenDrawer: e.target.checked };
                          setPrintConfig(updated);
                          onUpdateSettings({ printSettings: updated });
                        }} 
                        className="accent-brand-gold w-5 h-5 rounded"
                      /> 
                      Abrir Cajón de Dinero Automáticamente
                    </label>
                    <p className={cn("text-xs mt-2 ml-8 leading-relaxed", isDark ? "text-slate-300" : "text-slate-600")}>
                      Si está activado, enviará una señal a la impresora para abrir el cajón de efectivo automáticamente al finalizar un pago o cobrar una venta.
                    </p>
                  </div>

                </div>
              </div>
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-lg flex items-center gap-2">Historial de Impresión</h4>
                <button 
                  onClick={() => {
                    localStorage.removeItem('printerLogs');
                    setPrintLogs([]);
                  }}
                  className="px-3 py-1.5 text-xs font-bold bg-black/10 hover:bg-black/20 dark:bg-white/10 dark:hover:bg-white/20 rounded-lg transition-colors"
                >
                  Limpiar Historial
                </button>
              </div>
              <div className={cn("rounded-2xl border overflow-hidden", isDark ? "border-white/10" : "border-gray-200")}>
                {printLogs.length === 0 ? (
                  <div className={cn("p-8 text-center italic text-sm", isDark ? "text-slate-300" : "text-slate-600")}>
                    Aún no hay registros de impresión local.
                  </div>
                ) : (
                  <div className="divide-y divide-gray-200 dark:divide-white/10">
                    {printLogs.map((log, index) => (
                      <div key={index} className={cn("p-4 flex flex-col sm:flex-row gap-3 sm:items-center justify-between", isDark ? "bg-white/5" : "bg-gray-50")}>
                        <div className="flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={cn(
                              "px-2 py-0.5 rounded text-[10px] uppercase font-bold text-white",
                              log.blockedDuplicate
                                ? "bg-sky-600"
                                : log.success
                                  ? "bg-emerald-600"
                                  : "bg-rose-600"
                            )}>
                              {log.blockedDuplicate ? 'DUPLICADO BLOQUEADO' : log.success ? 'ÉXITO' : 'ERROR'}
                            </span>
                            <span className="font-bold text-sm">{log.area}</span>
                            {log.orderNumber && (
                              <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-mono font-bold", isDark ? "bg-white/10 text-brand-gold" : "bg-amber-100 text-amber-950")}>
                                Pedido #{log.orderNumber}
                              </span>
                            )}
                            {log.tableName && (
                              <span className={cn("text-xs font-semibold", isDark ? "text-slate-200" : "text-slate-700")}>
                                · {log.tableName}
                              </span>
                            )}
                            {typeof log.itemCount === 'number' && (
                              <span className={cn("text-xs", isDark ? "text-slate-300" : "text-slate-600")}>
                                ({log.itemCount} {log.itemCount === 1 ? 'ítem' : 'ítems'})
                              </span>
                            )}
                            <span className={cn("text-xs", isDark ? "text-slate-300" : "text-slate-600")}>· {new Date(log.timestamp).toLocaleTimeString()}</span>
                          </div>
                          <div className="text-xs flex flex-wrap items-center gap-3">
                            <span>
                              <span className={isDark ? "text-slate-300" : "text-slate-600"}>Impresora:</span> <span className="font-mono">{log.printerName}</span>
                            </span>
                            {log.dispatchId && (
                              <span className={cn("font-mono text-[10px] opacity-75", isDark ? "text-slate-400" : "text-slate-500")}>
                                ID: {log.dispatchId}
                              </span>
                            )}
                          </div>
                          {log.errorMsg && (
                            <div className={cn(
                              "mt-2 text-xs p-2 rounded border font-mono",
                              log.blockedDuplicate
                                ? "text-sky-700 dark:text-sky-300 bg-sky-500/10 border-sky-500/20"
                                : "text-rose-700 dark:text-rose-300 bg-rose-500/10 border-rose-500/20"
                            )}>
                              {log.errorMsg}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          </motion.div>
        </div>
      </>
    );

  if (inline) {
    return (
      <>
        <div id="printer-settings-container" className={cn(
          "w-full max-w-4xl rounded-3xl p-6 md:p-8 shadow-xl border flex flex-col",
          isDark ? "glass-card border-white/10 text-white" : "bg-white border-gray-200 text-gray-900"
        )}>
          {message && (
            <div className={cn(
              "mb-4 p-3 rounded-xl text-center font-bold",
              message.startsWith('Error')
                ? "bg-red-500/15 border border-red-500/40 text-red-700 dark:text-red-300"
                : "bg-brand-gold text-brand-blue-dark"
            )}>
              {message}
            </div>
          )}
          {mainContent}
        </div>
        {testOrdersToPrint.length > 0 && (
          <KitchenTicketModal
            key={`test-inline-${testOrdersToPrint[0].order.id || 'test'}-${testOrdersToPrint[0].area || 'default'}`}
            order={testOrdersToPrint[0].order}
            tableName={testOrdersToPrint[0].tableName}
            isDark={isDark}
            autoPrint={currentStatus === 'connected'}
            onClose={() => setTestOrdersToPrint(prev => prev.slice(1))}
            storeSettings={{ ...storeSettings, printSettings: printConfig }}
            onUpdateFontScale={handleKitchenFontScaleChange}
            area={testOrdersToPrint[0].area}
            printerName={testOrdersToPrint[0].printerName}
          />
        )}
      </>
    );
  }

  return (
    <>
      <div id="printer-settings-container" className="fixed inset-0 z-[80] flex items-center justify-center p-6">
        <div aria-hidden="true" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
        
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Configuración de impresoras y boletas"
          className={cn(
            "relative w-full max-w-4xl rounded-3xl p-6 md:p-8 shadow-2xl z-10 flex flex-col max-h-[90vh]",
            isDark ? "bg-[#0f172a] text-white border border-white/10" : "bg-white text-gray-900"
          )}
        >
          {message && (
            <div className={cn(
              "mb-4 p-3 rounded-xl text-center font-bold",
              message.startsWith('Error')
                ? "bg-red-500/15 border border-red-500/40 text-red-700 dark:text-red-300"
                : "bg-brand-gold text-brand-blue-dark"
            )}>
              {message}
            </div>
          )}
          {mainContent}
        </div>
      </div>
      {testOrdersToPrint.length > 0 && (
        <KitchenTicketModal
          key={`test-modal-${testOrdersToPrint[0].order.id || 'test'}-${testOrdersToPrint[0].area || 'default'}`}
          order={testOrdersToPrint[0].order}
          tableName={testOrdersToPrint[0].tableName}
          isDark={isDark}
          autoPrint={currentStatus === 'connected'}
          onClose={() => setTestOrdersToPrint(prev => prev.slice(1))}
          storeSettings={{ ...storeSettings, printSettings: printConfig }}
          onUpdateFontScale={handleKitchenFontScaleChange}
          area={testOrdersToPrint[0].area}
          printerName={testOrdersToPrint[0].printerName}
        />
      )}
    </>
  );
}