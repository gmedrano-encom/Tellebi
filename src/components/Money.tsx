import React from 'react';
import type { ViewMode } from '@/types';
import { formatMoney, formatView, fromCordobas } from '@/lib/format';
import { useData } from '@/store/DataContext';

interface MoneyProps {
  amountC: number; // monto en córdobas
  className?: string;
  compact?: boolean;
}

/** Muestra un monto según el selector global C$ / USD / Ambos. */
export const Money: React.FC<MoneyProps> = ({ amountC, className = '', compact }) => {
  const { data } = useData();
  const { viewMode, exchangeRate: rate } = data.settings;
  const d = compact ? 0 : 2;

  if (viewMode === 'AMBOS') {
    return (
      <span className={className}>
        {formatMoney(amountC, 'C$', d)}
        <span className="text-slate-400 dark:text-slate-500 text-[0.85em] ml-1.5">
          ({formatMoney(fromCordobas(amountC, 'USD', rate), 'USD', d)})
        </span>
      </span>
    );
  }
  return <span className={className}>{formatView(amountC, viewMode, rate)}</span>;
};
