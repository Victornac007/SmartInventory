import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const currencyFormatters = new Map<number, Intl.NumberFormat>();

function getCurrencyFormatter(decimals: number): Intl.NumberFormat {
  const clamped = Math.max(0, Math.min(4, Number.isFinite(decimals) ? Math.floor(decimals) : 0));
  let fmt = currencyFormatters.get(clamped);
  if (!fmt) {
    fmt = new Intl.NumberFormat('es-CL', {
      minimumFractionDigits: clamped,
      maximumFractionDigits: clamped,
    });
    currencyFormatters.set(clamped, fmt);
  }
  return fmt;
}

export function formatCurrency(amount: number, explicitDecimals?: number) {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const decimals = explicitDecimals ?? (typeof window !== 'undefined' ? (window as any).appCurrencyDecimals ?? 0 : 0);
  return getCurrencyFormatter(decimals).format(safeAmount);
}

