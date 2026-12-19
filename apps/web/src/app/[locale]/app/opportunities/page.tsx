'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import React, { useMemo, useState } from 'react';

import { Briefcase, Building2, Lock, Sparkles } from 'lucide-react';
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function OpportunitiesHubPage() {
  const t = useTranslations('Opportunities');
  const { state } = useCandidateState();
  const { opportunities } = useAllOpportunities();
  const activeRoleSlug = state.targetCareerSlug || 'full-stack-developer';
  const currentRole = getCareerBySlug(activeRoleSlug);

  const [filters, setFilters] = useState<OpportunityFilterState>(DEFAULT_OPPORTUNITY_FILTERS);
  const [highMatchOnly, setHighMatchOnly] = useState(false);

  const appliedIds = useMemo(
    () => new Set((state.applications || []).map((a) => a.opportunityId)),
    [state.applications]
  );

  const resumeKeywords = state.resume.matchedKeywords || [];
  const atsScore = state.resume.compatibilityScore || 0;
  const isAtsVerified = state.resume.status === 'READY' && atsScore >= 75;

  const rankedJobs = useMemo(() => {
    const scored = opportunities.map((job) => ({
      job,
      match: calculateExplainableMatch(job, state.skills, activeRoleSlug),
    }));
    const sorted = filterAndSortOpportunities(scored, filters);
    return highMatchOnly ? sorted.filter(({ match }) => match.overallScore >= 70) : sorted;
  }, [opportunities, filters, highMatchOnly, state.skills, activeRoleSlug]);

  const readyToApply = rankedJobs.filter(
    ({ job, match }) =>
      job.employmentType !== 'INTERNSHIP' &&
      (match.missingSkills.length === 0 || match.isExactRole)
  );

  const oneTwoSkillsAway = rankedJobs.filter(
    ({ job, match }) =>
      job.employmentType !== 'INTERNSHIP' &&
      match.missingSkills.length >= 1 &&
      match.missingSkills.length <= 2 &&
      !match.isExactRole
  );

  const trendingInternships = rankedJobs.filter(
    ({ job }) => job.employmentType === 'INTERNSHIP'
  );

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="yellow">{t('roleMatchingFeeds')}</Badge>
            <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#4F46E5]">
              {t('goalLabel', { goal: currentRole?.title || activeRoleSlug })}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
            {t('mainTitle')}
          </h1>
          <p className="text-sm sm:text-base text-[#475569] max-w-2xl">
            {t('mainSubtitleWithScore', { score: atsScore })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href={ROUTES.app.employer.home}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-[#4F46E5] hover:bg-[#EEF2FF] border border-[#4F46E5]/20 bg-white transition-colors"
          >
            <Building2 className="w-3.5 h-3.5" /> {t('employerPortal')}
          </Link>
          {!isAtsVerified && (
            <Link href={ROUTES.app.resume.home}>
              <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold border-red-200 text-[#DC2626]">
                <Lock className="w-3.5 h-3.5 mr-1.5" /> {t('enhanceCvToApply')}
              </Button>
            </Link>
          )}
          <Link href={ROUTES.app.applications.home}>
            <Button variant="accent" size="sm" className="rounded-xl bg-[#4F46E5] text-white text-xs font-bold">
              {t('applicationTrackerCount', { count: state.applications?.length || 0 })} &rarr;
            </Button>
          </Link>
        </div>
      </div>

      {/* Unified Sub-Tabs */}
      <OpportunitiesSubTabs activeTab="all" />

      {/* Upgraded Search + Location + Sort + Facet Pills */}
      <OpportunityFilterBar
        filters={filters}
        onChange={setFilters}
        extraChipSlot={
          <button
            type="button"
            onClick={() => setHighMatchOnly(!highMatchOnly)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
              highMatchOnly
                ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                : 'bg-white text-[#475569] border-slate-200 hover:border-[#4F46E5]/50'
            }`}
          >
            {t('highMatchBadge')}
          </button>
        }
      />

      {rankedJobs.length === 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3 shadow-sm">
          <h3 className="font-display text-lg font-bold text-[#1E293B]">
            {t('emptyFilterTitle')}
          </h3>
          <p className="text-xs text-[#475569]">
            {t('emptyFilterDesc')}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setFilters(DEFAULT_OPPORTUNITY_FILTERS);
              setHighMatchOnly(false);
            }}
          >
            {t('resetAllFilters')}
          </Button>
        </div>
      )}

      {/* SECTION 1: Ready to Apply */}
      {readyToApply.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold uppercase text-[#1E293B] flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#4F46E5]" />
              {t('readyToApplyCount', { count: readyToApply.length })}
            </h2>
            <span className="text-xs font-semibold text-[#16A34A]">{t('exactGoalAlignment')}</span>
          </div>
          <div className="space-y-3">
            {readyToApply.slice(0, 6).map(({ job, match }) => (
              <WellfoundJobCard
                key={job.id}
                job={job}
                match={match}
                resumeKeywords={resumeKeywords}
                atsScore={atsScore}
                readinessScore={state.readinessScore}
                alreadyApplied={appliedIds.has(job.id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* SECTION 2: 1-2 Skills Away */}
      {oneTwoSkillsAway.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold uppercase text-[#1E293B]">
              {t('oneTwoSkillsAway', { count: oneTwoSkillsAway.length })}
            </h2>
            <span className="text-xs font-semibold text-[#475569]">{t('clearMissingSkillsHint')}</span>
          </div>
          <div className="space-y-3">
            {oneTwoSkillsAway.slice(0, 4).map(({ job, match }) => (
              <WellfoundJobCard
                key={job.id}
                job={job}
                match={match}
                resumeKeywords={resumeKeywords}
                atsScore={atsScore}
                readinessScore={state.readinessScore}
                alreadyApplied={appliedIds.has(job.id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* SECTION 3: Trending Internships & Campus Roles */}
      {trendingInternships.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold uppercase text-[#1E293B] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              {t('trendingInternshipsCount', { count: trendingInternships.length })}
            </h2>
            <Link href={ROUTES.app.opportunities.internships} className="text-xs font-bold text-[#4F46E5] hover:underline">
              {t('viewAllInternships')} &rarr;
            </Link>
          </div>
          <div className="space-y-3">
            {trendingInternships.slice(0, 6).map(({ job, match }) => (
              <WellfoundJobCard
                key={job.id}
                job={job}
                match={match}
                resumeKeywords={resumeKeywords}
                atsScore={atsScore}
                readinessScore={state.readinessScore}
                alreadyApplied={appliedIds.has(job.id)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
