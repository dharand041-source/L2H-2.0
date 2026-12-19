'use client';

import { Link } from '@/i18n/navigation';
import React from 'react';
import { useTranslations } from 'next-intl';

import { ROUTES } from '@/lib/routes';
import { useSavedOpportunities } from '@/lib/opportunities/opportunity-utils';

export type OpportunityTabKey =
  | 'all'
  | 'jobs'
  | 'internships'
  | 'saved'
  | 'companies'
  | 'applications';

interface OpportunitiesSubTabsProps {
  activeTab: OpportunityTabKey;
}

export function OpportunitiesSubTabs({ activeTab }: OpportunitiesSubTabsProps) {
  const { savedCount } = useSavedOpportunities();
  const tComp = useTranslations('Components');

  const tabs: { key: OpportunityTabKey; label: string; href: string }[] = [
    { key: 'all', label: tComp('tabAllFeeds'), href: ROUTES.app.opportunities.home },
    { key: 'jobs', label: tComp('tabFullTimeJobs'), href: ROUTES.app.opportunities.jobs },
    { key: 'internships', label: tComp('tabInternships'), href: ROUTES.app.opportunities.internships },
    { key: 'saved', label: tComp('tabSavedCount', { count: savedCount }), href: ROUTES.app.opportunities.saved },
    { key: 'companies', label: tComp('tabCompanies'), href: ROUTES.app.companies.home },
    { key: 'applications', label: tComp('tabTracker'), href: ROUTES.app.applications.home },
  ];

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      {tabs.map((t) => {
        const isActive = t.key === activeTab;
        const isHighlightPill = t.key === 'saved' || t.key === 'companies';
        return (
          <Link
            key={t.key}
            href={t.href}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${
              isActive
                ? 'bg-[#4F46E5] text-white border-[#4F46E5] shadow-sm'
                : isHighlightPill
                ? 'bg-[#EEF2FF]/70 text-[#4F46E5] border-[#4F46E5]/20 hover:border-[#4F46E5]'
                : 'bg-white text-[#475569] border-slate-200 hover:border-[#4F46E5]/50'
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
