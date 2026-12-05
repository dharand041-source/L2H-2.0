'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import {
  getOpportunitiesByRole,
  calculateExplainableMatch,
} from '@/lib/data/opportunities-data';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { WellfoundJobCard } from '@/components/opportunities/wellfound-job-card';
import { ROUTES } from '@/lib/routes';

export default function OpportunitiesInternshipsPage() {
  const { state } = useCandidateState();
  const activeRoleSlug = state.targetCareerSlug || 'full-stack-developer';
  const currentRole = getCareerBySlug(activeRoleSlug);

  const { exactMatches, relatedMatches } = getOpportunitiesByRole(activeRoleSlug, 'INTERNSHIP');
  const appliedIds = useMemo(
    () => new Set((state.applications || []).map((a) => a.opportunityId)),
    [state.applications]
  );

  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <Link
          href={ROUTES.app.opportunities.home}
          className="text-xs font-bold uppercase text-[#1E293B] hover:text-[#4F46E5] flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Opportunities
        </Link>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#4F46E5]">
          Goal: {currentRole?.title || activeRoleSlug}
        </span>
      </div>

      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
          Trending Internships &amp; Campus Roles
        </h1>
        <p className="text-sm sm:text-base text-[#475569] mt-1">
          Campus placement internships, early-career fellowships, and trainee roles calibrated to{' '}
          <strong className="text-[#1E293B]">{currentRole?.title}</strong>.
        </p>
      </div>

      <div className="space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
          Exact Role Internships ({exactMatches.length})
        </h2>
        {exactMatches.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-[#475569]">
            Showing trending cross-category internships below.
          </div>
        ) : (
          exactMatches.map((job) => (
            <WellfoundJobCard
              key={job.id}
              job={job}
              match={calculateExplainableMatch(job, state.skills, activeRoleSlug)}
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
            More Campus &amp; Fresher Tracks ({relatedMatches.length})
          </h2>
          {relatedMatches.map((job) => (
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
