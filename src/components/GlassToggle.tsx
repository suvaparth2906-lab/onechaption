import React from 'react';

export interface GlassToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  leftLabel?: string;
  rightLabel?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
}

export const GlassToggle: React.FC<GlassToggleProps> = ({
  checked,
  onChange,
  label,
  leftLabel,
  rightLabel,
  disabled = false,
  className = '',
  id,
}) => {
  const handleToggle = () => {
    if (!disabled) {
      onChange(!checked);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      handleToggle();
    }
  };

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      {leftLabel && (
        <span
          className={`text-sm font-medium transition-colors duration-200 ${
            !checked ? 'text-white/95' : 'text-white/60'
          }`}
        >
          {leftLabel}
        </span>
      )}

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label || `${leftLabel ?? ''} / ${rightLabel ?? ''}`.trim() || 'Toggle'}
        disabled={disabled}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        className={[
          'relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full p-1',
          'backdrop-blur-md [-webkit-backdrop-filter:blur(12px)]',
          'border transition-all duration-300',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400/90 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07070d]',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          checked
            ? 'bg-gradient-to-r from-purple-500/45 to-pink-500/45 border-pink-300/40 shadow-[inset_0_2px_6px_rgba(0,0,0,0.35),0_0_20px_rgba(236,72,153,0.35)]'
            : 'bg-white/[0.08] border-white/[0.18] shadow-[inset_0_2px_6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.18)]',
        ].join(' ')}
      >
        {/* Glossy glass thumb with spring-like 300ms cubic-bezier */}
        <span
          aria-hidden="true"
          className={[
            'pointer-events-none block h-6 w-6 rounded-full',
            'bg-gradient-to-b from-white/95 to-white/75',
            'border border-white/60',
            'shadow-[inset_0_1px_2px_rgba(255,255,255,0.9),0_2px_8px_rgba(0,0,0,0.45)]',
            'transition-transform duration-300 [transition-timing-function:cubic-bezier(0.34,1.56,0.64,1)]',
            checked ? 'translate-x-6' : 'translate-x-0',
          ].join(' ')}
        />
      </button>

      {rightLabel && (
        <span
          className={`text-sm font-medium transition-colors duration-200 ${
            checked ? 'text-white/95' : 'text-white/60'
          }`}
        >
          {rightLabel}
        </span>
      )}
    </div>
  );
};
