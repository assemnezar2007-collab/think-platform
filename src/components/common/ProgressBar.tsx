import React from 'react';

interface ProgressBarProps {
  value: number;
  size?: 'sm' | 'md' | 'lg';
  color?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'teal';
  showLabel?: boolean;
  className?: string;
}

const COLOR_MAP: Record<NonNullable<ProgressBarProps['color']>, string> = {
  indigo: 'bg-indigo-600 dark:bg-indigo-500',
  emerald: 'bg-emerald-600 dark:bg-emerald-500',
  amber: 'bg-amber-500 dark:bg-amber-400',
  rose: 'bg-rose-600 dark:bg-rose-500',
  teal: 'bg-teal-600 dark:bg-teal-500',
};

const SIZE_MAP: Record<NonNullable<ProgressBarProps['size']>, string> = {
  sm: 'h-1.5',
  md: 'h-2.5',
  lg: 'h-3.5',
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  size = 'md',
  color = 'indigo',
  showLabel = false,
  className = '',
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={`w-full ${className}`}>
      <div
        className={`w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800 ${SIZE_MAP[size]}`}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${COLOR_MAP[color]}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && (
        <div className="mt-1 flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
          <span>نسبة الإنجاز</span>
          <span>{clamped}%</span>
        </div>
      )}
    </div>
  );
};
