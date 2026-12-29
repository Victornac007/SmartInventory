import React, { useEffect, useState, useRef } from 'react';
import { Order, StoreSettings, PrintSettings, OrderItem } from '../types';
import { Printer, X, LayoutTemplate, AlignJustify, Minus, Plus, Type } from 'lucide-react';
import { cn } from '../lib/utils';
import * as qz from 'qz-tray';
import {
  KitchenFontScale,
  resolveKitchenFontScale,
  getKitchenFontConfig,
  clampKitchenFontScale,
} from '../lib/kitchenFontScale';
import { useModalAccessibility } from '../hooks/useModalAccessibility';
import { buildEscPosReceiptData, resolveReceiptConfig, EscPosPrintChunk } from '../lib/receiptLayout';
import { encodeLogoToEscPosRasterBase64 } from '../lib/storeLogo';
import { ReceiptTemplateView } from './ReceiptTemplateView';

export interface KitchenTicketSection {
  area: string;
  printerName?: string;
  items: OrderItem[];
}

interface KitchenTicketModalProps {
  order: Order;
  tableName: string;
  isDark: boolean;
  onClose: () => void;
  autoPrint?: boolean;
  storeSettings: StoreSettings;
  onUpdateFontScale?: (scale: KitchenFontScale) => void;
  area?: string;
  printerName?: string;
  items?: OrderItem[];
  sections?: KitchenTicketSection[];
}

const DEFAULT_KITCHEN_BLOCKS = ['header', 'meta', 'items', 'footer'];
const DEFAULT_RECEIPT_BLOCKS = ['logo', 'header', 'meta', 'items', 'totals', 'tip', 'footer'];

export function KitchenTicketModal({ order, tableName, isDark, onClose, autoPrint = false, storeSettings, onUpdateFontScale, area, printerName, items, sections }: KitchenTicketModalProps) {
  useModalAccessibility(true, onClose);
  const [printFormat, setPrintFormat] = useState<'detailed' | 'compact'>('detailed');
  const [fontScale, setFontScale] = useState<KitchenFontScale>(() => resolveKitchenFontScale(storeSettings.printSettings));
  const [isPrinting, setIsPrinting] = useState(false);
  const hasPrintedRef = useRef(false);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    setFontScale(resolveKitchenFontScale(storeSettings.printSettings));
  }, [storeSettings.printSettings?.kitchenFontScale, storeSettings.printSettings?.kitchenFontSize]);

  const handleFontScaleChange = (next: number) => {
    const clamped = clampKitchenFontScale(next);
    setFontScale(clamped);
    onUpdateFontScale?.(clamped);
  };

  const fontCfg = getKitchenFontConfig(fontScale);

  const getAreaLabel = (id?: string) => {
    if (!id) return 'COCINA';
    if (id === 'Precuenta') return 'PRECUENTA';
    const customAreaObj = storeSettings?.kitchenAreas?.find(ka => ka.id === id || ka.name.toLowerCase() === id.toLowerCase());
    if (customAreaObj) return customAreaObj.name.toUpperCase();

    const areaLabels: Record<string, string> = {
      kitchen: 'COCINA',
      bar: 'BAR/BEBIDAS',
      grill: 'PARRILLA / PLANCHA',
      plancha: 'PLANCHA',
      sushi: 'SUSHI',
      caja: 'CAJA',
      general: 'COCINA GENERAL'
    };
    return areaLabels[id] || id.toUpperCase();
  };

  const withTimeout = <T,>(promise: Promise<T>, ms: number, label: string): Promise<T> => {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Tiempo de espera agotado (${label})`)), ms);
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
  };

  const resolveQzPrinterNameForArea = async (targetArea?: string, preferredPrinter?: string): Promise<string> => {
    const cleanInput = (preferredPrinter || printerName || '').trim();
    if (
      cleanInput &&
      cleanInput !== 'Navegador' &&
      cleanInput !== 'browser-fallback' &&
      cleanInput !== 'Caja' &&
      cleanInput !== 'Caja fallback'
    ) {
      return cleanInput;
    }

    const configuredPrinters = (storeSettings?.printSettings?.printers || []).filter(
      p => p.name && p.name.trim() !== ''
    );

    if (targetArea === 'Precuenta') {
      const cashierCandidate =
        storeSettings?.printSettings?.cashierPrinterName?.trim() ||
        storeSettings?.printSettings?.printerMapping?.cashier?.trim() ||
        configuredPrinters.find(p => p.areas?.includes('caja'))?.name?.trim() ||
        configuredPrinters[0]?.name?.trim() ||
        storeSettings?.printSettings?.kitchenPrinterIp?.trim() ||
        '';
      if (cashierCandidate) return cashierCandidate;
    } else {
      const kitchenCandidate =
        configuredPrinters.find(p => targetArea && p.areas?.includes(targetArea))?.name?.trim() ||
        configuredPrinters.find(p => p.areas?.includes('general') || p.areas?.includes('kitchen'))?.name?.trim() ||
        configuredPrinters[0]?.name?.trim() ||
        storeSettings?.printSettings?.printerMapping?.kitchen?.trim() ||
        storeSettings?.printSettings?.kitchenPrinterIp?.trim() ||
        storeSettings?.printSettings?.cashierPrinterName?.trim() ||
        '';
      if (kitchenCandidate) return kitchenCandidate;
    }

    if (qz.websocket.isActive()) {
      try {
        const def = await withTimeout(qz.printers.getDefault(), 3000, 'getDefault');
        if (def) return String(def);
      } catch {
        try {
          const all = await withTimeout(qz.printers.find(), 3000, 'findPrinters');
          if (Array.isArray(all) && all.length > 0) return String(all[0]);
        } catch {}
      }
    }

    return '';
  };

  const buildTicketEscPos = async (secArea: string | undefined, secItems: OrderItem[]): Promise<EscPosPrintChunk[]> => {
    const secDisplayArea = getAreaLabel(secArea);
    const customHeader = storeSettings.printSettings?.kitchenHeaderText?.trim();
    const isPrecuenta = secArea === 'Precuenta';
    const orderNumStr = order.orderNumber ? `#${order.orderNumber}` : `#${String(order.id).slice(-4).toUpperCase()}`;
    const modeLabel = order.serviceMode === 'delivery' ? 'DELIVERY' : order.serviceMode === 'pickup' ? 'PARA RETIRAR' : '';

    if (isPrecuenta) {
      const mappedItems = secItems.map(item => {
        const modsPrice = item.modifiers?.reduce((s, m) => s + (m.priceModifier || 0), 0) || 0;
        return {
          quantity: item.quantity,
          name: item.name,
          unitPrice: (item.price || 0) + modsPrice,
          modifiers: item.modifiers,
          notes: item.notes,
        };
      });
      const total = mappedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      const resolvedLogoCfg = resolveReceiptConfig(storeSettings.printSettings, storeSettings);
      const logoEscPosBase64 =
        resolvedLogoCfg.showLogo && storeSettings.logoUrl
          ? await encodeLogoToEscPosRasterBase64(storeSettings.logoUrl, {
              paperSize: resolvedLogoCfg.paperSize,
              logoSize: resolvedLogoCfg.logoSize,
            })
          : null;
      return buildEscPosReceiptData({
        printSettings: storeSettings.printSettings,
        storeSettings,
        title: storeSettings.printSettings?.receiptHeaderText || storeSettings.legalName || 'PRECUENTA',
        ticketLabel: `PEDIDO ${orderNumStr}`,
        dateStr: new Date(order.updatedAt).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }),
        tableName: tableName || undefined,
        serviceModeLabel: modeLabel || undefined,
        scheduledTime: order.scheduledTime,
        deliveryAddress: order.deliveryAddress,
        contactPhone: order.contactPhone,
        items: mappedItems,
        total,
        logoEscPosBase64,
      });
    }

    const headerTitle =
      (!customHeader || customHeader.toUpperCase() === 'COMANDA COCINA')
        ? `COMANDA ${secDisplayArea}`
        : `${customHeader} - ${secDisplayArea}`;

    const activeScale = fontScale;
    const activeCfg = getKitchenFontConfig(activeScale);
    const uniformSize = isPrecuenta ? '\x1D\x21\x00' : activeCfg.escPosSize;
    const sizeNormal = '\x1D\x21\x00';
    const fontA = '\x1B\x4D\x00'; // Fuente A (12x24 puntos)
    const boldOn = '\x1B\x45\x01';
    const boldOff = '\x1B\x45\x00';

    const data: string[] = [
      '\x1B\x40', // Init
      fontA,
      '\x1B\x61\x01', // Center
      boldOn,
      uniformSize,
      headerTitle.toUpperCase() + '\n',
      ...(secArea && !isPrecuenta ? [`SECCION: ${secDisplayArea.toUpperCase()}\n`] : []),
      sizeNormal,
      '================================\n',
      uniformSize,
      `PEDIDO: ${orderNumStr}\n`,
      `MESA: ${String(tableName).toUpperCase()}\n`,
      ...(modeLabel ? [`${modeLabel}\n`] : []),
      ...(order.scheduledTime ? [`ENTREGA: ${order.scheduledTime}\n`] : []),
      ...(order.deliveryAddress ? [`DIR: ${order.deliveryAddress}\n`] : []),
      ...(order.contactPhone ? [`TEL: ${order.contactPhone}\n`] : []),
      `${new Date(order.updatedAt).toLocaleString()}\n`,
      sizeNormal,
      '================================\n\n',
      '\x1B\x61\x00', // Left aligned
    ];

    secItems.forEach(item => {
      data.push(
        boldOn,
        uniformSize,
        `${item.quantity}x ${String(item.name || '').toUpperCase()}\n`
      );
      if (item.modifiers && item.modifiers.length > 0) {
        item.modifiers.forEach(m => data.push(`  + ${String(m.optionName || '').toUpperCase()}\n`));
      }
      if (item.notes) {
        data.push(`  ** NOTA: ${String(item.notes).toUpperCase()} **\n`);
      }
      data.push(sizeNormal, '--------------------------------\n');
    });

    const footer = storeSettings.printSettings?.kitchenFooterText || '-- FIN DE COMANDA --';
    data.push('\x1B\x61\x01', uniformSize, footer + '\n', sizeNormal, boldOff, '\n\n\n\n\n', '\x1D\x56\x00');
    return data;
  };

  const printWithQz = async () => {
    const activeSections: KitchenTicketSection[] =
      sections && sections.length > 0
        ? sections
        : [{
            area: area || 'general',
            printerName,
            items:
              items && items.length > 0
                ? items
                : order.items.filter(i => {
                    if (!area || area === 'Precuenta') return true;
                    const itemArea1 = i.routingArea || 'general';
                    const itemArea2 = i.routingArea2;
                    return itemArea1 === area || itemArea2 === area;
                  })
          }];

    const displayArea = activeSections.map(s => getAreaLabel(s.area)).join(' + ');
    let targetPrinterLog = printerName || '';

    const logAttempt = (success: boolean, errorMsg?: string) => {
      try {
        const logsString = localStorage.getItem('printerLogs') || '[]';
        let logs = [];
        try { logs = JSON.parse(logsString); } catch(e) {}
        logs.unshift({
          timestamp: new Date().toISOString(),
          area: displayArea,
          printerName: targetPrinterLog || 'QZ Tray',
          success,
          errorMsg
        });
        localStorage.setItem('printerLogs', JSON.stringify(logs.slice(0, 5)));
        window.dispatchEvent(new Event('printerLogUpdated'));
      } catch(e) {}
    };

    try {
      if (!(window as any).__qzSecurityConfigured) {
        qz.security.setCertificatePromise((resolve: (cert: string) => void) => resolve(""));
        qz.security.setSignaturePromise(() => (resolve: (sig: string) => void) => resolve(""));
        (window as any).__qzSecurityConfigured = true;
      }

      if (!qz.websocket.isActive()) {
        await withTimeout(qz.websocket.connect({ retries: 1, delay: 0 } as any), 5000, 'Conexión QZ Tray');
      }

      // Agrupar todas las secciones de la comanda por impresora física para enviarlas en un solo disparo con auto-corte entre cada sección
      const byPrinter = new Map<string, EscPosPrintChunk[]>();
      for (const sec of activeSections) {
        const resolvedPrinter = await resolveQzPrinterNameForArea(sec.area, sec.printerName);
        if (!resolvedPrinter) continue;
        const secItems = sec.items && sec.items.length > 0 ? sec.items : order.items;
        const secData = await buildTicketEscPos(sec.area, secItems);
        if (!byPrinter.has(resolvedPrinter)) {
          byPrinter.set(resolvedPrinter, []);
        }
        byPrinter.get(resolvedPrinter)!.push(...secData);
      }

      if (byPrinter.size === 0) {
        logAttempt(false, 'No se encontró impresora configurada ni predeterminada en QZ Tray');
        return false;
      }

      targetPrinterLog = Array.from(byPrinter.keys()).join(', ');

      for (const [pName, combinedData] of byPrinter.entries()) {
        const isIP = /^(\d{1,3}\.){3}\d{1,3}$/.test(pName);
        const config = qz.configs.create(isIP ? { host: pName, port: 9100 } : pName);
        await withTimeout(qz.print(config, combinedData), 20000, 'Impresión QZ Tray');
      }

      logAttempt(true);
      return true;
    } catch (e: any) {
      console.error("Error validando impresion QZ Tray:", e);
      logAttempt(false, e?.message || String(e));
      return false;
    }
  };

  const handleManualPrint = async () => {
    if (isPrinting) return;
    setIsPrinting(true);
    try {
      const success = await printWithQz();
      if (success) {
        onCloseRef.current();
      } else {
        try {
          window.print();
        } catch (e) {}
        onCloseRef.current();
      }
    } finally {
      setIsPrinting(false);
    }
  };

  useEffect(() => {
    if (!autoPrint || hasPrintedRef.current) return;
    hasPrintedRef.current = true;
    let cancelled = false;

    const runPrint = async () => {
      setIsPrinting(true);
      try {
        const success = await printWithQz();
        if (!cancelled) {
          if (!success) {
            try {
              window.print();
            } catch (e) {
              console.error("Failed browser print fallback", e);
            }
          }
          onCloseRef.current();
        }
      } finally {
        if (!cancelled) setIsPrinting(false);
      }
    };
    runPrint();

    return () => {
      cancelled = true;
    };
    // Run once on mount for this ticket key so parent Firestore re-renders never abort or freeze the print job
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPrint]);

  const displayAreaTitle = getAreaLabel(area);
  const customKitchenHeader = storeSettings.printSettings?.kitchenHeaderText?.trim();
  const effectiveHeaderText =
    area === 'Precuenta'
      ? (storeSettings.printSettings?.receiptHeaderText || storeSettings.legalName || 'PRECUENTA')
      : (!customKitchenHeader || customKitchenHeader.toUpperCase() === 'COMANDA COCINA')
        ? `COMANDA ${displayAreaTitle}`
        : `${customKitchenHeader} - ${displayAreaTitle}`;

  const defaultPrintSettings: PrintSettings = {
    paperSize: '80mm',
    kitchenHeaderText: effectiveHeaderText,
    kitchenFooterText: '-- FIN DE COMANDA --',
    kitchenFontSize: 'xl',
    kitchenBlocks: DEFAULT_KITCHEN_BLOCKS,
    receiptHeaderText: 'MINIMARKET',
    receiptFooterText: '¡Gracias por su compra!',
    receiptShowSuggestedTip: true,
    receiptShowTaxDetails: true,
    receiptBlocks: DEFAULT_RECEIPT_BLOCKS,
    printers: []
  };

  const printConfig: PrintSettings = {
    ...defaultPrintSettings,
    ...storeSettings.printSettings,
    kitchenHeaderText: effectiveHeaderText
  };

  const filteredItems =
    items && items.length > 0
      ? items
      : order.items.filter(i => {
          if (!area || area === 'Precuenta') return true;
          const itemArea1 = i.routingArea || 'general';
          const itemArea2 = i.routingArea2;
          return itemArea1 === area || itemArea2 === area;
        });
  
  const renderBlock = (block: string) => {
    const compactCfg = getKitchenFontConfig(Math.max(1, fontScale - 1));
    const activeVisualCfg = printFormat === 'compact' ? compactCfg : fontCfg;
    const uniformTextClass = activeVisualCfg.textClass;
    switch (block) {
      case 'header':
        return (
          <div key="header" className="text-center mb-2 break-words">
            <h2 className={cn(
              "font-black uppercase text-center tracking-tight leading-tight mb-1 break-words",
              uniformTextClass
            )}>
              {printConfig.kitchenHeaderText}
            </h2>
            {area && area !== 'Precuenta' && (
              <div className={cn(
                "inline-block px-3 py-1 font-black uppercase border-2 border-current rounded break-words leading-tight",
                uniformTextClass
              )}>
                SECCIÓN: {displayAreaTitle}
              </div>
            )}
          </div>
        );
      case 'meta':
        const orderNumStrHtml = order.orderNumber ? `#${order.orderNumber}` : `#${String(order.id).slice(-4).toUpperCase()}`;
        const modeLabelHtml = order.serviceMode === 'delivery' ? 'DELIVERY' : order.serviceMode === 'pickup' ? 'PARA RETIRAR' : '';
        return (
          <div key="meta" className="text-center mb-4 break-words">
            <div className={cn(
              "font-black border-y-2 border-dashed border-current py-2 my-1 flex flex-col items-center justify-center gap-1 break-words leading-tight",
              uniformTextClass
            )}>
              <span>PEDIDO: {orderNumStrHtml}</span>
              <span className="uppercase">MESA: {tableName}</span>
              {modeLabelHtml && (
                <span className="uppercase tracking-wider border border-current px-2 py-0.5 mt-0.5">
                  {modeLabelHtml}
                </span>
              )}
              {order.scheduledTime && (
                <span className="border-2 border-current px-2 py-0.5 mt-0.5">
                  ENTREGA: {order.scheduledTime}
                </span>
              )}
              {order.deliveryAddress && (
                <span className="break-words mt-0.5">
                  DIR: {order.deliveryAddress}
                </span>
              )}
              {order.contactPhone && (
                <span>
                  TEL: {order.contactPhone}
                </span>
              )}
            </div>
            <p className={cn("font-black opacity-90 leading-tight break-words", uniformTextClass)}>
              {new Date(order.updatedAt).toLocaleDateString()} {new Date(order.updatedAt).toLocaleTimeString()}
            </p>
          </div>
        );
      case 'items':
        return (
          <div key="items" className="w-full text-left mb-4 space-y-2.5">
            <div className={cn("border-b-2 border-dashed border-current pb-1 font-black uppercase tracking-wider leading-tight break-words", uniformTextClass)}>
              PRODUCTOS
            </div>
            {filteredItems.map((item, i) => (
              <div key={i} className="border-b-2 border-dotted border-gray-400 dark:border-gray-500 print:border-black pb-2.5 break-words">
                <div className={cn("flex items-baseline gap-2 flex-wrap font-black uppercase leading-tight break-words", uniformTextClass)}>
                  <span className="shrink-0">{item.quantity}x</span>
                  <span className="break-words">{item.name}</span>
                </div>
                {item.modifiers && item.modifiers.length > 0 && (
                  <div className={cn("font-black uppercase mt-1 pl-2 leading-tight space-y-0.5 break-words", uniformTextClass)}>
                    {printFormat === 'compact' ? (
                      <div>+ {item.modifiers.map(m => m.optionName).join(', ')}</div>
                    ) : (
                      item.modifiers.map((m, mIdx) => (
                        <div key={mIdx}>+ {m.optionName}</div>
                      ))
                    )}
                  </div>
                )}
                {item.notes && (
                  <div className={cn("font-black uppercase mt-1.5 leading-tight border-l-4 border-current pl-2 py-0.5 break-words", uniformTextClass)}>
                    ** NOTA: {item.notes} **
                  </div>
                )}
              </div>
            ))}
          </div>
        );
      case 'footer':
        return (
          <div key="footer" className={cn("text-center font-black border-t-2 border-current pt-2 pb-2 leading-tight break-words", uniformTextClass)}>
            {printConfig.kitchenFooterText}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-6 print:p-0 print:block print:bg-white">
      <div 
        aria-hidden="true"
        className="absolute inset-0 bg-brand-blue-dark/80 backdrop-blur-sm print:hidden" 
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="kitchen-ticket-modal-title"
        className={cn(
          "relative w-full rounded-3xl shadow-2xl z-10 transition-all max-h-[95vh] flex flex-col",
          printConfig.paperSize === '80mm' ? "max-w-sm" : "max-w-[280px]",
          isDark ? 'bg-brand-blue text-white' : 'bg-white text-gray-900',
          "p-6 print:p-0 print:m-0 print:shadow-none print:w-full print:bg-white print:text-black print:rounded-none"
        )}
      >
        <div className="flex justify-between items-center mb-4 print:hidden shrink-0">
          <h3 id="kitchen-ticket-modal-title" className="font-bold flex items-center gap-2 font-display"><Printer size={20} className="text-brand-gold" aria-hidden="true" /> Comanda</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar comanda"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 hover:bg-black/10 dark:hover:bg-white/10 rounded-full transition-colors cursor-pointer"
          >
            <X size={20}/>
          </button>
        </div>

        {/* Format Toggles */}
        <div className="flex gap-2 mb-3 print:hidden shrink-0">
          <button
            type="button"
            onClick={() => setPrintFormat('detailed')}
            className={cn(
              "flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition-all min-h-[40px]",
              printFormat === 'detailed' 
                ? "bg-brand-gold text-brand-blue-dark border-brand-gold shadow-md"
                : isDark ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10" : "bg-gray-50 border-gray-200 text-slate-700 hover:bg-gray-100"
            )}
          >
            <AlignJustify size={16} /> Detallado
          </button>
          <button
            type="button"
            onClick={() => setPrintFormat('compact')}
            className={cn(
              "flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition-all min-h-[40px]",
              printFormat === 'compact' 
                ? "bg-brand-gold text-brand-blue-dark border-brand-gold shadow-md"
                : isDark ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10" : "bg-gray-50 border-gray-200 text-slate-700 hover:bg-gray-100"
            )}
          >
            <LayoutTemplate size={16} /> Compacto
          </button>
        </div>

        {/* Interactive Font Scale Control */}
        <div className={cn(
          "flex items-center justify-between gap-2 mb-4 px-3 py-2 rounded-xl border print:hidden shrink-0",
          isDark ? "bg-white/5 border-white/15" : "bg-gray-50 border-gray-200"
        )}>
          <div className="flex items-center gap-1.5 min-w-0">
            <Type size={15} className="text-brand-gold shrink-0" />
            <div className="leading-tight truncate">
              <div className="text-[11px] font-black uppercase tracking-wide">
                Letra: {fontCfg.shortLabel} ({fontScale}/6)
              </div>
              <div className={cn("text-[11px] truncate", isDark ? "text-slate-300" : "text-slate-600")}>
                {fontCfg.label}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleFontScaleChange(fontScale - 1)}
              disabled={fontScale <= 1}
              className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center font-black border transition-all disabled:opacity-35",
                isDark ? "bg-white/10 border-white/15 hover:bg-white/20 text-white" : "bg-white border-gray-300 hover:bg-gray-100 text-gray-900"
              )}
              title="Reducir tamaño de letra"
            >
              <Minus size={14} />
            </button>
            <button
              type="button"
              onClick={() => handleFontScaleChange(fontScale + 1)}
              disabled={fontScale >= 6}
              className="w-8 h-8 rounded-lg flex items-center justify-center font-black bg-brand-gold text-brand-blue-dark hover:brightness-105 transition-all disabled:opacity-35"
              title="Agrandar tamaño de letra"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>

        {/* Paper Ticket Content */}
        {area === 'Precuenta' ? (() => {
          const receiptCfg = resolveReceiptConfig(storeSettings.printSettings, storeSettings);
          const mappedItems = filteredItems.map(item => {
            const modsPrice = item.modifiers?.reduce((s, m) => s + (m.priceModifier || 0), 0) || 0;
            return {
              quantity: item.quantity,
              name: item.name,
              unitPrice: (item.price || 0) + modsPrice,
              modifiers: item.modifiers,
              notes: item.notes,
            };
          });
          const precuentaTotal = mappedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
          return (
            <div className="flex-1 min-h-0 overflow-y-auto w-full flex justify-center">
              <ReceiptTemplateView
                storeSettings={storeSettings}
                config={receiptCfg}
                billingType="boleta"
                ticketNumber={order.orderNumber || 1}
                dateStr={new Date(order.updatedAt).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' })}
                items={mappedItems}
                total={precuentaTotal}
                className="kitchen-ticket-print-area receipt-ticket-area rounded-lg shadow-sm"
              />
            </div>
          );
        })() : (
          <div className={cn(
            "kitchen-ticket-print-area font-mono leading-tight mx-auto print:mx-0 print:max-w-none text-black bg-white rounded-lg p-4 print:p-0 flex-1 min-h-0 overflow-y-auto w-full",
            printConfig.paperSize === '80mm' ? "max-w-[80mm]" : "max-w-[58mm]"
          )}>
            {printConfig.kitchenBlocks.map(block => renderBlock(block))}
          </div>
        )}

        <div className="mt-6 flex gap-3 print:hidden shrink-0">
         <button onClick={handleManualPrint} className="flex-1 py-3 bg-brand-gold text-brand-blue-dark font-bold rounded-xl flex justify-center items-center gap-2 transition hover:scale-[1.02] active:scale-95 shadow-xl shadow-brand-gold/10">
           <Printer size={18} /> Imprimir Ticket
         </button>
        </div>
      </div>
    </div>
  );
}
