'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  CheckCircle2,
  Kanban,
  Mic,
  Search,
  Sparkles,
} from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ApplicationStore, ApplicationRecord, ApplicationStatus } from '@/lib/applications';

const PIPELINE_STEPS: Array<{ status: ApplicationStatus; label: string }> = [
  { status: 'APPLIED', label: 'Applied' },
  { status: 'SCREENING', label: 'Resume Viewed' },
  { status: 'INTERVIEW', label: 'Interview Scheduled' },
  { status: 'OFFER', label: 'Offer' },
];

export default function ApplicationsHubPage() {
  const { state, updateApplicationStatus } = useCandidateState();
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'ALL' | ApplicationStatus>('ALL');
  const [savedNotes, setSavedNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem('l2h_application_notes_v1');
      if (raw) setSavedNotes(JSON.parse(raw));
    } catch {}
  }, []);

  const allApplications: ApplicationRecord[] = useMemo(() => {
    const storeList = ApplicationStore.getApplications();
    const stateList = state.applications || [];
    const byId = new Map<string, ApplicationRecord>();
    [...storeList, ...stateList].forEach((a) => byId.set(a.id, a));
    return Array.from(byId.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [state.applications]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allApplications.filter((app) => {
      if (stageFilter !== 'ALL' && app.status !== stageFilter) return false;
      if (!q) return true;
      return (
        app.title.toLowerCase().includes(q) ||
        app.company.toLowerCase().includes(q) ||
        (app.location || '').toLowerCase().includes(q)
      );
    });
  }, [allApplications, stageFilter, searchQuery]);

  const countByStage = (status: ApplicationStatus) =>
    allApplications.filter((a) => a.status === status).length;

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <Badge variant="yellow">Pipeline Progress &bull; Applied to Offer</Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
            Application Tracker
          </h1>
          <p className="text-sm sm:text-base text-[#475569] max-w-2xl">
            Track submitted applications across Applied &rarr; Resume Viewed &rarr; Interview Scheduled &rarr; Offer, and launch role-tailored Interview Prep directly per job.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link href={ROUTES.app.applications.kanban}>
            <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold">
              <Kanban className="w-3.5 h-3.5 mr-1.5" /> Kanban View
            </Button>
          </Link>
          <Link href={ROUTES.app.opportunities.jobs}>
            <Button variant="accent" size="sm" className="rounded-xl bg-[#4F46E5] text-white text-xs font-bold">
              Find More Jobs &rarr;
            </Button>
          </Link>
        </div>
      </div>

      {/* 4 Pipeline Summary Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {PIPELINE_STEPS.map((step) => {
          const active = stageFilter === step.status;
          return (
            <button
              key={step.status}
              type="button"
              onClick={() => setStageFilter(active ? 'ALL' : step.status)}
              className={`text-left p-5 rounded-3xl border-2 transition-all ${
                active
                  ? 'border-[#4F46E5] bg-[#EEF2FF]'
                  : 'border-slate-200 bg-white hover:border-[#4F46E5]/40'
              }`}
            >
              <div className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                {step.label}
              </div>
              <div className="font-display text-3xl font-bold text-[#1E293B] mt-1">
                {countByStage(step.status)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Search Strip */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 flex flex-col sm:flex-row items-center gap-3 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-[#475569] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search company or job title..."
            className="w-full h-10 pl-11 pr-4 rounded-xl border border-slate-300 text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
          />
        </div>
        <button
          type="button"
          onClick={() => setStageFilter('ALL')}
          className={`px-4 py-2 rounded-full text-xs font-bold border ${
            stageFilter === 'ALL'
              ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
              : 'bg-white text-[#475569] border-slate-200'
          }`}
        >
          All ({allApplications.length})
        </button>
      </div>

      {/* Applications List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4">
          <div className="inline-flex p-4 rounded-2xl bg-[#EEF2FF] text-[#4F46E5]">
            <Briefcase className="w-8 h-8" />
          </div>
          <h2 className="font-display text-2xl font-bold uppercase text-[#1E293B]">
            No Applications Recorded Yet
          </h2>
          <p className="text-sm text-[#475569] max-w-md mx-auto">
            Verify your resume above 75+ in ATS Studio and submit your tailored Hiring Manager note on Jobs &amp; Opportunities.
          </p>
          <Link href={ROUTES.app.opportunities.home}>
            <Button variant="accent" className="rounded-xl bg-[#4F46E5] text-white font-bold">
              Browse Ready-to-Apply Jobs &rarr;
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const note = savedNotes[app.opportunityId];
            return (
              <div
                key={app.id}
                className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl font-bold uppercase text-[#1E293B]">
                        {app.title}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EEF2FF] text-[#4F46E5]">
                        {PIPELINE_STEPS.find((p) => p.status === app.status)?.label || app.status}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[#475569]">
                      <strong className="text-[#1E293B]">{app.company}</strong> &bull; {app.location || 'Remote'} &bull; Match Score: {app.compatibilityScore || 80}%
                    </div>
                  </div>

                  {/* Direct Interview Prep Launch with ?jobId= */}
                  <Link
                    href={`${ROUTES.app.interview.mock}?jobId=${encodeURIComponent(
                      app.opportunityId
                    )}`}
                  >
                    <Button
                      variant="accent"
                      size="sm"
                      className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold shrink-0"
                    >
                      <Mic className="w-3.5 h-3.5 mr-1.5" />
                      Prep Interview for This Job &rarr;
                    </Button>
                  </Link>
                </div>

                {note && (
                  <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200 text-xs text-[#475569]">
                    <span className="font-bold text-[#1E293B]">Note to Hiring Manager: </span>
                    {note}
                  </div>
                )}

                {/* Pipeline Stepper Actions */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#475569] mr-1">
                    Update Stage:
                  </span>
                  {PIPELINE_STEPS.map((st) => {
                    const isCurrent = app.status === st.status;
                    return (
                      <button
                        key={st.status}
                        type="button"
                        onClick={() =>
                          updateApplicationStatus({
                            applicationId: app.id,
                            newStatus: st.status,
                          })
                        }
                        className={`px-3 py-1 rounded-full text-xs font-bold border transition-all inline-flex items-center gap-1 ${
                          isCurrent
                            ? 'bg-[#16A34A] text-white border-[#16A34A]'
                            : 'bg-white text-[#475569] border-slate-200 hover:border-[#4F46E5]'
                        }`}
                      >
                        {isCurrent && <CheckCircle2 className="w-3 h-3" />}
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
