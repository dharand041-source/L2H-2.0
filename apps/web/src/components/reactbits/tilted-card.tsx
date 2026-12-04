'use client';

import React, { useState } from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useReducedMotion } from 'framer-motion';

export interface TiltedCardProps extends React.HTMLAttributes<HTMLDivElement> {
  accentBorder?: 'orange' | 'rose' | 'yellow' | 'pink' | 'none';
  maxTiltDeg?: number;
}

/**
 * React Bits TiltedCard adapted for Learn2Hire Swiss Editorial cards with subtle <= 3deg tilt.
 */
export function TiltedCard({
  className,
  accentBorder = 'none',
  maxTiltDeg = 3,
  children,
  ...props
}: TiltedCardProps) {
  const shouldReduceMotion = useReducedMotion();
  const [transform, setTransform] = useState('perspective(900px) rotateX(0deg) rotateY(0deg)');

  const accentStyles = {
    none: '',
    orange: 'border-t-4 border-t-brand-orange',
    rose: 'border-t-4 border-t-brand-rose',
    yellow: 'border-t-4 border-t-brand-yellow',
    pink: 'border-t-4 border-t-brand-pink',
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width - 0.5;
    const yPct = (e.clientY - rect.top) / rect.height - 0.5;
    const rotateY = (xPct * maxTiltDeg * 2).toFixed(2);
    const rotateX = (-yPct * maxTiltDeg * 2).toFixed(2);
    setTransform(`perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`);
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTransform('perspective(900px) rotateX(0deg) rotateY(0deg)')}
      style={shouldReduceMotion ? undefined : { transform }}
      className={twMerge(
        clsx(
          'bg-brand-paper border-[1.5px] border-brand-ink shadow-editorial p-4 sm:p-6 transition-transform duration-150 ease-out will-change-transform',
          accentStyles[accentBorder],
          className
        )
      )}
      {...props}
    >
      {children}
    </div>
  );
}
