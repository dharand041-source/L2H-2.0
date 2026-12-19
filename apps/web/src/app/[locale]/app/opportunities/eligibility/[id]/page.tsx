'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import React, { useEffect, useState } from 'react';

import { useParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, AlertTriangle } from 'lucide-react';
import { OPPORTUNITIES_CATALOG, calculateExplainableMatch } from '@/lib/data/opportunities-data';
import { useAllOpportunities } from '@/lib/opportunities/opportunity-utils';
import { ResumeStore, evaluateEligibility, EligibilityEvaluation, parseJobDescription } from '@/lib/resume';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function OpportunityEligibilityPage() {
  const t = useTranslations('Opportunities');
  const params = useParams();
  const id = (params?.id as string) || '';
  const { state } = useCandidateState();
  const { findById } = useAllOpportunities();
  const job = findById(id) || OPPORTUNITIES_CATALOG.find((o) => o.id === id);
  const [verdict, setVerdict] = useState<EligibilityEvaluation | null>(null);

  useEffect(() => {
    if (!job) return;
    const active = ResumeStore.getActiveVersion();
    if (!active) {
      setVerdict(null);
      return;
    }
    const parsedJob = parseJobDescription(`${job.title} ${job.description} ${job.requiredSkills.join(', ')}`);
    setVerdict(evaluateEligibility(active.parsedData, parsedJob));
  }, [job]);

  if (!job) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center space-y-4">
        <h1 className="font-display text-3xl uppercase text-brand-ink">{t('notFoundTitle')}</h1>
        <Link href={ROUTES.app.opportunities.jobs}>
          <Button variant="primary">{t('returnToOpportunities')}</Button>
        </Link>
      </div>
    );
  }

  const skillMatch = calculateExplainableMatch(job, state.skills, state.targetCareerSlug);
  const overallStatus = verdict?.status || 'NEEDS_RESUME';

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.opportunities.detail(id)} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {t('backToOpportunity')}
        </Link>
        <span className="text-xs font-bold text-brand-orange uppercase">{t('deterministicAudit')}</span>
      </div>

      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-6 sm:p-8 shadow-editorial space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-brand-ink/20">
          <div>
            <Badge variant={overallStatus === 'ELIGIBLE' ? 'yellow' : 'rose'}>
              {t('verdictPrefix', { verdict: overallStatus.replace(/_/g, ' ') })}
            </Badge>
            <h1 className="font-display text-3xl uppercase text-brand-ink mt-2">{job.title}</h1>
            <span className="text-xs font-bold text-brand-ink/70">{job.companyName} &bull; {job.location}</span>
          </div>
          <Link href={ROUTES.app.opportunities.apply(id)}>
            <Button variant="primary" size="md">{t('proceedToApply')} &rarr;</Button>
          </Link>
        </div>

        <div className="space-y-3">
          <div className="p-4 bg-brand-cream border border-brand-ink/20 flex items-center justify-between gap-4">
            <div>
              <span className="font-bold text-sm text-brand-ink">{t('calibratedSkillMatch', { score: skillMatch.overallScore })}</span>
              <p className="text-xs text-brand-ink/70">
                {t('matchedSkillsSummary', {
                  matched: skillMatch.matchedSkills.length,
                  total: job.requiredSkills.length,
                  skills: skillMatch.matchedSkills.join(', ') || t('noneYet'),
                })}
              </p>
            </div>
            {skillMatch.overallScore >= 70 ? <CheckCircle2 className="w-5 h-5 text-brand-orange shrink-0" /> : <AlertTriangle className="w-5 h-5 text-brand-rose shrink-0" />}
          </div>

          <div className="p-4 bg-brand-cream border border-brand-ink/20 flex items-center justify-between gap-4">
            <div>
              <span className="font-bold text-sm text-brand-ink">{t('resumeExperienceGate')}</span>
              <p className="text-xs text-brand-ink/70">
                {verdict ? verdict.reason : t('eligibilityDefaultReason')}
              </p>
            </div>
            {verdict?.status === 'ELIGIBLE' ? <CheckCircle2 className="w-5 h-5 text-brand-orange shrink-0" /> : <AlertTriangle className="w-5 h-5 text-brand-rose shrink-0" />}
          </div>
        </div>
      </div>
    </div>
  );
}
