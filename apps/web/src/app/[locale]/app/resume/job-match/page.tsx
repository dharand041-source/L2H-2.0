'use client';

import { Link } from '@/i18n/navigation';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { getLocaleHeaders } from '@/i18n/locale-utils';
import { formatDynamicPriority, formatDynamicWorkMode } from '@/i18n/dynamic-labels';

import {
  ArrowLeft,
  ArrowUpDown,
  AlertCircle,
  Award,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Filter,
  GraduationCap,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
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
  canonical_name?: string;
  origins: string[];
  is_preferred?: boolean;
}

interface MissingOrUnconfirmedSkill {
  skill_id: string;
  canonical_name: string;
  requirement_type: 'REQUIRED' | 'PREFERRED';
  in_learning: boolean;
  learning_resource?: {
    topic_id: string;
    title: string;
    provider: string;
    url: string;
    learning_hub_href: string;
  } | null;
}

interface UnifiedJobMatchItem {
  job_id: string;
  company_name: string;
  job_title: string;
  role_slug?: string;
  employment_type?: string;
  location?: string;
  work_mode?: string;
  experience_requirements?: string | null;
  education_requirements?: string | null;
  posted_at?: string | null;
  availability_status?: string;
  description?: string;
  original_application_url?: string;
  source_name?: string;
  last_verified_at?: string;
  match_score: number | null;
  insufficient_data?: boolean;
  weights_model?: string;
  breakdown?: {
    required_40: number;
    verified_evidence_20: number;
    experience_education_15: number;
    role_alignment_15: number;
    location_work_10: number;
  };
  required_skills?: string[];
  required_skill_names?: string[];
  preferred_skills?: string[];
  preferred_skill_names?: string[];
  matched_skills?: UnifiedMatchedSkill[];
  missing_skills?: string[];
  missing_or_unconfirmed_skills?: MissingOrUnconfirmedSkill[];
  additional_skills?: Array<{ skill_id: string; canonical_name: string }>;
  explanation?: string;
}

interface FeedSyncStatus {
  has_synced?: boolean;
  status?: string;
  last_synced_at?: string | null;
  sources?: Record<string, { status: string; fetched: number; error?: string }>;
  error_summary?: string | null;
}

function formatPostedDate(postedAt?: string | null): string {
  if (!postedAt) return 'Undisclosed';
  const parsed = new Date(postedAt);
  if (Number.isNaN(parsed.getTime())) return 'Undisclosed';
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatSyncTimestamp(ts?: string | null): string {
  if (!ts) return 'Not yet synchronized';
  const parsed = new Date(ts);
  if (Number.isNaN(parsed.getTime())) return ts;
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ResumeJobMatchPage() {
  const locale = useLocale();
  const tRes = useTranslations('Resume');
  const tDyn = useTranslations('Dynamic');
  const { state } = useCandidateState();
  const [activeVersion, setActiveVersion] = useState<ResumeVersion | null>(null);
  const [learnerSkills, setLearnerSkills] = useState<string[]>([]);
  const [matches, setMatches] = useState<R2JobMatchResult[]>([]);
  const [unifiedMatches, setUnifiedMatches] = useState<UnifiedJobMatchItem[]>([]);
  const [savedJobIds, setSavedJobIds] = useState<Record<string, boolean>>({});
  const [startedJobIds, setStartedJobIds] = useState<Record<string, boolean>>({});
  const [appliedJobIds, setAppliedJobIds] = useState<Record<string, boolean>>({});
  const [savingJobId, setSavingJobId] = useState<string | null>(null);
  const [confirmingJobId, setConfirmingJobId] = useState<string | null>(null);
  const [careerRoles, setCareerRoles] = useState<CareerRoleSummary[]>([]);
  const [selectedRoleSlug, setSelectedRoleSlug] = useState<string>(state.targetCareerSlug || '');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'COMPARE_3' | 'UNIFIED_5' | 'ALL'>('UNIFIED_5');
  const [feedState, setFeedState] = useState<'LIVE_AVAILABLE' | 'NO_LISTINGS' | 'FEED_UNAVAILABLE' | 'LOADING'>('LOADING');
  const [syncStatus, setSyncStatus] = useState<FeedSyncStatus | null>(null);

  // Filters & Sorting for Live Opportunities
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'JOBS' | 'INTERNSHIP'>('ALL');
  const [workModeFilter, setWorkModeFilter] = useState<'ALL' | 'Remote' | 'Hybrid' | 'Onsite'>('ALL');
  const [locationFilter, setLocationFilter] = useState<string>('');
  const [experienceFilter, setExperienceFilter] = useState<string>('');
  const [skillFilter, setSkillFilter] = useState<string>('');
  const [minScoreFilter, setMinScoreFilter] = useState<number>(0);
  const [showExpired, setShowExpired] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'BEST_MATCH' | 'MOST_RECENT' | 'RELEVANT_ROLE'>('BEST_MATCH');

  const [loading, setLoading] = useState<boolean>(false);
  const [actionBanner, setActionBanner] = useState<{ type: 'success' | 'error'; message: string; linkHref?: string; linkLabel?: string } | null>(null);
  const [selectedGapJobId, setSelectedGapJobId] = useState<string | null>(null);

  const userId = state.user.id || state.user.email || 'demo-learner';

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
      const res = await fetch(`/api/r2/learner/skills?user_id=${encodeURIComponent(userId)}`, {
        headers: getLocaleHeaders(locale),
      });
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

      try {
        const unifiedRes = await fetch('/api/jobs/unified-match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
          body: JSON.stringify({
            user_id: userId,
            target_role_slug: roleFilter || undefined,
            include_expired: showExpired,
            limit: 60,
          }),
        });

        if (!unifiedRes.ok) {
          setFeedState('FEED_UNAVAILABLE');
          setUnifiedMatches([]);
          setMatches([]);
          setLoading(false);
          return;
        }

        const uData = await unifiedRes.json();
        const uMatches: UnifiedJobMatchItem[] = Array.isArray(uData?.matches) ? uData.matches : [];
        const resolvedFeedState =
          uData?.feed_state === 'FEED_UNAVAILABLE' || uData?.feed_state === 'NO_LISTINGS'
            ? uData.feed_state
            : uMatches.length > 0
            ? 'LIVE_AVAILABLE'
            : 'NO_LISTINGS';

        setFeedState(resolvedFeedState);
        setSyncStatus(uData?.sync_status || null);
        setUnifiedMatches(uMatches);

        if (uMatches.length === 0) {
          setMatches([]);
          setLoading(false);
          return;
        }

        const liveJobsPayload = uMatches.slice(0, 24).map((j) => ({
          job_id: j.job_id,
          job_title: j.job_title,
          company_name: j.company_name,
          location: j.location || 'Remote',
          work_mode: j.work_mode || 'Remote',
          employment_type: j.employment_type || 'FULL_TIME',
          source_name: j.source_name || 'Live Feed',
          last_verified_at: j.last_verified_at || uData?.sync_status?.last_synced_at || undefined,
          original_application_url: j.original_application_url || '',
          required_skills: j.required_skills || [],
          preferred_skills: j.preferred_skills || [],
          description: j.description || '',
        }));

        try {
          const r2Res = await fetch('/api/r2/jobs/match', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
            body: JSON.stringify({
              user_id: userId,
              learner_skills: resolvedSkills,
              target_role_slug: roleFilter || undefined,
              custom_jobs: liveJobsPayload,
              limit: 24,
            }),
          });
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
          const localOverLive = liveJobsPayload
            .map((job) => matchLearnerToJobTS(resolvedSkills, job))
            .sort((a, b) => (b.match_score ?? -1) - (a.match_score ?? -1));
          setMatches(localOverLive);
          const defaultThree = localOverLive.slice(0, 3).map((m) => m.job_id);
          setCompareIds(defaultThree);
          setSelectedGapJobId((prev) => prev || defaultThree[0] || null);
        }
      } catch {
        setFeedState('FEED_UNAVAILABLE');
        setUnifiedMatches([]);
        setMatches([]);
      } finally {
        setLoading(false);
      }
    },
    [resolveLearnerSkillList, showExpired, userId]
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
    const localApps = ApplicationStore.getApplications();
    const localStarted: Record<string, boolean> = {};
    const localApplied: Record<string, boolean> = {};
    const localSaved: Record<string, boolean> = {};
    for (const app of localApps) {
      if (app.opportunityId) {
        localSaved[app.opportunityId] = true;
        if (app.status === 'APPLICATION_STARTED') localStarted[app.opportunityId] = true;
        if (app.status !== 'SAVED' && app.status !== 'DRAFT' && app.status !== 'READY_TO_APPLY' && app.status !== 'APPLICATION_STARTED') {
          localApplied[app.opportunityId] = true;
        }
      }
    }
    setSavedJobIds((prev) => ({ ...localSaved, ...prev }));
    setStartedJobIds((prev) => ({ ...localStarted, ...prev }));
    setAppliedJobIds((prev) => ({ ...localApplied, ...prev }));

    fetch(`/api/applications/tracker?user_id=${encodeURIComponent(userId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.applications)) {
          const savedMap: Record<string, boolean> = {};
          const appliedMap: Record<string, boolean> = {};
          for (const a of data.applications) {
            if (a.job_id) {
              savedMap[a.job_id] = true;
              if (a.status && a.status !== 'SAVED') {
                appliedMap[a.job_id] = true;
              }
            }
          }
          setSavedJobIds((prev) => ({ ...prev, ...savedMap }));
          setAppliedJobIds((prev) => ({ ...prev, ...appliedMap }));
        }
      })
      .catch(() => {});
  }, [userId]);

  useEffect(() => {
    runMatching(selectedRoleSlug);
  }, [runMatching, selectedRoleSlug]);

  const handleOpenExternalApply = (job: {
    job_id: string;
    company_name: string;
    job_title: string;
    role_slug?: string;
    location?: string;
    work_mode?: string;
    original_application_url?: string;
    source_name?: string;
    match_score?: number | null;
  }) => {
    if (!job.original_application_url) return;
    window.open(job.original_application_url, '_blank', 'noopener,noreferrer');
    ApplicationStore.recordApplicationStarted({
      opportunityId: job.job_id,
      company: job.company_name,
      title: job.job_title,
      location: job.location || 'Remote',
      workMode: job.work_mode || 'Remote',
      careerRoleSlug: job.role_slug || selectedRoleSlug || '',
      compatibilityScore: job.match_score ?? undefined,
      applyUrl: job.original_application_url,
      source: job.source_name || 'LIVE_FEED',
    });
    setStartedJobIds((prev) => ({ ...prev, [job.job_id]: true }));
    setActionBanner({
      type: 'success',
      message: tRes('bannerOpenedExternal', { title: job.job_title, company: job.company_name }),
      linkHref: ROUTES.app.applications.home,
      linkLabel: tRes('openAppTrackerLink'),
    });
  };

  const handleConfirmApplied = async (job: {
    job_id: string;
    company_name: string;
    job_title: string;
    role_slug?: string;
    location?: string;
    work_mode?: string;
    original_application_url?: string;
    source_name?: string;
    match_score?: number | null;
  }) => {
    setConfirmingJobId(job.job_id);
    setActionBanner(null);
    try {
      const res = await fetch('/api/applications/tracker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
        body: JSON.stringify({
          user_id: userId,
          job_id: job.job_id,
          company_name: job.company_name,
          job_title: job.job_title,
          role_slug: job.role_slug || selectedRoleSlug || '',
          location: job.location || '',
          work_mode: job.work_mode || '',
          original_job_link: job.original_application_url || '',
          status: 'APPLIED',
        }),
      });
      if (!res.ok) {
        setActionBanner({
          type: 'error',
          message: 'Could not record confirmed application in tracker right now.',
        });
        return;
      }

      const appRecord =
        ApplicationStore.findExistingApplicationByJobId(job.job_id) ||
        ApplicationStore.recordApplicationStarted({
          opportunityId: job.job_id,
          company: job.company_name,
          title: job.job_title,
          location: job.location || 'Remote',
          workMode: job.work_mode || 'Remote',
          careerRoleSlug: job.role_slug || selectedRoleSlug || '',
          compatibilityScore: job.match_score ?? undefined,
          applyUrl: job.original_application_url,
          source: job.source_name || 'LIVE_FEED',
        });
      if (appRecord.status !== 'APPLIED') {
        ApplicationStore.confirmSubmission(appRecord.id);
      }

      setSavedJobIds((prev) => ({ ...prev, [job.job_id]: true }));
      setAppliedJobIds((prev) => ({ ...prev, [job.job_id]: true }));
      setActionBanner({
        type: 'success',
        message: tRes('bannerConfirmedApplied', { title: job.job_title, company: job.company_name }),
        linkHref: ROUTES.app.applications.home,
        linkLabel: tRes('openAppTrackerLink'),
      });
    } catch {
      setActionBanner({
        type: 'error',
        message: 'Could not reach Application Tracker API.',
      });
    } finally {
      setConfirmingJobId(null);
    }
  };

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
        headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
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
          message: tRes('bannerSavedTracker', { title: job.job_title, company: job.company_name }),
          linkHref: ROUTES.app.applications.home,
          linkLabel: tRes('openAppTrackerLink'),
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

  const filteredUnifiedMatches = useMemo(() => {
    const locQuery = locationFilter.trim().toLowerCase();
    const expQuery = experienceFilter.trim().toLowerCase();
    const skQuery = skillFilter.trim().toLowerCase();

    const filtered = unifiedMatches.filter((um) => {
      const status = (um.availability_status || 'ACTIVE').toUpperCase();
      if (!showExpired && status === 'EXPIRED') return false;

      const empType = (um.employment_type || 'FULL_TIME').toUpperCase();
      if (typeFilter === 'INTERNSHIP' && empType !== 'INTERNSHIP') return false;
      if (typeFilter === 'JOBS' && empType === 'INTERNSHIP') return false;

      if (workModeFilter !== 'ALL') {
        const wm = (um.work_mode || '').toLowerCase();
        if (!wm.includes(workModeFilter.toLowerCase())) return false;
      }

      if (locQuery && !(um.location || '').toLowerCase().includes(locQuery)) return false;

      if (expQuery) {
        const expStr = `${um.experience_requirements || ''} ${um.job_title || ''}`.toLowerCase();
        if (!expStr.includes(expQuery)) return false;
      }

      if (skQuery) {
        const allSkillsStr = [
          ...(um.required_skills || []),
          ...(um.required_skill_names || []),
          ...(um.preferred_skills || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!allSkillsStr.includes(skQuery)) return false;
      }

      if (minScoreFilter > 0 && (um.match_score ?? -1) < minScoreFilter) return false;

      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sortBy === 'MOST_RECENT') {
        const tA = a.posted_at ? new Date(a.posted_at).getTime() : 0;
        const tB = b.posted_at ? new Date(b.posted_at).getTime() : 0;
        if (tB !== tA) return tB - tA;
        return (b.match_score ?? -1) - (a.match_score ?? -1);
      }
      if (sortBy === 'RELEVANT_ROLE') {
        const aRole = (a.breakdown?.role_alignment_15 ?? 0) * 100 + (a.match_score ?? 0);
        const bRole = (b.breakdown?.role_alignment_15 ?? 0) * 100 + (b.match_score ?? 0);
        return bRole - aRole;
      }
      return (b.match_score ?? -1) - (a.match_score ?? -1);
    });

    return sorted;
  }, [
    unifiedMatches,
    showExpired,
    typeFilter,
    workModeFilter,
    locationFilter,
    experienceFilter,
    skillFilter,
    minScoreFilter,
    sortBy,
  ]);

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
        headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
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
            ? tRes('bannerAddedSteps', { count: newSteps.length, title: match.job_title })
            : tRes('bannerAlreadyQueued', { title: match.job_title }),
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
          <ArrowLeft className="w-4 h-4" /> {tRes('backToStudio')}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="yellow">{tRes('liveFeedBadge')}</Badge>
          {syncStatus?.last_synced_at && (
            <span className="text-[11px] font-semibold text-brand-ink/70 inline-flex items-center gap-1">
              <Clock className="w-3 h-3" /> {tRes('lastSyncedLabel', { time: formatSyncTimestamp(syncStatus.last_synced_at) })}
            </span>
          )}
          <Link href={ROUTES.app.learning.roadmap}>
            <Button variant="outline" size="sm">
              <BookOpen className="w-3.5 h-3.5 mr-1.5" />
              {tRes('learningPathBtn')} &rarr;
            </Button>
          </Link>
        </div>
      </div>

      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl uppercase text-brand-ink">
            {tRes('jobMatchHeading')}
          </h1>
          <p className="text-sm text-brand-ink/80 mt-1">
            {tRes('jobMatchSub', { count: learnerSkills.length })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedRoleSlug}
            onChange={(e) => setSelectedRoleSlug(e.target.value)}
            aria-label={tRes('filterRoleAria')}
            className="h-9 px-3 border-[1.5px] border-brand-ink bg-white text-xs font-bold text-brand-ink"
          >
            <option value="">{tRes('allRolesCrossOpt')}</option>
            {careerRoles.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.title}
              </option>
            ))}
          </select>

          <Button
            type="button"
            variant={viewMode === 'UNIFIED_5' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setViewMode('UNIFIED_5')}
          >
            <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
            {tRes('view5Factor', { count: filteredUnifiedMatches.length })}
          </Button>
          <Button
            type="button"
            variant={viewMode === 'COMPARE_3' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setViewMode('COMPARE_3')}
          >
            <Layers className="w-3.5 h-3.5 mr-1.5" />
            {tRes('view3Compare')}
          </Button>
          <Button
            type="button"
            variant={viewMode === 'ALL' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setViewMode('ALL')}
          >
            {tRes('view602020', { count: matches.length })}
          </Button>
          <Button
            type="button"
            variant="accent"
            size="sm"
            disabled={loading}
            onClick={() => runMatching(selectedRoleSlug)}
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            {tRes('recalcMatchBtn')}
          </Button>
        </div>
      </div>

      {/* Live Feed Availability State */}
      {feedState === 'FEED_UNAVAILABLE' && (
        <Card className="p-4 border-[1.5px] border-red-700 bg-red-50 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-bold uppercase text-red-900">
              {tRes('feedUnavailTitle')}
            </p>
            <p className="text-xs text-red-800">
              {tRes('feedUnavailDesc')}
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => runMatching(selectedRoleSlug)}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> {tRes('retryLiveFeedBtn')}
          </Button>
        </Card>
      )}
      {feedState === 'NO_LISTINGS' && !loading && (
        <Card className="p-4 border-[1.5px] border-amber-700 bg-amber-50 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-bold uppercase text-amber-900">
              {tRes('noLiveTitle')}
            </p>
            <p className="text-xs text-amber-800">
              {tRes('noLiveDesc')}
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => runMatching(selectedRoleSlug)}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> {tRes('refreshLiveBtn')}
          </Button>
        </Card>
      )}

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
            {actionBanner.linkLabel || tRes('learningPathBtn')} &rarr;
          </Link>
        </div>
      )}

      {!activeVersion && learnerSkills.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">{tRes('noActiveResumeJobMatchTitle')}</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            {tRes('noActiveResumeJobMatchDesc')}
          </p>
          <Link href={ROUTES.app.resume.home}>
            <Button variant="primary">{tRes('goToResumeStudioBtn')} &rarr;</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Active Skill Profile Pill Strip */}
          <Card className="p-4 space-y-2 bg-brand-paper">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-ink">
                {tRes('activeProfileSkillsHeading', { count: learnerSkills.length })}
              </span>
              <Link href={ROUTES.app.resume.home} className="text-xs font-bold text-brand-orange underline">
                {tRes('editConfirmSkillsLink')} &rarr;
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
                      <Badge variant="yellow">{tRes('jobNumBadge', { num: idx + 1 })}</Badge>
                      {m.insufficient_data || m.match_score === null ? (
                        <Badge variant="rose">{tRes('insufficientDataBadge')}</Badge>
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
                        {tRes('sourceVerifiedMeta', { source: m.source_name || 'Live Feed', date: m.last_verified_at || 'Verified' })}
                      </div>
                    </div>

                    {/* 60 / 20 / 20 Breakdown */}
                    {!m.insufficient_data && (
                      <div className="grid grid-cols-3 gap-1.5 text-center border border-brand-ink/15 p-2 bg-white">
                        <div>
                          <div className="text-[10px] font-bold uppercase text-brand-ink/60">{tRes('reqShort60')}</div>
                          <div className="font-mono text-xs font-bold text-brand-ink">{m.breakdown.required_score}</div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase text-brand-ink/60">{tRes('prefShort20')}</div>
                          <div className="font-mono text-xs font-bold text-brand-ink">{m.breakdown.preferred_score}</div>
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase text-brand-ink/60">{tRes('relShort20')}</div>
                          <div className="font-mono text-xs font-bold text-brand-ink">{m.breakdown.related_score}</div>
                        </div>
                      </div>
                    )}

                    <p className="text-xs text-brand-ink/80">{m.explanation}</p>

                    {/* Matched Skills */}
                    <div>
                      <div className="text-[10px] font-bold uppercase text-brand-ink/60 mb-1">
                        {tRes('matchedSkillsCount', { count: m.matched_skill_names.length })}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {m.matched_skill_names.slice(0, 6).map((name) => (
                          <span key={name} className="px-1.5 py-0.5 bg-emerald-100 text-emerald-900 text-[10px] font-bold">
                            &#10003; {name}
                          </span>
                        ))}
                        {m.matched_skill_names.length === 0 && (
                          <span className="text-[11px] text-brand-ink/60">{tRes('noneYetLabel')}</span>
                        )}
                      </div>
                    </div>

                    {/* Top 3 Missing Skills Preview */}
                    <div>
                      <div className="text-[10px] font-bold uppercase text-brand-ink/60 mb-1">
                        {tRes('top3GapsHeading')}
                      </div>
                      {m.top_three_missing_skills.length > 0 ? (
                        <ul className="space-y-1.5 text-xs">
                          {m.top_three_missing_skills.map((gap) => (
                            <li key={gap.skill_id} className="p-2 bg-amber-50 border border-brand-ink/15">
                              <div className="font-bold text-brand-ink">
                                {gap.rank}. {gap.skill_name}{' '}
                                <span className="text-[10px] uppercase text-brand-orange">({formatDynamicPriority(gap.priority, tDyn)})</span>
                              </div>
                              <div className="text-[11px] text-brand-ink/75">{gap.what_to_learn}</div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {tRes('noGapsDetected')}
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
                      {tRes('openFullGapAnalysisBtn')}
                    </Button>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="accent"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleAddToLearningPath(m)}
                      >
                        <Sparkles className="w-3 h-3 mr-1" /> {tRes('addGapsBtn')}
                      </Button>
                      <Button
                        type="button"
                        variant={savedJobIds[m.job_id] ? 'primary' : 'outline'}
                        size="sm"
                        disabled={savingJobId === m.job_id}
                        onClick={() => handleSaveToTracker(m)}
                      >
                        {savedJobIds[m.job_id] ? (
                          <><BookmarkCheck className="w-3 h-3 mr-1" /> {tRes('savedShort')}</>
                        ) : (
                          <><Bookmark className="w-3 h-3 mr-1" /> {tRes('trackShort')}</>
                        )}
                      </Button>
                      {m.original_application_url && (
                        appliedJobIds[m.job_id] ? (
                          <Link href={ROUTES.app.applications.home} className="flex-1">
                            <Button type="button" variant="primary" size="sm" fullWidth>
                              <Check className="w-3 h-3 mr-1" /> {tRes('appliedShort')}
                            </Button>
                          </Link>
                        ) : startedJobIds[m.job_id] ? (
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            className="flex-1"
                            disabled={confirmingJobId === m.job_id}
                            onClick={() => handleConfirmApplied(m)}
                          >
                            <Check className="w-3 h-3 mr-1" /> {tRes('confirmAppliedShort')}
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={() => handleOpenExternalApply(m)}
                          >
                            {tRes('applyShort')} <ExternalLink className="w-3 h-3 ml-1" />
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : viewMode === 'UNIFIED_5' ? (
            /* 5-FACTOR LIVE UNIFIED MATCHING VIEW (40% Req + 20% R1 Verified + 15% Exp/Edu + 15% Role + 10% Loc/Work) */
            <div className="space-y-4">
              <div className="p-4 rounded-3xl border border-slate-900/10 bg-brand-cream/70 shadow-editorial-sm text-xs flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold uppercase text-brand-ink">{tRes('fiveFactorBannerTitle')}</span>{' '}
                  <span className="text-brand-ink/80">
                    {tRes('fiveFactorBannerDesc')}
                  </span>
                </div>
                <Link href={ROUTES.app.applications.home} className="font-bold underline uppercase text-brand-ink">
                  {tRes('openAppTrackerLink')} &rarr;
                </Link>
              </div>

              {/* Filter & Sorting Controls */}
              <Card className="p-4 space-y-3 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-brand-ink inline-flex items-center gap-1.5">
                    <Filter className="w-3.5 h-3.5" /> {tRes('filterSortHeading', { shown: filteredUnifiedMatches.length, total: unifiedMatches.length })}
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showExpired}
                        onChange={(e) => setShowExpired(e.target.checked)}
                        className="accent-brand-ink"
                      />
                      {tRes('includeExpiredLabel')}
                    </label>
                    <div className="inline-flex items-center gap-1 text-xs">
                      <ArrowUpDown className="w-3.5 h-3.5 text-brand-ink/70" />
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as 'BEST_MATCH' | 'MOST_RECENT' | 'RELEVANT_ROLE')}
                        aria-label={tRes('sortBestMatch')}
                        className="h-8 px-2 border border-brand-ink/30 bg-white text-xs font-bold text-brand-ink"
                      >
                        <option value="BEST_MATCH">{tRes('sortBestMatch')}</option>
                        <option value="MOST_RECENT">{tRes('sortMostRecent')}</option>
                        <option value="RELEVANT_ROLE">{tRes('sortRelevantRole')}</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value as 'ALL' | 'JOBS' | 'INTERNSHIP')}
                    aria-label={tRes('typeAllOpt')}
                    className="h-8 px-2 border border-brand-ink/30 bg-white text-xs font-bold text-brand-ink"
                  >
                    <option value="ALL">{tRes('typeAllOpt')}</option>
                    <option value="JOBS">{tRes('typeJobsOpt')}</option>
                    <option value="INTERNSHIP">{tRes('typeInternOpt')}</option>
                  </select>

                  <select
                    value={workModeFilter}
                    onChange={(e) => setWorkModeFilter(e.target.value as 'ALL' | 'Remote' | 'Hybrid' | 'Onsite')}
                    aria-label={tRes('anyWorkModeOpt')}
                    className="h-8 px-2 border border-brand-ink/30 bg-white text-xs font-bold text-brand-ink"
                  >
                    <option value="ALL">{tRes('anyWorkModeOpt')}</option>
                    <option value="Remote">{formatDynamicWorkMode('Remote', tDyn)}</option>
                    <option value="Hybrid">{formatDynamicWorkMode('Hybrid', tDyn)}</option>
                    <option value="Onsite">{formatDynamicWorkMode('Onsite', tDyn)}</option>
                  </select>

                  <input
                    type="text"
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    placeholder={tRes('locPlaceholder')}
                    className="h-8 px-2.5 border border-brand-ink/30 bg-white text-xs text-brand-ink"
                  />

                  <input
                    type="text"
                    value={experienceFilter}
                    onChange={(e) => setExperienceFilter(e.target.value)}
                    placeholder={tRes('expPlaceholder')}
                    className="h-8 px-2.5 border border-brand-ink/30 bg-white text-xs text-brand-ink"
                  />

                  <input
                    type="text"
                    value={skillFilter}
                    onChange={(e) => setSkillFilter(e.target.value)}
                    placeholder={tRes('skillFilterPlaceholder')}
                    className="h-8 px-2.5 border border-brand-ink/30 bg-white text-xs text-brand-ink"
                  />

                  <select
                    value={minScoreFilter}
                    onChange={(e) => setMinScoreFilter(Number(e.target.value))}
                    aria-label={tRes('anyMatchScoreOpt')}
                    className="h-8 px-2 border border-brand-ink/30 bg-white text-xs font-bold text-brand-ink"
                  >
                    <option value={0}>{tRes('anyMatchScoreOpt')}</option>
                    <option value={40}>{tRes('match40Opt')}</option>
                    <option value={60}>{tRes('match60Opt')}</option>
                    <option value={75}>{tRes('match75Opt')}</option>
                  </select>
                </div>
              </Card>

              {filteredUnifiedMatches.length === 0 ? (
                <Card className="p-8 text-center space-y-2">
                  <p className="font-display text-lg uppercase text-brand-ink">
                    {tRes('noFilteredOppsTitle')}
                  </p>
                  <p className="text-xs text-brand-ink/75">
                    {tRes('noFilteredOppsDesc')}
                  </p>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredUnifiedMatches.map((um) => {
                    const isExpired = (um.availability_status || 'ACTIVE').toUpperCase() === 'EXPIRED';
                    const empLabel =
                      um.employment_type === 'INTERNSHIP'
                        ? tRes('empInternship')
                        : um.employment_type === 'CONTRACT'
                        ? tRes('empContract')
                        : um.employment_type === 'PART_TIME'
                        ? tRes('empPartTime')
                        : tRes('empFullTime');

                    return (
                      <Card key={um.job_id} accentBorder="yellow" className="flex flex-col justify-between space-y-3">
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {um.match_score === null || um.insufficient_data ? (
                                <Badge variant="rose">{tRes('insufficientDataBadge')}</Badge>
                              ) : (
                                <Badge variant={um.match_score >= 65 ? 'yellow' : 'rose'}>
                                  {tRes('estCompatSuffix', { score: um.match_score })}
                                </Badge>
                              )}
                              <Badge variant={um.employment_type === 'INTERNSHIP' ? 'yellow' : 'default'}>
                                {empLabel}
                              </Badge>
                              {isExpired ? (
                                <Badge variant="rose">{tRes('expiredBadge')}</Badge>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-bold uppercase">
                                  {tRes('activeBadge')}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] font-bold text-brand-ink/70 inline-flex items-center gap-1">
                              <Building2 className="w-3 h-3" /> {um.source_name || 'Live Feed'}
                            </span>
                          </div>

                          <div>
                            <h2 className="font-display text-xl uppercase text-brand-ink leading-tight">{um.job_title}</h2>
                            <p className="text-xs font-bold text-brand-ink/75 mt-0.5">
                              {um.company_name} &middot; {um.location || formatDynamicWorkMode('Remote', tDyn)} &middot; {formatDynamicWorkMode(um.work_mode || 'Remote', tDyn)}
                            </p>
                          </div>

                          {/* Authentic Metadata Row */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px] text-brand-ink/80 bg-white/80 p-2 border border-brand-ink/10">
                            <div className="inline-flex items-center gap-1">
                              <Briefcase className="w-3 h-3 shrink-0 text-brand-ink/60" />
                              <span className="truncate" title={um.experience_requirements || tRes('notSpecifiedLabel')}>
                                {tRes('expPrefix', { val: um.experience_requirements || tRes('notSpecifiedLabel') })}
                              </span>
                            </div>
                            <div className="inline-flex items-center gap-1">
                              <GraduationCap className="w-3 h-3 shrink-0 text-brand-ink/60" />
                              <span className="truncate" title={um.education_requirements || tRes('notSpecifiedLabel')}>
                                {tRes('eduPrefix', { val: um.education_requirements || tRes('notSpecifiedLabel') })}
                              </span>
                            </div>
                            <div className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3 shrink-0 text-brand-ink/60" />
                              <span>{tRes('postedPrefix', { date: formatPostedDate(um.posted_at) })}</span>
                            </div>
                          </div>

                          {um.breakdown && (
                            <div className="grid grid-cols-5 gap-1.5 text-center text-[10px]">
                              <div className="p-2 rounded-2xl bg-brand-cream/65 border border-slate-900/10">
                                <div className="font-bold">{um.breakdown.required_40}/40</div>
                                <div className="text-brand-ink/60">{tRes('factorReq')}</div>
                              </div>
                              <div className="p-2 rounded-2xl bg-[#A7F3D0]/55 border border-slate-900/10">
                                <div className="font-bold text-brand-ink">{um.breakdown.verified_evidence_20}/20</div>
                                <div className="text-brand-ink/70">{tRes('factorR1')}</div>
                              </div>
                              <div className="p-2 rounded-2xl bg-brand-cream/65 border border-slate-900/10">
                                <div className="font-bold">{um.breakdown.experience_education_15}/15</div>
                                <div className="text-brand-ink/60">{tRes('factorExpEdu')}</div>
                              </div>
                              <div className="p-2 rounded-2xl bg-brand-cream/65 border border-slate-900/10">
                                <div className="font-bold">{um.breakdown.role_alignment_15}/15</div>
                                <div className="text-brand-ink/60">{tRes('factorRole')}</div>
                              </div>
                              <div className="p-2 rounded-2xl bg-brand-cream/65 border border-slate-900/10">
                                <div className="font-bold">{um.breakdown.location_work_10}/10</div>
                                <div className="text-brand-ink/60">{tRes('factorPref')}</div>
                              </div>
                            </div>
                          )}

                          {um.explanation && (
                            <p className="text-xs text-brand-ink/80">{um.explanation}</p>
                          )}

                          {/* Category A: Matched Skills with Provenance */}
                          <div>
                            <div className="text-[11px] font-bold uppercase text-brand-ink/65 mb-1">
                              {tRes('matchedSkillsCount', { count: um.matched_skills?.length || 0 })}
                            </div>
                            {Array.isArray(um.matched_skills) && um.matched_skills.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {um.matched_skills.map((ms) => {
                                  const isR1 = ms.origins.includes('R1_VERIFIED');
                                  const originLabels = ms.origins.map((o) =>
                                    o === 'R1_VERIFIED' ? 'R1 VERIFIED' : o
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
                                      {ms.canonical_name || ms.skill_id}
                                      <span className="text-[9px] uppercase opacity-75">
                                        ({originLabels.join('+')})
                                      </span>
                                    </span>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-[11px] text-brand-ink/60">{tRes('noMatchedSkillsListing')}</p>
                            )}
                          </div>

                          {/* Category B: Missing or Unconfirmed Skills linked to Learning Hub */}
                          <div>
                            <div className="text-[11px] font-bold uppercase text-brand-ink/65 mb-1">
                              {tRes('missingUnconfirmedCount', { count: um.missing_or_unconfirmed_skills?.length || um.missing_skills?.length || 0 })}
                            </div>
                            {Array.isArray(um.missing_or_unconfirmed_skills) && um.missing_or_unconfirmed_skills.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {um.missing_or_unconfirmed_skills.map((mk) => (
                                  <span
                                    key={mk.skill_id}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-amber-700/30 bg-amber-50 text-amber-950"
                                  >
                                    <span>{mk.canonical_name}</span>
                                    {mk.learning_resource ? (
                                      <Link
                                        href={mk.learning_resource.learning_hub_href || ROUTES.app.learning.home}
                                        className="text-[10px] underline text-brand-orange font-bold"
                                      >
                                        {tRes('studyArrow')} &rarr;
                                      </Link>
                                    ) : (
                                      <Link href={ROUTES.app.learning.home} className="text-[10px] underline text-brand-ink/70">
                                        {tRes('hubArrow')} &rarr;
                                      </Link>
                                    )}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <p className="text-[11px] text-emerald-800 font-bold">
                                {tRes('noMissingListingSkills')}
                              </p>
                            )}
                          </div>

                          {/* Category C: Additional Profile Skills */}
                          {Array.isArray(um.additional_skills) && um.additional_skills.length > 0 && (
                            <div>
                              <div className="text-[10px] font-bold uppercase text-brand-ink/55 mb-1">
                                {tRes('additionalProfileSkills', { count: um.additional_skills.length })}
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {um.additional_skills.slice(0, 6).map((ask) => (
                                  <span
                                    key={ask.skill_id}
                                    className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white border border-brand-ink/15 text-brand-ink/75"
                                  >
                                    {ask.canonical_name}
                                  </span>
                                ))}
                                {um.additional_skills.length > 6 && (
                                  <span className="text-[10px] text-brand-ink/55 px-1">
                                    {tRes('moreCount', { count: um.additional_skills.length - 6 })}
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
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
                              <><BookmarkCheck className="w-3.5 h-3.5 mr-1" /> {tRes('savedInTrackerBtn')}</>
                            ) : (
                              <><Bookmark className="w-3.5 h-3.5 mr-1" /> {tRes('saveOpportunityBtn')}</>
                            )}
                          </Button>
                          {um.original_application_url && (
                            appliedJobIds[um.job_id] ? (
                              <Link href={ROUTES.app.applications.home}>
                                <Button type="button" variant="primary" size="sm">
                                  <Check className="w-3.5 h-3.5 mr-1" /> {tRes('appliedShort')} &rarr;
                                </Button>
                              </Link>
                            ) : startedJobIds[um.job_id] ? (
                              <div className="flex gap-1.5">
                                <Button
                                  type="button"
                                  variant="primary"
                                  size="sm"
                                  disabled={confirmingJobId === um.job_id}
                                  onClick={() => handleConfirmApplied(um)}
                                >
                                  <Check className="w-3.5 h-3.5 mr-1" /> {tRes('iAppliedConfirmBtn')}
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleOpenExternalApply(um)}
                                  title={tRes('applyAtSourceBtn')}
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                variant="accent"
                                size="sm"
                                onClick={() => handleOpenExternalApply(um)}
                              >
                                {tRes('applyAtSourceBtn')} <ExternalLink className="w-3 h-3 ml-1" />
                              </Button>
                            )
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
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
                          <Badge variant="rose">{tRes('insufficientDataBadge')}</Badge>
                        ) : (
                          <Badge variant={m.match_score >= 65 ? 'yellow' : 'rose'}>
                            {tRes('matchScoreSuffix', { score: m.match_score })}
                          </Badge>
                        )}
                        <span className="text-xs font-semibold text-brand-ink/65">
                          {m.location || formatDynamicWorkMode(m.work_mode || 'Remote', tDyn)}
                        </span>
                      </div>
                      <h2 className="font-display text-xl uppercase text-brand-ink">{m.job_title}</h2>
                      <p className="text-xs font-bold text-brand-ink/70">{m.company_name}</p>
                      <p className="text-xs text-brand-ink/80">{m.explanation}</p>
                      <p className="text-[11px] text-brand-ink/65">
                        {tRes('missingReqColon')} {m.missing_required_skill_names.join(', ') || tRes('noneLabel')}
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
                        {inCompare ? tRes('selectedForCompareBtn') : tRes('selectForCompareBtn')}
                      </Button>
                      <Button
                        type="button"
                        variant={savedJobIds[m.job_id] ? 'primary' : 'outline'}
                        size="sm"
                        disabled={savingJobId === m.job_id}
                        onClick={() => handleSaveToTracker(m)}
                      >
                        {savedJobIds[m.job_id] ? tRes('savedShort') : tRes('saveShort')}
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
                        {tRes('skillGapsArrowBtn')} &rarr;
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
                  <Badge variant="yellow">{tRes('detailedGapBadge')}</Badge>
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
                  {tRes('pushGapsToLearningBtn')}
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
                      <p><strong>{tRes('whatIsMissingLabel')}</strong> {gap.skill_name} ({formatDynamicPriority(gap.priority, tDyn)})</p>
                      <p><strong>{tRes('whyRequiredLabel')}</strong> {gap.why_required}</p>
                      <p><strong>{tRes('reqSatisfiedLabel')}</strong> {gap.requirement_satisfied}</p>
                      <p><strong>{tRes('whatToLearnLabel')}</strong> {gap.what_to_learn}</p>
                      <div className="pt-1 border-t border-brand-ink/10">
                        <strong>{tRes('resourceStepLabel')} </strong>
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
                            {gap.recommended_resource.note || tRes('noMissingListingSkills')}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
                  {tRes('allReqCoveredMsg', { job: activeGapJob.job_title })}
                </div>
              )}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
