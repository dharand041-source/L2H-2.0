'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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
  const { state } = useCandidateState();
  const currentRole = getCareerBySlug(state.targetCareerSlug);

  const [completedChallengeIds, setCompletedChallengeIds] = useState<string[]>([]);
  const [filterMode, setFilterMode] = useState<'ROLE_GAPS' | 'ALL_CATEGORY'>('ROLE_GAPS');
  const [selectedSource, setSelectedSource] = useState<string>('ALL');

  useEffect(() => {
    try {
      const raw = localStorage.getItem('l2h_passed_practice_challenges');
      if (raw) {
        setCompletedChallengeIds(JSON.parse(raw));
      }
    } catch {
      // ignore storage errors
    }
  }, [state.targetCareerSlug]);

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

    // Prioritize items matching active skill gaps first
    return [...bySource].sort((a, b) => {
      const aGap = gapSkillNames.has(a.targetSkillTag.toLowerCase()) ? 1 : 0;
      const bGap = gapSkillNames.has(b.targetSkillTag.toLowerCase()) ? 1 : 0;
      return bGap - aGap;
    });
  }, [roleTutorials, selectedSource, gapSkillNames]);

  const completedCount = visibleTutorials.filter((t) =>
    completedChallengeIds.includes(t.practiceChallengeId)
  ).length;

  const learningNavTabs = [
    { label: 'Curated Tutorials', href: ROUTES.app.learning.home },
    { label: 'My Roadmap', href: ROUTES.app.learning.roadmap },
    { label: 'Courses Directory', href: ROUTES.app.learning.courses },
    { label: 'Open Resources', href: ROUTES.app.learning.resources },
    { label: 'Weak Topics', href: ROUTES.app.learning.weakTopics },
    { label: 'Bookmarks', href: ROUTES.app.learning.bookmarks },
  ];

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="yellow">Free Open Tutorials</Badge>
            <span className="text-xs font-semibold text-[#475569] uppercase tracking-wider">
              {currentRole?.categoryGroup || 'All Categories'}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
            Learning Hub
          </h1>
          <p className="text-sm sm:text-base text-[#475569] max-w-2xl">
            Curated guides from W3Schools, GeeksforGeeks, Hugging Face, MDN, Great Learning, and Google Skillshop matched directly to{' '}
            <strong className="text-[#1E293B]">{currentRole?.title || 'your Career Goal'}</strong>. Passing a linked challenge marks the topic complete automatically.
          </p>
        </div>

        <Link href={ROUTES.app.learning.roadmap}>
          <Button variant="accent" size="md" className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white">
            Open Personalized Roadmap <ArrowRight className="ml-2 w-4 h-4" />
          </Button>
        </Link>
      </div>

      {/* Sub-navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {learningNavTabs.map((tab) => {
          const isCurrent = tab.href === ROUTES.app.learning.home;
          return (
            <Link
              key={tab.label}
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
            Recommended for {currentRole?.title || 'Role'}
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
            All {currentRole?.categoryGroup || 'Category'} Tutorials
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
            {completedCount} / {visibleTutorials.length} Topics Verified via Practice I/O
          </span>
        </div>
      </div>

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
                      Completed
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

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2.5">
                <a
                  href={tut.guideUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#1E293B] hover:border-[#4F46E5] hover:text-[#4F46E5] transition-colors flex-1"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Read Guide &#8599;
                </a>

                <Link
                  href={`${ROUTES.app.practice.home}?challenge=${encodeURIComponent(
                    tut.practiceChallengeId
                  )}&topic=${encodeURIComponent(tut.topicTitle)}`}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold transition-colors flex-1"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  Practice Code &rarr;
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
