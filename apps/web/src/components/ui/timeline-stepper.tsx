'use client';

import { Link } from '@/i18n/navigation';
import React from 'react';
import { useTranslations } from 'next-intl';

import { CheckCircle2, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface JourneyStepItem {
  key: string;
  label: string;
  href: string;
  completed: boolean;
  current?: boolean;
}

export interface TimelineStepperProps {
  steps: JourneyStepItem[];
  className?: string;
}

/**
 * 21st.dev-inspired compact milestone stepper adapted to Learn2Hire's editorial grid.
 */
export function TimelineStepper({ steps, className }: TimelineStepperProps) {
  const tComp = useTranslations('Components');
  return (
    <div
      className={cn(
        'bg-brand-paper rounded-3xl border border-slate-900/10 p-5 shadow-editorial',
        className
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] font-bold uppercase tracking-wider text-brand-ink/70">
          {tComp('timelineHeader')}
        </span>
        <span className="text-[11px] font-mono font-bold text-brand-orange">
          {tComp('timelineStagesComplete', { done: steps.filter((s) => s.completed).length, total: steps.length })}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {steps.map((step, idx) => (
          <Link
            key={step.key}
            href={step.href}
            className={cn(
              'p-3 rounded-2xl border text-left transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between gap-1.5',
              step.completed
                ? 'bg-[#A7F3D0]/55 border-emerald-900/10 text-brand-ink'
                : step.current
                ? 'bg-[#FDE68A]/75 border-amber-900/10 text-brand-ink shadow-editorial-sm'
                : 'bg-brand-cream/60 border-slate-900/10 text-brand-ink/70 hover:bg-white'
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-mono font-bold opacity-75">0{idx + 1}</span>
              {step.completed ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-orange shrink-0" />
              ) : (
                <Circle className={cn('w-3.5 h-3.5 shrink-0', step.current ? 'text-brand-orange' : 'text-brand-ink/35')} />
              )}
            </div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider leading-tight">
              {step.label}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
