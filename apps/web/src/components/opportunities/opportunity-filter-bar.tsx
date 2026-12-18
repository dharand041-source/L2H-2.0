'use client';

import React from 'react';
import { MapPin, Search, SlidersHorizontal } from 'lucide-react';
import { OpportunitySortType, WorkModeType } from '@/lib/opportunities/opportunity-utils';

export interface OpportunityFilterState {
  keyword: string;
  location: string;
  workMode: 'ALL' | WorkModeType;
  paidOnly: boolean;
  fresherOnly: boolean;
  verifiedOnly: boolean;
  sortBy: OpportunitySortType;
  roleTrack?: string;
}

export const DEFAULT_OPPORTUNITY_FILTERS: OpportunityFilterState = {
  keyword: '',
  location: '',
  workMode: 'ALL',
  paidOnly: false,
  fresherOnly: false,
  verifiedOnly: false,
  sortBy: 'BEST_MATCH',
};

interface OpportunityFilterBarProps {
  filters: OpportunityFilterState;
  onChange: (next: OpportunityFilterState) => void;
  showInternshipPills?: boolean;
  extraChipSlot?: React.ReactNode;
}

export function OpportunityFilterBar({
  filters,
  onChange,
  showInternshipPills = true,
  extraChipSlot,
}: OpportunityFilterBarProps) {
  const hasActiveFilters =
    Boolean(filters.keyword.trim()) ||
    Boolean(filters.location.trim()) ||
    filters.workMode !== 'ALL' ||
    filters.paidOnly ||
    filters.fresherOnly ||
    filters.verifiedOnly ||
    filters.sortBy !== 'BEST_MATCH';

  const pillClass = (active: boolean) =>
    `px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all whitespace-nowrap ${
      active
        ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
        : 'bg-white text-[#475569] border-slate-200 hover:border-[#4F46E5]/50'
    }`;

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
      {/* Row 1: Dual Keyword + Location + Sort */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="relative md:col-span-5">
          <Search className="w-4 h-4 text-[#475569] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.keyword}
            onChange={(e) => onChange({ ...filters, keyword: e.target.value })}
            placeholder="Keyword / Skill (e.g. React, Python, SQL)..."
            className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-300 bg-white text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
          />
        </div>

        <div className="relative md:col-span-4">
          <MapPin className="w-4 h-4 text-[#475569] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.location}
            onChange={(e) => onChange({ ...filters, location: e.target.value })}
            placeholder="Location / City (e.g. Chennai, Bangalore, Remote)"
            className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-300 bg-white text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
          />
        </div>

        <div className="relative md:col-span-3 flex items-center">
          <SlidersHorizontal className="w-4 h-4 text-[#475569] absolute left-3.5 pointer-events-none" />
          <select
            aria-label="Sort opportunities"
            value={filters.sortBy}
            onChange={(e) => onChange({ ...filters, sortBy: e.target.value as OpportunitySortType })}
            className="w-full h-11 pl-10 pr-3 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-bold text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
          >
            <option value="BEST_MATCH">Sort: Best Match</option>
            <option value="NEWEST">Sort: Newest Verified</option>
            <option value="COMPENSATION">Sort: Highest Pay</option>
          </select>
        </div>
      </div>

      {/* Row 2: Faceted Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(['ALL', 'Remote', 'Hybrid', 'Onsite'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => onChange({ ...filters, workMode: mode })}
            className={pillClass(filters.workMode === mode)}
          >
            {mode === 'ALL' ? 'All Work Modes' : mode}
          </button>
        ))}

        {showInternshipPills && (
          <button
            type="button"
            onClick={() => onChange({ ...filters, paidOnly: !filters.paidOnly })}
            className={pillClass(filters.paidOnly)}
          >
            Paid Stipend / Disclosed
          </button>
        )}

        <button
          type="button"
          onClick={() => onChange({ ...filters, fresherOnly: !filters.fresherOnly })}
          className={pillClass(filters.fresherOnly)}
        >
          0–1 YOE Fresher
        </button>

        <button
          type="button"
          onClick={() => onChange({ ...filters, verifiedOnly: !filters.verifiedOnly })}
          className={pillClass(filters.verifiedOnly)}
        >
          Verified Employer / ATS Only
        </button>

        {extraChipSlot}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_OPPORTUNITY_FILTERS })}
            className="px-3 py-1.5 rounded-full text-xs font-bold text-[#EC4899] bg-pink-50 border border-pink-200 hover:bg-pink-100 transition-colors"
          >
            Reset Filters
          </button>
        )}
      </div>
    </div>
  );
}
