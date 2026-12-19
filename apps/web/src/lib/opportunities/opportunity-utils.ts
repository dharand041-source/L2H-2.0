'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { OPPORTUNITIES_CATALOG, OpportunityItem } from '@/lib/data/opportunities-data';
import { VERIFIED_OPPORTUNITIES } from '@/lib/opportunities/opportunity-catalog';
import {
  CUSTOM_OPPS_CHANGED_EVENT,
  EmployerOpportunitiesStore,
  OPP_REPORTS_CHANGED_EVENT,
  OpportunityReportRecord,
  OpportunityReportsStore,
  SAVED_OPPS_CHANGED_EVENT,
  SavedOpportunitiesStore,
} from '@/lib/data/activity-stores';
import { useCandidateState } from '@/lib/data/state-store';
import { ApplicationStore } from '@/lib/applications';
import { supabase } from '@/lib/supabase';

export type WorkModeType = 'Remote' | 'Hybrid' | 'Onsite';
export type VerificationTierType = 'Verified Employer' | 'Official ATS' | 'Verified Feed';
export type OpportunitySortType = 'BEST_MATCH' | 'NEWEST' | 'COMPENSATION';

export interface CompanyProfileSummary {
  slug: string;
  name: string;
  logoText: string;
  verificationTier: VerificationTierType;
  industry: string;
  companySize: string;
  location: string;
  website: string;
  overview: string;
  techStack: string[];
  openJobs: OpportunityItem[];
  openCount: number;
}

export function slugifyCompany(name: string): string {
  return (name || 'company')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'company';
}

export function deriveWorkMode(job: OpportunityItem): WorkModeType {
  if (job.workMode) return job.workMode;
  const loc = (job.location || '').toLowerCase();
  if (job.isRemote || job.employmentType === 'REMOTE' || loc.includes('remote')) return 'Remote';
  if (loc.includes('hybrid')) return 'Hybrid';
  return 'Onsite';
}

export function getVerificationTier(job: OpportunityItem): VerificationTierType {
  if (job.verificationTier) return job.verificationTier;
  if (job.source === 'EMPLOYER_PORTAL') return 'Verified Employer';
  if (job.applyUrl && /greenhouse|lever|ashby|workday|zoho|tcs|careers/i.test(job.applyUrl)) {
    return 'Official ATS';
  }
  return 'Verified Feed';
}

export function isFresherFriendly(job: OpportunityItem): boolean {
  if (typeof job.isFresherEligible === 'boolean') return job.isFresherEligible;
  if (typeof job.minExperienceYears === 'number' && job.minExperienceYears <= 1) return true;
  if (job.employmentType === 'INTERNSHIP') return true;
  const exp = (job.experienceLevelRequired || '').toLowerCase();
  return exp.includes('fresher') || exp.includes('0-') || exp.includes('0–') || exp.includes('entry') || exp.includes('batch');
}

export function isPaidOpportunity(job: OpportunityItem): boolean {
  if (typeof job.isPaid === 'boolean') return job.isPaid;
  const sal = (job.salary || '').toLowerCase();
  return Boolean(sal && !sal.includes('unpaid') && !sal.includes('not disclosed'));
}

export function getExpiryLabel(job: OpportunityItem): string {
  if (job.expiresAtLabel) return job.expiresAtLabel;
  const postedMs = Date.parse(job.postedAt || '');
  if (!Number.isNaN(postedMs)) {
    const ageDays = Math.floor((Date.now() - postedMs) / (1000 * 60 * 60 * 24));
    if (ageDays > 45) return 'Stale (>45d) — verify source';
  }
  if (job.verificationTier === 'Verified Employer') return 'Expires in 21d';
  if (job.lastVerifiedAt.toLowerCase().includes('today')) return 'Expires in 14d';
  return 'Expires in 10d';
}

export function getInternshipMetaLabel(job: OpportunityItem): string | null {
  if (job.employmentType !== 'INTERNSHIP') return null;
  const parts: string[] = [];
  if (job.durationMonths) parts.push(`${job.durationMonths}m duration`);
  if (job.ppoAvailable === true) parts.push('PPO available');
  return parts.length > 0 ? parts.join(' • ') : null;
}

export function isIndiaOpportunity(job: OpportunityItem): boolean {
  const hay = `${job.location || ''} ${job.salary || ''}`.toLowerCase();
  return /(india|chennai|bangalore|bengaluru|hyderabad|pune|mumbai|delhi|noida|gurgaon|gurugram|kochi|coimbatore|madurai|trichy|tiruchirappalli|kolkata|ahmedabad|lpa|k\/mo|₹|inr)/i.test(
    hay
  );
}

export type CompensationCategoryType = 'PAID' | 'UNPAID' | 'NOT_DISCLOSED';

export function getCompensationCategory(job: OpportunityItem): CompensationCategoryType {
  const sal = (job.salary || '').trim().toLowerCase();
  if (!sal || sal.includes('not disclosed') || sal === 'tbd' || sal === 'n/a') {
    return 'NOT_DISCLOSED';
  }
  if (sal.includes('unpaid') || job.isPaid === false) {
    return 'UNPAID';
  }
  if (job.isPaid === true || /\d/.test(sal)) {
    return 'PAID';
  }
  return 'NOT_DISCLOSED';
}

/**
 * Normalizes compensation strings into approximate monthly INR equivalent for relative sorting only.
 */
export function parseCompensationValue(salary: string): number {
  const s = (salary || '').replace(/,/g, '');
  const nums = Array.from(s.matchAll(/(\d+(?:\.\d+)?)/g)).map((m) => parseFloat(m[1]));
  if (nums.length === 0) return 0;
  const maxVal = Math.max(...nums);
  if (s.includes('$')) {
    // Convert annual USD into approximate monthly INR units for comparable sorting
    const annualUsd = maxVal < 500 && s.toLowerCase().includes('k') ? maxVal * 1000 : maxVal;
    return Math.round((annualUsd * 83) / 12);
  }
  if (s.toLowerCase().includes('lpa')) return Math.round((maxVal * 100000) / 12);
  if (s.toLowerCase().includes('/ yr')) return Math.round(maxVal / 12);
  if (s.toLowerCase().includes('k/mo')) return Math.round(maxVal * 1000);
  return Math.round(maxVal);
}

/**
 * Merges static catalog + verified TN/fresher catalog + direct employer postings safely.
 */
export function getMergedOpportunities(customJobs: OpportunityItem[] = []): OpportunityItem[] {
  const seenKey = new Set<string>();
  const merged: OpportunityItem[] = [];

  const pushUnique = (item: OpportunityItem) => {
    const key = `${slugifyCompany(item.companyName)}::${item.title.toLowerCase().trim()}`;
    if (seenKey.has(key)) return;
    seenKey.add(key);
    merged.push({
      ...item,
      companySlug: item.companySlug || slugifyCompany(item.companyName),
    });
  };

  // 1. Direct Employer postings stored locally appear first
  customJobs.forEach(pushUnique);

  // 2. Primary catalog entries
  OPPORTUNITIES_CATALOG.forEach(pushUnique);

  // 3. Verified TN / India fresher catalog normalized to OpportunityItem
  VERIFIED_OPPORTUNITIES.filter((v) => v.isActive && v.verificationStatus !== 'HISTORICAL').forEach((v) => {
    const mappedSource: OpportunityItem['source'] =
      v.source === 'REMOTIVE' || v.source === 'ADZUNA' || v.source === 'JOOBLE'
        ? v.source
        : 'EMPLOYER_PORTAL';
    const mappedType: OpportunityItem['employmentType'] =
      v.category === 'INTERNSHIP'
        ? 'INTERNSHIP'
        : v.category === 'STARTUP'
        ? 'STARTUP'
        : 'FULL_TIME';
    pushUnique({
      id: v.id,
      externalId: v.externalId,
      source: mappedSource,
      sourceUrl: v.sourceUrl,
      applyUrl: v.applyUrl,
      companyName: v.companyName,
      companyLogoText: v.companyLogoText,
      companySlug: slugifyCompany(v.companyName),
      title: v.title,
      roleSlug: v.roleSlug,
      description: v.description,
      location: v.location,
      isRemote: v.isRemote,
      workMode: v.isRemote ? 'Remote' : 'Onsite',
      employmentType: mappedType,
      experienceLevelRequired: v.experienceLevelRequired,
      salary: v.stipend && mappedType === 'INTERNSHIP' ? v.stipend : v.salary,
      requiredSkills: v.requiredSkills,
      postedAt: v.postedAt,
      lastVerifiedAt: v.lastVerifiedAt,
      verificationTier:
        v.source === 'GREENHOUSE' || v.source === 'LEVER' || v.source === 'ASHBY'
          ? 'Official ATS'
          : 'Verified Employer',
      isFresherEligible: v.isFresherEligible,
      minExperienceYears: v.minExperienceYears,
      isPaid: !((v.stipend || v.salary || '').toLowerCase().includes('unpaid')),
    });
  });

  return merged;
}

let cachedCustomJobs: OpportunityItem[] | null = null;
let cachedMergedOpportunities: OpportunityItem[] | null = null;
let cachedLocalSaved: string[] | null = null;
let cachedReports: OpportunityReportRecord[] | null = null;

function readCachedCustomJobs(): OpportunityItem[] {
  if (typeof window === 'undefined') return [];
  if (cachedCustomJobs === null) {
    cachedCustomJobs = EmployerOpportunitiesStore.getAll<OpportunityItem>();
  }
  return cachedCustomJobs;
}

function readCachedSavedIds(): string[] {
  if (typeof window === 'undefined') return [];
  if (cachedLocalSaved === null) {
    cachedLocalSaved = SavedOpportunitiesStore.getAll();
  }
  return cachedLocalSaved;
}

function readCachedReports(): OpportunityReportRecord[] {
  if (typeof window === 'undefined') return [];
  if (cachedReports === null) {
    cachedReports = OpportunityReportsStore.getAll();
  }
  return cachedReports;
}

export function useAllOpportunities() {
  const [customJobs, setCustomJobs] = useState<OpportunityItem[]>(() => readCachedCustomJobs());
  const [liveJobs, setLiveJobs] = useState<OpportunityItem[]>([]);

  useEffect(() => {
    const sync = () => {
      cachedCustomJobs = EmployerOpportunitiesStore.getAll<OpportunityItem>();
      cachedMergedOpportunities = null;
      setCustomJobs(cachedCustomJobs);
    };
    if (cachedCustomJobs === null) sync();
    window.addEventListener(CUSTOM_OPPS_CHANGED_EVENT, sync);

    let active = true;
    fetch('/api/jobs/live')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d && Array.isArray(d.items) && d.items.length > 0) {
          setLiveJobs(d.items);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      window.removeEventListener(CUSTOM_OPPS_CHANGED_EVENT, sync);
    };
  }, []);

  const opportunities = useMemo(() => {
    const base =
      cachedMergedOpportunities && cachedCustomJobs === customJobs
        ? cachedMergedOpportunities
        : getMergedOpportunities(customJobs);
    if (!cachedMergedOpportunities || cachedCustomJobs !== customJobs) {
      cachedMergedOpportunities = base;
    }
    if (liveJobs.length === 0) return base;

    const seen = new Set(base.map((j) => `${slugifyCompany(j.companyName)}::${j.title.toLowerCase().trim()}`));
    const combined = [...base];
    liveJobs.forEach((lj) => {
      const key = `${slugifyCompany(lj.companyName)}::${lj.title.toLowerCase().trim()}`;
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(lj);
      }
    });
    return combined;
  }, [customJobs, liveJobs]);

  const findById = useCallback(
    (id?: string | null) => opportunities.find((o) => o.id === id),
    [opportunities]
  );

  return { opportunities, customJobs, findById };
}

export function getCompanyDirectory(opportunities: OpportunityItem[]): CompanyProfileSummary[] {
  const map = new Map<string, OpportunityItem[]>();
  opportunities.forEach((job) => {
    const slug = job.companySlug || slugifyCompany(job.companyName);
    const list = map.get(slug) || [];
    list.push(job);
    map.set(slug, list);
  });

  return Array.from(map.entries())
    .map(([slug, openJobs]) => {
      const first = openJobs[0];
      const allSkills = Array.from(new Set(openJobs.flatMap((j) => j.requiredSkills))).slice(0, 8);
      let website = 'careers.learn2hire.dev';
      try {
        website = new URL(first.sourceUrl || first.applyUrl).hostname.replace(/^www\./, '');
      } catch {}

      const hasVerifiedEmp = openJobs.some((j) => getVerificationTier(j) === 'Verified Employer');
      const verificationTier: VerificationTierType = hasVerifiedEmp
        ? 'Verified Employer'
        : getVerificationTier(first);

      return {
        slug,
        name: first.companyName,
        logoText: first.companyLogoText || first.companyName.slice(0, 3).toUpperCase(),
        verificationTier,
        industry: first.employmentType === 'STARTUP' ? 'High-Growth Technology Startup' : 'Software & Product Engineering',
        companySize: first.companyName.includes('TCS')
          ? '10,000+ Employees'
          : first.companyName.includes('Zoho') || first.companyName.includes('Freshworks')
          ? '1,000–10,000 Employees'
          : '50–500 Employees',
        location: first.location,
        website,
        overview: `${first.companyName} hires early-career engineers, interns, and specialists via verified role pipelines compatible with L2H ATS readiness standards.`,
        techStack: allSkills,
        openJobs,
        openCount: openJobs.length,
      };
    })
    .sort((a, b) => b.openCount - a.openCount || a.name.localeCompare(b.name));
}

export function useSavedOpportunities() {
  const { state, updateState } = useCandidateState();
  const [localSaved, setLocalSaved] = useState<string[]>(() => readCachedSavedIds());

  useEffect(() => {
    const sync = () => {
      cachedLocalSaved = SavedOpportunitiesStore.getAll();
      setLocalSaved(cachedLocalSaved);
    };
    if (cachedLocalSaved === null) sync();
    window.addEventListener(SAVED_OPPS_CHANGED_EVENT, sync);
    return () => window.removeEventListener(SAVED_OPPS_CHANGED_EVENT, sync);
  }, []);

  const savedIds = useMemo(() => {
    const trackerSaved = (state.applications || [])
      .filter((a) => a.status === 'SAVED')
      .map((a) => a.opportunityId);
    return Array.from(new Set([...localSaved, ...trackerSaved]));
  }, [localSaved, state.applications]);

  const savedSet = useMemo(() => new Set(savedIds), [savedIds]);

  const isSaved = useCallback((oppId: string) => savedSet.has(oppId), [savedSet]);

  const toggleSave = useCallback(
    async (job: OpportunityItem) => {
      const currentlySaved = savedSet.has(job.id);
      if (currentlySaved) {
        SavedOpportunitiesStore.remove(job.id);
        ApplicationStore.removeSavedApplication(job.id);
        setLocalSaved(SavedOpportunitiesStore.getAll());
        updateState((prev) => ({
          ...prev,
          applications: (prev.applications || []).filter(
            (a) => !(a.opportunityId === job.id && a.status === 'SAVED')
          ),
        }));
      } else {
        if (!SavedOpportunitiesStore.isSaved(job.id)) {
          SavedOpportunitiesStore.toggle(job.id);
        }
        setLocalSaved(SavedOpportunitiesStore.getAll());
        const existing = ApplicationStore.findExistingApplicationByJobId(job.id);
        if (!existing) {
          const { application } = ApplicationStore.saveJobAsApplication({
            opportunityId: job.id,
            company: job.companyName,
            title: job.title,
            location: job.location,
            workMode: deriveWorkMode(job),
            careerRoleSlug: job.roleSlug,
            applyUrl: job.applyUrl,
            jobUrl: job.sourceUrl,
            source: job.source,
          });
          updateState((prev) => ({
            ...prev,
            applications: [application, ...(prev.applications || []).filter((a) => a.opportunityId !== job.id)],
          }));
        }
        try {
          await fetch('/api/applications/tracker', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              job_id: job.id,
              company_name: job.companyName,
              job_title: job.title,
              role_slug: job.roleSlug || '',
              location: job.location || '',
              work_mode: deriveWorkMode(job),
              original_job_link: job.applyUrl || job.sourceUrl || '',
              status: 'SAVED',
            }),
          });
        } catch {}
      }

      // Best-effort sync to Supabase saved_opportunities when user session exists
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(job.id)) {
          if (currentlySaved) {
            await supabase
              .from('saved_opportunities')
              .delete()
              .eq('user_id', user.id)
              .eq('opportunity_id', job.id);
          } else {
            await supabase.from('saved_opportunities').upsert(
              {
                user_id: user.id,
                opportunity_id: job.id,
                notes: `${job.title} at ${job.companyName}`,
              },
              { onConflict: 'user_id,opportunity_id' }
            );
          }
        }
      } catch {
        // Non-blocking fallback when catalog item uses synthetic non-UUID id
      }
    },
    [savedSet, updateState]
  );

  return { savedIds, savedCount: savedIds.length, isSaved, toggleSave };
}

export function useOpportunityReports() {
  const [reports, setReports] = useState<OpportunityReportRecord[]>(() => readCachedReports());

  useEffect(() => {
    const sync = () => {
      cachedReports = OpportunityReportsStore.getAll();
      setReports(cachedReports);
    };
    if (cachedReports === null) sync();
    window.addEventListener(OPP_REPORTS_CHANGED_EVENT, sync);
    return () => window.removeEventListener(OPP_REPORTS_CHANGED_EVENT, sync);
  }, []);

  const reportedSet = useMemo(() => new Set(reports.map((r) => r.opportunityId)), [reports]);

  const submitReport = useCallback(
    async (opportunityId: string, reason: OpportunityReportRecord['reason'], details: string) => {
      const rec = OpportunityReportsStore.submit({ opportunityId, reason, details });
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase.from('opportunity_reports').insert({
            opportunity_id: opportunityId,
            reporter_user_id: user.id,
            reason,
            details,
          });
        }
      } catch {
        // Local storage persists even if migration 009 is not yet applied
      }
      return rec;
    },
    []
  );

  return { reports, reportedSet, submitReport };
}

export interface OpportunityFilterInput {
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

export function filterAndSortOpportunities<
  T extends { job: OpportunityItem; match: { overallScore: number; isExactRole: boolean } }
>(items: T[], filters: OpportunityFilterInput): T[] {
  const kw = filters.keyword.trim().toLowerCase();
  const loc = filters.location.trim().toLowerCase();

  const filtered = items.filter(({ job }) => {
    if (kw) {
      const hit =
        job.title.toLowerCase().includes(kw) ||
        job.companyName.toLowerCase().includes(kw) ||
        job.description.toLowerCase().includes(kw) ||
        job.requiredSkills.some((s) => s.toLowerCase().includes(kw));
      if (!hit) return false;
    }
    if (loc) {
      const locHit =
        job.location.toLowerCase().includes(loc) ||
        (loc === 'remote' && deriveWorkMode(job) === 'Remote');
      if (!locHit) return false;
    }
    if (filters.workMode !== 'ALL' && deriveWorkMode(job) !== filters.workMode) {
      return false;
    }
    if (filters.region === 'INDIA' && !isIndiaOpportunity(job)) {
      return false;
    }
    if (filters.region === 'INTERNATIONAL' && isIndiaOpportunity(job)) {
      return false;
    }
    if (filters.compensationStatus && filters.compensationStatus !== 'ALL') {
      if (getCompensationCategory(job) !== filters.compensationStatus) return false;
    }
    if (filters.durationMonths && filters.durationMonths !== 'ALL') {
      if (!job.durationMonths) return false;
      if (filters.durationMonths === '1-3' && (job.durationMonths < 1 || job.durationMonths > 3)) return false;
      if (filters.durationMonths === '4-6' && (job.durationMonths < 4 || job.durationMonths > 6)) return false;
      if (filters.durationMonths === '6+' && job.durationMonths < 6) return false;
    }
    if (filters.roleTrack && filters.roleTrack !== 'ALL' && job.roleSlug !== filters.roleTrack) {
      return false;
    }
    if (filters.paidOnly && !isPaidOpportunity(job)) {
      return false;
    }
    if (filters.fresherOnly && !isFresherFriendly(job)) {
      return false;
    }
    if (filters.verifiedOnly) {
      const tier = getVerificationTier(job);
      if (tier !== 'Verified Employer' && tier !== 'Official ATS') return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'COMPENSATION') {
      return parseCompensationValue(b.job.salary) - parseCompensationValue(a.job.salary);
    }
    if (filters.sortBy === 'NEWEST') {
      const scoreFresh = (p: string) =>
        p.toLowerCase().includes('just') || p.toLowerCase().includes('today')
          ? 0
          : parseInt(p, 10) || 7;
      return scoreFresh(a.job.postedAt) - scoreFresh(b.job.postedAt);
    }
    const aExact = a.match.isExactRole ? 1 : 0;
    const bExact = b.match.isExactRole ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;
    return b.match.overallScore - a.match.overallScore;
  });
}
