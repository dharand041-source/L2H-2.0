'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import React, { useMemo, useState } from 'react';

import { ArrowLeft } from 'lucide-react';
import { calculateExplainableMatch } from '@/lib/data/opportunities-data';
import { useCandidateState } from '@/lib/data/state-store';
import {
  deriveWorkMode,
  filterAndSortOpportunities,
  useAllOpportunities,
} from '@/lib/opportunities/opportunity-utils';
import { OpportunitiesSubTabs } from '@/components/opportunities/opportunities-subtabs';
import {
  DEFAULT_OPPORTUNITY_FILTERS,
  OpportunityFilterBar,
  OpportunityFilterState,
} from '@/components/opportunities/opportunity-filter-bar';
import { WellfoundJobCard } from '@/components/opportunities/wellfound-job-card';
import { ROUTES } from '@/lib/routes';

export default function OpportunitiesRemotePage() {
  const t = useTranslations('Opportunities');
  const { state } = useCandidateState();
  const { opportunities } = useAllOpportunities();
  const activeRoleSlug = state.targetCareerSlug || 'full-stack-developer';

  const [filters, setFilters] = useState<OpportunityFilterState>({
    ...DEFAULT_OPPORTUNITY_FILTERS,
    workMode: 'Remote',
  });

  const appliedIds = useMemo(
    () => new Set((state.applications || []).map((a) => a.opportunityId)),
    [state.applications]
  );

  const remoteList = useMemo(() => {
    const scored = opportunities
      .filter((o) => deriveWorkMode(o) === 'Remote')
      .map((job) => ({
        job,
        match: calculateExplainableMatch(job, state.skills, activeRoleSlug),
      }));
    return filterAndSortOpportunities(scored, filters);
  }, [opportunities, filters, state.skills, activeRoleSlug]);

  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <Link
          href={ROUTES.app.opportunities.home}
          className="text-xs font-bold uppercase text-[#1E293B] hover:text-[#4F46E5] flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> {t('backToOpportunities')}
        </Link>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#4F46E5]">
          {t('remoteRolesBadge', { count: remoteList.length })}
        </span>
      </div>

      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
          {t('remoteTitle')}
        </h1>
        <p className="text-sm sm:text-base text-[#475569] mt-1">
          {t('remoteSubtitle')}
        </p>
      </div>

      <OpportunitiesSubTabs activeTab="all" />

      <OpportunityFilterBar filters={filters} onChange={setFilters} />

      <div className="space-y-4">
        {remoteList.map(({ job, match }) => (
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
