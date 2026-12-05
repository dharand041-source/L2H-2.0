'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search } from 'lucide-react';
import {
  getOpportunitiesByRole,
  calculateExplainableMatch,
} from '@/lib/data/opportunities-data';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { WellfoundJobCard } from '@/components/opportunities/wellfound-job-card';
import { ROUTES } from '@/lib/routes';

export default function OpportunitiesJobsPage() {
  const { state } = useCandidateState();
  const activeRoleSlug = state.targetCareerSlug || 'full-stack-developer';
  const currentRole = getCareerBySlug(activeRoleSlug);

  const [remoteOnly, setRemoteOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const { exactMatches, relatedMatches } = getOpportunitiesByRole(activeRoleSlug, 'FULL_TIME');
  const appliedIds = useMemo(
    () => new Set((state.applications || []).map((a) => a.opportunityId)),
    [state.applications]
  );

  const filterList = (items: typeof exactMatches) => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((job) => {
      if (remoteOnly && !job.isRemote) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.companyName.toLowerCase().includes(q) ||
        job.requiredSkills.some((s) => s.toLowerCase().includes(q))
      );
    });
  };

  const filteredExact = filterList(exactMatches);
  const filteredRelated = filterList(relatedMatches).slice(0, 6);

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
          Full-Time Jobs ({filteredExact.length} Exact Matches)
        </h1>
        <p className="text-sm sm:text-base text-[#475569] mt-1">
          Direct applications unlock at ATS Verified (75+) with a personalized Note to Hiring Manager.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-4 flex flex-col sm:flex-row items-center gap-3 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-[#475569] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search job roles or companies..."
            className="w-full h-10 pl-11 pr-4 rounded-xl border border-slate-300 text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
          />
        </div>
        <button
          type="button"
          onClick={() => setRemoteOnly(!remoteOnly)}
          className={`px-4 py-2 rounded-full text-xs font-bold border ${
            remoteOnly
              ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
              : 'bg-white text-[#475569] border-slate-200'
          }`}
        >
          Remote Only
        </button>
      </div>

      <div className="space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
          Ready to Apply ({filteredExact.length})
        </h2>
        {filteredExact.map((job) => (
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

      {filteredRelated.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
            Adjacent Opportunities (1–2 Skills Away)
          </h2>
          {filteredRelated.map((job) => (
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
