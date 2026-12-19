'use client';

import { Link } from '@/i18n/navigation';
import React, { useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { getLocaleHeaders } from '@/i18n/locale-utils';

import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import {
  CURATED_HUB_TUTORIALS,
  getCuratedHubTutorialsForRole,
} from '@/lib/data/learning-hub-curated';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function LearningHubPage() {
  const locale = useLocale();
  const tLearn = useTranslations('Learning');
  const { state } = useCandidateState();
  const currentRole = getCareerBySlug(state.targetCareerSlug);

  const [completedChallengeIds, setCompletedChallengeIds] = useState<string[]>([]);
  const [studiedTutorialIds, setStudiedTutorialIds] = useState<string[]>([]);
  const [skillFilter, setSkillFilter] = useState<string>('');
  const [challengeFilter, setChallengeFilter] = useState<string>('');
  const [filterMode, setFilterMode] = useState<'ROLE_GAPS' | 'ALL_CATEGORY'>('ROLE_GAPS');
  const [selectedSource, setSelectedSource] = useState<string>('ALL');
  const [connectedRecs, setConnectedRecs] = useState<
    Array<{
      topic_id: string;
      topic_title: string;
      provider: string;
      url: string;
      skill: string;
      level_band: string;
      reasons: string[];
      retry_challenge_id: string | null;
      progress_status: string;
    }>
  >([]);
  const learnerId = state.user.email || state.user.id || 'demo-learner';

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const sp = new URLSearchParams(window.location.search);
        const sk = sp.get('skill') || '';
        const ch = sp.get('challenge') || '';
        if (sk) setSkillFilter(sk);
        if (ch) setChallengeFilter(ch);
      }
      const raw = localStorage.getItem('l2h_passed_practice_challenges');
      if (raw) {
        setCompletedChallengeIds(JSON.parse(raw));
      }
      const studiedRaw = localStorage.getItem('l2h_studied_tutorials_v1');
      if (studiedRaw) {
        setStudiedTutorialIds(JSON.parse(studiedRaw));
      }
    } catch {
      // ignore storage errors
    }
    fetch(`/api/learning/hub?user_id=${encodeURIComponent(learnerId)}&role_slug=${encodeURIComponent(state.targetCareerSlug || 'python-developer')}`, {
      headers: getLocaleHeaders(locale),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.recommendations)) setConnectedRecs(d.recommendations);
      })
      .catch(() => {});
  }, [state.targetCareerSlug, learnerId]);

  const toggleTutorialStudied = async (tut: { id: string; topicTitle: string; targetSkillTag: string }) => {
    const isStudied = studiedTutorialIds.includes(tut.id);
    const nextStudied = isStudied
      ? studiedTutorialIds.filter((id) => id !== tut.id)
      : [...studiedTutorialIds, tut.id];
    setStudiedTutorialIds(nextStudied);
    try {
      localStorage.setItem('l2h_studied_tutorials_v1', JSON.stringify(nextStudied));
    } catch {}
    try {
      await fetch('/api/learning/hub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
        body: JSON.stringify({
          user_id: learnerId,
          topic_id: tut.id,
          topic_title: tut.topicTitle,
          related_skill: tut.targetSkillTag,
          role_slug: state.targetCareerSlug || 'python-developer',
          level_band: 'Core',
          status: isStudied ? 'OPENED' : 'COMPLETED',
        }),
      });
    } catch {}
  };

  const recordLearningTopic = async (
    topic: { topic_id: string; topic_title: string; skill: string; level_band: string },
    status: 'OPENED' | 'IN_PROGRESS' | 'COMPLETED'
  ) => {
    setConnectedRecs((prev) =>
      prev.map((t) => (t.topic_id === topic.topic_id ? { ...t, progress_status: status } : t))
    );
    try {
      await fetch('/api/learning/hub', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
        body: JSON.stringify({
          user_id: learnerId,
          topic_id: topic.topic_id,
          topic_title: topic.topic_title,
          related_skill: topic.skill,
          role_slug: state.targetCareerSlug || 'python-developer',
          level_band: topic.level_band,
          status,
        }),
      });
    } catch {}
  };

  const roleTutorials = useMemo(() => {
    if (!currentRole) return CURATED_HUB_TUTORIALS;
    if (filterMode === 'ALL_CATEGORY') {
      return CURATED_HUB_TUTORIALS.filter((t) => t.categoryGroup === currentRole.categoryGroup);
    }
    return getCuratedHubTutorialsForRole(currentRole.slug, currentRole.categoryGroup);
  }, [currentRole, filterMode]);

  const gapSkillNames = useMemo(() => {
    return new Set(
      state.skills.filter((s) => s.gap > 0 || s.currentLevel === 'L0').map((s) => s.name.toLowerCase())
    );
  }, [state.skills]);

  const sources = useMemo(() => {
    const uniq = Array.from(new Set(roleTutorials.map((t) => t.sourceName)));
    return ['ALL', ...uniq];
  }, [roleTutorials]);

  const visibleTutorials = useMemo(() => {
    const bySource =
      selectedSource === 'ALL'
        ? roleTutorials
        : roleTutorials.filter((t) => t.sourceName === selectedSource);

    const bySkill = skillFilter
      ? bySource.filter(
          (t) =>
            t.targetSkillTag.toLowerCase().includes(skillFilter.toLowerCase()) ||
            t.topicTitle.toLowerCase().includes(skillFilter.toLowerCase()) ||
            skillFilter.toLowerCase().includes(t.targetSkillTag.toLowerCase())
        )
      : bySource;

    const listToSort = bySkill.length > 0 ? bySkill : bySource;

    // Prioritize items matching active skill gaps first
    return [...listToSort].sort((a, b) => {
      const aGap = gapSkillNames.has(a.targetSkillTag.toLowerCase()) ? 1 : 0;
      const bGap = gapSkillNames.has(b.targetSkillTag.toLowerCase()) ? 1 : 0;
      return bGap - aGap;
    });
  }, [roleTutorials, selectedSource, skillFilter, gapSkillNames]);

  const completedCount = visibleTutorials.filter((t) =>
    completedChallengeIds.includes(t.practiceChallengeId)
  ).length;

  const learningNavTabs = [
    { label: tLearn('tabCurated'), href: ROUTES.app.learning.home },
    { label: tLearn('tabRoadmap'), href: ROUTES.app.learning.roadmap },
    { label: tLearn('tabCourses'), href: ROUTES.app.learning.courses },
    { label: tLearn('tabResources'), href: ROUTES.app.learning.resources },
    { label: tLearn('tabWeakTopics'), href: ROUTES.app.learning.weakTopics },
    { label: tLearn('tabBookmarks'), href: ROUTES.app.learning.bookmarks },
  ];

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="yellow">{tLearn('freeTutorialsBadge')}</Badge>
            <span className="text-xs font-semibold text-[#475569] uppercase tracking-wider">
              {currentRole?.categoryGroup || tLearn('allCategories')}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
            {tLearn('hubTitle')}
          </h1>
          <p className="text-sm sm:text-base text-[#475569] max-w-2xl">
            {tLearn('hubDescPrefix')}{' '}
            <strong className="text-[#1E293B]">{currentRole?.title || tLearn('hubDescFallback')}</strong>. {tLearn('hubDescSuffix')}
          </p>
        </div>

        <Link href={ROUTES.app.learning.roadmap}>
          <Button variant="accent" size="md" className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white">
            {tLearn('openPersonalizedRoadmap')} <ArrowRight className="ml-2 w-4 h-4" />
          </Button>
        </Link>
      </div>

      {/* Sub-navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {learningNavTabs.map((tab) => {
          const isCurrent = tab.href === ROUTES.app.learning.home;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${
                isCurrent
                  ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                  : 'bg-white text-[#475569] border-slate-200 hover:border-[#4F46E5]/50 hover:bg-[#EEF2FF]'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {/* Active Filter Strip & Progress */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setFilterMode('ROLE_GAPS');
              setSelectedSource('ALL');
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
              filterMode === 'ROLE_GAPS'
                ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                : 'bg-white text-[#475569] border-slate-200'
            }`}
          >
            {tLearn('recommendedForRole', { role: currentRole?.title || tLearn('rolePrefixBadge', { role: '' }).replace(':', '').trim() })}
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterMode('ALL_CATEGORY');
              setSelectedSource('ALL');
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
              filterMode === 'ALL_CATEGORY'
                ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                : 'bg-white text-[#475569] border-slate-200'
            }`}
          >
            {tLearn('allCategoryTutorials', { category: currentRole?.categoryGroup || tLearn('allCategories') })}
          </button>

          <span className="text-slate-300 mx-1 hidden sm:inline">|</span>

          {sources.map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => setSelectedSource(src)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                selectedSource === src
                  ? 'bg-[#EEF2FF] text-[#4F46E5] border-[#4F46E5]'
                  : 'bg-slate-50 text-[#475569] border-slate-200 hover:bg-slate-100'
              }`}
            >
              {src}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-[#1E293B] bg-[#FEF3C7] px-3.5 py-1.5 rounded-full shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          <span>
            {tLearn('studiedAndVerifiedSummary', { studied: studiedTutorialIds.length, done: completedCount, total: visibleTutorials.length })}
          </span>
        </div>
      </div>

      {(skillFilter || challengeFilter) && (
        <div className="p-3.5 rounded-2xl bg-[#EEF2FF] border border-[#4F46E5]/30 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#1E293B]">
            {tLearn('focusedStudyFilter')}{' '}
            {skillFilter && <strong>{tLearn('skillQuoted', { skill: skillFilter })}</strong>}
            {skillFilter && challengeFilter && ' · '}
            {challengeFilter && <span>{tLearn('challengeLabel')} <code>{challengeFilter}</code></span>}
            {' '}{tLearn('focusedFilterHint')}
          </span>
          <button
            type="button"
            onClick={() => {
              setSkillFilter('');
              setChallengeFilter('');
            }}
            className="font-bold text-[#4F46E5] hover:underline"
          >
            {tLearn('clearFilter')}
          </button>
        </div>
      )}

      {/* Connected Weak-Area & Missing-Skill Recommendations */}
      {connectedRecs.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-900/10 p-5 sm:p-6 shadow-editorial space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-900/10 pb-3">
            <div>
              <Badge variant="yellow">{tLearn('connectedQueueBadge')}</Badge>
              <h2 className="font-display text-lg font-bold uppercase text-brand-ink mt-1.5">
                {tLearn('connectedQueueTitle')}
              </h2>
              <p className="text-xs text-brand-ink/75">
                {tLearn('connectedQueueSub')}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <Link href={ROUTES.app.practice.home}>
                <Button variant="outline" size="sm">
                  {tLearn('returnToCodingArena')} &rarr;
                </Button>
              </Link>
              <Link href={ROUTES.app.interview.mock}>
                <Button variant="primary" size="sm">
                  {tLearn('nextInterviewPrep')} &rarr;
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {connectedRecs.slice(0, 6).map((rec) => (
              <div key={rec.topic_id} className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] font-bold text-[10px] uppercase">
                    {rec.level_band} &bull; {rec.skill}
                  </span>
                  <span className="text-[10px] font-bold text-[#475569]">
                    {tLearn('statusPrefix')} {rec.progress_status}
                  </span>
                </div>
                <div className="font-bold text-sm text-[#1E293B]">{rec.topic_title}</div>
                {rec.reasons.length > 0 && (
                  <p className="text-[11px] text-[#475569]">{rec.reasons[0]}</p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200">
                  <a
                    href={rec.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => recordLearningTopic(rec, rec.progress_status === 'COMPLETED' ? 'COMPLETED' : 'OPENED')}
                    className="font-bold text-[#4F46E5] underline inline-flex items-center gap-1"
                  >
                    {tLearn('openProviderGuide', { provider: rec.provider })} <ExternalLink className="w-3 h-3" />
                  </a>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => recordLearningTopic(rec, rec.progress_status === 'COMPLETED' ? 'IN_PROGRESS' : 'COMPLETED')}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                        rec.progress_status === 'COMPLETED'
                          ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                          : 'bg-white text-[#1E293B] border-slate-300'
                      }`}
                    >
                      {rec.progress_status === 'COMPLETED' ? tLearn('studiedTag') : tLearn('markStudiedBtn')}
                    </button>
                    {rec.retry_challenge_id && (
                      <Link
                        href={`${ROUTES.app.practice.home}?challenge=${encodeURIComponent(
                          rec.retry_challenge_id
                        )}&role=${encodeURIComponent(state.targetCareerSlug || 'python-developer')}`}
                        className="px-2.5 py-1 rounded-lg bg-[#4F46E5] text-white text-[11px] font-bold"
                      >
                        {tLearn('retryChallengeBtn')}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Minimal Curated Tutorial Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {visibleTutorials.map((tut) => {
          const isCompleted = completedChallengeIds.includes(tut.practiceChallengeId);
          return (
            <div
              key={tut.id}
              className={`bg-white rounded-3xl border p-6 shadow-sm flex flex-col justify-between gap-5 transition-all ${
                isCompleted ? 'border-[#16A34A]/60' : 'border-slate-200 hover:border-[#4F46E5]/50'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FEF3C7] text-[#1E293B]">
                    {tut.sourceName}
                  </span>
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-[#16A34A] border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {tLearn('completed')}
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#1E293B] text-white">
                      {tut.targetSkillTag}
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="font-display text-lg font-bold uppercase leading-snug text-[#1E293B]">
                    {tut.topicTitle}
                  </h2>
                  {isCompleted && (
                    <div className="mt-2">
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#1E293B] text-white">
                        {tut.targetSkillTag}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <a
                  href={tut.guideUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#1E293B] hover:border-[#4F46E5] hover:text-[#4F46E5] transition-colors flex-1"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {tLearn('readGuideBtn')} &#8599;
                </a>

                <button
                  type="button"
                  onClick={() => toggleTutorialStudied(tut)}
                  className={`inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                    studiedTutorialIds.includes(tut.id)
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : 'bg-brand-cream/60 text-[#1E293B] border-slate-200 hover:bg-brand-yellow/30'
                  }`}
                >
                  {studiedTutorialIds.includes(tut.id) ? tLearn('studiedTag') : tLearn('markStudiedBtn')}
                </button>

                <Link
                  href={`${ROUTES.app.practice.home}?challenge=${encodeURIComponent(
                    tut.practiceChallengeId
                  )}&topic=${encodeURIComponent(tut.topicTitle)}`}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold transition-colors flex-1"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  {tLearn('practiceBtn')} &rarr;
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
