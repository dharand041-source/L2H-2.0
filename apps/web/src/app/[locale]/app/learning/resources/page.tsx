'use client';

import { Link } from '@/i18n/navigation';
import React, { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';

import { ArrowLeft, BookOpen, ExternalLink, Search, Terminal } from 'lucide-react';
import { CURATED_HUB_TUTORIALS } from '@/lib/data/learning-hub-curated';
import { CAREER_CATEGORY_FILTERS, CareerCategoryFilter, getCareerBySlug } from '@/lib/data/careers-data';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';

export default function LearningResourcesCatalogPage() {
  const tLearn = useTranslations('Learning');
  const { state } = useCandidateState();
  const currentRole = getCareerBySlug(state.targetCareerSlug);

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CareerCategoryFilter>('All Roles');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CURATED_HUB_TUTORIALS.filter((item) => {
      const catOk = categoryFilter === 'All Roles' || item.categoryGroup === categoryFilter;
      const queryOk =
        !q ||
        item.topicTitle.toLowerCase().includes(q) ||
        item.targetSkillTag.toLowerCase().includes(q) ||
        item.sourceName.toLowerCase().includes(q);
      return catOk && queryOk;
    });
  }, [query, categoryFilter]);

  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <Link
          href={ROUTES.app.learning.home}
          className="text-xs font-bold uppercase text-[#1E293B] hover:text-[#4F46E5] flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> {tLearn('backToHub')}
        </Link>
        {currentRole && (
          <span className="text-xs font-bold text-[#4F46E5]">
            {tLearn('activeGoalPrefix')} {currentRole.title}
          </span>
        )}
      </div>

      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
          {tLearn('resourcesDirTitle')}
        </h1>
        <p className="text-sm sm:text-base text-[#475569] max-w-2xl mt-1">
          {tLearn('resourcesDirSub')}
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#475569] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tLearn('resourcesSearchPlaceholder')}
            className="w-full h-11 pl-11 pr-4 bg-white border border-slate-300 rounded-xl text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {CAREER_CATEGORY_FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                categoryFilter === cat
                  ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                  : 'bg-white text-[#475569] border-slate-200 hover:border-[#4F46E5]/50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FEF3C7] text-[#1E293B]">
                  {item.sourceName}
                </span>
                <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#1E293B] text-white">
                  {item.targetSkillTag}
                </span>
              </div>
              <h2 className="font-display text-lg font-bold uppercase text-[#1E293B]">
                {item.topicTitle}
              </h2>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2.5">
              <a
                href={item.guideUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#1E293B] hover:border-[#4F46E5] hover:text-[#4F46E5] flex-1"
              >
                <BookOpen className="w-3.5 h-3.5" />
                {tLearn('readGuideBtn')} <ExternalLink className="w-3 h-3" />
              </a>
              <Link
                href={`${ROUTES.app.practice.home}?challenge=${encodeURIComponent(
                  item.practiceChallengeId
                )}&topic=${encodeURIComponent(item.topicTitle)}`}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold flex-1"
              >
                <Terminal className="w-3.5 h-3.5" />
                {tLearn('practiceCodeBtn')} &rarr;
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
