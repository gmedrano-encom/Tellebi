import type { Currency, ViewMode } from '@/types';

export const toCordobas = (amount: number, currency: Currency, rate: number): number =>
  currency === 'USD' ? amount * rate : amount;

export const fromCordobas = (amountC: number, currency: Currency, rate: number): number =>
  currency === 'USD' && rate > 0 ? amountC / rate : amountC;

export const convert = (
  amount: number,
  from: Currency,
  to: Currency,
  rate: number,
): number => {
  if (from === to) return amount;
  if (to === 'C$') return amount * rate;
  return rate > 0 ? amount / rate : 0;
};

export const formatMoney = (amount: number, currency: Currency, decimals = 2): string => {
  const n = amount.toLocaleString('es-NI', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return currency === 'USD' ? `$${n}` : `C$${n}`;
};

/** Formatea un monto según el modo de vista, usando moneda de referencia. */
export const formatView = (
  amountC: number,
  viewMode: ViewMode,
  rate: number,
): string => {
  if (viewMode === 'USD') return formatMoney(fromCordobas(amountC, 'USD', rate), 'USD');
  return formatMoney(amountC, 'C$');
};

export const formatDate = (iso: string): string => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
};

export const monthKey = (iso: string): string => iso.slice(0, 7);

export const monthLabel = (key: string): string => {
  const [y, m] = key.split('-').map(Number);
  const names = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  return `${names[m - 1]} ${y}`;
};

export const todayISO = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const uid = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
