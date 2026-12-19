'use client';

import { Link } from '@/i18n/navigation';
import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import { ArrowLeft, CheckSquare, ShieldCheck } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface AttemptRow {
  id: string;
  title: string;
  score: number;
  passed: boolean;
  completed_at?: string;
}

export default function AssessmentHistoryPage() {
  const { state } = useCandidateState();
  const tAssess = useTranslations('Assessments');
  const [dbAttempts, setDbAttempts] = useState<AttemptRow[]>([]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { data } = await supabase
          .from('assessment_attempts')
          .select('id, title, score, passed, completed_at')
          .eq('user_id', user.id)
          .order('completed_at', { ascending: false })
          .limit(20);
        if (data) setDbAttempts(data);
      } catch {}
    })();
  }, []);

  const historyRoles = Object.entries(state.careerHistory || {});

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.assessments.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {tAssess('allAssessments')}
        </Link>
        <span className="text-xs font-mono font-bold text-brand-ink/70 uppercase">
          {tAssess('uniqueItemsAttempted', { count: state.seenQuestionIds.length })}
        </span>
      </div>

      <div>
        <span className="editorial-badge bg-brand-yellow text-brand-ink mb-2">{tAssess('attemptLedgerBadge')}</span>
        <h1 className="font-display text-4xl uppercase tracking-tight text-brand-ink">
          {tAssess('historyTitle')}
        </h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          {tAssess('historySubtitle')}
        </p>
      </div>

      {dbAttempts.length === 0 && state.assessmentScore === undefined && historyRoles.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <CheckSquare className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">{tAssess('noHistoryTitle')}</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            {tAssess('noHistoryDesc')}
          </p>
          <Link href={ROUTES.app.assessments.baseline}>
            <Button variant="primary" size="md">{tAssess('startBaselineBtn')}</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {dbAttempts.map((a) => (
            <Card key={a.id} accentBorder={a.passed ? 'orange' : 'rose'} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant={a.passed ? 'yellow' : 'rose'}>{a.passed ? tAssess('passed').toUpperCase() : tAssess('needsRemediation')}</Badge>
                  <span className="text-[11px] font-mono text-brand-ink/60">
                    {a.completed_at ? new Date(a.completed_at).toLocaleString() : tAssess('recordedLabel')}
                  </span>
                </div>
                <h2 className="font-display text-xl uppercase text-brand-ink">{a.title}</h2>
              </div>
              <div className="font-display text-3xl text-brand-orange">{Math.round(a.score)}%</div>
            </Card>
          ))}

          {dbAttempts.length === 0 && state.assessmentScore !== undefined && (
            <Card accentBorder="orange" className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="yellow">{tAssess('activeCareerCal')}</Badge>
                  <span className="text-[11px] font-mono text-brand-ink/60 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-brand-orange" /> {tAssess('seenQuestionsLogged', { count: state.seenQuestionIds.length })}
                  </span>
                </div>
                <h2 className="font-display text-xl uppercase text-brand-ink">
                  {tAssess('rolePrefix')} {state.targetCareerSlug.replace(/-/g, ' ')}
                </h2>
              </div>
              <div className="font-display text-3xl text-brand-orange">{state.assessmentScore}%</div>
            </Card>
          )}

          {historyRoles.map(([slug, snap]) => (
            <Card key={slug} className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase text-brand-ink/60">{tAssess('savedCareerSnap')}</span>
                <h3 className="font-display text-lg uppercase text-brand-ink">{slug.replace(/-/g, ' ')}</h3>
                <p className="text-xs text-brand-ink/70">{tAssess('updatedLabel', { date: new Date(snap.lastUpdated).toLocaleDateString() })}</p>
              </div>
              <div className="text-right">
                <div className="font-display text-2xl text-brand-ink">{snap.readinessScore}%</div>
                <div className="text-[10px] font-bold uppercase text-brand-ink/60">{tAssess('readinessLabel')}</div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
