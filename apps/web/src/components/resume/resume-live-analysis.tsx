'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { AlertCircle, BookOpen, Briefcase, CheckCircle2, ExternalLink, RefreshCw, Sparkles, TrendingUp } from 'lucide-react';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export interface LiveMatchItem {
  job_id: string;
  company_name: string;
  job_title: string;
  employment_type?: string;
  location?: string;
  work_mode?: string;
  experience_requirements?: string | null;
  education_requirements?: string | null;
  posted_at?: string | null;
  availability_status?: string;
  source_name?: string;
  original_application_url?: string;
  match_score: number | null;
  insufficient_data?: boolean;
  matched_skills?: Array<{ skill_id: string; canonical_name?: string; origins: string[] }>;
  missing_or_unconfirmed_skills?: Array<{
    skill_id: string;
    canonical_name: string;
    requirement_type: string;
    learning_resource?: { topic_id: string; title: string; provider: string; url: string; learning_hub_href: string } | null;
  }>;
  additional_skills?: Array<{ skill_id: string; canonical_name: string }>;
  explanation?: string;
}

interface ResumeLiveAnalysisProps {
  confirmedSkills: string[];
  matches: LiveMatchItem[];
  feedState: string;
  lastSyncedAt?: string | null;
  loading: boolean;
  onRefresh: () => void;
}

export const ResumeLiveAnalysis: React.FC<ResumeLiveAnalysisProps> = ({
  confirmedSkills,
  matches,
  feedState,
  lastSyncedAt,
  loading,
  onRefresh,
}) => {
  const analysis = useMemo(() => {
    const matchedCounts = new Map<string, number>();
    const missingCounts = new Map<string, { name: string; count: number; href?: string }>();
    const demandCounts = new Map<string, number>();

    for (const job of matches) {
      for (const m of job.matched_skills || []) {
        const label = m.canonical_name || m.skill_id;
        matchedCounts.set(label, (matchedCounts.get(label) || 0) + 1);
        demandCounts.set(label, (demandCounts.get(label) || 0) + 1);
      }
      for (const miss of job.missing_or_unconfirmed_skills || []) {
        const prev = missingCounts.get(miss.skill_id);
        missingCounts.set(miss.skill_id, {
          name: miss.canonical_name || miss.skill_id,
          count: (prev?.count || 0) + 1,
          href: prev?.href || miss.learning_resource?.learning_hub_href,
        });
        demandCounts.set(miss.canonical_name || miss.skill_id, (demandCounts.get(miss.canonical_name || miss.skill_id) || 0) + 1);
      }
    }

    const matchedList = Array.from(matchedCounts.entries()).sort((a, b) => b[1] - a[1]);
    const missingList = Array.from(missingCounts.entries())
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.count - a.count);
    const additionalSet = new Set<string>(
      (matches[0]?.additional_skills || []).map((a) => a.canonical_name || a.skill_id)
    );
    const topDemand = Array.from(demandCounts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8);

    return {
      matchedList,
      missingList,
      additionalList:
        additionalSet.size > 0
          ? Array.from(additionalSet)
          : confirmedSkills.filter((s) => !matchedCounts.has(s)),
      topDemand,
    };
  }, [matches, confirmedSkills]);

  const topJobs = useMemo(
    () => matches.filter((m) => (m.employment_type || 'FULL_TIME') !== 'INTERNSHIP').slice(0, 3),
    [matches]
  );
  const topInternships = useMemo(
    () => matches.filter((m) => m.employment_type === 'INTERNSHIP').slice(0, 3),
    [matches]
  );

  return (
    <div className="space-y-6">
      {/* AREA 4 — SKILL ANALYSIS & MARKET DEMAND */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <Badge variant="yellow">Area 4 &bull; Skill Analysis</Badge>
            <h2 className="font-display text-xl font-bold uppercase text-[#1E293B] mt-1">
              Matched, Missing &amp; Live Opportunity Demand
            </h2>
            <p className="text-xs text-[#475569]">
              Computed from your confirmed skills and {matches.length} currently synced live opportunities.
              {lastSyncedAt ? ` Last sync: ${new Date(lastSyncedAt).toLocaleString()}.` : ''}
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={onRefresh} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Live Analysis
          </Button>
        </div>

        {matches.length === 0 ? (
          <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5 text-[#475569]">
              <AlertCircle className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" />
              <span>
                {feedState === 'FEED_UNAVAILABLE'
                  ? 'Live job feed is temporarily unavailable, so market skill demand cannot currently be verified. No synthetic listings were substituted.'
                  : 'Confirm your skills above or refresh the live feed to see opportunity demand analysis.'}
              </span>
            </div>
            <Link href={ROUTES.app.learning.home}>
              <Button type="button" variant="outline" size="sm">
                Explore Learning Hub &rarr;
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
              <div className="font-bold uppercase tracking-wider text-[10px] text-emerald-900">
                Matched Skills ({analysis.matchedList.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {analysis.matchedList.slice(0, 8).map(([skill, cnt]) => (
                  <span key={skill} className="px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-[11px] font-bold text-emerald-900">
                    &#10003; {skill} ({cnt})
                  </span>
                ))}
                {analysis.matchedList.length === 0 && (
                  <span className="text-emerald-900/70">Confirm extracted skills to see matches.</span>
                )}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-2">
              <div className="font-bold uppercase tracking-wider text-[10px] text-amber-900">
                Missing / Unconfirmed ({analysis.missingList.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {analysis.missingList.slice(0, 8).map((item) => (
                  <Link
                    key={item.id}
                    href={item.href || ROUTES.app.learning.home}
                    className="px-2 py-0.5 rounded-full bg-white border border-amber-300 text-[11px] font-bold text-amber-950 hover:bg-amber-100 inline-flex items-center gap-1"
                    title="Open Learning Hub resource"
                  >
                    {item.name} ({item.count}) <BookOpen className="w-2.5 h-2.5" />
                  </Link>
                ))}
                {analysis.missingList.length === 0 && (
                  <span className="text-amber-900/70">No unconfirmed gaps detected across active roles.</span>
                )}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#EEF2FF]/70 border border-[#4F46E5]/20 space-y-2">
              <div className="font-bold uppercase tracking-wider text-[10px] text-[#1E293B]">
                Additional Profile Skills ({analysis.additionalList.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {analysis.additionalList.slice(0, 8).map((skill) => (
                  <span key={skill} className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-[#1E293B]">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2">
              <div className="font-bold uppercase tracking-wider text-[10px] text-[#475569] flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-[#4F46E5]" /> Live Opportunity Demand
              </div>
              <div className="space-y-1">
                {analysis.topDemand.slice(0, 5).map(([skill, cnt]) => (
                  <div key={skill} className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#1E293B] truncate">{skill}</span>
                    <span className="font-mono text-[#475569]">
                      {cnt}/{matches.length} ({Math.round((cnt / matches.length) * 100)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* AREA 5 — LIVE JOB & INTERNSHIP MATCHING PREVIEW */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <Badge variant="yellow">Area 5 &bull; Live Jobs &amp; Internships</Badge>
            <h2 className="font-display text-xl font-bold uppercase text-[#1E293B] mt-1">
              Real-Time Job &amp; Internship Matches
            </h2>
            <p className="text-xs text-[#475569]">
              Matches your confirmed resume skills and R1 evidence against live synced employer listings.
            </p>
          </div>
          <Link href={ROUTES.app.resume.jobMatch}>
            <Button variant="accent" size="sm" className="rounded-xl bg-[#4F46E5] text-white">
              <Briefcase className="w-3.5 h-3.5 mr-1.5" /> Open Full Job Matches &amp; Filters &rarr;
            </Button>
          </Link>
        </div>

        {matches.length === 0 ? (
          <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200 text-xs text-[#475569] flex items-center justify-between gap-3">
            <span>
              {feedState === 'FEED_UNAVAILABLE'
                ? 'Live opportunity sources could not be reached. Please retry synchronization shortly.'
                : 'No live job or internship matches available for your current filters.'}
            </span>
            <Link href={ROUTES.app.resume.jobMatch} className="font-bold text-[#4F46E5] underline shrink-0">
              Open Job Matches &rarr;
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Relevant Live Jobs */}
            <div className="space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#1E293B] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#4F46E5]" /> Top Live Jobs ({topJobs.length})
              </div>
              {topJobs.length === 0 ? (
                <p className="text-xs text-[#475569] p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                  No active full-time listings in the current sync batch.
                </p>
              ) : (
                topJobs.map((job) => (
                  <div key={job.job_id} className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-[#1E293B]">{job.job_title}</div>
                        <div className="text-[11px] font-semibold text-[#475569]">
                          {job.company_name} &bull; {job.location || 'Unspecified'} &bull; {job.source_name || 'Live Feed'}
                        </div>
                      </div>
                      <Badge variant={job.match_score !== null && job.match_score >= 60 ? 'yellow' : 'rose'}>
                        {job.match_score !== null ? `${job.match_score}% Match` : 'Check Listing'}
                      </Badge>
                    </div>
                    {job.explanation && <p className="text-[11px] text-[#475569]">{job.explanation}</p>}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-[#475569]">
                        Missing:{' '}
                        {(job.missing_or_unconfirmed_skills || [])
                          .slice(0, 3)
                          .map((m) => m.canonical_name)
                          .join(', ') || 'None'}
                      </span>
                      {job.original_application_url && (
                        <a
                          href={job.original_application_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#4F46E5] hover:underline"
                        >
                          Original Posting <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Relevant Live Internships */}
            <div className="space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#1E293B] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" /> Top Live Internships ({topInternships.length})
              </div>
              {topInternships.length === 0 ? (
                <p className="text-xs text-[#475569] p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                  No genuine active internship listings were reported by connected sources in this sync (none are fabricated).
                </p>
              ) : (
                topInternships.map((intern) => (
                  <div key={intern.job_id} className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-[#1E293B]">{intern.job_title}</div>
                        <div className="text-[11px] font-semibold text-[#475569]">
                          {intern.company_name} &bull; {intern.location || 'Unspecified'} &bull; {intern.source_name || 'Live Feed'}
                        </div>
                      </div>
                      <Badge variant={intern.match_score !== null && intern.match_score >= 60 ? 'yellow' : 'rose'}>
                        {intern.match_score !== null ? `${intern.match_score}% Match` : 'Check Listing'}
                      </Badge>
                    </div>
                    {intern.explanation && <p className="text-[11px] text-[#475569]">{intern.explanation}</p>}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-[#475569]">
                        Missing:{' '}
                        {(intern.missing_or_unconfirmed_skills || [])
                          .slice(0, 3)
                          .map((m) => m.canonical_name)
                          .join(', ') || 'None'}
                      </span>
                      {intern.original_application_url && (
                        <a
                          href={intern.original_application_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#4F46E5] hover:underline"
                        >
                          Original Posting <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
