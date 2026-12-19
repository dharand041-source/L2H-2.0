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

export default function OpportunitiesInternshipsPage() {
  const t = useTranslations('Opportunities');
  const { state } = useCandidateState();
  const { opportunities } = useAllOpportunities();
  const activeRoleSlug = state.targetCareerSlug || 'full-stack-developer';
  const currentRole = getCareerBySlug(activeRoleSlug);

  const [filters, setFilters] = useState<OpportunityFilterState>(DEFAULT_OPPORTUNITY_FILTERS);
  const [ppoOnly, setPpoOnly] = useState(false);

  const appliedIds = useMemo(
    () => new Set((state.applications || []).map((a) => a.opportunityId)),
    [state.applications]
  );

  const { exactMatches, relatedMatches } = useMemo(() => {
    const internships = opportunities.filter((job) => {
      if (job.employmentType !== 'INTERNSHIP') return false;
      if (ppoOnly && job.ppoAvailable === false) return false;
      return true;
    });
    const scored = internships.map((job) => ({
      job,
      match: calculateExplainableMatch(job, state.skills, activeRoleSlug),
    }));
    const sorted = filterAndSortOpportunities(scored, filters);
    return {
      exactMatches: sorted.filter((x) => x.match.isExactRole),
      relatedMatches: sorted.filter((x) => !x.match.isExactRole),
    };
  }, [opportunities, filters, ppoOnly, state.skills, activeRoleSlug]);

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
          {t('internshipsTitle')}
        </h1>
        <p className="text-sm sm:text-base text-[#475569] mt-1">
          {t('internshipsSubtitle')} (<strong className="text-[#1E293B]">{currentRole?.title}</strong>)
        </p>
      </div>

      <OpportunitiesSubTabs activeTab="internships" />

      <OpportunityFilterBar
        filters={filters}
        onChange={setFilters}
        showInternshipPills
        extraChipSlot={
          <button
            type="button"
            onClick={() => setPpoOnly(!ppoOnly)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
              ppoOnly
                ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                : 'bg-white text-[#475569] border-slate-200 hover:border-[#4F46E5]/50'
            }`}
          >
            {t('ppoConversionPossible')}
          </button>
        }
      />

      <div className="space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
          {t('exactRoleInternships', { count: exactMatches.length })}
        </h2>
        {exactMatches.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 text-sm text-[#475569]">
            {t('adjacentStartupNote')}
          </div>
        ) : (
          exactMatches.map(({ job, match }) => (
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

      {relatedMatches.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
            {t('moreCampusTracks', { count: relatedMatches.length })}
          </h2>
          {relatedMatches.map(({ job, match }) => (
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
