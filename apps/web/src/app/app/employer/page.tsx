'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { OpportunityItem } from '@/lib/data/opportunities-data';
import { EmployerOpportunitiesStore } from '@/lib/data/activity-stores';
import { useCandidateState } from '@/lib/data/state-store';
import { ApplicationStore } from '@/lib/applications';
import { CAREER_ROLES_CATALOG } from '@/lib/data/careers-data';
import { slugifyCompany, useAllOpportunities } from '@/lib/opportunities/opportunity-utils';
import { OpportunitiesSubTabs } from '@/components/opportunities/opportunities-subtabs';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';

export default function EmployerPortalPage() {
  const { state, updateApplicationStatus } = useCandidateState();
  const { customJobs } = useAllOpportunities();

  const [authStatus, setAuthStatus] = useState<'LOADING' | 'AUTHORIZED' | 'FORBIDDEN'>('LOADING');
  const [sharedCandidates, setSharedCandidates] = useState<
    Array<{
      share_slug: string;
      full_name: string;
      headline: string;
      target_role_slug: string;
      verified_skills: string[];
      badges_count: number;
    }>
  >([]);

  useEffect(() => {
    (async () => {
      if (!isSupabaseConfigured()) {
        setAuthStatus('FORBIDDEN');
        return;
      }
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          setAuthStatus('FORBIDDEN');
          return;
        }
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .maybeSingle();
        const role = String(profile?.role || '').toLowerCase();
        const ok = role === 'employer' || role === 'recruiter' || role === 'admin';
        setAuthStatus(ok ? 'AUTHORIZED' : 'FORBIDDEN');
        if (ok) {
          fetch('/api/r4/recruiter/candidates')
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
              if (d && Array.isArray(d.candidates)) setSharedCandidates(d.candidates);
            })
            .catch(() => {});
        }
      } catch {
        setAuthStatus('FORBIDDEN');
      }
    })();
  }, []);

  const [companyName, setCompanyName] = useState('Kestrel Cloud Labs');
  const [workEmail, setWorkEmail] = useState('talent@kestrelcloud.io');
  const [title, setTitle] = useState('');
  const [roleSlug, setRoleSlug] = useState('full-stack-developer');
  const [employmentType, setEmploymentType] = useState<'FULL_TIME' | 'INTERNSHIP' | 'STARTUP'>('INTERNSHIP');
  const [workMode, setWorkMode] = useState<'Remote' | 'Hybrid' | 'Onsite'>('Hybrid');
  const [location, setLocation] = useState('Chennai, Tamil Nadu');
  const [salary, setSalary] = useState('₹25,000 / mo');
  const [durationMonths, setDurationMonths] = useState('6');
  const [ppoAvailable, setPpoAvailable] = useState(true);
  const [isFresherEligible, setIsFresherEligible] = useState(true);
  const [skillsText, setSkillsText] = useState('TypeScript, React, Node.js, SQL');
  const [description, setDescription] = useState('');
  const [screeningPrompt, setScreeningPrompt] = useState(
    'Share a GitHub project or production bug you resolved recently.'
  );
  const [publishNotice, setPublishNotice] = useState('');

  const companyEmailDomain = workEmail.includes('@') ? workEmail.split('@')[1] : '';
  const isDomainReady = Boolean(companyEmailDomain && !/gmail\.com|yahoo\.com|outlook\.com/i.test(companyEmailDomain));

  const applicantRecords = useMemo(() => {
    const apps =
      state.applications && state.applications.length > 0
        ? state.applications
        : ApplicationStore.getApplications();
    const customIds = new Set(customJobs.map((j) => j.id));
    return apps.filter((a) => customIds.has(a.opportunityId) || a.source === 'EMPLOYER_PORTAL');
  }, [state.applications, customJobs]);

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !companyName.trim()) return;

    const skills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const newJob: OpportunityItem = {
      id: `emp-${Date.now()}`,
      externalId: `l2h-emp-${Date.now()}`,
      source: 'EMPLOYER_PORTAL',
      sourceUrl: ROUTES.app.companies.detail(slugifyCompany(companyName)),
      applyUrl: `https://${companyEmailDomain || 'careers.learn2hire.dev'}`,
      companyName: companyName.trim(),
      companyLogoText: companyName
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 3)
        .toUpperCase(),
      companySlug: slugifyCompany(companyName),
      title: title.trim(),
      roleSlug,
      description:
        description.trim() ||
        `Join ${companyName.trim()} to ship scalable systems alongside mentors with direct L2H readiness verification.`,
      location: location.trim() || 'Remote / India',
      isRemote: workMode === 'Remote',
      workMode,
      employmentType,
      experienceLevelRequired: isFresherEligible ? 'Fresher / 0-1 Years' : '1-3 Years',
      salary: salary.trim() || '₹25,000 / mo',
      requiredSkills: skills.length > 0 ? skills : ['JavaScript', 'React', 'SQL'],
      postedAt: 'Just now',
      lastVerifiedAt: 'Verified Today',
      verificationTier: 'Verified Employer',
      expiresAtLabel: 'Expires in 30d',
      durationMonths: employmentType === 'INTERNSHIP' ? parseInt(durationMonths, 10) || 6 : undefined,
      ppoAvailable: employmentType === 'INTERNSHIP' ? ppoAvailable : undefined,
      isPaid: !salary.toLowerCase().includes('unpaid'),
      isFresherEligible,
      minExperienceYears: isFresherEligible ? 0 : 1,
      screeningQuestions: screeningPrompt.trim()
        ? [{ id: 'sq-1', prompt: screeningPrompt.trim(), type: 'SHORT' }]
        : [],
    };

    EmployerOpportunitiesStore.add(newJob);
    setTitle('');
    setDescription('');
    setPublishNotice(`Published "${newJob.title}" at ${newJob.companyName} live to L2H feeds!`);
  };

  if (authStatus === 'LOADING') {
    return (
      <div className="py-20 text-center text-xs font-bold uppercase text-[#1E293B]/70">
        Verifying Recruiter / Employer Authorization...
      </div>
    );
  }

  if (authStatus === 'FORBIDDEN') {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <div className="bg-white rounded-3xl border border-rose-200 p-8 text-center space-y-4 shadow-sm">
          <ShieldAlert className="w-12 h-12 text-rose-600 mx-auto" />
          <span className="inline-block px-3 py-1 rounded-full bg-rose-600 text-white text-xs font-bold uppercase">
            403 &bull; Recruiter Role Required
          </span>
          <h1 className="font-display text-3xl uppercase text-[#1E293B]">
            Recruiter Authorization Required
          </h1>
          <p className="text-xs text-[#475569] leading-relaxed max-w-lg mx-auto">
            Access to recruiter portals and explicitly shared candidate portfolios is restricted to authenticated accounts with a server-verified <code className="font-mono">employer</code>, <code className="font-mono">recruiter</code>, or <code className="font-mono">admin</code> role.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <Link
          href={ROUTES.app.opportunities.home}
          className="text-xs font-bold uppercase text-[#1E293B] hover:text-[#4F46E5] flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Opportunities
        </Link>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
            isDomainReady
              ? 'bg-[#A7F3D0]/50 text-[#065F46]'
              : 'bg-amber-50 text-amber-800 border border-amber-200'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          {isDomainReady
            ? `Domain Verified (${companyEmailDomain})`
            : 'Use Corporate Domain Email for Auto-Verification'}
        </span>
      </div>

      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
          Verified Employer Portal
        </h1>
        <p className="text-sm sm:text-base text-[#475569] mt-1">
          Publish verified fresher jobs or paid internships with transparent compensation, screening questions, and real-time ATS applicant tracking.
        </p>
      </div>

      <OpportunitiesSubTabs activeTab="companies" />

      {publishNotice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs font-bold text-[#16A34A]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {publishNotice}
          </span>
          <Link href={ROUTES.app.opportunities.home} className="text-[#4F46E5] underline">
            View in Feed &rarr;
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Direct Posting Composer */}
        <form
          onSubmit={handlePublish}
          className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Building2 className="w-5 h-5 text-[#4F46E5]" />
            <h2 className="font-display text-lg font-bold uppercase text-[#1E293B]">
              Post Direct Opportunity
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">Company Name</label>
              <input
                required
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#1E293B]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">Work Email</label>
              <input
                required
                type="email"
                value={workEmail}
                onChange={(e) => setWorkEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#1E293B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">Role Title</label>
              <input
                required
                type="text"
                placeholder="e.g. Full-Stack Engineering Intern"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#1E293B]"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">Career Track</label>
              <select
                value={roleSlug}
                onChange={(e) => setRoleSlug(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#1E293B]"
              >
                {CAREER_ROLES_CATALOG.map((r) => (
                  <option key={r.slug} value={r.slug}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">Type</label>
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value as any)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#1E293B]"
              >
                <option value="INTERNSHIP">Internship</option>
                <option value="FULL_TIME">Full-Time Job</option>
                <option value="STARTUP">Startup Role</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">Work Mode</label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as any)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#1E293B]"
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Onsite">Onsite</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">City / Region</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#1E293B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-[#1E293B] block mb-1">
                Salary / Monthly Stipend (Required Transparency)
              </label>
              <input
                required
                type="text"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#1E293B]"
              />
            </div>
            {employmentType === 'INTERNSHIP' && (
              <div>
                <label className="text-xs font-bold text-[#1E293B] block mb-1">Duration (Months)</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={durationMonths}
                  onChange={(e) => setDurationMonths(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#1E293B]"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#1E293B] cursor-pointer">
              <input
                type="checkbox"
                checked={isFresherEligible}
                onChange={(e) => setIsFresherEligible(e.target.checked)}
              />
              0–1 YOE Fresher Eligible
            </label>
            {employmentType === 'INTERNSHIP' && (
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#1E293B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={ppoAvailable}
                  onChange={(e) => setPpoAvailable(e.target.checked)}
                />
                PPO Conversion Eligible
              </label>
            )}
          </div>

          <div>
            <label className="text-xs font-bold text-[#1E293B] block mb-1">
              Required Skills (Comma-Separated)
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#1E293B]"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#1E293B] block mb-1">
              Screening Question for Applicants (Optional)
            </label>
            <input
              type="text"
              value={screeningPrompt}
              onChange={(e) => setScreeningPrompt(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#1E293B]"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#1E293B] block mb-1">Role Summary</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe projects, expectations, and mentorship..."
              className="w-full p-3 rounded-xl border border-slate-200 text-xs text-[#1E293B]"
            />
          </div>

          <Button
            type="submit"
            variant="accent"
            size="md"
            fullWidth
            className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4 mr-1.5 inline" /> Publish Verified Opportunity
          </Button>
        </form>

        {/* Right: Active Direct Listings + Incoming Applicant Review */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h3 className="font-display text-base font-bold uppercase text-[#1E293B]">
              Direct Employer Listings ({customJobs.length})
            </h3>
            {customJobs.length === 0 ? (
              <p className="text-xs text-[#475569]">
                Post an opportunity on the left to test direct publishing across Jobs, Internships, and Company Hubs.
              </p>
            ) : (
              <div className="space-y-2.5">
                {customJobs.map((j: OpportunityItem) => (
                  <Link
                    key={j.id}
                    href={ROUTES.app.opportunities.detail(j.id)}
                    className="block p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200 hover:border-[#4F46E5] transition-colors"
                  >
                    <div className="text-xs font-bold text-[#4F46E5]">{j.companyName}</div>
                    <div className="text-sm font-bold text-[#1E293B]">{j.title}</div>
                    <div className="text-[11px] text-[#475569]">
                      {j.salary} &bull; {j.location}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h3 className="font-display text-base font-bold uppercase text-[#1E293B]">
              Shared Candidate Portfolios ({sharedCandidates.length})
            </h3>
            {sharedCandidates.length === 0 ? (
              <p className="text-xs text-[#475569]">
                Only learners who have explicitly enabled Recruiter or Shared Link portfolio visibility appear here. Private resumes and contact details remain hidden unless permitted.
              </p>
            ) : (
              <div className="space-y-2.5">
                {sharedCandidates.map((cand) => (
                  <div
                    key={cand.share_slug}
                    className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1E293B]">{cand.full_name}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EEF2FF] text-[#4F46E5]">
                        {cand.badges_count} Badges
                      </span>
                    </div>
                    {cand.headline && <div className="text-[11px] text-[#475569]">{cand.headline}</div>}
                    {cand.verified_skills.length > 0 && (
                      <div className="text-[10px] font-semibold text-[#1E293B]/80">
                        Verified: {cand.verified_skills.join(', ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
            <h3 className="font-display text-base font-bold uppercase text-[#1E293B] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#4F46E5]" />
              Applicant Pipeline ({applicantRecords.length})
            </h3>
            {applicantRecords.length === 0 ? (
              <p className="text-xs text-[#475569]">
                Candidate applications submitted to verified employer roles appear here for stage progression.
              </p>
            ) : (
              <div className="space-y-2.5">
                {applicantRecords.slice(0, 6).map((app) => (
                  <div
                    key={app.id}
                    className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1E293B]">{app.title}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EEF2FF] text-[#4F46E5]">
                        {app.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#475569]">
                      {app.company} &bull; Readiness Score: {app.compatibilityScore || 75}%
                    </div>
                    <div className="flex gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateApplicationStatus({
                            applicationId: app.id,
                            newStatus: 'SCREENING',
                            sourceType: 'EMPLOYER_PORTAL',
                            sourceConfidence: 'VERIFIED',
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[10px] font-bold text-[#1E293B] hover:border-[#4F46E5]"
                      >
                        Shortlist
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateApplicationStatus({
                            applicationId: app.id,
                            newStatus: 'INTERVIEW',
                            sourceType: 'EMPLOYER_PORTAL',
                            sourceConfidence: 'VERIFIED',
                          })
                        }
                        className="px-2.5 py-1 rounded-lg bg-[#4F46E5] text-white text-[10px] font-bold"
                      >
                        Invite Interview
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
