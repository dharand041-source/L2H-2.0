'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

export interface CountUpProps {
  to: number;
  from?: number;
  durationMs?: number;
  suffix?: string;
  prefix?: string;
  className?: string;
}

/**
 * React Bits-inspired smooth integer counter with IntersectionObserver and reduced-motion support.
 */
export function CountUp({
  to,
  from = 0,
  durationMs = 700,
  suffix = '',
  prefix = '',
  className = '',
}: CountUpProps) {
  const shouldReduceMotion = useReducedMotion();
  const [display, setDisplay] = useState<number>(shouldReduceMotion ? to : from);
  const elRef = useRef<HTMLSpanElement>(null);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (shouldReduceMotion) {
      setDisplay(to);
      return;
    }

    const node = elRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setDisplay(to);
      return;
    }

    const startAnimation = () => {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;
      const startTime = performance.now();

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / durationMs, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(from + (to - from) * eased);
        setDisplay(current);
        if (progress < 1) {
          requestAnimationFrame(tick);
        }
      };

      requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          startAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [from, to, durationMs, shouldReduceMotion]);

  return (
    <span ref={elRef} className={className}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}
