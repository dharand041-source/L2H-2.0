'use client';

import { Link } from '@/i18n/navigation';
import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import { ArrowLeft, Terminal, CheckCircle2, XCircle } from 'lucide-react';
import { PracticeHistoryStore, PracticeAttemptRecord } from '@/lib/data/activity-stores';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function PracticeHistoryPage() {
  const tPrac = useTranslations('Practice');
  const [attempts, setAttempts] = useState<PracticeAttemptRecord[]>([]);

  useEffect(() => {
    setAttempts(PracticeHistoryStore.getAll());
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.practice.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {tPrac('practiceArenaLink')}
        </Link>
        <Badge variant="yellow">{tPrac('recordedAttemptsCount', { count: attempts.length })}</Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase tracking-tight text-brand-ink">
          {tPrac('historyTitle')}
        </h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          {tPrac('historySub')}
        </p>
      </div>

      {attempts.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <Terminal className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">{tPrac('noPracticeTitle')}</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            {tPrac('noPracticeDesc')}
          </p>
          <div className="flex justify-center gap-3">
            <Link href={ROUTES.app.practice.coding}>
              <Button variant="primary" size="sm">{tPrac('codingSandboxBtn')}</Button>
            </Link>
            <Link href={ROUTES.app.practice.sql}>
              <Button variant="outline" size="sm">{tPrac('sqlExplorerBtn')}</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {attempts.map((a) => (
            <Card key={a.id} accentBorder={a.passed ? 'orange' : 'rose'} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant={a.passed ? 'yellow' : 'rose'}>{a.category}</Badge>
                  <span className="text-xs font-bold text-brand-ink/70">{a.skillName}</span>
                  <span className="text-[11px] font-mono text-brand-ink/55">
                    {new Date(a.attemptedAt).toLocaleString()}
                  </span>
                </div>
                <h2 className="font-display text-xl uppercase text-brand-ink">{a.challengeTitle}</h2>
                <p className="text-xs text-brand-ink/75">{a.details}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {a.passed ? (
                  <CheckCircle2 className="w-5 h-5 text-brand-orange" />
                ) : (
                  <XCircle className="w-5 h-5 text-brand-rose" />
                )}
                <span className="font-display text-2xl text-brand-ink">{a.score}%</span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
