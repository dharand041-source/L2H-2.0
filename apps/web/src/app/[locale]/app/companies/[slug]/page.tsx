'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import React, { useMemo, useState } from 'react';

import { useParams } from 'next/navigation';
import { ArrowLeft, Globe, MapPin, ShieldCheck, Users } from 'lucide-react';
import { calculateExplainableMatch } from '@/lib/data/opportunities-data';
import { useCandidateState } from '@/lib/data/state-store';
import {
  deriveWorkMode,
  getCompanyDirectory,
  useAllOpportunities,
  WorkModeType,
} from '@/lib/opportunities/opportunity-utils';
import { OpportunitiesSubTabs } from '@/components/opportunities/opportunities-subtabs';
import { WellfoundJobCard } from '@/components/opportunities/wellfound-job-card';
import { ROUTES } from '@/lib/routes';

export default function CompanyDetailPage() {
  const t = useTranslations('Companies');
  const params = useParams();
  const slug = params?.slug as string;
  const { state } = useCandidateState();
  const { opportunities } = useAllOpportunities();
  const activeRoleSlug = state.targetCareerSlug || 'full-stack-developer';

  const [typeFilter, setTypeFilter] = useState<'ALL' | 'FULL_TIME' | 'INTERNSHIP' | 'STARTUP'>('ALL');
  const [workModeFilter, setWorkModeFilter] = useState<'ALL' | WorkModeType>('ALL');

  const directory = useMemo(() => getCompanyDirectory(opportunities), [opportunities]);
  const company = directory.find((c) => c.slug === slug) || directory[0];

  const appliedIds = useMemo(
    () => new Set((state.applications || []).map((a) => a.opportunityId)),
    [state.applications]
  );

  const filteredJobs = useMemo(() => {
    if (!company) return [];
    return company.openJobs.filter((j) => {
      if (typeFilter !== 'ALL' && j.employmentType !== typeFilter) return false;
      if (workModeFilter !== 'ALL' && deriveWorkMode(j) !== workModeFilter) return false;
      return true;
    });
  }, [company, typeFilter, workModeFilter]);

  if (!company) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center">
        <p className="text-sm text-[#475569]">{t('companyProfileUnavailable')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <Link
          href={ROUTES.app.companies.home}
          className="text-xs font-bold uppercase text-[#1E293B] hover:text-[#4F46E5] flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> {t('allCompanies')}
        </Link>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#A7F3D0]/50 text-[#065F46]">
          {company.verificationTier}
        </span>
      </div>

      <OpportunitiesSubTabs activeTab="companies" />

      {/* Company Hero + Right-Rail Metadata */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-start gap-4">
            <span className="w-14 h-14 rounded-2xl bg-[#EEF2FF] border border-[#4F46E5]/20 text-[#4F46E5] font-display text-lg font-bold flex items-center justify-center shrink-0">
              {company.logoText}
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#1E293B]">
                  {company.name}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-[#16A34A] border border-emerald-200">
                  <ShieldCheck className="w-3 h-3" /> {t('activelyHiring')}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{company.overview}</p>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] block mb-2">
              {t('techStackHeading')}
            </span>
            <div className="flex flex-wrap gap-2">
              {company.techStack.map((skill) => (
                <span
                  key={skill}
                  className="px-3 py-1 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-xs font-bold"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Metadata Sidebar */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3 text-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] block">
            {t('aboutCompany', { company: company.name })}
          </span>
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-2 text-[#1E293B] font-semibold">
              <Globe className="w-4 h-4 text-[#4F46E5]" /> {company.website}
            </div>
            <div className="flex items-center gap-2 text-[#1E293B] font-semibold">
              <MapPin className="w-4 h-4 text-[#4F46E5]" /> {company.location}
            </div>
            <div className="flex items-center gap-2 text-[#1E293B] font-semibold">
              <Users className="w-4 h-4 text-[#4F46E5]" /> {company.companySize}
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100">
            <span className="px-3 py-1 rounded-full bg-[#FDE68A]/70 text-[#1E293B] font-bold inline-block">
              {company.openCount === 1
                ? t('openPositionSingular', { count: company.openCount })
                : t('openPositionPlural', { count: company.openCount })}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Facet Sidebar + Jobs List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3 bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-4 h-fit">
          <div className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">{t('filterRoles')}</div>
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-[#64748B] block">{t('roleType')}</span>
            {(['ALL', 'FULL_TIME', 'INTERNSHIP', 'STARTUP'] as const).map((typeKey) => (
              <button
                key={typeKey}
                type="button"
                onClick={() => setTypeFilter(typeKey)}
                className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  typeFilter === typeKey ? 'bg-[#4F46E5] text-white' : 'text-[#475569] hover:bg-[#F8FAFC]'
                }`}
              >
                {typeKey === 'ALL'
                  ? t('allTypes')
                  : typeKey === 'FULL_TIME'
                  ? t('typeFullTime')
                  : typeKey === 'INTERNSHIP'
                  ? t('typeInternship')
                  : t('typeStartup')}
              </button>
            ))}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <span className="text-[11px] font-bold text-[#64748B] block">{t('workMode')}</span>
            {(['ALL', 'Remote', 'Hybrid', 'Onsite'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setWorkModeFilter(m)}
                className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  workModeFilter === m ? 'bg-[#4F46E5] text-white' : 'text-[#475569] hover:bg-[#F8FAFC]'
                }`}
              >
                {m === 'ALL'
                  ? t('allModes')
                  : m === 'Remote'
                  ? t('modeRemote')
                  : m === 'Hybrid'
                  ? t('modeHybrid')
                  : t('modeOnsite')}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-9 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
            {t('openPositionsAt', { company: company.name, count: filteredJobs.length })}
          </h2>
          {filteredJobs.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 text-sm text-[#475569]">
              {t('noRolesMatchFilters', { company: company.name })}
            </div>
          ) : (
            filteredJobs.map((job) => (
              <WellfoundJobCard
                key={job.id}
                job={job}
                match={calculateExplainableMatch(job, state.skills, activeRoleSlug)}
                resumeKeywords={state.resume.matchedKeywords || []}
                atsScore={state.resume.compatibilityScore || 0}
                readinessScore={state.readinessScore}
                alreadyApplied={appliedIds.has(job.id)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
