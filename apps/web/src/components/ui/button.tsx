import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'accent' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      fullWidth = false,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center rounded-2xl font-semibold tracking-normal transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-orange/40 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]';

    const variants = {
      primary:
        'bg-brand-orange text-white border border-brand-orange/20 shadow-editorial-sm hover:shadow-editorial hover:-translate-y-0.5 hover:bg-brand-orange/95',
      secondary:
        'bg-brand-rose text-white border border-brand-rose/20 shadow-editorial-sm hover:shadow-editorial hover:-translate-y-0.5 hover:bg-brand-rose/95',
      accent:
        'bg-brand-yellow text-brand-ink border border-slate-900/10 shadow-editorial-sm hover:shadow-editorial hover:-translate-y-0.5',
      outline:
        'bg-white text-brand-ink border border-slate-200 shadow-editorial-sm hover:bg-brand-cream/50 hover:border-slate-300 hover:shadow-editorial hover:-translate-y-0.5',
      ghost:
        'bg-transparent text-brand-ink hover:bg-white/70 border border-transparent',
    };

    const sizes = {
      sm: 'px-3 py-1.5 text-xs',
      md: 'px-5 py-2.5 text-sm',
      lg: 'px-7 py-3.5 text-base',
    };

    return (
      <button
        ref={ref}
        disabled={disabled}
        className={twMerge(
          clsx(
            baseStyles,
            variants[variant],
            sizes[size],
            fullWidth && 'w-full',
            className
          )
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
