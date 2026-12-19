'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bookmark, Building2 } from 'lucide-react';
import { calculateExplainableMatch } from '@/lib/data/opportunities-data';
import { useCandidateState } from '@/lib/data/state-store';
import {
  useAllOpportunities,
  useSavedOpportunities,
} from '@/lib/opportunities/opportunity-utils';
import { OpportunitiesSubTabs } from '@/components/opportunities/opportunities-subtabs';
import { WellfoundJobCard } from '@/components/opportunities/wellfound-job-card';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';

export default function SavedOpportunitiesPage() {
  const { state } = useCandidateState();
  const { opportunities } = useAllOpportunities();
  const { savedIds } = useSavedOpportunities();

  const activeRoleSlug = state.targetCareerSlug || 'full-stack-developer';
  const appliedIds = useMemo(
    () => new Set((state.applications || []).map((a) => a.opportunityId)),
    [state.applications]
  );

  const savedJobs = useMemo(
    () => opportunities.filter((o) => savedIds.includes(o.id)),
    [opportunities, savedIds]
  );

  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <Link
          href={ROUTES.app.opportunities.home}
          className="text-xs font-bold uppercase text-[#1E293B] hover:text-[#4F46E5] flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> Opportunities Hub
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href={ROUTES.app.applications.home}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#4F46E5] text-white hover:bg-[#4338CA]"
          >
            Open Application Tracker &rarr;
          </Link>
          <Link
            href={ROUTES.app.employer.home}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-white border border-slate-200 text-[#4F46E5] hover:border-[#4F46E5]"
          >
            <Building2 className="w-3.5 h-3.5" /> Employer Portal
          </Link>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#4F46E5]">
            {savedJobs.length} Bookmarked
          </span>
        </div>
      </div>

      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
          Saved Opportunities
        </h1>
        <p className="text-sm sm:text-base text-[#475569] mt-1">
          Jobs and internships bookmarked for eligibility verification, resume tailoring, and direct application.
        </p>
      </div>

      <OpportunitiesSubTabs activeTab="saved" />

      {savedJobs.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center mx-auto">
            <Bookmark className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold uppercase text-[#1E293B]">
            No Saved Opportunities Yet
          </h2>
          <p className="text-xs sm:text-sm text-[#475569] max-w-md mx-auto">
            Click <strong>Save</strong> on any opportunity card in Jobs or Internships to bookmark it here and sync with your tracker.
          </p>
          <div>
            <Link href={ROUTES.app.opportunities.home}>
              <Button variant="accent" size="sm" className="rounded-xl bg-[#4F46E5] text-white text-xs font-bold px-5">
                Browse Opportunities &rarr;
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {savedJobs.map((job) => (
            <WellfoundJobCard
              key={job.id}
              job={job}
              match={calculateExplainableMatch(job, state.skills, activeRoleSlug)}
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
