'use client';

import { Link } from '@/i18n/navigation';
import React, { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';

import { Bookmark, Search, ArrowRight, Scale, CheckCircle2 } from 'lucide-react';
import {
  CAREER_CATEGORY_FILTERS,
  CareerCategoryFilter,
  PRIMARY_CAREER_ROLES,
} from '@/lib/data/careers-data';
import { useCandidateState } from '@/lib/data/state-store';
import { useSavedCareers } from '@/lib/data/saved-careers-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function CareerAtlasPage() {
  const tCareer = useTranslations('Career');
  const { state, setTargetRole } = useCandidateState();
  const { isSaved, toggleSaveCareer } = useSavedCareers();
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CareerCategoryFilter>('All Roles');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRIMARY_CAREER_ROLES.filter((r) => {
      const catOk = categoryFilter === 'All Roles' || r.categoryGroup === categoryFilter;
      const queryOk =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.categoryGroup.toLowerCase().includes(q) ||
        r.requiredSkills.some((s) => s.name.toLowerCase().includes(q)) ||
        r.codingLanguages.some((l) => l.toLowerCase().includes(q));
      return catOk && queryOk;
    });
  }, [query, categoryFilter]);

  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="border-b border-slate-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Badge variant="yellow" className="mb-2">{tCareer('atlasBadge')}</Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
            {tCareer('atlasHeading', { count: PRIMARY_CAREER_ROLES.length })}
          </h1>
          <p className="text-sm text-[#475569] mt-1 max-w-2xl">
            {tCareer('atlasDesc')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={ROUTES.app.career.saved}>
            <Button variant="outline" size="sm" className="rounded-xl">{tCareer('savedRolesBtn')}</Button>
          </Link>
          <Link href={ROUTES.app.career.compare}>
            <Button variant="primary" size="sm" className="rounded-xl">
              <Scale className="w-3.5 h-3.5 mr-1.5" /> {tCareer('compareBtn')}
            </Button>
          </Link>
        </div>
      </div>

      {/* Search & 6 Category Filter Pills */}
      <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#475569] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tCareer('atlasSearchPlaceholder')}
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
                  : 'bg-white text-[#475569] border-slate-200 hover:border-[#4F46E5]/50 hover:bg-[#EEF2FF]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Role Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((role) => {
          const isCurrent = state.targetCareerSlug === role.slug;
          const saved = isSaved(role.slug);
          return (
            <div
              key={role.slug}
              className={`rounded-3xl border-2 p-6 flex flex-col justify-between gap-4 transition-all ${
                isCurrent
                  ? 'border-[#4F46E5] bg-[#EEF2FF] shadow-sm'
                  : 'border-slate-200 bg-white hover:border-[#4F46E5]/40 shadow-sm'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-[#475569]">
                    {role.categoryGroup}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSaveCareer(role.slug)}
                    className={`p-1.5 rounded-lg border ${
                      saved
                        ? 'bg-[#FEF3C7] text-[#1E293B] border-amber-300'
                        : 'bg-white text-slate-400 border-slate-200 hover:text-[#1E293B]'
                    }`}
                    title={saved ? tCareer('removeBookmark') : tCareer('saveCareerBookmark')}
                  >
                    <Bookmark className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <h3 className="font-display text-lg font-bold uppercase text-[#1E293B]">
                    {role.title}
                  </h3>
                  <p className="text-xs text-[#475569] mt-1">{role.shortDesc}</p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {role.requiredSkills.slice(0, 3).map((s) => (
                    <span
                      key={s.name}
                      className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#1E293B] text-white"
                    >
                      {s.name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between gap-2">
                <Link
                  href={ROUTES.app.career.detail(role.slug)}
                  className="text-xs font-bold uppercase text-[#475569] hover:text-[#4F46E5]"
                >
                  {tCareer('detailsLink')}
                </Link>
                {isCurrent ? (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#16A34A]">
                    <CheckCircle2 className="w-4 h-4" /> {tCareer('activeGoalBadge')}
                  </span>
                ) : (
                  <Button
                    variant="accent"
                    size="sm"
                    onClick={() => setTargetRole(role.slug)}
                    className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs"
                  >
                    {tCareer('setGoalBtn')} <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
