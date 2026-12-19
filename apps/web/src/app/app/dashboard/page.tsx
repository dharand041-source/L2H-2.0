'use client';

import React from 'react';
import Link from 'next/link';
import {
  CheckSquare,
  Compass,
  FileText,
  RefreshCw,
  TrendingUp,
  BookOpen,
  Terminal,
  Mic,
  Kanban,
  ArrowRight,
  Target,
  ChevronRight,
  Award,
  User,
} from 'lucide-react';
import { useCandidateState, getNextBestAction } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { OPPORTUNITIES_CATALOG, getOpportunitiesByRole, calculateExplainableMatch } from '@/lib/data/opportunities-data';
import { getRecommendedNextChallenge } from '@/lib/practice';
import { InterviewHistoryStore, SavedOpportunitiesStore } from '@/lib/data/activity-stores';
import { NotificationStore } from '@/lib/notifications';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ProgressRing } from '@/components/ui/progress-ring';
import { TimelineStepper } from '@/components/ui/timeline-stepper';
import { CountUp } from '@/components/reactbits';
import { SymbolicBadgeGrid, SymbolicBadgeItem } from '@/components/skill-proof/symbolic-badge-grid';
import {
  R2ExtractedSkill,
  buildDetailedSkillGapAnalysisTS,
  buildFiveLevelLearningPathTS,
  matchLearnerToJobTS,
  recommendCareerRolesTS,
} from '@/lib/r2/r2-engine';
import {
  readR2CompletedLearningIds,
  readR2ConfirmedSkills,
  readR2WorkflowProgress,
  saveR2ConfirmedSkills,
} from '@/lib/r2/workflow-state';

interface UnifiedProfileData {
  r2?: {
    resume_status: string;
    resume_extracted_skills: Array<{ skill_id: string; canonical_name: string }>;
    learner_confirmed_skills: Array<{ skill_id: string; canonical_name: string }>;
  };
  r1?: {
    verified_skills: string[];
    badges: SymbolicBadgeItem[];
    role_progress: Record<string, { completed_ids?: string[]; unlocked_seq?: number }>;
    total_completed_challenges: number;
    recent_attempts_count: number;
  };
  learning_hub?: {
    completed_count: number;
    opened_count: number;
  };
  interview_simulator?: {
    total_sessions: number;
    latest_score: number | null;
  };
  applications?: {
    total: number;
    saved_count: number;
    applied_count: number;
    upcoming_interviews: Array<{
      id: string;
      company_name: string;
      job_title: string;
      interview_date?: string;
      status: string;
    }>;
  };
  next_action?: {
    stage: string;
    title: string;
    cta: string;
    href: string;
  };
}

export default function DashboardPage() {
  const { state } = useCandidateState();
  const currentRole = getCareerBySlug(state.targetCareerSlug);
  const nextAction = getNextBestAction(state);

  // R2 Career Profile Hydration (Persisted Non-Sensitive Progress & Confirmed Skills)
  const [r2Skills, setR2Skills] = React.useState<R2ExtractedSkill[]>([]);
  const [r2Progress, setR2Progress] = React.useState(() => readR2WorkflowProgress());
  const [r2CompletedLearningIds, setR2CompletedLearningIds] = React.useState<string[]>([]);
  const [unifiedProfile, setUnifiedProfile] = React.useState<UnifiedProfileData | null>(null);

  React.useEffect(() => {
    setR2Progress(readR2WorkflowProgress());
    setR2CompletedLearningIds(readR2CompletedLearningIds());
    const local = readR2ConfirmedSkills();
    if (local.length > 0) setR2Skills(local);

    const uid = state.user.email || state.user.id || 'demo-learner';
    fetch(`/api/r2/learner/skills?user_id=${encodeURIComponent(uid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.skills) && data.skills.length > 0) {
          setR2Skills(data.skills);
          saveR2ConfirmedSkills(data.skills);
        }
      })
      .catch(() => {});

    fetch(`/api/profile/unified?user_id=${encodeURIComponent(uid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && !data.error) {
          setUnifiedProfile(data);
          NotificationStore.syncFromUnifiedProfile(data, uid);
        }
      })
      .catch(() => {});
  }, [state.user.email, state.user.id]);

  const localSavedCount = typeof window !== 'undefined' ? SavedOpportunitiesStore.getAll().length : 0;
  const localInterviewSessions = typeof window !== 'undefined' ? InterviewHistoryStore.getAll() : [];
  const earnedR1Badges: SymbolicBadgeItem[] = (unifiedProfile?.r1?.badges || []).filter(
    (b) => b.status === 'EARNED'
  );

  const confirmedR2SkillIds = React.useMemo(
    () => r2Skills.filter((s) => s.is_confirmed).map((s) => s.skill_id),
    [r2Skills]
  );
  const r2Recommendations = React.useMemo(
    () => recommendCareerRolesTS(confirmedR2SkillIds),
    [confirmedR2SkillIds]
  );
  const effectiveR2RoleSlug =
    r2Progress.targetRoleSlug ||
    state.targetCareerSlug ||
    r2Recommendations.recommendations[0]?.role.role_slug ||
    'full-stack-developer';
  const r2GapSummary = React.useMemo(
    () => buildDetailedSkillGapAnalysisTS(confirmedR2SkillIds, effectiveR2RoleSlug),
    [confirmedR2SkillIds, effectiveR2RoleSlug]
  );
  const r2LearningPlan = React.useMemo(
    () => buildFiveLevelLearningPathTS(r2GapSummary, r2CompletedLearningIds),
    [r2GapSummary, r2CompletedLearningIds]
  );
  const r2LatestJobMatches = React.useMemo(() => {
    if (confirmedR2SkillIds.length === 0) return [];
    return OPPORTUNITIES_CATALOG.filter((j) => j.employmentType !== 'INTERNSHIP')
      .map((j) => matchLearnerToJobTS(confirmedR2SkillIds, j))
      .sort((a, b) => (b.match_score ?? -1) - (a.match_score ?? -1))
      .slice(0, 2);
  }, [confirmedR2SkillIds]);
  const r2SuitableInternships = React.useMemo(() => {
    if (confirmedR2SkillIds.length === 0) return [];
    return OPPORTUNITIES_CATALOG.filter((j) => j.employmentType === 'INTERNSHIP')
      .map((j) => matchLearnerToJobTS(confirmedR2SkillIds, j))
      .sort((a, b) => (b.match_score ?? -1) - (a.match_score ?? -1))
      .slice(0, 2);
  }, [confirmedR2SkillIds]);

  // Top critical skills with gaps (strictly deduplicated by skill name)
  const skillsMap = new Map();
  state.skills.forEach((s) => {
    if (s && s.name && !skillsMap.has(s.name.toLowerCase().trim())) {
      skillsMap.set(s.name.toLowerCase().trim(), s);
    }
  });
  const uniqueSkills = Array.from(skillsMap.values());
  const criticalSkills = uniqueSkills.filter(s => s.priority === 'CRITICAL' || s.priority === 'HIGH');

  // Matched Opportunities: Filter out jobs already applied to and prioritize active career role
  const appliedOpportunityIds = new Set(state.applications.map(a => a.opportunityId));
  const roleOpportunities = getOpportunitiesByRole(state.targetCareerSlug, 'FULL_TIME').allRanked
    .filter((job) => !appliedOpportunityIds.has(job.id));
  const matchedJobs = (roleOpportunities.length > 0
    ? roleOpportunities
    : OPPORTUNITIES_CATALOG.filter((job) => !appliedOpportunityIds.has(job.id))
  ).slice(0, 3);

  const journeySteps = [
    { key: 'discover', label: 'Discover', href: ROUTES.app.career.atlas, completed: Boolean(state.targetCareerSlug), current: !state.targetCareerSlug },
    { key: 'assess', label: 'Assess', href: ROUTES.app.assessments.baseline, completed: state.assessmentScore !== undefined, current: state.assessmentScore === undefined },
    { key: 'identify', label: 'Skill Gaps', href: ROUTES.app.skills.analysis, completed: state.assessmentScore !== undefined },
    { key: 'develop', label: 'Roadmap', href: ROUTES.app.learning.roadmap, completed: state.skills.some((s) => s.currentLevel !== 'L0'), current: state.assessmentScore !== undefined },
    { key: 'practice', label: 'Practice I/O', href: ROUTES.app.practice.home, completed: state.skills.some((s) => (s.evidenceCount || 0) > 1) },
    { key: 'interview', label: 'Interview', href: ROUTES.app.interview.mock, completed: Boolean(state.interviewScore && state.interviewScore > 0) },
    { key: 'resume', label: 'ATS Resume', href: ROUTES.app.resume.home, completed: state.resume.status === 'READY' },
    { key: 'hire', label: 'Get Hired', href: ROUTES.app.opportunities.jobs, completed: state.applications.some((a) => a.status === 'APPLIED' || a.status === 'OFFER') },
  ];

  return (
    <div className="space-y-8" suppressHydrationWarning>
      {/* ====================================================================
          0. MY CAREER PROFILE — R2 RESUME-FIRST WORKFLOW HUB
      ==================================================================== */}
      <section className="rounded-3xl border border-slate-900/10 bg-brand-paper p-5 sm:p-6 shadow-editorial space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-900/10 pb-4">
            <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="editorial-badge bg-brand-yellow text-brand-ink text-[10px]">
                Welcome, {state.user.name || 'Candidate'} &bull; Career Dashboard
              </span>
              <span className="text-xs font-mono font-bold uppercase text-brand-ink/70">
                Target: {r2GapSummary.role.role_title}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-brand-ink">
              {r2Skills.length > 0
                ? `${r2GapSummary.role.role_title} Career Workspace`
                : 'Complete Your Resume-First Onboarding'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href={ROUTES.app.profile}>
              <Button variant="outline" size="sm">
                <User className="w-3.5 h-3.5 mr-1" /> My Profile
              </Button>
            </Link>
            <Link href={ROUTES.app.resume.home}>
              <Button variant="primary" size="sm">
                Resume &amp; Skills
              </Button>
            </Link>
          </div>
        </div>

        {r2Skills.length === 0 && !r2Progress.resumeUploaded ? (
          <div className="p-5 rounded-2xl bg-brand-cream/70 border border-slate-900/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="font-bold text-sm text-brand-ink">
                No Resume or Confirmed Skills Persisted Yet
              </div>
              <p className="text-xs text-brand-ink/75">
                Start by uploading a PDF or DOCX resume in the guided workflow to extract and confirm your skills, unlock ranked career recommendations, and generate your 5-level learning path.
              </p>
            </div>
            <Link href={ROUTES.onboarding} className="shrink-0">
              <Button variant="primary" size="md">
                Start Resume Upload &rarr;
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 4-Card R2 Persisted Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-brand-cream/60 border border-slate-900/10 space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase text-brand-ink/60">Resume Processing Status</div>
                <div className="font-display text-lg font-bold text-brand-ink">
                  {r2Progress.resumeStatus || (r2Progress.resumeUploaded ? 'PARSED' : 'SKILLS CONFIRMED')}
                </div>
                <div className="text-[11px] text-brand-ink/70 truncate">
                  {r2Progress.resumeFileName || 'Confirmed Profile Active'}
                </div>
                <Link href={ROUTES.app.resume.home} className="text-[11px] font-bold text-brand-orange underline block">
                  Review / Replace Resume &rarr;
                </Link>
              </div>

              <div className="p-4 rounded-2xl bg-brand-cream/60 border border-slate-900/10 space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase text-brand-ink/60">Confirmed Skills</div>
                <div className="font-display text-lg font-bold text-brand-ink">
                  {confirmedR2SkillIds.length} Verified in Review
                </div>
                <div className="text-[11px] text-brand-ink/70 truncate">
                  {r2Skills.filter((s) => s.is_confirmed).slice(0, 4).map((s) => s.canonical_name).join(', ') || 'None confirmed'}
                </div>
                <Link href={ROUTES.app.resume.home} className="text-[11px] font-bold text-brand-orange underline block">
                  Edit Confirmed Skills &rarr;
                </Link>
              </div>

              <div className="p-4 rounded-2xl bg-brand-cream/60 border border-slate-900/10 space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase text-brand-ink/60">Target &amp; Top Recommendation</div>
                <div className="font-display text-lg font-bold text-brand-ink truncate">
                  {r2GapSummary.role.role_title}
                </div>
                <div className="text-[11px] text-brand-ink/70 truncate">
                  Top Fit: {r2Recommendations.recommendations[0]?.role.role_title}
                </div>
                <Link href={ROUTES.app.career.recommended} className="text-[11px] font-bold text-brand-orange underline block">
                  All 10 Role Matches &rarr;
                </Link>
              </div>

              <div className="p-4 rounded-2xl bg-brand-cream/60 border border-slate-900/10 space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase text-brand-ink/60">Top Missing &amp; 5-Level Path</div>
                <div className="font-display text-lg font-bold text-brand-ink">
                  {r2GapSummary.missingRequired.length} Missing Req &bull; {r2LearningPlan.filter((s) => s.completed).length}/{r2LearningPlan.length} Done
                </div>
                <div className="text-[11px] text-brand-ink/70 truncate">
                  {r2GapSummary.missingRequired.slice(0, 2).map((m) => m.skill_name).join(', ') || 'All core role skills covered'}
                </div>
                <Link href={ROUTES.app.learning.home} className="text-[11px] font-bold text-brand-orange underline block">
                  Open 5-Level Path &rarr;
                </Link>
              </div>
            </div>

            {/* Latest Job Matches & Suitable Internships Strip */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-white border border-slate-900/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-brand-ink">
                    Latest Job Matches (Full-Time)
                  </span>
                  <Link href={ROUTES.app.resume.jobMatch} className="text-xs font-bold text-brand-orange underline">
                    Compare 1 vs 3 Jobs &rarr;
                  </Link>
                </div>
                {r2LatestJobMatches.length > 0 ? (
                  <div className="space-y-2">
                    {r2LatestJobMatches.map((jm) => (
                      <div key={jm.job_id} className="p-2.5 rounded-xl bg-brand-cream/50 border border-slate-900/10 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold text-brand-ink truncate">{jm.job_title}</div>
                          <div className="text-[11px] text-brand-ink/70 truncate">{jm.company_name}</div>
                        </div>
                        <Badge variant={jm.match_score !== null && jm.match_score >= 60 ? 'yellow' : 'rose'}>
                          {jm.match_score !== null ? `${jm.match_score}/100` : 'Insufficient Data'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-brand-ink/70">Confirm at least one technical skill to compute job matches.</p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-900/10 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase text-brand-ink">
                    Suitable Internship Openings
                  </span>
                  <Link href={ROUTES.app.opportunities.internships} className="text-xs font-bold text-brand-orange underline">
                    Browse Internships &rarr;
                  </Link>
                </div>
                {r2SuitableInternships.length > 0 ? (
                  <div className="space-y-2">
                    {r2SuitableInternships.map((im) => (
                      <div key={im.job_id} className="p-2.5 rounded-xl bg-brand-cream/50 border border-slate-900/10 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold text-brand-ink truncate">{im.job_title}</div>
                          <div className="text-[11px] text-brand-ink/70 truncate">{im.company_name}</div>
                        </div>
                        <Badge variant={im.match_score !== null && im.match_score >= 60 ? 'yellow' : 'rose'}>
                          {im.match_score !== null ? `${im.match_score}/100` : 'Insufficient Data'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-brand-ink/70">Confirm skills in Resume &amp; Skills to rank suitable internships.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Unified Cross-Module Persisted Telemetry */}
        <div className="pt-4 border-t border-slate-900/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="editorial-badge bg-[#A7F3D0] text-brand-ink text-[10px]">
                Connected Career Intelligence &bull; Backend Persisted
              </span>
              <h3 className="font-display text-lg uppercase text-brand-ink mt-1">
                Coding Evidence, Learning Hub, Interviews &amp; Application Pipeline
              </h3>
            </div>
            {unifiedProfile?.next_action && (
              <Link href={unifiedProfile.next_action.href}>
                <Button variant="primary" size="sm">
                  {unifiedProfile.next_action.cta} &rarr;
                </Button>
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-[#FDE68A]/55 border border-slate-900/10 space-y-1.5 shadow-editorial-sm">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Coding Challenge Evidence</span>
                <Terminal className="w-3.5 h-3.5 text-brand-orange" />
              </div>
              <div className="font-display text-lg font-bold text-brand-ink">
                {unifiedProfile?.r1?.total_completed_challenges ?? 0} Passed &bull;{' '}
                {(unifiedProfile?.r1?.badges || []).filter((b) => b.status === 'EARNED').length} Badges
              </div>
              <div className="text-[11px] text-brand-ink/70 truncate">
                {(unifiedProfile?.r1?.verified_skills || []).length > 0
                  ? `Verified: ${(unifiedProfile?.r1?.verified_skills || []).join(', ')}`
                  : 'Complete sequential coding tests to verify skills'}
              </div>
              <div className="flex gap-3 pt-0.5">
                <Link href={ROUTES.app.practice.home} className="text-[11px] font-bold text-brand-orange underline">
                  Coding Arena &rarr;
                </Link>
                <Link href={ROUTES.app.skillProof.home} className="text-[11px] font-bold text-brand-ink underline">
                  Portfolio &rarr;
                </Link>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#A7F3D0]/55 border border-slate-900/10 space-y-1.5 shadow-editorial-sm">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Learning Hub</span>
                <BookOpen className="w-3.5 h-3.5 text-brand-orange" />
              </div>
              <div className="font-display text-lg font-bold text-brand-ink">
                {unifiedProfile?.learning_hub?.completed_count ?? 0} Done &bull;{' '}
                {unifiedProfile?.learning_hub?.opened_count ?? 0} Studied
              </div>
              <div className="text-[11px] text-brand-ink/70">
                Linked to missing role skills &amp; coding weaknesses (never auto-awards badges).
              </div>
              <Link href={ROUTES.app.learning.home} className="text-[11px] font-bold text-brand-orange underline block">
                Open Learning Hub &rarr;
              </Link>
            </div>

            <div className="p-4 rounded-2xl bg-[#FBCFE8]/60 border border-slate-900/10 space-y-1.5 shadow-editorial-sm">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Interview Simulator</span>
                <Mic className="w-3.5 h-3.5 text-brand-orange" />
              </div>
              <div className="font-display text-lg font-bold text-brand-ink">
                {Math.max(unifiedProfile?.interview_simulator?.total_sessions ?? 0, localInterviewSessions.length)} Sessions
                {(unifiedProfile?.interview_simulator?.latest_score ?? localInterviewSessions[0]?.overallScore) !== undefined &&
                (unifiedProfile?.interview_simulator?.latest_score ?? localInterviewSessions[0]?.overallScore) !== null
                  ? ` • ${unifiedProfile?.interview_simulator?.latest_score ?? localInterviewSessions[0]?.overallScore}/100`
                  : ''}
              </div>
              <div className="text-[11px] text-brand-ink/70">
                Role-tailored mock rounds grounded in verified vs unverified skills.
              </div>
              <div className="flex gap-3">
                <Link href={ROUTES.app.interview.mock} className="text-[11px] font-bold text-brand-orange underline">
                  Mock Interview &rarr;
                </Link>
                <Link href={ROUTES.app.interview.history} className="text-[11px] font-bold text-brand-ink underline">
                  Performance &rarr;
                </Link>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-brand-cream/75 border border-slate-900/10 space-y-1.5 shadow-editorial-sm">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">Saved &amp; Applications</span>
                <Kanban className="w-3.5 h-3.5 text-brand-orange" />
              </div>
              <div className="font-display text-lg font-bold text-brand-ink">
                {Math.max(unifiedProfile?.applications?.applied_count ?? 0, state.applications.filter((a) => a.status !== 'SAVED').length)} Applied &bull;{' '}
                {Math.max(unifiedProfile?.applications?.saved_count ?? 0, localSavedCount)} Saved
              </div>
              <div className="text-[11px] text-brand-ink/70 truncate">
                {(unifiedProfile?.applications?.upcoming_interviews || []).length > 0
                  ? `Upcoming: ${unifiedProfile!.applications!.upcoming_interviews[0].company_name} (${unifiedProfile!.applications!.upcoming_interviews[0].interview_date})`
                  : 'Save matched roles & track deadlines'}
              </div>
              <div className="flex gap-3">
                <Link href={ROUTES.app.applications.home} className="text-[11px] font-bold text-brand-orange underline">
                  Tracker &rarr;
                </Link>
                <Link href={ROUTES.app.opportunities.saved} className="text-[11px] font-bold text-brand-ink underline">
                  Saved ({Math.max(unifiedProfile?.applications?.saved_count ?? 0, localSavedCount)}) &rarr;
                </Link>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
            <div className="p-3.5 rounded-2xl bg-brand-cream/70 border border-slate-900/10">
              <strong className="uppercase text-brand-ink">Resume-Extracted Skills:</strong>{' '}
              <span className="text-brand-ink/80">
                {unifiedProfile?.r2?.resume_extracted_skills?.length ?? r2Skills.filter((s) => s.source_type === 'RESUME').length} parsed from resume
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#FDE68A]/50 border border-slate-900/10">
              <strong className="uppercase text-brand-ink">Learner-Confirmed Skills:</strong>{' '}
              <span className="text-brand-ink/80">
                {unifiedProfile?.r2?.learner_confirmed_skills?.length ?? confirmedR2SkillIds.length} self-confirmed
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#A7F3D0]/55 border border-slate-900/10">
              <strong className="uppercase text-brand-ink">Challenge-Verified Skills:</strong>{' '}
              <span className="text-brand-ink/80">
                {(unifiedProfile?.r1?.verified_skills || []).length} proven by server-graded tests
              </span>
            </div>
          </div>

          {/* Earned Symbolic Badges Row */}
          <div className="pt-2 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-brand-ink">
                Verified Badge Symbols ({earnedR1Badges.length})
              </span>
              <Link href={ROUTES.app.skillProof.home} className="text-xs font-bold text-brand-orange hover:underline">
                Full Verified Portfolio &rarr;
              </Link>
            </div>
            <SymbolicBadgeGrid badges={earnedR1Badges} />
          </div>
        </div>
      </section>

      {/* ====================================================================
          1. TOP NEXT BEST ACTION BANNER (Dynamic Intelligence Engine)
      ==================================================================== */}
      <section className="bg-brand-ink text-brand-paper border-[1.5px] border-brand-ink p-4 sm:p-6 lg:p-8 shadow-editorial relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 lg:gap-6 relative z-10">
          <div className="space-y-2 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="editorial-badge bg-brand-orange text-white text-[10px] sm:text-xs">
                Next Best Action
              </span>
              <span className="text-xs font-mono text-brand-yellow font-bold uppercase tracking-wider">
                {nextAction.stageLabel}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl uppercase tracking-tight text-white break-words">
              {nextAction.title}
            </h1>
            <p className="text-xs sm:text-sm text-brand-paper/80 max-w-2xl font-normal leading-relaxed">
              {nextAction.description}
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-3 w-full sm:w-auto">
            <Link href={nextAction.ctaUrl} className="w-full sm:w-auto">
              <Button variant="accent" size="lg" className="w-full sm:w-auto whitespace-nowrap">
                {nextAction.ctaText} <ArrowRight className="ml-2 w-4 h-4 inline" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <TimelineStepper steps={journeySteps} />

      {/* ====================================================================
          2. CANDIDATE TELEMETRY & HERO SNAPSHOT (Responsive 4-Card System)
      ==================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
        {/* Card 1: Target Career */}
        <Card accentBorder="orange" className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-ink/60">
                Target Occupation
              </span>
              <Target className="w-4 h-4 text-brand-orange" />
            </div>
            <div className="font-display text-2xl font-bold uppercase text-brand-ink truncate">
              {currentRole ? currentRole.title : 'Full-Stack Developer'}
            </div>
            <div className="text-xs font-semibold text-brand-ink/70 mt-1">
              Track: <span className="font-bold text-brand-ink">{currentRole?.track || 'TECHNICAL'}</span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-brand-ink/10 flex items-center justify-between">
            <Link href={ROUTES.app.career.goals} className="text-xs font-bold uppercase text-brand-orange hover:underline flex items-center gap-1">
              Manage Goal <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </Card>

        {/* Card 2: Overall Role Readiness */}
        <Card accentBorder="yellow" className="flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-ink/60">
                Role Readiness
              </span>
              <div className="font-display text-2xl sm:text-3xl font-bold text-brand-ink mt-1">
                {state.assessmentScore !== undefined ? <CountUp to={state.readinessScore} suffix="%" /> : 'NOT ASSESSED'}
              </div>
              <div className="text-xs font-semibold text-brand-ink/70 mt-0.5">
                {state.assessmentScore !== undefined ? 'Calibrated Competency' : 'Complete baseline assessment'}
              </div>
            </div>
            {state.assessmentScore !== undefined ? (
              <ProgressRing
                progress={state.readinessScore}
                size={64}
                strokeWidth={6}
                color="#EFB11D"
                showValue={false}
                centerIcon={<TrendingUp className="w-5 h-5 text-brand-yellow" />}
              />
            ) : (
              <div className="w-12 h-12 rounded-full border border-brand-ink/30 bg-brand-cream flex items-center justify-center">
                <Target className="w-5 h-5 text-brand-orange" />
              </div>
            )}
          </div>
          <div className="mt-4 pt-3 border-t border-brand-ink/10 flex items-center justify-between">
            <Link href={ROUTES.app.skills.analysis} className="text-xs font-bold uppercase text-brand-orange hover:underline flex items-center gap-1">
              View Skill Gaps <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </Card>

        {/* Card 3: Learning & Practice Proof */}
        <Card accentBorder="rose" className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-ink/60">
                Practice I/O Arena
              </span>
              <Terminal className="w-4 h-4 text-brand-rose" />
            </div>
            <div className="font-display text-xl font-bold uppercase text-brand-ink truncate">
              {state.skills.filter((s) => (s.evidenceCount || 0) > 0).length} / {Math.max(1, state.skills.length)} Skills Practiced
            </div>
            <div className="text-xs font-semibold text-brand-ink/70 mt-1">
              Assessments, Learning Hub &amp; I/O Checker Sync
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-brand-ink/10 flex items-center justify-between">
            <Link href={ROUTES.app.practice.home} className="text-xs font-bold uppercase text-brand-rose hover:underline flex items-center gap-1">
              Open Practice Arena <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </Card>

        {/* Card 4: Resume Readiness Gate */}
        <Card accentBorder="pink" className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-ink/60">
                Resume Gate
              </span>
              <FileText className="w-4 h-4 text-brand-pink" />
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={state.resume.status === 'READY' ? 'yellow' : 'rose'}>
                {state.resume.status.replace(/_/g, ' ')}
              </Badge>
              <span className="font-display text-xl font-bold text-brand-ink">
                {state.resume.compatibilityScore}%
              </span>
            </div>
            <div className="text-xs font-semibold text-brand-ink/70 mt-1">
              ATS Compatibility Estimate
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-brand-ink/10 flex items-center justify-between">
            <Link href={ROUTES.app.resume.home} className="text-xs font-bold uppercase text-brand-orange hover:underline flex items-center gap-1">
              ATS Optimizer <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </Card>
      </div>

      {/* ====================================================================
          3. MAIN COCKPIT SECTION: SKILL GAPS & LEARNING ROADMAP
      ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Skill Differential Matrix */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border border-slate-900/10 bg-brand-paper p-6 shadow-editorial">
            <div className="flex items-center justify-between pb-4 border-b border-slate-900/10 mb-5">
              <div>
                <span className="editorial-badge bg-brand-rose text-white text-[10px] mb-1">
                  Diagnostic Evidence
                </span>
                <h2 className="font-display text-2xl font-bold tracking-tight text-brand-ink">
                  Priority Skill Gaps
                </h2>
              </div>
              <Link href={ROUTES.app.skills.analysis}>
                <Button variant="outline" size="sm">
                  Deep Skill Analyzer →
                </Button>
              </Link>
            </div>

            <div className="space-y-3">
              {criticalSkills.length === 0 ? (
                <div className="p-4 rounded-2xl bg-brand-cream/70 border border-slate-900/10 text-center text-xs font-bold text-brand-ink/70">
                  No critical gaps identified! Take an assessment to calibrate your capabilities.
                </div>
              ) : (
                criticalSkills.map((skill, idx) => {
                  const rowTones = [
                    'bg-[#FBCFE8]/40',
                    'bg-[#FDE68A]/40',
                    'bg-[#A7F3D0]/40',
                    'bg-brand-cream/70',
                  ];
                  return (
                    <div
                      key={skill.name}
                      className={`p-4 rounded-2xl ${rowTones[idx % rowTones.length]} border border-slate-900/10 shadow-editorial-sm flex items-center justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-editorial`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-brand-ink">{skill.name}</span>
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white border border-slate-900/10 text-brand-ink shadow-sm">
                            Gap: {skill.gap} Level{skill.gap > 1 ? 's' : ''}
                          </span>
                        </div>
                        <div className="text-xs text-brand-ink/75 mt-1 font-medium">
                          Current: <strong className="text-brand-ink">{skill.currentLevel}</strong> · Target: <strong className="text-brand-orange">{skill.requiredLevel}</strong> · Confidence: {Math.round(skill.confidence * 100)}%
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Link href={ROUTES.app.learning.roadmap}>
                          <Button variant="primary" size="sm" className="text-[11px] py-1">
                            Bridge Gap
                          </Button>
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-900/10 flex items-center justify-between text-xs">
              <span className="text-brand-ink/70 font-semibold">
                Baseline Assessment Score: <strong className="text-brand-ink">{state.assessmentScore !== undefined ? `${state.assessmentScore}%` : 'NOT ASSESSED'}</strong>
              </span>
              <Link href={ROUTES.app.assessments.baseline} className="font-bold text-brand-orange hover:underline">
                {state.assessmentScore !== undefined ? 'Retake Diagnostic →' : 'Take Baseline Diagnostic →'}
              </Link>
            </div>
          </div>

          {/* Next Recommended Role Practice Card (Step 43) */}
          {(() => {
            const nextPrac = getRecommendedNextChallenge(state.targetCareerSlug, state.skills);
            if (!nextPrac) return null;
            return (
              <div className="border-[1.5px] border-brand-ink bg-brand-cream p-5 shadow-editorial space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="editorial-badge bg-brand-orange text-white text-[10px]">
                      Next Recommended Practice
                    </span>
                    <span className="text-xs font-mono font-bold uppercase text-brand-ink">
                      {currentRole?.title || 'Target Role'}
                    </span>
                  </div>
                  <Badge variant="default">{nextPrac.difficulty}</Badge>
                </div>

                <div>
                  <h3 className="font-display text-xl font-bold uppercase text-brand-ink">
                    {nextPrac.title}
                  </h3>
                  <p className="text-xs text-brand-ink/80 mt-1 line-clamp-2">
                    {nextPrac.description}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-brand-ink/20">
                  <div className="text-xs font-mono text-brand-ink/70">
                    Skill Gap Target: <strong className="text-brand-orange">{nextPrac.skillName}</strong> ({nextPrac.targetLevel})
                  </div>
                  <Link
                    href={`/app/practice/role?challengeId=${encodeURIComponent(
                      nextPrac.id
                    )}&category=${encodeURIComponent(nextPrac.categoryId)}`}
                  >
                    <Button variant="primary" size="sm">
                      Start Practice →
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })()}

          {/* Quick Action Matrix for Connected System */}
          <div className="rounded-3xl border border-slate-900/10 bg-brand-paper p-6 shadow-editorial">
            <h3 className="font-display text-xl font-bold tracking-tight text-brand-ink mb-4">
              Connected Career System Hub
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <Link href={ROUTES.app.career.discover} className="p-4 rounded-2xl bg-[#FDE68A]/55 border border-slate-900/10 hover:-translate-y-0.5 hover:shadow-editorial-sm transition-all group">
                <Compass className="w-5 h-5 text-brand-ink mb-1.5 group-hover:scale-110 transition-transform" />
                <div className="font-display text-sm font-bold text-brand-ink">Careers Atlas</div>
                <div className="text-[11px] text-brand-ink/70">22+ Standard Roles</div>
              </Link>

              <Link href={ROUTES.app.assessments.home} className="p-4 rounded-2xl bg-[#A7F3D0]/55 border border-slate-900/10 hover:-translate-y-0.5 hover:shadow-editorial-sm transition-all group">
                <CheckSquare className="w-5 h-5 text-brand-ink mb-1.5 group-hover:scale-110 transition-transform" />
                <div className="font-display text-sm font-bold text-brand-ink">Assessments</div>
                <div className="text-[11px] text-brand-ink/70">Calibrated Testing</div>
              </Link>

              <Link href={ROUTES.app.learning.home} className="p-4 rounded-2xl bg-[#FBCFE8]/65 border border-slate-900/10 hover:-translate-y-0.5 hover:shadow-editorial-sm transition-all group">
                <BookOpen className="w-5 h-5 text-brand-ink mb-1.5 group-hover:scale-110 transition-transform" />
                <div className="font-display text-sm font-bold text-brand-ink">Learning Hub</div>
                <div className="text-[11px] text-brand-ink/70">Open Free Curricula</div>
              </Link>

              <Link href={ROUTES.app.practice.home} className="p-4 rounded-2xl bg-brand-cream/75 border border-slate-900/10 hover:-translate-y-0.5 hover:shadow-editorial-sm transition-all group">
                <Terminal className="w-5 h-5 text-brand-ink mb-1.5 group-hover:scale-110 transition-transform" />
                <div className="font-display text-sm font-bold text-brand-ink">Practice Arena</div>
                <div className="text-[11px] text-brand-ink/70">Coding &amp; SQL Sandbox</div>
              </Link>

              <Link href={ROUTES.app.interview.home} className="p-4 rounded-2xl bg-[#FDE68A]/55 border border-slate-900/10 hover:-translate-y-0.5 hover:shadow-editorial-sm transition-all group">
                <Mic className="w-5 h-5 text-brand-ink mb-1.5 group-hover:scale-110 transition-transform" />
                <div className="font-display text-sm font-bold text-brand-ink">Interview Sim</div>
                <div className="text-[11px] text-brand-ink/70">Reported Patterns</div>
              </Link>

              <Link href={ROUTES.app.improve.home} className="p-4 rounded-2xl bg-[#A7F3D0]/55 border border-slate-900/10 hover:-translate-y-0.5 hover:shadow-editorial-sm transition-all group">
                <RefreshCw className="w-5 h-5 text-brand-ink mb-1.5 group-hover:scale-110 transition-transform" />
                <div className="font-display text-sm font-bold text-brand-ink">Improvement Loop</div>
                <div className="text-[11px] text-brand-ink/70">Retrain &amp; Reassess</div>
              </Link>
            </div>
          </div>
        </div>

        {/* Right Column: Opportunities & Application Pipeline */}
        <div className="lg:col-span-5 space-y-6">
          {/* Matched Opportunities Feed */}
          <div className="rounded-3xl border border-slate-900/10 bg-brand-paper p-6 shadow-editorial">
            <div className="flex items-center justify-between pb-3 border-b border-slate-900/10 mb-4">
              <div>
                <span className="editorial-badge bg-brand-yellow text-brand-ink text-[10px] mb-1">
                  Explainable Matching
                </span>
                <h3 className="font-display text-xl font-bold tracking-tight text-brand-ink">
                  Matched Opportunities
                </h3>
              </div>
              <Link href={ROUTES.app.opportunities.jobs}>
                <Button variant="ghost" size="sm" className="text-xs">
                  View All ({OPPORTUNITIES_CATALOG.length}) →
                </Button>
              </Link>
            </div>

            <div className="space-y-3">
              {matchedJobs.map((job, idx) => {
                const matchResult = calculateExplainableMatch(job, state.skills, state.targetCareerSlug);
                const isExact = job.roleSlug === state.targetCareerSlug;
                const matchPct = state.assessmentScore !== undefined
                  ? matchResult.overallScore
                  : null;
                const oppTones = ['bg-[#FDE68A]/35', 'bg-[#A7F3D0]/35', 'bg-[#FBCFE8]/45'];

                return (
                  <div
                    key={job.id}
                    className={`p-4 rounded-2xl ${oppTones[idx % oppTones.length]} border border-slate-900/10 shadow-editorial-sm hover:-translate-y-0.5 hover:shadow-editorial transition-all duration-200`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-ink/60">
                            {job.companyName}
                          </span>
                          {isExact && (
                            <Badge variant="yellow" className="text-[9px] py-0 px-2 font-bold">
                              EXACT ROLE
                            </Badge>
                          )}
                        </div>
                        <h4 className="font-bold text-sm text-brand-ink line-clamp-1">
                          {job.title}
                        </h4>
                        <div className="text-xs text-brand-ink/70 mt-1">
                          {job.location} · {job.employmentType}
                        </div>
                      </div>
                      <Badge variant="yellow" className="shrink-0 font-bold">
                        {matchPct !== null ? `${matchPct}% Match` : 'Baseline Needed'}
                      </Badge>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-900/10 flex items-center justify-between text-xs">
                      <span className="text-[10px] text-brand-ink/60">
                        {job.lastVerifiedAt}
                      </span>
                      <Link
                        href={ROUTES.app.opportunities.detail(job.id)}
                        className="font-bold text-brand-orange hover:underline flex items-center gap-1"
                      >
                        Check Eligibility <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Applications Pipeline Status */}
          <div className="rounded-3xl border border-slate-900/10 bg-brand-paper p-6 shadow-editorial">
            <div className="flex items-center justify-between pb-3 border-b border-slate-900/10 mb-4">
              <h3 className="font-display text-xl font-bold tracking-tight text-brand-ink">
                Application Pipeline
              </h3>
              <Link href={ROUTES.app.applications.kanban}>
                <Button variant="outline" size="sm" className="text-xs">
                  Kanban Board →
                </Button>
              </Link>
            </div>

            <div className="space-y-2.5">
              {state.applications.length === 0 ? (
                <div className="p-4 rounded-2xl bg-brand-cream/70 border border-slate-900/10 text-center space-y-2">
                  <span className="text-xs font-bold text-brand-ink/70 block">No Active Applications Yet</span>
                  <p className="text-[11px] text-brand-ink/60">
                    Apply directly to verified listings to track progress in your Kanban pipeline.
                  </p>
                  <Link href={ROUTES.app.opportunities.jobs}>
                    <Button variant="primary" size="sm" className="text-xs mt-1">
                      Explore Matched Jobs &rarr;
                    </Button>
                  </Link>
                </div>
              ) : (
                state.applications.map((app) => (
                  <div
                    key={app.id}
                    className="p-3.5 rounded-2xl bg-brand-cream/70 border border-slate-900/10 shadow-editorial-sm flex items-center justify-between text-xs transition-all hover:-translate-y-0.5"
                  >
                    <div>
                      <div className="font-bold text-brand-ink">{app.title}</div>
                      <div className="text-[10px] text-brand-ink/70">{app.company} · Applied: {app.appliedDate}</div>
                    </div>
                    <Badge variant={app.status === 'APPLIED' ? 'default' : 'yellow'}>
                      {app.status}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
