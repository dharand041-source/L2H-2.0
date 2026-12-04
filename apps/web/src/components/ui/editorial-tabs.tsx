'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface EditorialTabItem<T extends string = string> {
  value: T;
  label: string;
}

export interface EditorialTabsProps<T extends string = string> {
  tabs: EditorialTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * 21st.dev-inspired segmented control adapted to Learn2Hire Swiss Editorial ink/paper tokens.
 */
export function EditorialTabs<T extends string = string>({
  tabs,
  value,
  onChange,
  className,
}: EditorialTabsProps<T>) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      role="tablist"
      className={cn(
        'flex items-center gap-2 overflow-x-auto p-1.5 rounded-2xl bg-white/80 border border-slate-900/10 shadow-editorial-sm',
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = tab.value === value;
        return (
          <button
            key={tab.value}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(tab.value)}
            className={cn(
              'relative px-4 py-2 text-xs font-semibold tracking-wide whitespace-nowrap rounded-xl transition-colors',
              isActive
                ? 'text-white bg-brand-ink shadow-sm'
                : 'bg-transparent text-brand-ink/80 hover:bg-brand-pink/30 hover:text-brand-ink'
            )}
          >
            {isActive && !shouldReduceMotion && (
              <motion.span
                layoutId="l2h-editorial-tab-pill"
                className="absolute inset-0 bg-brand-ink rounded-xl -z-10"
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              />
            )}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
