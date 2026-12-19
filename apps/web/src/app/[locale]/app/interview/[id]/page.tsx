'use client';

import { Link } from '@/i18n/navigation';
import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import { useParams } from 'next/navigation';
import { ArrowLeft, Mic, CheckCircle2 } from 'lucide-react';
import { InterviewHistoryStore, InterviewSessionRecord } from '@/lib/data/activity-stores';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function InterviewSessionDetailPage() {
  const tInt = useTranslations('Interview');
  const params = useParams();
  const id = (params?.id as string) || '';
  const [session, setSession] = useState<InterviewSessionRecord | null>(null);

  useEffect(() => {
    setSession(InterviewHistoryStore.getById(id) || null);
  }, [id]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.interview.history} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {tInt('interviewHistoryLink')}
        </Link>
        <Badge variant="rose">{tInt('sessionBadge', { id })}</Badge>
      </div>

      {!session ? (
        <Card className="p-8 text-center space-y-4">
          <Mic className="w-10 h-10 text-brand-rose mx-auto" />
          <h1 className="font-display text-2xl uppercase text-brand-ink">{tInt('sessionNotFoundTitle')}</h1>
          <p className="text-xs text-brand-ink/75">{tInt('sessionNotFoundDesc', { id })}</p>
          <Link href={ROUTES.app.interview.mock}>
            <Button variant="primary">{tInt('startInterview')}</Button>
          </Link>
        </Card>
      ) : (
        <Card accentBorder="rose" className="space-y-4">
          <div className="flex items-center justify-between border-b border-brand-ink/15 pb-3">
            <div>
              <Badge variant="rose" className="mb-1">{session.sessionType}</Badge>
              <h1 className="font-display text-3xl uppercase text-brand-ink">
                {session.roleSlug.replace(/-/g, ' ')} {tInt('sessionHeadingSuffix')}
              </h1>
            </div>
            <div className="font-display text-4xl text-brand-rose">{session.overallScore}%</div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-extrabold uppercase text-brand-ink/70">{tInt('strengthsHeading')}</h2>
            {session.strengths.map((s, i) => (
              <div key={i} className="text-xs flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                <span>{s}</span>
              </div>
            ))}
          </div>

          <Link href={ROUTES.app.interview.results(session.id)}>
            <Button variant="primary" size="sm">{tInt('viewFullScorecardBtn')} &rarr;</Button>
          </Link>
        </Card>
      )}
    </div>
  );
}
