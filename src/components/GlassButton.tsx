import React from 'react';

export interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'primary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  pill?: boolean;
}

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  (
    {
      variant = 'default',
      size = 'md',
      pill = true,
      className = '',
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const sizeClasses = {
      sm: 'px-3.5 py-1.5 text-xs gap-1.5',
      md: 'px-5 py-2.5 text-sm gap-2',
      lg: 'px-7 py-3.5 text-base gap-2.5',
    }[size];

    const radiusClass = pill ? 'rounded-full' : 'rounded-2xl';

    const variantClasses = {
      default: [
        'bg-white/[0.06] hover:bg-white/[0.14]',
        'border border-white/[0.18] hover:border-white/[0.35]',
        'shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_20px_rgba(0,0,0,0.28)]',
        'hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_0_24px_rgba(255,255,255,0.16)]',
        'backdrop-blur-md [-webkit-backdrop-filter:blur(12px)]',
      ].join(' '),
      primary: [
        'bg-gradient-to-r from-purple-500/[0.35] to-pink-500/[0.35]',
        'hover:from-purple-500/[0.48] hover:to-pink-500/[0.48]',
        'border border-white/[0.28] hover:border-pink-300/[0.5]',
        'shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_28px_rgba(168,85,247,0.32)]',
        'hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_0_32px_rgba(236,72,153,0.48)]',
        'backdrop-blur-md [-webkit-backdrop-filter:blur(12px)]',
      ].join(' '),
      ghost: [
        'bg-transparent hover:bg-white/[0.08]',
        'border border-transparent hover:border-white/[0.14]',
        'shadow-none',
      ].join(' '),
    }[variant];

    return (
      <button
        ref={ref}
        disabled={disabled}
        className={[
          'group relative inline-flex items-center justify-center font-medium text-white/95',
          'select-none overflow-hidden cursor-pointer',
          'transition-all duration-200 ease-out',
          'hover:scale-[1.03] active:scale-[0.97]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400/90 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07070d]',
          'disabled:opacity-50 disabled:pointer-events-none',
          sizeClasses,
          radiusClass,
          variantClasses,
          className,
        ].join(' ')}
        {...props}
      >
        {/* Specular shine sweep on hover */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
        />
        <span className="relative z-10 inline-flex items-center gap-2 drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]">
          {children}
        </span>
      </button>
    );
  }
);

GlassButton.displayName = 'GlassButton';
