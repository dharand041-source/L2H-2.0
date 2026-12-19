'use client';

import { Link } from '@/i18n/navigation';
import React from 'react';
import { useTranslations } from 'next-intl';

import { Code2, ArrowLeft, ArrowRight } from 'lucide-react';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function TechnicalInterviewPage() {
  const tInt = useTranslations('Interview');
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.interview.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {tInt('backToHub')}
        </Link>
        <span className="text-xs font-bold text-brand-orange uppercase">{tInt('techDeepDiveBadge')}</span>
      </div>

      <div className="border-b-[1.5px] border-brand-ink pb-6">
        <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-brand-ink">
          {tInt('techHeading')}
        </h1>
        <p className="text-base text-brand-ink/80 max-w-2xl mt-1">
          {tInt('techSub')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card accentBorder="orange" hoverable className="space-y-3">
          <Badge variant="default">{tInt('microservicesBadge')}</Badge>
          <h3 className="font-display text-2xl font-bold uppercase text-brand-ink">
            {tInt('techCard1Title')}
          </h3>
          <p className="text-xs text-brand-ink/80 font-medium">
            {tInt('techCard1Desc')}
          </p>
          <Link href={ROUTES.app.interview.mock}>
            <Button variant="primary" size="sm">
              {tInt('practiceQuestionBtn')} →
            </Button>
          </Link>
        </Card>

        <Card accentBorder="yellow" hoverable className="space-y-3">
          <Badge variant="yellow">{tInt('relationalScalingBadge')}</Badge>
          <h3 className="font-display text-2xl font-bold uppercase text-brand-ink">
            {tInt('techCard2Title')}
          </h3>
          <p className="text-xs text-brand-ink/80 font-medium">
            {tInt('techCard2Desc')}
          </p>
          <Link href={ROUTES.app.interview.mock}>
            <Button variant="accent" size="sm">
              {tInt('practiceQuestionBtn')} →
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}
