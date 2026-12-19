'use client';

import React from 'react';
import { MapPin, Search, SlidersHorizontal } from 'lucide-react';
import {
  CompensationCategoryType,
  OpportunitySortType,
  WorkModeType,
} from '@/lib/opportunities/opportunity-utils';

export interface OpportunityFilterState {
  keyword: string;
  location: string;
  workMode: 'ALL' | WorkModeType;
  paidOnly: boolean;
  fresherOnly: boolean;
  verifiedOnly: boolean;
  sortBy: OpportunitySortType;
  region?: 'ALL' | 'INDIA' | 'INTERNATIONAL';
  compensationStatus?: 'ALL' | CompensationCategoryType;
  durationMonths?: 'ALL' | '1-3' | '4-6' | '6+';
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
  region: 'ALL',
  compensationStatus: 'ALL',
  durationMonths: 'ALL',
  roleTrack: 'ALL',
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
    filters.sortBy !== 'BEST_MATCH' ||
    (filters.region && filters.region !== 'ALL') ||
    (filters.compensationStatus && filters.compensationStatus !== 'ALL') ||
    (filters.durationMonths && filters.durationMonths !== 'ALL') ||
    (filters.roleTrack && filters.roleTrack !== 'ALL');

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

        <select
          aria-label="Filter by region"
          value={filters.region || 'ALL'}
          onChange={(e) => onChange({ ...filters, region: e.target.value as OpportunityFilterState['region'] })}
          className="h-8 px-3 rounded-full text-xs font-bold border border-slate-200 bg-white text-[#475569] focus:outline-none focus:border-[#4F46E5]"
        >
          <option value="ALL">Region: India &amp; Global</option>
          <option value="INDIA">Region: India</option>
          <option value="INTERNATIONAL">Region: International</option>
        </select>

        <select
          aria-label="Filter by compensation disclosure"
          value={filters.compensationStatus || 'ALL'}
          onChange={(e) =>
            onChange({
              ...filters,
              compensationStatus: e.target.value as OpportunityFilterState['compensationStatus'],
            })
          }
          className="h-8 px-3 rounded-full text-xs font-bold border border-slate-200 bg-white text-[#475569] focus:outline-none focus:border-[#4F46E5]"
        >
          <option value="ALL">Compensation: All</option>
          <option value="PAID">Paid</option>
          <option value="UNPAID">Unpaid</option>
          <option value="NOT_DISCLOSED">Not Disclosed</option>
        </select>

        {showInternshipPills && (
          <select
            aria-label="Filter by internship duration"
            value={filters.durationMonths || 'ALL'}
            onChange={(e) =>
              onChange({
                ...filters,
                durationMonths: e.target.value as OpportunityFilterState['durationMonths'],
              })
            }
            className="h-8 px-3 rounded-full text-xs font-bold border border-slate-200 bg-white text-[#475569] focus:outline-none focus:border-[#4F46E5]"
          >
            <option value="ALL">Duration: Any</option>
            <option value="1-3">1–3 Months</option>
            <option value="4-6">4–6 Months</option>
            <option value="6+">6+ Months</option>
          </select>
        )}

        <select
          aria-label="Filter by career role track"
          value={filters.roleTrack || 'ALL'}
          onChange={(e) => onChange({ ...filters, roleTrack: e.target.value })}
          className="h-8 px-3 rounded-full text-xs font-bold border border-slate-200 bg-white text-[#475569] focus:outline-none focus:border-[#4F46E5]"
        >
          <option value="ALL">All Career Roles</option>
          <option value="ai-ml-engineer">AI / ML Engineer</option>
          <option value="data-analyst">Data Analyst</option>
          <option value="python-developer">Python Developer</option>
          <option value="data-scientist">Data Scientist</option>
          <option value="full-stack-developer">Full-Stack Developer</option>
          <option value="cloud-engineer">Cloud Engineer</option>
          <option value="backend-developer">Backend Developer</option>
          <option value="frontend-developer">Frontend Developer</option>
          <option value="data-engineer">Data Engineer</option>
          <option value="software-engineer">Software Engineer</option>
        </select>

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
