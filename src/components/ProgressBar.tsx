import React from 'react';

interface ProgressBarProps {
  value: number; // 0-1
  color?: string;
  className?: string;
  showSemantic?: boolean; // verde/amarillo/rojo según %
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value, color, className = '', showSemantic = false,
}) => {
  const pct = Math.min(Math.max(value, 0), 1) * 100;
  let bg = color ?? 'bg-sky-500';
  if (showSemantic) {
    bg = pct < 80 ? 'bg-emerald-500' : pct < 100 ? 'bg-amber-500' : 'bg-red-500';
  }
  return (
    <div className={`h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-500 ${bg}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};
