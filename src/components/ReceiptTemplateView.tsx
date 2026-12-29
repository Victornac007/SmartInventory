import React from 'react';
import { StoreSettings } from '../types';
import { resolveReceiptConfig, ResolvedReceiptConfig } from '../lib/receiptLayout';
import { cn } from '../lib/utils';
import { isSafeLogoDataUrl } from '../lib/storeLogo';
import { formatSaleQuantity } from '../lib/posCartHelpers';

export interface ReceiptViewItem {
  quantity: number;
  name: string;
  unitPrice: number;
  saleByWeight?: boolean;
  modifiers?: Array<{ optionName: string }>;
  notes?: string;
}

export interface ReceiptTemplateViewProps {
  storeSettings: Partial<StoreSettings>;
  config?: ResolvedReceiptConfig;
  billingType?: 'boleta' | 'factura' | 'exenta';
  ticketNumber: number;
  dateStr: string;
  items: ReceiptViewItem[];
  total: number;
  paymentMethod?: string;
  customerData?: {
    taxId?: string;
    documentId?: string;
    name?: string;
    activity?: string;
    address?: string;
  };
  /** Optional wrapper renderer for drag-and-drop inside PrinterSettings */
  renderBlockWrapper?: (blockId: string, index: number, content: React.ReactNode) => React.ReactNode;
  /** Optional container renderer (e.g. @hello-pangea/dnd Droppable) wrapping the visible block list */
  renderBlocksContainer?: (children: React.ReactNode, containerClassName: string) => React.ReactNode;
  className?: string;
}

export function ReceiptTemplateView({
  storeSettings,
  config,
  billingType = 'boleta',
  ticketNumber,
  dateStr,
  items,
  total,
  paymentMethod,
  customerData,
  renderBlockWrapper,
  renderBlocksContainer,
  className,
}: ReceiptTemplateViewProps) {
  const cfg = config || resolveReceiptConfig(storeSettings.printSettings, storeSettings);
  const [failedLogoUrl, setFailedLogoUrl] = React.useState<string | null>(null);
  const rawLogoUrl = storeSettings.logoUrl;
  const usableLogoUrl =
    rawLogoUrl &&
    rawLogoUrl !== failedLogoUrl &&
    (isSafeLogoDataUrl(rawLogoUrl) || rawLogoUrl.startsWith('https://'))
      ? rawLogoUrl
      : null;
  const isEditorPreview = Boolean(renderBlockWrapper);
  const taxPct = storeSettings.taxPercentage ?? 19;
  const decimals = typeof window !== 'undefined' ? ((window as any).appCurrencyDecimals ?? 0) : 0;
  const fmt = (n: number) =>
    n.toLocaleString('es-CL', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

  const custTaxId = customerData?.taxId || customerData?.documentId || '';
  const docLabel =
    billingType === 'factura'
      ? 'Factura Electrónica'
      : billingType === 'exenta'
        ? 'Doc. Exento'
        : 'Boleta Electrónica';

  const densitySpace =
    cfg.density === 'ultra'
      ? 'space-y-1.5'
      : cfg.density === 'compact'
        ? 'space-y-2'
        : cfg.density === 'spacious'
          ? 'space-y-4'
          : 'space-y-3';

  const fontClass =
    cfg.fontSize === 'xs'
      ? 'text-[11px] leading-tight'
      : cfg.fontSize === 'base'
        ? 'text-[13px] leading-snug'
        : 'text-xs leading-snug';

  const titleClass =
    cfg.fontSize === 'xs'
      ? 'text-sm leading-tight'
      : cfg.fontSize === 'base'
        ? 'text-xl leading-tight'
        : 'text-base leading-tight';

  const totalClass =
    cfg.fontSize === 'xs'
      ? 'text-sm'
      : cfg.fontSize === 'base'
        ? 'text-lg'
        : 'text-base';

  const sectionBorderPad =
    cfg.density === 'ultra' ? 'pt-1.5' : cfg.density === 'compact' ? 'pt-2' : cfg.density === 'spacious' ? 'pt-3.5' : 'pt-2.5';

  const renderBlockContent = (block: string): React.ReactNode => {
    switch (block) {
      case 'logo': {
        if (usableLogoUrl) {
          const maxSizeClass =
            cfg.logoSize === 'sm'
              ? cfg.paperSize === '80mm'
                ? 'max-h-10 max-w-[125px]'
                : 'max-h-9 max-w-[100px]'
              : cfg.logoSize === 'lg'
                ? cfg.paperSize === '80mm'
                  ? 'max-h-20 max-w-[220px]'
                  : 'max-h-16 max-w-[175px]'
                : cfg.paperSize === '80mm'
                  ? 'max-h-14 max-w-[170px]'
                  : 'max-h-12 max-w-[135px]';
          return (
            <div className="flex justify-center">
              <img
                src={usableLogoUrl}
                alt={cfg.headerText || 'Logo del local'}
                onError={() => setFailedLogoUrl(usableLogoUrl)}
                className={cn(
                  'block w-auto h-auto object-contain mx-auto grayscale contrast-125 print:grayscale print:contrast-150',
                  maxSizeClass
                )}
              />
            </div>
          );
        }

        // Show placeholder hint only inside the PrinterSettings layout editor, never on real customer receipts
        if (!isEditorPreview) return null;

        return (
          <div className="flex justify-center">
            <div
              className={cn(
                'rounded-xl border border-dashed border-black/35 bg-black/5 flex items-center justify-center font-bold tracking-wider text-black/55',
                cfg.logoSize === 'sm'
                  ? 'px-3 py-1 text-[9px]'
                  : cfg.logoSize === 'lg'
                    ? 'px-6 py-3 text-[11px]'
                    : 'px-4 py-2 text-[10px]'
              )}
            >
              TU LOGO
            </div>
          </div>
        );
      }

      case 'header':
        if (cfg.headerLayout === 'compact_inline') {
          return (
            <div className="text-center">
              <h4 className={cn('font-black uppercase tracking-tight', titleClass)}>
                {cfg.headerText}
                {cfg.showLegalDetails && storeSettings.taxId && (
                  <span className="font-mono font-bold text-[10px] opacity-80 ml-1.5">
                    {storeSettings.taxId}
                  </span>
                )}
              </h4>
              {cfg.showLegalDetails && storeSettings.legalAddress && (
                <p className="text-[10px] text-black/70 leading-tight mt-0.5">{storeSettings.legalAddress}</p>
              )}
            </div>
          );
        }
        return (
          <div className="text-center">
            <h4 className={cn('font-black uppercase tracking-tight', titleClass)}>{cfg.headerText}</h4>
            {cfg.showLegalDetails && (
              <>
                {storeSettings.taxActivity && (
                  <p className="text-[10px] text-black/70 leading-tight mt-0.5">{storeSettings.taxActivity}</p>
                )}
                {storeSettings.legalAddress && (
                  <p className="text-[10px] text-black/70 leading-tight">{storeSettings.legalAddress}</p>
                )}
                {storeSettings.taxId && (
                  <p className="text-[10px] font-bold mt-0.5">RUT: {storeSettings.taxId}</p>
                )}
              </>
            )}
          </div>
        );

      case 'meta':
        return (
          <div className={cn('border-b border-dashed border-gray-400 text-black/80', cfg.density === 'ultra' ? 'pb-1.5' : 'pb-2')}>
            {cfg.density === 'ultra' ? (
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="font-bold text-black uppercase truncate">
                  {docLabel.replace(' Electrónica', '')} #{String(ticketNumber).padStart(5, '0')}
                </span>
                <span className="font-mono shrink-0">{dateStr}</span>
              </div>
            ) : (
              <div className="text-center">
                <p className="font-bold text-black uppercase">
                  {docLabel} #{String(ticketNumber).padStart(5, '0')}
                </p>
                <p className="text-[10px] font-mono">{dateStr}</p>
              </div>
            )}
            {billingType === 'factura' && custTaxId && (
              <div className={cn('mt-1.5 p-1.5 bg-gray-50 border border-gray-200 text-left rounded text-[10px]')}>
                <p className="font-bold uppercase text-gray-500">Cliente</p>
                <p className="font-bold text-black leading-tight">{customerData?.name}</p>
                <p>RUT: {custTaxId}</p>
                {customerData?.activity && <p className="truncate">{customerData.activity}</p>}
                {customerData?.address && <p className="truncate">{customerData.address}</p>}
              </div>
            )}
          </div>
        );

      case 'items':
        return (
          <div className={cn(cfg.density === 'ultra' ? 'space-y-0.5' : cfg.density === 'compact' ? 'space-y-1' : 'space-y-1.5')}>
            {items.map((item, idx) => {
              const lineTotal = item.unitPrice * item.quantity;
              const qtyLabel = formatSaleQuantity(item.quantity, item.saleByWeight);
              const modsText =
                cfg.showItemModifiers && item.modifiers && item.modifiers.length > 0
                  ? item.modifiers.map(m => m.optionName).join(', ')
                  : '';

              return (
                <div key={idx} className="text-left">
                  {cfg.itemLayout === 'single_line' ? (
                    <div className="flex justify-between items-baseline gap-2">
                      <span className="font-medium break-words">
                        <strong className="font-bold">{qtyLabel}</strong> {item.name}
                      </span>
                      <span className="font-mono tabular-nums font-bold shrink-0">${fmt(lineTotal)}</span>
                    </div>
                  ) : (
                    <div>
                      <div className="font-bold break-words">
                        {qtyLabel} {item.name}
                      </div>
                      <div className="flex justify-between items-baseline text-[10px] text-black/75 pl-2">
                        <span className="font-mono tabular-nums">
                          {cfg.itemLayout === 'detailed'
                            ? `${item.saleByWeight ? qtyLabel : item.quantity} x $${fmt(item.unitPrice)}${item.saleByWeight ? '/kg' : ''}`
                            : `$${fmt(item.unitPrice)}${item.saleByWeight ? '/kg' : ' c/u'}`}
                        </span>
                        <span className="font-mono tabular-nums font-bold text-black">${fmt(lineTotal)}</span>
                      </div>
                    </div>
                  )}
                  {modsText && (
                    <p className="text-[10px] text-black/70 pl-2 leading-tight">+{modsText}</p>
                  )}
                  {cfg.showItemNotes && item.notes && (
                    <p className="text-[10px] italic text-black/70 pl-2 leading-tight">Nota: {item.notes}</p>
                  )}
                </div>
              );
            })}
          </div>
        );

      case 'totals': {
        const netAmount = total / (1 + taxPct / 100);
        const taxAmount = total - netAmount;
        const payLabel =
          paymentMethod === 'cash'
            ? 'Efectivo'
            : paymentMethod === 'card'
              ? 'Tarjeta'
              : paymentMethod;
        return (
          <div className={cn('border-t border-dashed border-gray-400', sectionBorderPad)}>
            {cfg.showTaxDetails &&
              (cfg.showTaxInline ? (
                <div className="flex justify-between text-[10px] text-black/75 font-mono tabular-nums mb-1">
                  <span>Neto ${fmt(netAmount)}</span>
                  <span>
                    IVA({taxPct}%) ${fmt(taxAmount)}
                  </span>
                </div>
              ) : (
                <div className="space-y-0.5 mb-1">
                  <div className="flex justify-between text-[11px] text-black/75">
                    <span>Neto</span>
                    <span className="font-mono tabular-nums">${fmt(netAmount)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-black/75">
                    <span>IVA ({taxPct}%)</span>
                    <span className="font-mono tabular-nums">${fmt(taxAmount)}</span>
                  </div>
                </div>
              ))}
            <div className={cn('flex justify-between font-black border-t border-gray-200 pt-1', totalClass)}>
              <span>TOTAL</span>
              <span className="font-mono tabular-nums">${fmt(total)}</span>
            </div>
            {cfg.showPaymentMethod && payLabel && (
              <p className="text-[10px] text-black/70 capitalize mt-0.5 text-left">Pago: {payLabel}</p>
            )}
          </div>
        );
      }

      case 'tip': {
        const tip = total * 0.1;
        return (
          <div
            className={cn(
              'text-center border-y border-dashed border-gray-300',
              cfg.density === 'ultra' || cfg.density === 'compact' ? 'py-1' : 'py-2'
            )}
          >
            {cfg.showTipInline ? (
              <p className="text-[10px] font-bold font-mono tabular-nums">
                Prop. Sugerida 10%: ${fmt(tip)} · c/prop: ${fmt(total + tip)}
              </p>
            ) : (
              <>
                <p className="text-[10px] font-bold">Propina Sugerida (10%)</p>
                <p className="font-black font-mono tabular-nums">${fmt(tip)}</p>
              </>
            )}
          </div>
        );
      }

      case 'footer':
        return (
          <p className="text-[10px] text-center italic text-black/75 leading-tight">{cfg.footerText}</p>
        );

      default:
        return null;
    }
  };

  const renderedBlocks = cfg.visibleBlocks.map((block, index) => {
    const content = renderBlockContent(block);
    if (!content) return null;
    return renderBlockWrapper ? renderBlockWrapper(block, index, content) : <React.Fragment key={block}>{content}</React.Fragment>;
  });

  return (
    <div
      className={cn('bg-white text-black font-mono mx-auto', fontClass, className)}
      style={{
        width: `${cfg.widthPx}px`,
        maxWidth: '100%',
        paddingTop: `${cfg.marginTop}px`,
        paddingBottom: `${cfg.marginBottom}px`,
        paddingLeft: `${cfg.marginLeft}px`,
        paddingRight: `${cfg.marginRight}px`,
      }}
    >
      {renderBlocksContainer ? (
        renderBlocksContainer(renderedBlocks, densitySpace)
      ) : (
        <div className={densitySpace}>{renderedBlocks}</div>
      )}
    </div>
  );
}
