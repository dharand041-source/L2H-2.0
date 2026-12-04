'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface BlurTextProps {
  text: string;
  className?: string;
  delay?: number;
}

/**
 * React Bits-inspired smooth blur-to-sharp entrance respecting reduced motion.
 */
export function BlurText({ text, className = '', delay = 0.08 }: BlurTextProps) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <span className={className}>{text}</span>;
  }

  return (
    <motion.span
      className={className}
      initial={{ opacity: 0, filter: 'blur(6px)', y: 6 }}
      animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
      transition={{
        duration: 0.45,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      {text}
    </motion.span>
  );
}
