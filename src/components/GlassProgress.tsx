import React from 'react';

export interface GlassProgressProps {
  value: number; // 0 to 100
  label?: string;
  showValue?: boolean;
  className?: string;
}

export const GlassProgress: React.FC<GlassProgressProps> = ({
  value,
  label,
  showValue = true,
  className = '',
}) => {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div className={`w-full ${className}`}>
      {(label || showValue) && (
        <div className="mb-2 flex items-center justify-between text-xs font-medium text-glass-muted">
          {label && <span>{label}</span>}
          {showValue && <span className="tabular-nums text-white/90">{Math.round(clamped)}%</span>}
        </div>
      )}

      <div
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Progress'}
        className="h-3 w-full overflow-hidden rounded-full bg-white/[0.08] border border-white/[0.16] shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)] p-0.5"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-300 shadow-[0_0_16px_rgba(236,72,153,0.65)] transition-all duration-500 ease-out"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};
