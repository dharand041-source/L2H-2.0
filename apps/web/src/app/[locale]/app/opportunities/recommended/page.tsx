'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import React, { useMemo } from 'react';

import { ArrowLeft } from 'lucide-react';
import { calculateExplainableMatch } from '@/lib/data/opportunities-data';
import { useCandidateState } from '@/lib/data/state-store';
import { useAllOpportunities } from '@/lib/opportunities/opportunity-utils';
import { OpportunitiesSubTabs } from '@/components/opportunities/opportunities-subtabs';
import { WellfoundJobCard } from '@/components/opportunities/wellfound-job-card';
import { ROUTES } from '@/lib/routes';

export default function RecommendedOpportunitiesPage() {
  const t = useTranslations('Opportunities');
  const { state } = useCandidateState();
  const { opportunities } = useAllOpportunities();
  const activeRoleSlug = state.targetCareerSlug || 'full-stack-developer';

  const appliedIds = useMemo(
    () => new Set((state.applications || []).map((a) => a.opportunityId)),
    [state.applications]
  );

  const ranked = useMemo(() => {
    return opportunities
      .map((job) => ({
        job,
        match: calculateExplainableMatch(job, state.skills, activeRoleSlug),
      }))
      .sort((a, b) => b.match.overallScore - a.match.overallScore)
      .slice(0, 10);
  }, [opportunities, state.skills, activeRoleSlug]);

  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <Link
          href={ROUTES.app.opportunities.home}
          className="text-xs font-bold uppercase text-[#1E293B] hover:text-[#4F46E5] flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> {t('opportunitiesHub')}
        </Link>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FDE68A]/70 text-[#1E293B]">
          {t('calibratedMatchEngine')}
        </span>
      </div>

      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
          {t('recommendedTitle')}
        </h1>
        <p className="text-sm sm:text-base text-[#475569] mt-1">
          {t('recommendedSubtitle')}
        </p>
      </div>

      <OpportunitiesSubTabs activeTab="all" />

      <div className="space-y-4">
        {ranked.map(({ job, match }) => (
          <WellfoundJobCard
            key={job.id}
            job={job}
            match={match}
            resumeKeywords={state.resume.matchedKeywords || []}
            atsScore={state.resume.compatibilityScore || 0}
            readinessScore={state.readinessScore}
            alreadyApplied={appliedIds.has(job.id)}
          />
        ))}
      </div>
    </div>
  );
}
