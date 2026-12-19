'use client';

import { Link } from '@/i18n/navigation';
import React from 'react';
import { useTranslations } from 'next-intl';

import { Terminal, ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function LearningPracticeBridgePage() {
  const tLearn = useTranslations('Learning');
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.learning.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {tLearn('backToHub')}
        </Link>
        <span className="text-xs font-bold text-brand-orange uppercase">{tLearn('practiceBridgeBadge')}</span>
      </div>

      <div className="border-b-[1.5px] border-brand-ink pb-6">
        <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-brand-ink">
          {tLearn('practiceBridgeTitle')}
        </h1>
        <p className="text-base text-brand-ink/80 max-w-2xl mt-1">
          {tLearn('practiceBridgeSub')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card accentBorder="orange" hoverable className="space-y-4">
          <Badge variant="default">{tLearn('backendCodeRunner')}</Badge>
          <h3 className="font-display text-2xl font-bold uppercase text-brand-ink">
            {tLearn('nodeChallengeTitle')}
          </h3>
          <p className="text-xs text-brand-ink/80 font-medium">
            {tLearn('nodeChallengeDesc')}
          </p>
          <Link href={ROUTES.app.practice.coding}>
            <Button variant="primary" size="sm">
              {tLearn('launchCodingSandbox')} <ArrowRight className="w-3.5 h-3.5 ml-1 inline" />
            </Button>
          </Link>
        </Card>

        <Card accentBorder="yellow" hoverable className="space-y-4">
          <Badge variant="yellow">{tLearn('relationalQueriesBadge')}</Badge>
          <h3 className="font-display text-2xl font-bold uppercase text-brand-ink">
            {tLearn('sqlChallengeTitle')}
          </h3>
          <p className="text-xs text-brand-ink/80 font-medium">
            {tLearn('sqlChallengeDesc')}
          </p>
          <Link href={ROUTES.app.practice.sql}>
            <Button variant="accent" size="sm">
              {tLearn('launchSqlSandbox')} <ArrowRight className="w-3.5 h-3.5 ml-1 inline" />
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}
