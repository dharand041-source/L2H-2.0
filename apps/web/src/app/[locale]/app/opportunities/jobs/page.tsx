'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import React, { useMemo, useState } from 'react';

import { ArrowLeft, Building2 } from 'lucide-react';
import { calculateExplainableMatch } from '@/lib/data/opportunities-data';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import {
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

export default function OpportunitiesJobsPage() {
  const t = useTranslations('Opportunities');
  const { state } = useCandidateState();
  const { opportunities } = useAllOpportunities();
  const activeRoleSlug = state.targetCareerSlug || 'full-stack-developer';
  const currentRole = getCareerBySlug(activeRoleSlug);

  const [filters, setFilters] = useState<OpportunityFilterState>(DEFAULT_OPPORTUNITY_FILTERS);

  const appliedIds = useMemo(
    () => new Set((state.applications || []).map((a) => a.opportunityId)),
    [state.applications]
  );

  const { filteredExact, filteredRelated } = useMemo(() => {
    const fullTimeJobs = opportunities.filter(
      (job) => job.employmentType === 'FULL_TIME' || job.employmentType === 'STARTUP'
    );
    const scored = fullTimeJobs.map((job) => ({
      job,
      match: calculateExplainableMatch(job, state.skills, activeRoleSlug),
    }));
    const sorted = filterAndSortOpportunities(scored, filters);
    return {
      filteredExact: sorted.filter((x) => x.match.isExactRole),
      filteredRelated: sorted.filter((x) => !x.match.isExactRole).slice(0, 8),
    };
  }, [opportunities, filters, state.skills, activeRoleSlug]);

  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <Link
          href={ROUTES.app.opportunities.home}
          className="text-xs font-bold uppercase text-[#1E293B] hover:text-[#4F46E5] flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> {t('backToOpportunities')}
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href={ROUTES.app.employer.home}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-white border border-slate-200 text-[#4F46E5] hover:border-[#4F46E5]"
          >
            <Building2 className="w-3.5 h-3.5" /> {t('employerPortal')}
          </Link>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#4F46E5]">
            {t('goalLabel', { goal: currentRole?.title || activeRoleSlug })}
          </span>
        </div>
      </div>

      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
          {t('fullTimeJobsHeading', {
            count: filteredExact.length,
            label: filteredExact.length === 1 ? t('exactMatchSingular') : t('exactMatchPlural'),
          })}
        </h1>
        <p className="text-sm sm:text-base text-[#475569] mt-1">
          {t('jobsSubtitle')}
        </p>
      </div>

      <OpportunitiesSubTabs activeTab="jobs" />

      <OpportunityFilterBar
        filters={filters}
        onChange={setFilters}
        showInternshipPills={false}
      />

      <div className="space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
          {t('readyToApplyCount', { count: filteredExact.length })}
        </h2>
        {filteredExact.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 text-sm text-[#475569]">
            {t('noExactMatchesInTrack')}
          </div>
        ) : (
          filteredExact.map(({ job, match }) => (
            <WellfoundJobCard
              key={job.id}
              job={job}
              match={match}
              resumeKeywords={state.resume.matchedKeywords || []}
              atsScore={state.resume.compatibilityScore || 0}
              readinessScore={state.readinessScore}
              alreadyApplied={appliedIds.has(job.id)}
            />
          ))
        )}
      </div>

      {filteredRelated.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
            {t('adjacentOpportunitiesTitle')}
          </h2>
          {filteredRelated.map(({ job, match }) => (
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
      )}
    </div>
  );
}
