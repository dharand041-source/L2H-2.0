'use client';

import React, { useRef, useState } from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useReducedMotion } from 'framer-motion';

export interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  accentBorder?: 'orange' | 'rose' | 'yellow' | 'pink' | 'none';
  spotlightColor?: string;
}

/**
 * React Bits SpotlightCard adapted strictly to Learn2Hire's paper/ink editorial surface.
 */
export function SpotlightCard({
  className,
  accentBorder = 'none',
  spotlightColor = 'rgba(249, 168, 212, 0.24)',
  children,
  ...props
}: SpotlightCardProps) {
  const shouldReduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0, opacity: 0 });

  const accentStyles = {
    none: '',
    orange: 'border-t-4 border-t-brand-pink',
    rose: 'border-t-4 border-t-brand-rose',
    yellow: 'border-t-4 border-t-brand-yellow',
    pink: 'border-t-4 border-t-brand-pink',
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      opacity: 1,
    });
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPos((p) => ({ ...p, opacity: 0 }))}
      className={twMerge(
        clsx(
          'relative overflow-hidden bg-brand-paper rounded-3xl border border-slate-900/10 shadow-editorial p-5 sm:p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-editorial-hover',
          accentStyles[accentBorder],
          className
        )
      )}
      {...props}
    >
      {!shouldReduceMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px transition-opacity duration-200"
          style={{
            opacity: pos.opacity,
            background: `radial-gradient(280px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 75%)`,
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
