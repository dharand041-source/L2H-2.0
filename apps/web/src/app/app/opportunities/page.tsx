'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Briefcase, Lock, Search, Sparkles } from 'lucide-react';
import {
  OPPORTUNITIES_CATALOG,
  calculateExplainableMatch,
} from '@/lib/data/opportunities-data';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { WellfoundJobCard } from '@/components/opportunities/wellfound-job-card';
import { ROUTES } from '@/lib/routes';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

type FilterChip =
  | 'All Roles'
  | 'Internships'
  | 'Fresher / Entry-Level'
  | 'Remote'
  | 'High Readiness Match';

const FILTER_CHIPS: FilterChip[] = [
  'All Roles',
  'Internships',
  'Fresher / Entry-Level',
  'Remote',
  'High Readiness Match',
];

export default function OpportunitiesHubPage() {
  const { state } = useCandidateState();
  const activeRoleSlug = state.targetCareerSlug || 'full-stack-developer';
  const currentRole = getCareerBySlug(activeRoleSlug);

  const [selectedChip, setSelectedChip] = useState<FilterChip>('All Roles');
  const [searchQuery, setSearchQuery] = useState('');

  const appliedIds = useMemo(
    () => new Set((state.applications || []).map((a) => a.opportunityId)),
    [state.applications]
  );

  const resumeKeywords = state.resume.matchedKeywords || [];
  const atsScore = state.resume.compatibilityScore || 0;
  const isAtsVerified = state.resume.status === 'READY' && atsScore >= 75;

  const rankedJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OPPORTUNITIES_CATALOG.filter((job) => {
      const matchesQ =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.companyName.toLowerCase().includes(q) ||
        job.requiredSkills.some((s) => s.toLowerCase().includes(q));
      if (!matchesQ) return false;

      if (selectedChip === 'Internships') return job.employmentType === 'INTERNSHIP';
      if (selectedChip === 'Fresher / Entry-Level') {
        return /fresher|0-|intern|campus|entry/i.test(
          `${job.experienceLevelRequired} ${job.title}`
        );
      }
      if (selectedChip === 'Remote') return job.isRemote || job.employmentType === 'REMOTE';
      return true;
    })
      .map((job) => ({
        job,
        match: calculateExplainableMatch(job, state.skills, activeRoleSlug),
      }))
      .filter(({ match }) => {
        if (selectedChip === 'High Readiness Match') {
          return match.overallScore >= 70;
        }
        return true;
      })
      .sort((a, b) => {
        const aExact = a.match.isExactRole ? 1 : 0;
        const bExact = b.match.isExactRole ? 1 : 0;
        if (aExact !== bExact) return bExact - aExact;
        return b.match.overallScore - a.match.overallScore;
      });
  }, [searchQuery, selectedChip, state.skills, activeRoleSlug]);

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

  const oppTabs = [
    { label: 'All Feeds', href: ROUTES.app.opportunities.home, active: true },
    { label: 'Full-Time Jobs', href: ROUTES.app.opportunities.jobs, active: false },
    { label: 'Internships', href: ROUTES.app.opportunities.internships, active: false },
    { label: 'Application Tracker', href: ROUTES.app.applications.home, active: false },
  ];

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="yellow">Wellfound-Style Role Matching</Badge>
            <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#4F46E5]">
              Goal: {currentRole?.title || activeRoleSlug}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
            Jobs &amp; Campus Opportunities
          </h1>
          <p className="text-sm sm:text-base text-[#475569] max-w-2xl">
            Ranked by your active Career Goal, verified ATS Resume ({atsScore}/100), and Practice Arena skill readiness.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isAtsVerified && (
            <Link href={ROUTES.app.resume.home}>
              <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold border-red-200 text-[#DC2626]">
                <Lock className="w-3.5 h-3.5 mr-1.5" /> Enhance CV to 75+ to Apply
              </Button>
            </Link>
          )}
          <Link href={ROUTES.app.applications.home}>
            <Button variant="accent" size="sm" className="rounded-xl bg-[#4F46E5] text-white text-xs font-bold">
              Application Tracker ({state.applications?.length || 0}) &rarr;
            </Button>
          </Link>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {oppTabs.map((t) => (
          <Link
            key={t.label}
            href={t.href}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${
              t.active
                ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                : 'bg-white text-[#475569] border-slate-200 hover:border-[#4F46E5]/50'
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {/* Search + 5 Filter Strip Chips */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#475569] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search job titles, companies, or skills..."
            className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-300 bg-white text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTER_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setSelectedChip(chip)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                selectedChip === chip
                  ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                  : 'bg-white text-[#475569] border-slate-200 hover:border-[#4F46E5]/50'
              }`}
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: Ready to Apply */}
      {readyToApply.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold uppercase text-[#1E293B] flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#4F46E5]" />
              Ready to Apply ({readyToApply.length})
            </h2>
            <span className="text-xs font-semibold text-[#16A34A]">Exact Goal Alignment</span>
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
              1–2 Skills Away ({oneTwoSkillsAway.length})
            </h2>
            <span className="text-xs font-semibold text-[#475569]">Clear missing skills to boost match</span>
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
              Trending Internships &amp; Campus Roles ({trendingInternships.length})
            </h2>
            <Link href={ROUTES.app.opportunities.internships} className="text-xs font-bold text-[#4F46E5] hover:underline">
              View All Internships &rarr;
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
