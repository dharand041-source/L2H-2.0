'use client';

import React, { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Search, Sparkles } from 'lucide-react';
import {
  CAREER_CATEGORY_FILTERS,
  CareerCategoryFilter,
  CareerRoleDetail,
  PRIMARY_CAREER_ROLES,
  getRecommendedSlugsForEducation,
} from '@/lib/data/careers-data';

interface CareerRolePickerProps {
  selectedSlug: string;
  onSelect: (slug: string) => void;
  education?: string | null;
  roles?: CareerRoleDetail[];
  compact?: boolean;
}

export function CareerRolePicker({
  selectedSlug,
  onSelect,
  education,
  roles = PRIMARY_CAREER_ROLES,
  compact = false,
}: CareerRolePickerProps) {
  const tCareer = useTranslations('Career');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CareerCategoryFilter>('All Roles');

  const recommendedSlugs = useMemo(() => {
    let resolvedEdu = education;
    if (!resolvedEdu && typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('l2h_onboarding_profile');
        if (stored) {
          resolvedEdu = JSON.parse(stored).education;
        }
      } catch {
        // Ignore storage errors
      }
    }
    return new Set(getRecommendedSlugsForEducation(resolvedEdu));
  }, [education]);

  const filteredRoles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return roles
      .filter((role) => {
        const matchesCategory =
          selectedCategory === 'All Roles' || role.categoryGroup === selectedCategory;
        const matchesQuery =
          !query ||
          role.title.toLowerCase().includes(query) ||
          role.shortDesc.toLowerCase().includes(query) ||
          role.categoryGroup.toLowerCase().includes(query) ||
          role.requiredSkills.some((s) => s.name.toLowerCase().includes(query)) ||
          role.codingLanguages.some((l) => l.toLowerCase().includes(query));
        return matchesCategory && matchesQuery;
      })
      .sort((a, b) => {
        const aRec = recommendedSlugs.has(a.slug) ? 1 : 0;
        const bRec = recommendedSlugs.has(b.slug) ? 1 : 0;
        return bRec - aRec;
      });
  }, [roles, selectedCategory, searchQuery, recommendedSlugs]);

  return (
    <div className="space-y-4">
      {/* Instant Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#475569] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={tCareer('pickerSearchPlaceholder')}
          className="w-full h-11 pl-11 pr-4 bg-white border border-slate-300 rounded-xl text-sm font-medium text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:border-[#4F46E5] transition-colors"
        />
      </div>

      {/* 6 Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CAREER_CATEGORY_FILTERS.map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border ${
                isActive
                  ? 'bg-[#4F46E5] text-white border-[#4F46E5] shadow-sm'
                  : 'bg-white text-[#475569] border-slate-200 hover:border-[#4F46E5]/50 hover:bg-[#EEF2FF]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Minimal Role Grid */}
      {filteredRoles.length === 0 ? (
        <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center">
          <p className="text-sm font-semibold text-[#1E293B]">{tCareer('pickerNoMatch')}</p>
          <p className="text-xs text-[#475569] mt-1">
            {tCareer('pickerNoMatchHint')}
          </p>
        </div>
      ) : (
        <div className={`grid gap-3 ${compact ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
          {filteredRoles.map((role) => {
            const isSelected = selectedSlug === role.slug;
            const isRecommended = recommendedSlugs.has(role.slug);
            return (
              <button
                key={role.slug}
                type="button"
                onClick={() => onSelect(role.slug)}
                className={`text-left p-4 rounded-2xl border-2 transition-all flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-[#4F46E5] bg-[#EEF2FF] shadow-sm'
                    : 'border-slate-200 bg-white hover:border-[#4F46E5]/40 hover:bg-slate-50/70'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-[#475569]">
                      {role.categoryGroup}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isRecommended && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FEF3C7] text-[#1E293B] border border-amber-200">
                          <Sparkles className="w-3 h-3 text-amber-600" />
                          {tCareer('recommendedForYou')}
                        </span>
                      )}
                      {isSelected && (
                        <span
                          aria-label={tCareer('selectedRoleAria')}
                          className="w-5 h-5 rounded-full bg-[#4F46E5] text-white inline-flex items-center justify-center"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-display text-base font-bold uppercase tracking-tight text-[#1E293B]">
                      {role.title}
                    </h4>
                    <p className="text-xs font-medium text-[#475569] mt-1 line-clamp-1">
                      {role.shortDesc}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {role.requiredSkills.slice(0, 3).map((skill) => (
                    <span
                      key={skill.name}
                      className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#1E293B] text-white"
                    >
                      {skill.name}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
