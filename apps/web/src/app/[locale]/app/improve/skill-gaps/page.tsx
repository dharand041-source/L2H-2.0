'use client';

import { useTranslations } from 'next-intl';
import { formatDynamicPriority } from '@/i18n/dynamic-labels';
import { Link } from '@/i18n/navigation';
import React from 'react';

import { TrendingUp, ArrowLeft, ArrowRight, AlertTriangle } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function ImproveSkillGapsPage() {
  const t = useTranslations('Improve');
  const tDyn = useTranslations('Dynamic');
  const { state } = useCandidateState();

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.improve.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {t('backToImprovementHub')}
        </Link>
        <span className="text-xs font-bold text-brand-rose uppercase">{t('gapDiagnostics')}</span>
      </div>

      <div className="border-b-[1.5px] border-brand-ink pb-6">
        <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-brand-ink">
          {t('remediationMatrixTitle')}
        </h1>
        <p className="text-base text-brand-ink/80 max-w-2xl mt-1">
          {t('remediationMatrixDesc')}
        </p>
      </div>

      <div className="space-y-4">
        {state.skills.map((s) => (
          <div key={s.name} className="bg-brand-paper border-[1.5px] border-brand-ink p-5 shadow-editorial flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-bold text-base text-brand-ink">{s.name}</span>
                <Badge variant={s.gap > 0 ? 'rose' : 'yellow'}>
                  {s.gap > 0 ? t('levelStepGap', { gap: s.gap }) : t('benchmarkSatisfied')}
                </Badge>
              </div>
              <div className="text-xs text-brand-ink/70">
                {t('gapDetailsSummary', {
                  current: s.currentLevel,
                  target: s.requiredLevel,
                  priority: formatDynamicPriority(s.priority, tDyn),
                })}
              </div>
            </div>

            <Link href={ROUTES.app.improve.retraining}>
              <Button variant="primary" size="sm">
                {t('queueRetrainingBtn')}
              </Button>
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
