'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  AlertCircle,
  Award,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { OPPORTUNITIES_CATALOG, OpportunityItem } from '@/lib/data/opportunities-data';
import { SavedOpportunitiesStore } from '@/lib/data/activity-stores';
import { ApplicationStore } from '@/lib/applications';
import { ResumeStore, ResumeVersion } from '@/lib/resume';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  R2ExtractedSkill,
  R2JobMatchResult,
  extractR2SkillsTS,
  matchLearnerToJobTS,
} from '@/lib/r2/r2-engine';

const R2_SKILLS_STORAGE_KEY = 'l2h_r2_learner_skills_v1';
const R2_LEARNING_STEPS_STORAGE_KEY = 'l2h_r2_learning_steps_v1';

interface CareerRoleSummary {
  slug: string;
  title: string;
  required_skills?: string[];
  preferred_skills?: string[];
}

interface UnifiedMatchedSkill {
  skill_id: string;
  origins: string[];
}

interface UnifiedJobMatchItem {
  job_id: string;
  company_name: string;
  job_title: string;
  location?: string;
  work_mode?: string;
  experience_level?: string;
  description?: string;
  original_application_url?: string;
  source_name?: string;
  last_verified_at?: string;
  match_score: number | null;
  weights_model?: string;
  breakdown?: {
    required_40: number;
    verified_evidence_20: number;
    experience_education_15: number;
    role_alignment_15: number;
    location_work_10: number;
  };
  required_skills?: string[];
  matched_skills?: UnifiedMatchedSkill[];
  missing_skills?: string[];
}

export default function ResumeJobMatchPage() {
  const { state } = useCandidateState();
  const [activeVersion, setActiveVersion] = useState<ResumeVersion | null>(null);
  const [learnerSkills, setLearnerSkills] = useState<string[]>([]);
  const [matches, setMatches] = useState<R2JobMatchResult[]>([]);
  const [unifiedMatches, setUnifiedMatches] = useState<UnifiedJobMatchItem[]>([]);
  const [savedJobIds, setSavedJobIds] = useState<Record<string, boolean>>({});
  const [savingJobId, setSavingJobId] = useState<string | null>(null);
  const [careerRoles, setCareerRoles] = useState<CareerRoleSummary[]>([]);
  const [selectedRoleSlug, setSelectedRoleSlug] = useState<string>(state.targetCareerSlug || '');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'COMPARE_3' | 'UNIFIED_5' | 'ALL'>('COMPARE_3');
  const [loading, setLoading] = useState<boolean>(false);
  const [actionBanner, setActionBanner] = useState<{ type: 'success' | 'error'; message: string; linkHref?: string; linkLabel?: string } | null>(null);
  const [selectedGapJobId, setSelectedGapJobId] = useState<string | null>(null);

  const userId = state.user.email || state.user.id || 'demo-learner';

  const resolveLearnerSkillList = useCallback(async (): Promise<string[]> => {
    let skills: string[] = [];

    if (typeof window !== 'undefined') {
      try {
        const storedRaw = localStorage.getItem(R2_SKILLS_STORAGE_KEY);
        if (storedRaw) {
          const parsed = JSON.parse(storedRaw) as R2ExtractedSkill[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            skills = parsed
              .filter((s) => s.is_confirmed !== false)
              .map((s) => s.skill_id || s.canonical_name);
          }
        }
      } catch {}
    }

    try {
      const res = await fetch(`/api/r2/learner/skills?user_id=${encodeURIComponent(userId)}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.skills) && data.skills.length > 0) {
          skills = data.skills
            .filter((s: R2ExtractedSkill) => s.is_confirmed !== false)
            .map((s: R2ExtractedSkill) => s.skill_id || s.canonical_name);
        }
      }
    } catch {}

    if (skills.length === 0) {
      const active = ResumeStore.getActiveVersion();
      if (active?.rawText) {
        skills = extractR2SkillsTS(active.rawText, 'RESUME').map((s) => s.skill_id);
      }
    }

    // Include completed verified R1/R2 practice skills if present in state
    const unique = Array.from(new Set(skills));
    return unique;
  }, [userId]);

  const runMatching = useCallback(
    async (roleFilter?: string) => {
      setLoading(true);
      setActionBanner(null);
      const active = ResumeStore.getActiveVersion();
      setActiveVersion(active);

      const resolvedSkills = await resolveLearnerSkillList();
      setLearnerSkills(resolvedSkills);

      if (!active && resolvedSkills.length === 0) {
        setMatches([]);
        setLoading(false);
        return;
      }

      const pool: OpportunityItem[] = roleFilter
        ? OPPORTUNITIES_CATALOG.filter((j) => j.roleSlug === roleFilter)
        : OPPORTUNITIES_CATALOG;

      const jobsPayload = (pool.length > 0 ? pool : OPPORTUNITIES_CATALOG).slice(0, 24).map((j) => ({
        job_id: j.id,
        job_title: j.title,
        company_name: j.companyName,
        location: j.location,
        work_mode: j.workMode || (j.isRemote ? 'Remote' : 'Onsite'),
        employment_type: j.employmentType,
        source_name: j.source,
        last_verified_at: j.lastVerifiedAt,
        original_application_url: j.applyUrl || j.sourceUrl,
        required_skills: j.requiredSkills,
        preferred_skills: [],
        description: j.description,
      }));

      try {
        const [r2Res, unifiedRes] = await Promise.all([
          fetch('/api/r2/jobs/match', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_id: userId,
              learner_skills: resolvedSkills,
              target_role_slug: roleFilter || undefined,
              custom_jobs: jobsPayload,
              limit: 15,
            }),
          }),
          fetch('/api/jobs/unified-match', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              user_id: userId,
              target_role_slug: roleFilter || undefined,
              custom_jobs: jobsPayload.map((jp, idx) => ({
                ...jp,
                role_slug: (pool.length > 0 ? pool : OPPORTUNITIES_CATALOG)[idx]?.roleSlug || roleFilter || '',
                fresher_eligible: (pool.length > 0 ? pool : OPPORTUNITIES_CATALOG)[idx]?.isFresherEligible ?? true,
              })),
              limit: 15,
            }),
          }),
        ]);

        if (unifiedRes.ok) {
          const uData = await unifiedRes.json();
          if (Array.isArray(uData?.matches)) {
            setUnifiedMatches(uData.matches);
          }
        }

        const data = await r2Res.json();
        if (r2Res.ok && Array.isArray(data.matches)) {
          setMatches(data.matches);
          const defaultThree = data.matches.slice(0, 3).map((m: R2JobMatchResult) => m.job_id);
          setCompareIds((prev) => (prev.length === 3 ? prev : defaultThree));
          setSelectedGapJobId((prev) => prev || defaultThree[0] || null);
        } else {
          throw new Error(data?.error || 'Matching API returned unexpected response');
        }
      } catch {
        const fallbackMatches = jobsPayload
          .map((job) => matchLearnerToJobTS(resolvedSkills, job))
          .sort((a, b) => (b.match_score ?? -1) - (a.match_score ?? -1));
        setMatches(fallbackMatches);
        const defaultThree = fallbackMatches.slice(0, 3).map((m) => m.job_id);
        setCompareIds(defaultThree);
        setSelectedGapJobId((prev) => prev || defaultThree[0] || null);
      } finally {
        setLoading(false);
      }
    },
    [resolveLearnerSkillList, userId]
  );

  useEffect(() => {
    fetch('/api/r2/career-roles')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.roles)) {
          setCareerRoles(data.roles);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch(`/api/applications/tracker?user_id=${encodeURIComponent(userId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.applications)) {
          const map: Record<string, boolean> = {};
          for (const a of data.applications) {
            if (a.job_id) map[a.job_id] = true;
          }
          setSavedJobIds(map);
        }
      })
      .catch(() => {});
  }, [userId]);

  useEffect(() => {
    runMatching(selectedRoleSlug);
  }, [runMatching, selectedRoleSlug]);

  const handleSaveToTracker = async (job: {
    job_id: string;
    company_name: string;
    job_title: string;
    location?: string;
    work_mode?: string;
    original_application_url?: string;
  }) => {
    setSavingJobId(job.job_id);
    setActionBanner(null);
    try {
      const res = await fetch('/api/applications/tracker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          job_id: job.job_id,
          company_name: job.company_name,
          job_title: job.job_title,
          role_slug: selectedRoleSlug || '',
          location: job.location || '',
          work_mode: job.work_mode || '',
          original_job_link: job.original_application_url || '',
          status: 'SAVED',
        }),
      });
      if (res.ok) {
        if (!SavedOpportunitiesStore.isSaved(job.job_id)) {
          SavedOpportunitiesStore.toggle(job.job_id);
        }
        if (!ApplicationStore.findExistingApplicationByJobId(job.job_id)) {
          ApplicationStore.saveJobAsApplication({
            opportunityId: job.job_id,
            company: job.company_name,
            title: job.job_title,
            location: job.location || 'Remote',
            workMode: job.work_mode || 'Remote',
            careerRoleSlug: selectedRoleSlug || '',
            applyUrl: job.original_application_url,
          });
        }
        setSavedJobIds((prev) => ({ ...prev, [job.job_id]: true }));
        setActionBanner({
          type: 'success',
          message: `Saved "${job.job_title}" at ${job.company_name} to Saved Opportunities & Application Tracker (status: SAVED).`,
          linkHref: ROUTES.app.applications.home,
          linkLabel: 'Open Application Tracker',
        });
      } else {
        setActionBanner({
          type: 'error',
          message: 'Could not save job to Application Tracker right now.',
        });
      }
    } catch {
      setActionBanner({
        type: 'error',
        message: 'Could not reach Application Tracker API.',
      });
    } finally {
      setSavingJobId(null);
    }
  };

  const toggleCompareSelection = (jobId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(jobId)) {
        return prev.filter((id) => id !== jobId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), jobId];
      }
      return [...prev, jobId];
    });
  };

  const comparedThree = useMemo(() => {
    const selected = matches.filter((m) => compareIds.includes(m.job_id));
    if (selected.length > 0) return selected.slice(0, 3);
    return matches.slice(0, 3);
  }, [matches, compareIds]);

  const activeGapJob = useMemo(
    () => matches.find((m) => m.job_id === selectedGapJobId) || comparedThree[0] || null,
    [matches, selectedGapJobId, comparedThree]
  );

  const handleAddToLearningPath = async (match: R2JobMatchResult) => {
    try {
      let existingSteps: any[] = [];
      if (typeof window !== 'undefined') {
        try {
          existingSteps = JSON.parse(localStorage.getItem(R2_LEARNING_STEPS_STORAGE_KEY) || '[]');
          if (!Array.isArray(existingSteps)) existingSteps = [];
        } catch {
          existingSteps = [];
        }
      }

      const res = await fetch('/api/r2/learning-path/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          learner_skills: learnerSkills,
          missing_required_skills: match.missing_required_skills,
          missing_preferred_skills: match.missing_preferred_skills,
          existing_step_ids: existingSteps.map((s) => s.step_id),
        }),
      });
      const data = await res.json();
      const newSteps = Array.isArray(data?.steps) ? data.steps : [];
      const merged = [...existingSteps, ...newSteps];

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(R2_LEARNING_STEPS_STORAGE_KEY, JSON.stringify(merged));
        } catch {}
      }

      setActionBanner({
        type: 'success',
        message:
          newSteps.length > 0
            ? `Added ${newSteps.length} prioritized learning step(s) from "${match.job_title}" gaps to your Learning Roadmap.`
            : `All missing skills from "${match.job_title}" are already queued in your Learning Roadmap.`,
      });
    } catch {
      setActionBanner({
        type: 'error',
        message: 'Could not update the learning path right now. Please try again.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.resume.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Back to Resume Studio
        </Link>
        <div className="flex items-center gap-2">
          <Badge variant="yellow">60 / 20 / 20 Transparent Matching Engine</Badge>
          <Link href={ROUTES.app.learning.roadmap}>
            <Button variant="outline" size="sm">
              <BookOpen className="w-3.5 h-3.5 mr-1.5" />
              Learning Path &rarr;
            </Button>
          </Link>
        </div>
      </div>

      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl uppercase text-brand-ink">
            Compare 1 Resume Against 3 Jobs
          </h1>
          <p className="text-sm text-brand-ink/80 mt-1">
            Matches your confirmed normalized skills ({learnerSkills.length} active) across Required (60 pts), Preferred (20 pts), and Related (20 pts) criteria.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedRoleSlug}
            onChange={(e) => setSelectedRoleSlug(e.target.value)}
            aria-label="Filter target career role"
            className="h-9 px-3 border-[1.5px] border-brand-ink bg-white text-xs font-bold text-brand-ink"
          >
            <option value="">All Roles (Cross-Role Discovery)</option>
            {careerRoles.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.title}
              </option>
            ))}
          </select>

          <Button
            type="button"
            variant={viewMode === 'COMPARE_3' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setViewMode('COMPARE_3')}
          >
            <Layers className="w-3.5 h-3.5 mr-1.5" />
            3-Job Comparison
          </Button>
          <Button
            type="button"
            variant={viewMode === 'UNIFIED_5' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setViewMode('UNIFIED_5')}
          >
            <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
            5-Factor Unified ({unifiedMatches.length})
          </Button>
          <Button
            type="button"
            variant={viewMode === 'ALL' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setViewMode('ALL')}
          >
            All Matches ({matches.length})
          </Button>
          <Button
            type="button"
            variant="accent"
            size="sm"
            disabled={loading}
            onClick={() => runMatching(selectedRoleSlug)}
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Recalculate Match
          </Button>
        </div>
      </div>

      {/* Action / Status Notification */}
      {actionBanner && (
        <div
          className={`p-3 border-[1.5px] text-xs font-bold flex items-center justify-between gap-3 ${
            actionBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-700 text-emerald-900'
              : 'bg-red-50 border-red-700 text-red-900'
          }`}
        >
          <span>{actionBanner.message}</span>
          <Link href={actionBanner.linkHref || ROUTES.app.learning.roadmap} className="underline uppercase">
            {actionBanner.linkLabel || 'Open Learning Path'} &rarr;
          </Link>
        </div>
      )}

      {!activeVersion && learnerSkills.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">No Active Resume or Skill Profile Found</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            Upload a PDF/DOCX/TXT resume or confirm your canonical skills in the Resume Studio to evaluate transparent 60/20/20 compatibility across jobs.
          </p>
          <Link href={ROUTES.app.resume.home}>
            <Button variant="primary">Go to Resume Studio &rarr;</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Active Skill Profile Pill Strip */}
          <Card className="p-4 space-y-2 bg-brand-paper">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-ink">
                Active Learner Profile Skills ({learnerSkills.length})
              </span>
              <Link href={ROUTES.app.resume.home} className="text-xs font-bold text-brand-orange underline">
                Edit / Confirm Skills &rarr;
              </Link>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {learnerSkills.map((sk) => (
                <span
                  key={sk}
                  className="px-2 py-0.5 border border-brand-ink/30 bg-white text-[11px] font-bold text-brand-ink"
                >
                  {sk}
                </span>
              ))}
            </div>
          </Card>

          {/* 3-JOB COMPARISON SIDE-BY-SIDE VIEW */}
          {viewMode === 'COMPARE_3' ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
              {comparedThree.map((m, idx) => (
                <Card key={m.job_id} accentBorder="orange" className="flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="yellow">Job {idx + 1}</Badge>
                      {m.insufficient_data || m.match_score === null ? (
                        <Badge variant="rose">Insufficient Data</Badge>
                      ) : (
                        <Badge variant={m.match_score >= 65 ? 'yellow' : 'rose'}>
                          {m.match_score}/100 &bull; {m.fit_label.replace('_', ' ')}
                        </Badge>
                      )}
                    </div>

                    <div>
                      <h2 className="font-display text-xl uppercase text-brand-ink leading-tight">
                        {m.job_title}
                      </h2>
                      <p className="text-xs font-bold text-brand-ink/70 mt-0.5">
                        {m.company_name} {m.location ? `• ${m.location}` : ''}
                      </p>
                      <div className="text-[11px] text-brand-ink/60 mt-1">
                        Source: {m.source_name || 'Live Feed'} &bull; {m.last_verified_at || 'Verified'}
                      </div>
                    </div>

                    {/* 60 / 20 / 20 Breakdown */}
                    {!m.insufficient_data && (
                      <div className="grid grid-cols-3 gap-1.5 text-center border border-brand-ink/15 p-2 bg-white">
                        <div>
                          <div className="text-[10px] font-bold uppercase text-brand-ink/60">Req (60)</div>
                          <div className="font-mono text-xs font-bold text-brand-ink">{m.breakdown.required_score}</div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase text-brand-ink/60">Pref (20)</div>
                          <div className="font-mono text-xs font-bold text-brand-ink">{m.breakdown.preferred_score}</div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase text-brand-ink/60">Rel (20)</div>
                          <div className="font-mono text-xs font-bold text-brand-ink">{m.breakdown.related_score}</div>
                        </div>
                      </div>
                    )}

                    <p className="text-xs text-brand-ink/80">{m.explanation}</p>

                    {/* Matched Skills */}
                    <div>
                      <div className="text-[10px] font-bold uppercase text-brand-ink/60 mb-1">
                        Matched Skills ({m.matched_skill_names.length})
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {m.matched_skill_names.slice(0, 6).map((name) => (
                          <span key={name} className="px-1.5 py-0.5 bg-emerald-100 text-emerald-900 text-[10px] font-bold">
                            &#10003; {name}
                          </span>
                        ))}
                        {m.matched_skill_names.length === 0 && (
                          <span className="text-[11px] text-brand-ink/60">None yet</span>
                        )}
                      </div>
                    </div>

                    {/* Top 3 Missing Skills Preview */}
                    <div>
                      <div className="text-[10px] font-bold uppercase text-brand-ink/60 mb-1">
                        Top 3 Skill Gaps
                      </div>
                      {m.top_three_missing_skills.length > 0 ? (
                        <ul className="space-y-1.5 text-xs">
                          {m.top_three_missing_skills.map((gap) => (
                            <li key={gap.skill_id} className="p-2 bg-amber-50 border border-brand-ink/15">
                              <div className="font-bold text-brand-ink">
                                {gap.rank}. {gap.skill_name}{' '}
                                <span className="text-[10px] uppercase text-brand-orange">({gap.priority})</span>
                              </div>
                              <div className="text-[11px] text-brand-ink/75">{gap.what_to_learn}</div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> No required or preferred gaps detected.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-brand-ink/15">
                    <Button
                      type="button"
                      variant={selectedGapJobId === m.job_id ? 'primary' : 'outline'}
                      size="sm"
                      fullWidth
                      onClick={() => setSelectedGapJobId(m.job_id)}
                    >
                      Open Full Skill-Gap Analysis
                    </Button>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="accent"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleAddToLearningPath(m)}
                      >
                        <Sparkles className="w-3 h-3 mr-1" /> Add Gaps
                      </Button>
                      <Button
                        type="button"
                        variant={savedJobIds[m.job_id] ? 'primary' : 'outline'}
                        size="sm"
                        disabled={savingJobId === m.job_id}
                        onClick={() => handleSaveToTracker(m)}
                      >
                        {savedJobIds[m.job_id] ? (
                          <><BookmarkCheck className="w-3 h-3 mr-1" /> Saved</>
                        ) : (
                          <><Bookmark className="w-3 h-3 mr-1" /> Track</>
                        )}
                      </Button>
                      {m.original_application_url && (
                        <a
                          href={m.original_application_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1"
                        >
                          <Button type="button" variant="outline" size="sm" fullWidth>
                            Apply <ExternalLink className="w-3 h-3 ml-1" />
                          </Button>
                        </a>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : viewMode === 'UNIFIED_5' ? (
            /* 5-FACTOR UNIFIED MATCHING VIEW (40% Req + 20% R1 Verified + 15% Exp/Edu + 15% Role + 10% Loc/Work) */
            <div className="space-y-4">
              <div className="p-4 rounded-3xl border border-slate-900/10 bg-brand-cream/70 shadow-editorial-sm text-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold uppercase text-brand-ink">5-Factor Weighted Profile Match:</span>{' '}
                  <span className="text-brand-ink/80">
                    Required Skills (40%) + Challenge-Verified Evidence (20%) + Experience/Education (15%) + Career Role Alignment (15%) + Location/Work Mode (10%).
                  </span>
                </div>
                <Link href={ROUTES.app.applications.home} className="font-bold underline uppercase text-brand-ink">
                  Open Application Tracker &rarr;
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {unifiedMatches.map((um) => (
                  <Card key={um.job_id} accentBorder="yellow" className="flex flex-col justify-between space-y-3">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        {um.match_score === null ? (
                          <Badge variant="rose">Insufficient Data</Badge>
                        ) : (
                          <Badge variant={um.match_score >= 65 ? 'yellow' : 'rose'}>
                            {um.match_score}/100 Unified Score
                          </Badge>
                        )}
                        <span className="text-xs font-semibold text-brand-ink/65">
                          {um.location || 'Remote'} &middot; {um.work_mode || 'Remote'}
                        </span>
                      </div>

                      <div>
                        <h2 className="font-display text-xl uppercase text-brand-ink">{um.job_title}</h2>
                        <p className="text-xs font-bold text-brand-ink/70">{um.company_name}</p>
                      </div>

                      {um.breakdown && (
                        <div className="grid grid-cols-5 gap-1.5 text-center text-[10px]">
                          <div className="p-2 rounded-2xl bg-brand-cream/65 border border-slate-900/10">
                            <div className="font-bold">{um.breakdown.required_40}/40</div>
                            <div className="text-brand-ink/60">Req</div>
                          </div>
                          <div className="p-2 rounded-2xl bg-[#A7F3D0]/55 border border-slate-900/10">
                            <div className="font-bold text-brand-ink">{um.breakdown.verified_evidence_20}/20</div>
                            <div className="text-brand-ink/70">Verified</div>
                          </div>
                          <div className="p-2 rounded-2xl bg-brand-cream/65 border border-slate-900/10">
                            <div className="font-bold">{um.breakdown.experience_education_15}/15</div>
                            <div className="text-brand-ink/60">Exp/Edu</div>
                          </div>
                          <div className="p-2 rounded-2xl bg-brand-cream/65 border border-slate-900/10">
                            <div className="font-bold">{um.breakdown.role_alignment_15}/15</div>
                            <div className="text-brand-ink/60">Role</div>
                          </div>
                          <div className="p-2 rounded-2xl bg-brand-cream/65 border border-slate-900/10">
                            <div className="font-bold">{um.breakdown.location_work_10}/10</div>
                            <div className="text-brand-ink/60">Pref</div>
                          </div>
                        </div>
                      )}

                      {Array.isArray(um.matched_skills) && um.matched_skills.length > 0 && (
                        <div>
                          <div className="text-[11px] font-bold uppercase text-brand-ink/60 mb-1">
                            Matched Skills &amp; Evidence Origin
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {um.matched_skills.map((ms) => {
                              const isR1 = ms.origins.includes('R1_VERIFIED');
                              const originLabels = ms.origins.map((o) =>
                                o === 'R1_VERIFIED' ? 'VERIFIED' : o
                              );
                              return (
                                <span
                                  key={ms.skill_id}
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-slate-900/10 ${
                                    isR1
                                      ? 'bg-[#A7F3D0]/70 text-brand-ink'
                                      : 'bg-brand-cream/70 text-brand-ink'
                                  }`}
                                >
                                  {isR1 && <Award className="w-3 h-3" />}
                                  {ms.skill_id}
                                  <span className="text-[9px] uppercase opacity-75">
                                    ({originLabels.join('+')})
                                  </span>
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <p className="text-[11px] text-brand-ink/70">
                        Missing: {um.missing_skills?.join(', ') || 'None'}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-brand-ink/15">
                      <Button
                        type="button"
                        variant={savedJobIds[um.job_id] ? 'primary' : 'outline'}
                        size="sm"
                        className="flex-1"
                        disabled={savingJobId === um.job_id}
                        onClick={() => handleSaveToTracker(um)}
                      >
                        {savedJobIds[um.job_id] ? (
                          <><BookmarkCheck className="w-3.5 h-3.5 mr-1" /> Saved in Tracker</>
                        ) : (
                          <><Bookmark className="w-3.5 h-3.5 mr-1" /> Save to Application Tracker</>
                        )}
                      </Button>
                      {um.original_application_url && (
                        <a
                          href={um.original_application_url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button type="button" variant="accent" size="sm">
                            Apply <ExternalLink className="w-3 h-3 ml-1" />
                          </Button>
                        </a>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ) : (
            /* ALL MATCHED JOBS MATRIX (Pick up to 3 for side-by-side comparison) */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matches.map((m) => {
                const inCompare = compareIds.includes(m.job_id);
                return (
                  <Card key={m.job_id} accentBorder="orange" className="flex flex-col justify-between space-y-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        {m.insufficient_data || m.match_score === null ? (
                          <Badge variant="rose">Insufficient Data</Badge>
                        ) : (
                          <Badge variant={m.match_score >= 65 ? 'yellow' : 'rose'}>
                            {m.match_score}/100 Match
                          </Badge>
                        )}
                        <span className="text-xs font-semibold text-brand-ink/65">
                          {m.location || m.work_mode || 'Remote'}
                        </span>
                      </div>
                      <h2 className="font-display text-xl uppercase text-brand-ink">{m.job_title}</h2>
                      <p className="text-xs font-bold text-brand-ink/70">{m.company_name}</p>
                      <p className="text-xs text-brand-ink/80">{m.explanation}</p>
                      <p className="text-[11px] text-brand-ink/65">
                        Missing Required: {m.missing_required_skill_names.join(', ') || 'None'}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant={inCompare ? 'primary' : 'outline'}
                        size="sm"
                        className="flex-1"
                        onClick={() => toggleCompareSelection(m.job_id)}
                      >
                        {inCompare ? 'Selected for 3-Job Compare' : 'Select for 3-Job Compare'}
                      </Button>
                      <Button
                        type="button"
                        variant={savedJobIds[m.job_id] ? 'primary' : 'outline'}
                        size="sm"
                        disabled={savingJobId === m.job_id}
                        onClick={() => handleSaveToTracker(m)}
                      >
                        {savedJobIds[m.job_id] ? 'Saved' : 'Save'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedGapJobId(m.job_id);
                          setViewMode('COMPARE_3');
                          if (!inCompare) toggleCompareSelection(m.job_id);
                        }}
                      >
                        Skill Gaps &rarr;
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* FULL 5-PART SKILL-GAP EXPLANATION PANEL */}
          {activeGapJob && (
            <Card className="p-6 space-y-4 border-[1.5px] border-brand-ink">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-brand-ink/20 pb-3">
                <div>
                  <Badge variant="yellow">Detailed Skill-Gap Analysis</Badge>
                  <h2 className="font-display text-2xl uppercase text-brand-ink mt-1">
                    {activeGapJob.job_title} — {activeGapJob.company_name}
                  </h2>
                  <p className="text-xs text-brand-ink/70">
                    {activeGapJob.disclaimer}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => handleAddToLearningPath(activeGapJob)}
                >
                  <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                  Push Gaps to Learning Path
                </Button>
              </div>

              {activeGapJob.top_three_missing_skills.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {activeGapJob.top_three_missing_skills.map((gap) => (
                    <div key={gap.skill_id} className="p-4 border border-brand-ink/20 bg-white space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-display text-lg uppercase text-brand-ink">
                          #{gap.rank} {gap.skill_name}
                        </span>
                        <Badge variant={gap.priority === 'CRITICAL' ? 'rose' : 'yellow'}>
                          {gap.requirement_type}
                        </Badge>
                      </div>
                      <p><strong>1. What is missing:</strong> {gap.skill_name} ({gap.priority})</p>
                      <p><strong>2. Why required:</strong> {gap.why_required}</p>
                      <p><strong>3. Requirement satisfied:</strong> {gap.requirement_satisfied}</p>
                      <p><strong>4. What to learn:</strong> {gap.what_to_learn}</p>
                      <div className="pt-1 border-t border-brand-ink/10">
                        <strong>5. Resource: </strong>
                        {gap.recommended_resource.status === 'AVAILABLE' && gap.recommended_resource.url ? (
                          <a
                            href={gap.recommended_resource.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-brand-orange font-bold underline inline-flex items-center gap-1"
                          >
                            {gap.recommended_resource.title} ({gap.recommended_resource.provider})
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-brand-ink/70">
                            {gap.recommended_resource.note || 'Resource needed — add verified tutorial.'}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
                  Your current confirmed skill profile covers all structured requirements extracted for {activeGapJob.job_title}.
                </div>
              )}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
