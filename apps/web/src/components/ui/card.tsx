import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  accentBorder?: 'orange' | 'rose' | 'yellow' | 'pink' | 'none';
}

export const Card: React.FC<CardProps> = ({
  className,
  hoverable = false,
  accentBorder = 'none',
  children,
  ...props
}) => {
  const accentStyles = {
    none: '',
    orange: 'border-t-4 border-t-brand-orange',
    rose: 'border-t-4 border-t-brand-pink',
    yellow: 'border-t-4 border-t-brand-yellow',
    pink: 'border-t-4 border-t-brand-pink',
  };

  return (
    <div
      className={twMerge(
        clsx(
          'bg-brand-paper rounded-3xl border border-slate-900/10 shadow-editorial p-5 sm:p-6 transition-all duration-200',
          accentStyles[accentBorder],
          hoverable && 'hover:shadow-editorial-hover hover:-translate-y-1 cursor-pointer',
          className
        )
      )}
      {...props}
    >
      {children}
    </div>
  );
};
