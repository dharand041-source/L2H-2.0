'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import React, { useMemo, useState } from 'react';

import { ArrowLeft, ArrowUpRight, Building2, Globe, MapPin, Search, ShieldCheck, Users } from 'lucide-react';
import {
  getCompanyDirectory,
  useAllOpportunities,
} from '@/lib/opportunities/opportunity-utils';
import { OpportunitiesSubTabs } from '@/components/opportunities/opportunities-subtabs';
import { ROUTES } from '@/lib/routes';

export default function CompaniesDirectoryPage() {
  const t = useTranslations('Companies');
  const { opportunities } = useAllOpportunities();
  const [query, setQuery] = useState('');

  const companies = useMemo(() => {
    const all = getCompanyDirectory(opportunities);
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.techStack.some((t) => t.toLowerCase().includes(q))
    );
  }, [opportunities, query]);

  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <Link
          href={ROUTES.app.opportunities.home}
          className="text-xs font-bold uppercase text-[#1E293B] hover:text-[#4F46E5] flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> {t('backToOpportunities')}
        </Link>
        <Link
          href={ROUTES.app.employer.home}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#4F46E5] hover:bg-[#4F46E5] hover:text-white transition-colors"
        >
          <Building2 className="w-3.5 h-3.5" /> {t('registerPostEmployer')}
        </Link>
      </div>

      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
          {t('verifiedHiringCompanies')}
        </h1>
        <p className="text-sm sm:text-base text-[#475569] mt-1">
          {t('directoryIntro')}
        </p>
      </div>

      <OpportunitiesSubTabs activeTab="companies" />

      <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-[#475569] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-300 bg-white text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {companies.map((company) => (
          <Link
            key={company.slug}
            href={ROUTES.app.companies.detail(company.slug)}
            className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm hover:border-[#4F46E5] transition-all flex flex-col justify-between space-y-4 group"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#EEF2FF] border border-[#4F46E5]/20 text-[#4F46E5] font-display text-sm font-bold flex items-center justify-center shrink-0">
                    {company.logoText}
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#1E293B] group-hover:text-[#4F46E5] flex items-center gap-1">
                      {company.name}
                      <ArrowUpRight className="w-4 h-4" />
                    </h2>
                    <span className="text-xs font-semibold text-[#64748B]">{company.industry}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#A7F3D0]/50 text-[#065F46]">
                  <ShieldCheck className="w-3 h-3" /> {company.verificationTier}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EEF2FF] text-[#4F46E5]">
                  {company.openCount === 1
                    ? t('openRoleSingular', { count: company.openCount })
                    : t('openRolePlural', { count: company.openCount })}
                </span>
              </div>

              <div className="text-xs text-[#475569] space-y-1">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#64748B]" /> {company.location}
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#64748B]" /> {company.companySize}
                </div>
                <div className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#64748B]" /> {company.website}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {company.techStack.slice(0, 4).map((tech) => (
                  <span
                    key={tech}
                    className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-slate-200 text-[10px] font-semibold text-[#1E293B]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 text-xs font-bold text-[#4F46E5]">
              {t('exploreOpenOpportunities')}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
