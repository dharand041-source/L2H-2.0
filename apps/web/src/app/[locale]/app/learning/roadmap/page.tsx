'use client';

import { Link } from '@/i18n/navigation';
import React, { useState, useEffect, useMemo, useTransition } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { getLocaleHeaders } from '@/i18n/locale-utils';
import { formatDynamicPriority, formatDynamicStatus } from '@/i18n/dynamic-labels';

import {
  CheckCircle2,
  Circle,
  Lock,
  ExternalLink,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Clock,
  Sparkles,
  Code2,
  ShieldCheck,
  AlertCircle,
  Search,
  Filter,
  Layers,
  Calendar,
  Network,
  Award,
  ChevronDown,
  ChevronUp,
  RefreshCw
} from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug, mapCareerSlugToR1Pathway } from '@/lib/data/careers-data';
import {
  generateCareerRoadmap,
  CareerRoadmap,
  RoadmapNode,
  RoadmapPhase,
  RoadmapNodeStatus,
  RoadmapNodeType,
  RoadmapResource
} from '@/lib/roadmap';
import { ROUTES } from '@/lib/routes';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  buildDetailedSkillGapAnalysisTS,
  buildFiveLevelLearningPathTS,
} from '@/lib/r2/r2-engine';
import {
  readR2CompletedLearningIds,
  readR2ConfirmedSkills,
  readR2WorkflowProgress,
} from '@/lib/r2/workflow-state';

type ViewMode = 'PHASES' | 'GRAPH' | 'WEEKLY';

export default function LearningRoadmapPage() {
  const locale = useLocale();
  const tLearn = useTranslations('Learning');
  const tDyn = useTranslations('Dynamic');
  const { state } = useCandidateState();
  const currentRole = getCareerBySlug(state.targetCareerSlug);
  const activeRoleSlug = state.targetCareerSlug || 'full-stack-developer';

  const [completedNodeIds, setCompletedNodeIds] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('PHASES');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [expandedPhases, setExpandedPhases] = useState<Record<string, boolean>>({
    PHASE_01_FOUNDATIONS: true,
    PHASE_02_CORE_SKILLS: true,
    PHASE_03_APPLIED_PRACTICE: true,
    PHASE_04_ADVANCED_SKILLS: true,
    PHASE_05_PROJECT_PROOF: true,
    PHASE_06_INTERVIEW_READINESS: true,
    PHASE_07_JOB_READINESS: true,
    PHASE_08_CONTINUOUS_IMPROVEMENT: true
  });
  const [isPending, startTransition] = useTransition();
  const [lastLoadedSlug, setLastLoadedSlug] = useState(activeRoleSlug);

  // R2 Skill-Gap Personalized Learning Steps (populated from Job Match)
  const [r2Steps, setR2Steps] = useState<Array<{
    step_id: string;
    skill_id: string;
    skill_name: string;
    priority: string;
    title: string;
    action: string;
    resource_title: string | null;
    resource_provider: string | null;
    resource_url: string | null;
    resource_status: string;
    estimated_hours: number | null;
    completed?: boolean;
  }>>([]);
  const [r2Banner, setR2Banner] = useState<string | null>(null);
  const [fiveLevelDoneIds, setFiveLevelDoneIds] = useState<string[]>([]);
  const [r2ConfirmedSkillIds, setR2ConfirmedSkillIds] = useState<string[]>([]);
  const [r1VerifiedSkills, setR1VerifiedSkills] = useState<string[]>([]);
  const [r2TargetSlug, setR2TargetSlug] = useState<string>('');
  const learnerUid = state.user.email || state.user.id || 'demo-learner';
  const r1PathwaySlug = mapCareerSlugToR1Pathway(r2TargetSlug || activeRoleSlug);

  useEffect(() => {
    const initialDone = readR2CompletedLearningIds();
    try {
      const fiveRaw = localStorage.getItem('l2h_r2_five_level_done_v1');
      if (fiveRaw) {
        const parsedFive = JSON.parse(fiveRaw);
        if (Array.isArray(parsedFive)) {
          setFiveLevelDoneIds(Array.from(new Set([...initialDone, ...parsedFive])));
        } else {
          setFiveLevelDoneIds(initialDone);
        }
      } else {
        setFiveLevelDoneIds(initialDone);
      }
    } catch {
      setFiveLevelDoneIds(initialDone);
    }

    setR2ConfirmedSkillIds(readR2ConfirmedSkills().filter((s) => s.is_confirmed).map((s) => s.skill_id));
    setR2TargetSlug(readR2WorkflowProgress().targetRoleSlug || activeRoleSlug);
    try {
      const raw = localStorage.getItem('l2h_r2_learning_steps_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setR2Steps(parsed);
      }
    } catch {}

    fetch(`/api/r2/learner/skills?user_id=${encodeURIComponent(learnerUid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.skills) && d.skills.length > 0) {
          const confirmed = d.skills.filter((s: any) => s.is_confirmed).map((s: any) => s.skill_id);
          if (confirmed.length > 0) setR2ConfirmedSkillIds(confirmed);
        }
      })
      .catch(() => {});

    fetch(`/api/r1/challenges?portfolio=1&user_id=${encodeURIComponent(learnerUid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.verified_skills)) {
          setR1VerifiedSkills(d.verified_skills);
        }
      })
      .catch(() => {});
  }, [activeRoleSlug, learnerUid]);

  const fiveLevelPlan = useMemo(() => {
    const gap = buildDetailedSkillGapAnalysisTS(
      r2ConfirmedSkillIds,
      r2TargetSlug || activeRoleSlug || 'full-stack-developer'
    );
    return buildFiveLevelLearningPathTS(gap, fiveLevelDoneIds);
  }, [r2ConfirmedSkillIds, r2TargetSlug, activeRoleSlug, fiveLevelDoneIds]);

  const handleToggleFiveLevelStep = (stepId: string) => {
    const exists = fiveLevelDoneIds.includes(stepId);
    const nextIds = exists
      ? fiveLevelDoneIds.filter((id) => id !== stepId)
      : [...fiveLevelDoneIds, stepId];
    setFiveLevelDoneIds(nextIds);

    try {
      localStorage.setItem('l2h_r2_five_level_done_v1', JSON.stringify(nextIds));
    } catch {}

    const targetStep = fiveLevelPlan.find((st) => st.step_id === stepId);
    if (targetStep) {
      void fetch('/api/learning/hub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
        body: JSON.stringify({
          user_id: learnerUid,
          topic_id: targetStep.step_id,
          topic_title: targetStep.topic,
          related_skill: targetStep.skill_id,
          role_slug: r2TargetSlug || activeRoleSlug,
          level_band: targetStep.levelTitle,
          status: exists ? 'OPENED' : 'COMPLETED',
        }),
      }).catch(() => {});
    }
  };

  const handleToggleR2StepEvidence = async (stepId: string) => {
    const target = r2Steps.find((s) => s.step_id === stepId);
    if (!target) return;
    const nextDone = !target.completed;
    const nextSteps = r2Steps.map((s) =>
      s.step_id === stepId ? { ...s, completed: nextDone } : s
    );
    setR2Steps(nextSteps);
    try {
      localStorage.setItem('l2h_r2_learning_steps_v1', JSON.stringify(nextSteps));
    } catch {}

    try {
      await fetch('/api/learning/hub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
        body: JSON.stringify({
          user_id: learnerUid,
          topic_id: target.step_id,
          topic_title: target.title,
          related_skill: target.skill_name,
          role_slug: r2TargetSlug || activeRoleSlug,
          level_band: target.priority,
          status: nextDone ? 'COMPLETED' : 'OPENED',
        }),
      });
    } catch {}

    if (nextDone) {
      setR2Banner(tLearn('r2StudySavedBanner', { skill: target.skill_name }));
    }
  };

  // Hydrate completed learning steps from localStorage and Supabase on mount & role change
  useEffect(() => {
    setLastLoadedSlug(activeRoleSlug);
    try {
      const stored = localStorage.getItem(`l2h_completed_nodes_${activeRoleSlug}`);
      if (stored) {
        setCompletedNodeIds(JSON.parse(stored));
      } else {
        setCompletedNodeIds([]);
      }
    } catch {
      // ignore
    }

    const loadRemote = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: paths } = await supabase
            .from('learning_paths')
            .select('id')
            .eq('user_id', user.id)
            .limit(1);

          if (paths && paths.length > 0) {
            const { data: items } = await supabase
              .from('learning_path_items')
              .select('node_id, sequence_order, is_completed')
              .eq('learning_path_id', paths[0].id)
              .eq('is_completed', true);

            if (items && items.length > 0) {
              const remoteNodeIds = items
                .map((i) => i.node_id || String(i.sequence_order).padStart(2, '0'))
                .filter(Boolean);
              setCompletedNodeIds((prev) => Array.from(new Set([...prev, ...remoteNodeIds])));
            }
          }
        }
      } catch (err) {
        console.warn('Load remote learning progress note:', err);
      }
    };

    loadRemote();
  }, [activeRoleSlug]);

  // Dynamically synthesize role-specific, gap-driven personalized roadmap
  const roadmap: CareerRoadmap = useMemo(() => {
    return generateCareerRoadmap({
      targetRoleSlug: activeRoleSlug,
      userSkills: state.skills || [],
      assessmentScore: state.assessmentScore,
      completedNodeIds,
      searchQuery,
      statusFilter,
      typeFilter
    });
  }, [activeRoleSlug, state.skills, state.assessmentScore, completedNodeIds, searchQuery, statusFilter, typeFilter]);

  // Toggle completion of a roadmap node
  const toggleComplete = async (nodeId: string) => {
    const isCompleted = completedNodeIds.includes(nodeId);
    const nextCompleted = isCompleted
      ? completedNodeIds.filter((id) => id !== nodeId)
      : [...completedNodeIds, nodeId];

    setCompletedNodeIds(nextCompleted);

    try {
      localStorage.setItem(`l2h_completed_nodes_${activeRoleSlug}`, JSON.stringify(nextCompleted));
    } catch {
      // ignore
    }

    // Persist to Supabase learning_paths & learning_path_items
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const totalNodes = Math.max(roadmap.totalNodes, 1);
        const { data: pathRow } = await supabase
          .from('learning_paths')
          .upsert(
            {
              user_id: user.id,
              target_role_id: roadmap.careerRoleId,
              title: `${roadmap.targetRoleTitle} Personalized Roadmap`,
              description: `Career-specific curriculum path for ${roadmap.targetRoleTitle}`,
              progress_percent: Math.round((nextCompleted.length / totalNodes) * 100),
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,target_role_id' }
          )
          .select();

        const pathId = pathRow && pathRow[0]?.id;
        if (pathId) {
          const targetNode = roadmap.phases
            .flatMap((p) => p.nodes)
            .find((n) => n.id === nodeId);

          await supabase.from('learning_path_items').upsert(
            {
              learning_path_id: pathId,
              node_id: nodeId,
              sequence_order: targetNode?.stageOrder || 1,
              topic: targetNode?.title || 'Roadmap Stage',
              is_completed: !isCompleted,
              completed_at: !isCompleted ? new Date().toISOString() : null,
              node_type: targetNode?.nodeType || 'LEARN',
              node_status: !isCompleted ? 'COMPLETED' : 'AVAILABLE',
              phase_id: targetNode?.phaseId || 'PHASE_01_FOUNDATIONS',
              estimated_hours: targetNode?.estimatedHours || 4.0,
              why_reason: targetNode?.why || '',
            },
            { onConflict: 'learning_path_id,sequence_order' }
          );
        }
      }
    } catch (err) {
      console.warn('Persist learning node progress note:', err);
    }
  };

  const togglePhase = (phaseId: string) => {
    setExpandedPhases((prev) => ({
      ...prev,
      [phaseId]: !prev[phaseId]
    }));
  };

  // Step 31 & 33: Stale response protection during role switching
  if (lastLoadedSlug !== activeRoleSlug || roadmap.careerRoleSlug !== activeRoleSlug) {
    return (
      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-12 text-center shadow-editorial space-y-4">
        <RefreshCw className="w-8 h-8 text-brand-orange animate-spin mx-auto" />
        <span className="font-mono text-sm uppercase tracking-wider font-bold text-brand-orange block">
          {tLearn('loadingRoadmap')}
        </span>
        <p className="text-xs text-brand-ink/70">
          {tLearn('loadingRoadmapDesc', { role: currentRole?.title || activeRoleSlug })}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* 1. EDITORIAL HEADER */}
      <div className="border-b-[1.5px] border-brand-ink pb-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="editorial-badge bg-brand-orange text-white">
                {tLearn('roadmapEngineBadge')}
              </span>
              <span className="editorial-badge bg-brand-ink text-brand-paper">
                {tLearn('rolePrefixBadge', { role: roadmap.targetRoleTitle })}
              </span>
              <span className="text-xs font-mono text-brand-ink/70 font-bold uppercase tracking-wider">
                {tLearn('versionModeMeta', { version: roadmap.roadmapVersion, mode: roadmap.userMode })}
              </span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-brand-ink">
              {tLearn('roadmapRoleTitle', { role: roadmap.targetRoleTitle })}
            </h1>
            <p className="text-sm text-brand-ink/80 max-w-2xl font-medium leading-relaxed">
              {tLearn('roadmapHeroDesc')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href={ROUTES.app.practice.home}>
              <Button variant="accent" size="sm">
                <Code2 className="w-4 h-4 mr-1 inline" /> {tLearn('codingArenaBtn')} →
              </Button>
            </Link>
            <Link href={ROUTES.app.assessments.baseline}>
              <Button variant="outline" size="sm">
                <TrendingUp className="w-4 h-4 mr-1 inline" /> {tLearn('reassessmentDiagBtn')}
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. PROGRESS TELEMETRY BAR & CANDIDATE MODE INDICATOR */}
      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-5 shadow-editorial space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-ink">
                {tLearn('roadmapProgressLabel')}
              </span>
              <span className="font-display text-2xl font-bold text-brand-orange">
                {roadmap.progressPercent}%
              </span>
              <span className="text-xs text-brand-ink/60 font-mono">
                {tLearn('milestonesCount', { done: roadmap.completedNodes, total: roadmap.totalNodes })}
              </span>
            </div>
            <div className="w-full sm:w-72 h-2.5 bg-brand-cream border border-brand-ink overflow-hidden">
              <div
                className="h-full bg-brand-orange transition-all duration-300"
                style={{ width: `${roadmap.progressPercent}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-brand-ink/80">
            <div>
              <span className="text-brand-ink/50 uppercase block text-[10px]">{tLearn('currentLevelLabel')}</span>
              <span className="font-bold text-brand-ink">{roadmap.currentLevelSummary}</span>
            </div>
            <div className="h-6 w-[1px] bg-brand-ink/20 hidden sm:block" />
            <div>
              <span className="text-brand-ink/50 uppercase block text-[10px]">{tLearn('targetLevelLabel')}</span>
              <span className="font-bold text-brand-orange">{roadmap.targetLevelSummary}</span>
            </div>
            <div className="h-6 w-[1px] bg-brand-ink/20 hidden sm:block" />
            <div>
              <span className="text-brand-ink/50 uppercase block text-[10px]">{tLearn('estimatedEffortLabel')}</span>
              <span className="font-bold text-brand-ink">{tLearn('hoursCount', { hours: roadmap.estimatedTotalHours })}</span>
            </div>
            <div className="h-6 w-[1px] bg-brand-ink/20 hidden sm:block" />
            <div>
              <span className="text-brand-ink/50 uppercase block text-[10px]">{tLearn('criticalGapsLabel')}</span>
              <span className="font-bold text-brand-rose">{tLearn('domainsCount', { count: roadmap.criticalGapsCount })}</span>
            </div>
          </div>
        </div>

        {/* Candidate Mode Notice (Step 41, 42, 43) */}
        <div className="pt-2 border-t border-brand-ink/10 flex items-center justify-between text-xs">
          <span className="text-brand-ink/70">
            {roadmap.userMode === 'BEGINNER' && (
              <span className="text-brand-ink">
                🌱 <strong>{tLearn('beginnerPathwayTitle')}</strong> {tLearn('beginnerPathwayDesc')}
              </span>
            )}
            {roadmap.userMode === 'AMATEUR' && (
              <span className="text-brand-ink">
                ⚡ <strong>{tLearn('amateurPathwayTitle')}</strong> {tLearn('amateurPathwayDesc')}
              </span>
            )}
            {roadmap.userMode === 'PROFESSIONAL' && (
              <span className="text-brand-ink">
                🏆 <strong>{tLearn('proPathwayTitle')}</strong> {tLearn('proPathwayDesc')}
              </span>
            )}
          </span>
          <span className="text-[10px] font-mono text-brand-ink/50">
            {tLearn('sourcePrefix')} {roadmap.sourceVersion}
          </span>
        </div>
      </div>

      {/* 3. DAILY NEXT BEST ACTION SPOTLIGHT CARD (Step 25 & 58) */}
      {roadmap.nextBestAction && (() => {
        const nextBest = roadmap.nextBestAction;
        const primary = nextBest.primaryAction;

        return (
          <div className="bg-brand-yellow/15 border-[1.5px] border-brand-ink p-6 shadow-editorial space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-orange animate-pulse" />
                <span className="text-xs font-black uppercase tracking-widest text-brand-orange">
                  {tLearn('nextBestTitle')}
                </span>
              </div>
              <span className="text-xs font-semibold text-brand-ink/70 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {tLearn('estimatedHrsMeta', { hours: primary.estimatedHours })}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="rose">{primary.nodeType}</Badge>
                  <span className="editorial-badge bg-brand-paper text-brand-ink text-[10px]">
                    {primary.skillName}
                  </span>
                  <span className="text-xs font-bold text-brand-orange">
                    {primary.levelUpgrade}
                  </span>
                </div>

                <h2 className="font-display text-2xl font-bold uppercase text-brand-ink">
                  {primary.title}
                </h2>

                <p className="text-xs font-semibold text-brand-ink/90 leading-relaxed bg-brand-cream/60 p-2.5 border border-brand-ink/20">
                  💡 <strong>{tLearn('whyThisActionLabel')}</strong> {nextBest.whyThisAction}
                </p>

                <p className="text-xs text-brand-ink/80 leading-relaxed font-medium">
                  {primary.description}
                </p>
              </div>

              <div className="lg:col-span-4 flex flex-col gap-2 items-start lg:items-end justify-between h-full pt-1">
                <div className="w-full space-y-2">
                  {primary.resources[0] && (
                    <a
                      href={primary.resources[0].sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full block"
                    >
                      <Button variant="accent" size="sm" fullWidth className="text-xs font-bold">
                        {tLearn('openFreeCurriculumBtn')} → <ExternalLink className="w-3.5 h-3.5 ml-1 inline" />
                      </Button>
                    </a>
                  )}

                  {primary.practiceUrl && (
                    <Link href={primary.practiceUrl} className="w-full block">
                      <Button variant="outline" size="sm" fullWidth className="text-xs">
                        <Code2 className="w-3.5 h-3.5 mr-1 inline" /> {tLearn('practiceChallengeArenaBtn')}
                      </Button>
                    </Link>
                  )}

                  <button
                    onClick={() => toggleComplete(primary.id)}
                    className="w-full py-2 px-3 text-xs font-semibold border border-brand-ink bg-brand-paper hover:bg-brand-cream text-brand-ink flex items-center justify-center gap-1.5 transition-all"
                  >
                    {completedNodeIds.includes(primary.id) ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-brand-orange" /> {tLearn('markIncompleteBtn')}
                      </>
                    ) : (
                      <>
                        <Circle className="w-4 h-4 text-brand-ink/40" /> {tLearn('markMilestoneCompleteBtn')}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 4. TOOLBAR: VIEW TOGGLES, SEARCH & FILTERS (Step 56 & 57) */}
      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-4 shadow-editorial space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* View Mode Buttons */}
          <div className="flex items-center gap-1 border border-brand-ink bg-brand-cream p-1 w-full sm:w-auto">
            <button
              onClick={() => setViewMode('PHASES')}
              className={`flex-1 sm:flex-none px-3 py-1.5 text-xs font-bold uppercase transition-all flex items-center gap-1.5 ${
                viewMode === 'PHASES' ? 'bg-brand-orange text-white' : 'text-brand-ink hover:bg-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> {tLearn('curriculumPhasesTab')}
            </button>
            <button
              onClick={() => setViewMode('GRAPH')}
              className={`flex-1 sm:flex-none px-3 py-1.5 text-xs font-bold uppercase transition-all flex items-center gap-1.5 ${
                viewMode === 'GRAPH' ? 'bg-brand-orange text-white' : 'text-brand-ink hover:bg-white'
              }`}
            >
              <Network className="w-3.5 h-3.5" /> {tLearn('dependencyGraphTab')}
            </button>
            <button
              onClick={() => setViewMode('WEEKLY')}
              className={`flex-1 sm:flex-none px-3 py-1.5 text-xs font-bold uppercase transition-all flex items-center gap-1.5 ${
                viewMode === 'WEEKLY' ? 'bg-brand-orange text-white' : 'text-brand-ink hover:bg-white'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" /> {tLearn('weeklyPlanTab')}
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-brand-ink/50" />
            <input
              type="text"
              placeholder={tLearn('roadmapSearchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-brand-cream border border-brand-ink placeholder:text-brand-ink/40 font-medium focus:outline-none focus:bg-white"
            />
          </div>
        </div>

        {/* Filters Row */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-brand-ink/10 text-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-ink/60 mr-1 flex items-center gap-1">
            <Filter className="w-3 h-3" /> {tLearn('statusFilterLabel')}
          </span>
          {['ALL', 'AVAILABLE', 'COMPLETED', 'LOCKED', 'SKILL_GAP'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-2 py-0.5 border text-[11px] font-semibold transition-all ${
                statusFilter === st
                  ? 'bg-brand-ink text-white border-brand-ink'
                  : 'bg-brand-cream/50 border-brand-ink/30 text-brand-ink hover:bg-white'
              }`}
            >
              {formatDynamicStatus(st, tDyn)}
            </button>
          ))}

          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-ink/60 mx-1 ml-3">
            {tLearn('typeFilterLabel')}
          </span>
          {['ALL', 'LEARN', 'PRACTICE', 'CODE', 'PROJECT', 'INTERVIEW', 'REASSESSMENT'].map((tp) => (
            <button
              key={tp}
              onClick={() => setTypeFilter(tp)}
              className={`px-2 py-0.5 border text-[11px] font-semibold transition-all ${
                typeFilter === tp
                  ? 'bg-brand-orange text-white border-brand-orange'
                  : 'bg-brand-cream/50 border-brand-ink/30 text-brand-ink hover:bg-white'
              }`}
            >
              {tp === 'ALL' ? formatDynamicStatus('ALL', tDyn) : tp}
            </button>
          ))}
        </div>
      </div>

      {/* 4B. SKILL-GAP PERSONALIZED LEARNING QUEUE */}
      <div className="bg-white rounded-3xl border border-slate-900/10 p-5 shadow-editorial-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-900/10 pb-3">
          <div>
            <Badge variant="yellow">{tLearn('r2QueueBadge')}</Badge>
            <h2 className="font-display text-xl font-bold uppercase text-brand-ink mt-1">
              {tLearn('r2QueueHeading', { count: r2Steps.length })}
            </h2>
            <p className="text-xs text-brand-ink/70">
              {tLearn('r2QueueDesc')}
            </p>
          </div>
          <Link href={ROUTES.app.resume.jobMatch}>
            <Button variant="accent" size="sm">
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              {tLearn('recalcJobMatchBtn')} &rarr;
            </Button>
          </Link>
        </div>

        {r2Banner && (
          <div className="p-3 bg-emerald-50 border border-emerald-700 text-xs font-bold text-emerald-900">
            {r2Banner}
          </div>
        )}

        {r2Steps.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {r2Steps.map((step) => (
              <div
                key={step.step_id}
                className={`p-4 border border-brand-ink/25 space-y-2 ${
                  step.completed ? 'bg-emerald-50/60' : 'bg-brand-cream/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-brand-ink text-white">
                    {formatDynamicPriority(step.priority, tDyn)} &bull; {step.skill_name}
                  </span>
                  {step.estimated_hours && (
                    <span className="text-[11px] font-mono text-brand-ink/70">
                      ~{step.estimated_hours}h
                    </span>
                  )}
                </div>
                <div className="font-bold text-sm text-brand-ink">{step.title}</div>
                <p className="text-xs text-brand-ink/75">{step.action}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-brand-ink/10">
                  {step.resource_status === 'AVAILABLE' && step.resource_url ? (
                    <a
                      href={step.resource_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-brand-orange underline inline-flex items-center gap-1"
                    >
                      {step.resource_title || step.resource_provider} <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-brand-ink/60">
                      {tLearn('resourceNeededNote')}
                    </span>
                  )}
                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`${ROUTES.app.learning.home}?skill=${encodeURIComponent(step.skill_name)}`}
                      className="px-2.5 py-1 border border-brand-ink/30 bg-white text-[11px] font-bold text-brand-ink hover:text-brand-orange"
                    >
                      {tLearn('learningHubLink')}
                    </Link>
                    <Link
                      href={
                        r1PathwaySlug
                          ? `${ROUTES.app.practice.home}?role=${encodeURIComponent(r1PathwaySlug)}`
                          : ROUTES.app.practice.home
                      }
                      className="px-2.5 py-1 border border-brand-orange bg-brand-orange text-white text-[11px] font-bold"
                    >
                      {tLearn('codeInArenaBtn')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleToggleR2StepEvidence(step.step_id)}
                      className={`px-2.5 py-1 border text-[11px] font-bold ${
                        step.completed
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-brand-ink border-brand-ink hover:bg-brand-yellow/30'
                      }`}
                    >
                      {step.completed ? tLearn('studiedTag') : tLearn('markStudiedBtn')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-3 bg-brand-cream/40 border border-brand-ink/15 text-xs text-brand-ink/75 flex flex-wrap items-center justify-between gap-2">
            <span>
              {tLearn('noExtraJobMatchSteps')}
            </span>
            <Link href={ROUTES.app.resume.jobMatch} className="font-bold text-brand-orange underline">
              {tLearn('compareResumeVsJobsLink')} &rarr;
            </Link>
          </div>
        )}

        {/* 5-Level R2 Structured Curriculum Sequence */}
        <div className="pt-3 border-t border-brand-ink/15 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-brand-ink">
              {tLearn('fiveLevelSeqHeading', { done: fiveLevelPlan.filter((s) => s.completed).length, total: fiveLevelPlan.length })}
            </span>
            <span className="text-[11px] text-brand-ink/65">
              {tLearn('neverAutoCompletesNote')}
            </span>
          </div>
          <div className="space-y-3">
            {([1, 2, 3, 4, 5] as const).map((lvl) => {
              const lvlSteps = fiveLevelPlan.filter((s) => s.level === lvl);
              if (lvlSteps.length === 0) return null;
              return (
                <div key={lvl} className="p-3 bg-brand-cream/40 border border-brand-ink/20 space-y-2">
                  <div className="text-[11px] font-extrabold uppercase text-brand-orange">
                    {lvlSteps[0].levelTitle}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {lvlSteps.map((st) => {
                      const isR1Verified = r1VerifiedSkills.some(
                        (v) =>
                          v.toLowerCase().includes(st.topic.toLowerCase()) ||
                          st.topic.toLowerCase().includes(v.toLowerCase())
                      );
                      return (
                      <div key={st.step_id} className="p-3 bg-white border border-brand-ink/20 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-brand-ink">{st.topic}</span>
                          <div className="flex items-center gap-1">
                            {isR1Verified && <Badge variant="orange">{tLearn('r1VerifiedTag')}</Badge>}
                            <Badge variant={st.priority === 'CRITICAL' ? 'rose' : 'yellow'}>{formatDynamicPriority(st.priority, tDyn)}</Badge>
                          </div>
                        </div>
                        <p className="text-[11px] text-brand-ink/75">{st.explanation}</p>
                        <p className="text-[11px] text-brand-ink"><strong>{tLearn('taskPrefix')}</strong> {st.practicalTask}</p>
                        {st.prerequisites.length > 0 && (
                          <p className="text-[10px] text-brand-ink/65"><strong>{tLearn('prereqsShort')}</strong> {st.prerequisites.join(', ')}</p>
                        )}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-brand-ink/10">
                          <div className="flex items-center gap-2">
                            {st.resourceStatus === 'AVAILABLE' && st.resourceUrl ? (
                              <a href={st.resourceUrl} target="_blank" rel="noopener noreferrer" className="text-[11px] font-bold text-brand-orange underline inline-flex items-center gap-1">
                                {st.resourceTitle || st.resourceProvider} <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <Link
                                href={`${ROUTES.app.learning.home}?skill=${encodeURIComponent(st.skill_id)}`}
                                className="text-[11px] font-bold text-brand-orange underline"
                              >
                                {tLearn('findInLearningHub')}
                              </Link>
                            )}
                            <Link
                              href={
                                r1PathwaySlug
                                  ? `${ROUTES.app.practice.home}?role=${encodeURIComponent(r1PathwaySlug)}`
                                  : ROUTES.app.practice.home
                              }
                              className="text-[11px] font-bold text-brand-ink hover:text-brand-orange underline"
                            >
                              {tLearn('practiceBtn')}
                            </Link>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleFiveLevelStep(st.step_id)}
                            className={`px-2 py-0.5 border text-[10px] font-bold ${
                              st.completed
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : 'bg-white text-brand-ink border-brand-ink'
                            }`}
                          >
                            {st.completed ? tLearn('studiedTag') : tLearn('markStudiedBtn')}
                          </button>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5. VIEW MODE: PHASES VIEW (Canonical 8 Phases) */}
      {viewMode === 'PHASES' && (
        <div className="space-y-6">
          {roadmap.phases.map((phase) => {
            if (phase.nodes.length === 0) return null;
            const isExpanded = expandedPhases[phase.id] ?? true;

            return (
              <div key={phase.id} className="border-[1.5px] border-brand-ink bg-brand-paper shadow-editorial">
                {/* Phase Accordion Header */}
                <button
                  onClick={() => togglePhase(phase.id)}
                  className="w-full p-4 bg-brand-cream border-b-[1.5px] border-brand-ink flex items-center justify-between text-left hover:bg-brand-yellow/20 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-display text-xl font-bold text-brand-orange">
                      {String(phase.phaseNumber).padStart(2, '0')}
                    </span>
                    <div>
                      <h3 className="font-display text-lg font-bold uppercase text-brand-ink">
                        {phase.title}
                      </h3>
                      <p className="text-xs text-brand-ink/70 font-medium">
                        {phase.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono font-bold text-brand-ink">
                      {tLearn('phaseCompleteCount', { done: phase.completedCount, total: phase.totalCount })}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-brand-ink" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-brand-ink" />
                    )}
                  </div>
                </button>

                {/* Phase Nodes Grid */}
                {isExpanded && (
                  <div className="p-4 sm:p-6 space-y-6">
                    {phase.nodes.map((node: RoadmapNode) => {
                      const isDone = completedNodeIds.includes(node.id) || node.status === 'COMPLETED';
                      const isLocked = node.status === 'LOCKED';
                      const isRecommended = node.status === 'RECOMMENDED';

                      return (
                        <div
                          key={node.id}
                          className={`border-[1.5px] border-brand-ink p-5 transition-all ${
                            isDone
                              ? 'bg-brand-cream/50 opacity-80'
                              : isRecommended
                              ? 'bg-brand-yellow/10 border-brand-orange shadow-editorial-sm'
                              : isLocked
                              ? 'bg-brand-paper/40 border-brand-ink/40'
                              : 'bg-brand-paper shadow-editorial-sm'
                          }`}
                        >
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                            {/* Step Order & Status Icon */}
                            <div className="lg:col-span-1 flex lg:flex-col items-center gap-2">
                              <span className="font-display text-2xl font-bold text-brand-ink/80">
                                {String(node.stageOrder).padStart(2, '0')}
                              </span>

                              {isLocked ? (
                                <div
                                  className="p-1 border border-brand-ink/30 bg-brand-cream text-brand-ink/40"
                                  title={tLearn('lockedPrereqTooltip')}
                                >
                                  <Lock className="w-5 h-5" />
                                </div>
                              ) : (
                                <button
                                  onClick={() => toggleComplete(node.id)}
                                  className="p-1 border border-brand-ink bg-brand-cream hover:bg-brand-yellow/40 transition-all"
                                  title={isDone ? tLearn('markIncompleteBtn') : tLearn('markMilestoneCompleteBtn')}
                                >
                                  {isDone ? (
                                    <CheckCircle2 className="w-5 h-5 text-brand-orange" />
                                  ) : (
                                    <Circle className="w-5 h-5 text-brand-ink/40" />
                                  )}
                                </button>
                              )}
                            </div>

                            {/* Node Core Content */}
                            <div className="lg:col-span-8 space-y-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                  variant={
                                    isDone
                                      ? 'paper'
                                      : isRecommended
                                      ? 'orange'
                                      : isLocked
                                      ? 'paper'
                                      : 'yellow'
                                  }
                                >
                                  {formatDynamicStatus(node.status, tDyn)}
                                </Badge>

                                <span className="editorial-badge bg-brand-cream text-brand-ink text-[10px]">
                                  {node.nodeType}
                                </span>

                                <span className="editorial-badge bg-brand-ink text-white text-[10px]">
                                  {node.skillName}
                                </span>

                                <span className="text-xs font-bold text-brand-orange font-mono">
                                  {node.levelUpgrade}
                                </span>
                              </div>

                              <div>
                                <h4 className="font-display text-xl font-bold uppercase text-brand-ink">
                                  {node.title}
                                </h4>
                                <p className="text-xs text-brand-ink/80 font-medium leading-relaxed mt-0.5">
                                  {node.description}
                                </p>
                              </div>

                              {/* 6-Question Framework (Step 50) */}
                              <div className="bg-brand-cream/40 border border-brand-ink/20 p-3 space-y-2 text-xs">
                                <div>
                                  <span className="font-bold text-brand-orange uppercase text-[10px] block">
                                    {tLearn('whyMattersLabel')}
                                  </span>
                                  <span className="text-brand-ink/90 font-medium">{node.why}</span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-brand-ink/10">
                                  <div>
                                    <span className="font-bold text-brand-ink/70 uppercase text-[10px] block">
                                      {tLearn('whatLearnLabel')}
                                    </span>
                                    <span className="text-brand-ink/80 text-[11px] font-medium">{node.what}</span>
                                  </div>
                                  <div>
                                    <span className="font-bold text-brand-ink/70 uppercase text-[10px] block">
                                      {tLearn('howProveLabel')}
                                    </span>
                                    <span className="text-brand-ink/80 text-[11px] font-medium">{node.prove}</span>
                                  </div>
                                </div>

                                {node.prerequisites && node.prerequisites.length > 0 && (
                                  <div className="pt-1 border-t border-brand-ink/10 flex items-center gap-1.5 text-[11px]">
                                    <span className="font-bold text-brand-ink/70">{tLearn('prereqsFull')}</span>
                                    {node.prerequisites.map((p) => (
                                      <span
                                        key={p}
                                        className="px-1.5 py-0.2 bg-brand-paper border border-brand-ink/30 text-brand-ink text-[10px] font-mono"
                                      >
                                        {p}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Verified Free Learning Resources (Step 26 & 27) */}
                              {node.resources && node.resources.length > 0 && (
                                <div className="space-y-1.5 pt-1">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-ink/60 block">
                                    {tLearn('verifiedFreeResLabel')}
                                  </span>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {node.resources.map((res: RoadmapResource) => (
                                      <a
                                        key={res.id}
                                        href={res.sourceUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="p-2.5 border border-brand-ink/30 bg-brand-cream/60 hover:bg-white transition-all block text-left group"
                                      >
                                        <div className="flex items-center justify-between gap-1 mb-1">
                                          <span className="text-[10px] font-bold text-brand-orange group-hover:underline">
                                            {res.sourceName}
                                          </span>
                                          <span className="text-[9px] font-bold px-1.5 py-0.2 bg-emerald-50 text-emerald-800 border border-emerald-600">
                                            {res.isFree ? tLearn('freeTag') : tLearn('paidTag')}
                                          </span>
                                        </div>
                                        <p className="text-xs font-semibold text-brand-ink line-clamp-1">
                                          {res.description}
                                        </p>
                                        <span className="text-[10px] text-brand-ink/50 mt-1 block font-mono">
                                          {tLearn('verifiedDateDiff', { date: res.lastVerifiedAt, difficulty: res.difficulty })}
                                        </span>
                                      </a>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Direct Actions & CTAs */}
                            <div className="lg:col-span-3 flex flex-col gap-2 items-start lg:items-end justify-between h-full pt-1">
                              <span className="text-xs font-semibold text-brand-ink/70 flex items-center gap-1 font-mono">
                                <Clock className="w-3.5 h-3.5" /> {tLearn('hrsEffortMeta', { hours: node.estimatedHours })}
                              </span>

                              <div className="space-y-2 w-full">
                                {node.resources[0] && (
                                  <a
                                    href={node.resources[0].sourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full block"
                                  >
                                    <Button
                                      variant={isRecommended ? 'accent' : 'primary'}
                                      size="sm"
                                      fullWidth
                                      className="text-xs font-bold"
                                      disabled={isLocked}
                                    >
                                      {tLearn('learnFreeBtn')} <ExternalLink className="ml-1 w-3.5 h-3.5 inline" />
                                    </Button>
                                  </a>
                                )}

                                {node.practiceUrl && (
                                  <Link href={node.practiceUrl} className="w-full block">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      fullWidth
                                      className="text-xs"
                                      disabled={isLocked}
                                    >
                                      <Code2 className="mr-1 w-3.5 h-3.5 inline" /> {tLearn('practiceChallengeBtn')}
                                    </Button>
                                  </Link>
                                )}

                                {node.projectUrl && (
                                  <Link href={`${ROUTES.app.practice.home}?skill=${encodeURIComponent(node.skillName)}`} className="w-full block">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      fullWidth
                                      className="text-xs border-[#4F46E5] text-[#4F46E5] font-bold hover:bg-[#EEF2FF]"
                                      disabled={isLocked}
                                    >
                                      <Code2 className="mr-1 w-3.5 h-3.5 inline" /> {tLearn('verifyInArenaBtn')}
                                    </Button>
                                  </Link>
                                )}

                                <button
                                  onClick={() => toggleComplete(node.id)}
                                  disabled={isLocked}
                                  className="w-full py-1.5 px-3 text-xs font-semibold border border-brand-ink bg-brand-cream hover:bg-white text-brand-ink flex items-center justify-center gap-1.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                  {isDone ? (
                                    <>
                                      <CheckCircle2 className="w-3.5 h-3.5 text-brand-orange" /> {tLearn('completed')}
                                    </>
                                  ) : (
                                    <>
                                      <Circle className="w-3.5 h-3.5 text-brand-ink/40" /> {tLearn('markComplete')}
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 6. VIEW MODE: SKILL DEPENDENCY GRAPH (Step 46) */}
      {viewMode === 'GRAPH' && (
        <div className="bg-brand-paper border-[1.5px] border-brand-ink p-6 shadow-editorial space-y-6">
          <div className="border-b border-brand-ink/20 pb-4">
            <h3 className="font-display text-2xl font-bold uppercase text-brand-ink">
              {tLearn('depGraphTitle')}
            </h3>
            <p className="text-xs text-brand-ink/70 font-medium mt-1">
              {tLearn('depGraphDesc')}
            </p>
          </div>

          <div className="space-y-4">
            {roadmap.phases.map((phase) => (
              <div key={phase.id} className="border border-brand-ink/30 bg-brand-cream/30 p-4 space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-orange block">
                  {phase.title}
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {phase.nodes.map((node) => {
                    const isDone = completedNodeIds.includes(node.id) || node.status === 'COMPLETED';
                    const isLocked = node.status === 'LOCKED';

                    return (
                      <div
                        key={node.id}
                        className={`p-3 border-[1.5px] border-brand-ink text-left space-y-2 ${
                          isDone
                            ? 'bg-emerald-50/70 border-emerald-700'
                            : isLocked
                            ? 'bg-brand-paper/50 opacity-60 border-brand-ink/30'
                            : 'bg-brand-paper shadow-editorial-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold uppercase font-mono text-brand-ink/70">
                            {tLearn('stagePrefix', { stage: node.stageOrder })}
                          </span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 border ${
                              isDone
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-600'
                                : isLocked
                                ? 'bg-brand-cream text-brand-ink/60 border-brand-ink/20'
                                : 'bg-brand-yellow/30 text-brand-ink border-brand-orange'
                            }`}
                          >
                            {formatDynamicStatus(node.status, tDyn)}
                          </span>
                        </div>

                        <p className="text-xs font-bold text-brand-ink uppercase line-clamp-1">
                          {node.skillName}
                        </p>

                        <div className="text-[10px] text-brand-ink/70 space-y-1 font-mono">
                          <div>{tLearn('targetColonLabel', { level: node.targetLevel })}</div>
                          {node.prerequisites.length > 0 && (
                            <div className="text-brand-orange">
                              {tLearn('requiresColonLabel', { reqs: node.prerequisites.join(', ') })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. VIEW MODE: WEEKLY PLAN VIEW (Step 24) */}
      {viewMode === 'WEEKLY' && (
        <div className="bg-brand-paper border-[1.5px] border-brand-ink p-6 shadow-editorial space-y-6">
          <div className="border-b border-brand-ink/20 pb-4">
            <h3 className="font-display text-2xl font-bold uppercase text-brand-ink">
              {tLearn('weeklyScheduleTitle')}
            </h3>
            <p className="text-xs text-brand-ink/70 font-medium mt-1">
              {tLearn('weeklyScheduleDesc')}
            </p>
          </div>

          <div className="space-y-4">
            {roadmap.weeklyPlan.map((week) => (
              <div key={week.weekNumber} className="border border-brand-ink bg-brand-cream/30 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-brand-ink/10 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg font-bold text-brand-orange">
                      {tLearn('weekLabel', { week: week.weekNumber })}
                    </span>
                    <span className="text-xs font-bold uppercase text-brand-ink">
                      {week.focusDomain}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-brand-ink/70 font-mono">
                    {tLearn('targetHoursLabel', { hours: week.targetHours })}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {week.nodes.map((node) => (
                    <div
                      key={node.id}
                      className="p-2.5 border border-brand-ink/30 bg-brand-paper space-y-1"
                    >
                      <span className="text-[10px] font-bold text-brand-orange uppercase">
                        {node.nodeType} • {node.estimatedHours}h
                      </span>
                      <p className="text-xs font-bold text-brand-ink line-clamp-1">
                        {node.skillName}
                      </p>
                      <p className="text-[10px] text-brand-ink/70 line-clamp-1">
                        {node.title}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
