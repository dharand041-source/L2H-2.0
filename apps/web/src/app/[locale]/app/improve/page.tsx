'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import React from 'react';

import {
  RefreshCw,
  TrendingUp,
  AlertCircle,
  BookOpen,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Award
} from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function ImproveHubPage() {
  const t = useTranslations('Improve');
  const { state } = useCandidateState();
  const currentRole = getCareerBySlug(state.targetCareerSlug);

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <div className="border-b-[1.5px] border-brand-ink pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="editorial-badge bg-brand-rose text-white">
                {t('closedLoopBadge')}
              </span>
              <span className="text-xs font-mono text-brand-ink/70 font-bold uppercase tracking-wider">
                {t('retrainReassessUpgrade')}
              </span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-brand-ink">
              {t('hubTitle')}
            </h1>
            <p className="text-base text-brand-ink/80 max-w-2xl mt-1">
              {t('hubSubtitle')}
            </p>
          </div>

          <Link href={ROUTES.app.improve.reassessment}>
            <Button variant="primary" size="md">
              {t('launchReassessmentBtn')} <ArrowRight className="ml-2 w-4 h-4 inline" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Hero Loop Visualizer Banner */}
      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-6 sm:p-8 shadow-editorial">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <Badge variant="yellow">{t('continuousCalibrationBadge')}</Badge>
            <h2 className="font-display text-3xl font-bold uppercase text-brand-ink">
              {t('turnRejectionTitle')}
            </h2>
            <p className="text-sm text-brand-ink/85 font-medium leading-relaxed max-w-2xl">
              {t('turnRejectionDesc')}
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link href={ROUTES.app.improve.retraining}>
                <Button variant="primary" size="sm">
                  {t('activeRetrainingBtn')}
                </Button>
              </Link>
              <Link href={ROUTES.app.improve.reassessment}>
                <Button variant="outline" size="sm">
                  {t('takeTargetedBtn')}
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 p-5 bg-brand-cream border border-brand-ink/30 space-y-1.5 text-xs font-mono">
            <div className="font-bold text-brand-ink text-sm pb-1.5 border-b border-brand-ink/20 flex items-center justify-between">
              <span>{t('closedLoopEngineHeader')}</span>
              <span className="editorial-badge bg-brand-rose text-white text-[9px]">{t('stepsCountBadge')}</span>
            </div>
            <div className="text-[11px] space-y-1 text-brand-ink/80 pt-1">
              <div>{t('loopStep1')}</div>
              <div>{t('loopStep2')}</div>
              <div>{t('loopStep3')}</div>
              <div>{t('loopStep4')}</div>
              <div>{t('loopStep5')}</div>
              <div>{t('loopStep6')}</div>
              <div>{t('loopStep7')}</div>
              <div className="text-brand-orange font-bold">{t('loopStep8')}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Retraining Modules & Reassessment Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card accentBorder="rose" hoverable className="space-y-3">
          <Badge variant="rose">{t('step1Diagnose')}</Badge>
          <h3 className="font-display text-2xl font-bold uppercase text-brand-ink">
            {t('skillGapsTitle')}
          </h3>
          <p className="text-xs text-brand-ink/80 font-medium">
            {t('skillGapsCardDesc')}
          </p>
          <Link href={ROUTES.app.improve.skillGaps}>
            <Button variant="outline" size="sm">
              {t('reviewGapsBtn')}
            </Button>
          </Link>
        </Card>

        <Card accentBorder="yellow" hoverable className="space-y-3">
          <Badge variant="yellow">{t('step2Retrain')}</Badge>
          <h3 className="font-display text-2xl font-bold uppercase text-brand-ink">
            {t('targetedRetrainingTitle')}
          </h3>
          <p className="text-xs text-brand-ink/80 font-medium">
            {t('targetedRetrainingCardDesc')}
          </p>
          <Link href={ROUTES.app.improve.retraining}>
            <Button variant="outline" size="sm">
              {t('startRetrainingBtn')}
            </Button>
          </Link>
        </Card>

        <Card accentBorder="orange" hoverable className="space-y-3">
          <Badge variant="default">{t('step3Recalibrate')}</Badge>
          <h3 className="font-display text-2xl font-bold uppercase text-brand-ink">
            {t('targetedReassessmentTitle')}
          </h3>
          <p className="text-xs text-brand-ink/80 font-medium">
            {t('targetedReassessmentCardDesc')}
          </p>
          <Link href={ROUTES.app.improve.reassessment}>
            <Button variant="primary" size="sm">
              {t('launchTestBtn')}
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}
