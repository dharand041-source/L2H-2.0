'use client';

import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import React, { useMemo, useState } from 'react';

import { useParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flag,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { calculateExplainableMatch } from '@/lib/data/opportunities-data';
import { OpportunityReportRecord } from '@/lib/data/activity-stores';
import { useCandidateState } from '@/lib/data/state-store';
import {
  deriveWorkMode,
  getExpiryLabel,
  getInternshipMetaLabel,
  getVerificationTier,
  isFresherFriendly,
  slugifyCompany,
  useAllOpportunities,
  useOpportunityReports,
  useSavedOpportunities,
} from '@/lib/opportunities/opportunity-utils';
import { OpportunitiesSubTabs } from '@/components/opportunities/opportunities-subtabs';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';

export default function OpportunityDetailPage() {
  const t = useTranslations('Opportunities');
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const { state, applyToOpportunity } = useCandidateState();
  const { opportunities, findById } = useAllOpportunities();
  const { isSaved, toggleSave } = useSavedOpportunities();
  const { reportedSet, submitReport } = useOpportunityReports();

  const job = findById(id) || opportunities[0];
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<OpportunityReportRecord['reason']>('SCAM');
  const [reportDetails, setReportDetails] = useState('');

  const similarJobs = useMemo(
    () =>
      job
        ? opportunities
            .filter((o) => o.id !== job.id && (o.roleSlug === job.roleSlug || o.employmentType === job.employmentType))
            .slice(0, 3)
        : [],
    [opportunities, job]
  );

  if (!job) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#1E293B]">{t('notFoundTitle')}</h1>
        <Link href={ROUTES.app.opportunities.home}>
          <Button variant="accent" size="sm">{t('backToOpportunities')}</Button>
        </Link>
      </div>
    );
  }

  const isBookmarked = isSaved(job.id);
  const isReported = reportedSet.has(job.id);
  const isResumeReady = state.resume.status === 'READY' || (state.resume.compatibilityScore || 0) >= 75;
  const companySlug = job.companySlug || slugifyCompany(job.companyName);
  const workMode = deriveWorkMode(job);
  const verificationTier = getVerificationTier(job);
  const expiryLabel = getExpiryLabel(job);
  const internshipMeta = getInternshipMetaLabel(job);
  const fresherEligible = isFresherFriendly(job);

  const match = calculateExplainableMatch(job, state.skills, state.targetCareerSlug || 'full-stack-developer');

  const handleApplyClick = () => {
    if (!isResumeReady) {
      router.push(ROUTES.app.resume.builder);
      return;
    }
    setApplyModalOpen(true);
  };

  const handleConfirmDirectApply = () => {
    applyToOpportunity({
      id: job.id,
      companyName: job.companyName,
      title: job.title,
      location: job.location,
      workMode,
      careerRoleSlug: job.roleSlug,
      compatibilityScore: match.overallScore,
      applyUrl: job.applyUrl,
      source: job.source,
    });
    setApplyModalOpen(false);
    if (job.applyUrl) {
      window.open(job.applyUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitReport(job.id, reportReason, reportDetails.trim() || t('defaultReportDetail'));
    setReportOpen(false);
    setReportDetails('');
  };

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <Link
          href={ROUTES.app.opportunities.home}
          className="text-xs font-bold uppercase text-[#1E293B] hover:text-[#4F46E5] flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> {t('backToOpportunities')}
        </Link>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#4F46E5]">
            {job.employmentType.replace(/_/g, ' ')}
          </span>
          <span className="text-xs font-mono text-[#64748B]">{t('opportunityIdPrefix', { id: job.id })}</span>
        </div>
      </div>

      <OpportunitiesSubTabs activeTab="all" />

      {/* Hero Bento Overview Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={ROUTES.app.companies.detail(companySlug)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] text-xs font-bold hover:bg-[#4F46E5] hover:text-white transition-colors"
              >
                <Building2 className="w-3.5 h-3.5" />
                {job.companyName}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>

              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#A7F3D0]/50 text-[#065F46] border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                {verificationTier}
              </span>

              {fresherEligible && (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FDE68A]/70 text-[#1E293B]">
                  {t('fresherEligible')}
                </span>
              )}

              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                <Clock className="w-3.5 h-3.5" /> {expiryLabel}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
              {job.title}
            </h1>

            <p className="text-sm sm:text-base text-[#475569] leading-relaxed max-w-2xl">
              {job.description}
            </p>
          </div>

          {/* Right Action Column */}
          <div className="lg:col-span-4 flex flex-col gap-3">
            <Link href={ROUTES.app.opportunities.apply(job.id)} className="w-full">
              <Button variant="accent" size="lg" fullWidth className="rounded-2xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-bold">
                {t('directApply')} <ExternalLink className="w-4 h-4 ml-2 inline" />
              </Button>
            </Link>

            <Link href={ROUTES.app.opportunities.eligibility(job.id)} className="w-full">
              <Button variant="outline" size="md" fullWidth className="rounded-2xl text-xs font-bold border-slate-200">
                {t('checkEligibility')} &rarr;
              </Button>
            </Link>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => toggleSave(job)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 h-10 rounded-xl text-xs font-bold border transition-all ${
                  isBookmarked
                    ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                    : 'bg-white text-[#1E293B] border-slate-200 hover:border-[#4F46E5]'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                {isBookmarked ? t('savedListingBtn') : t('saveListingBtn')}
              </button>

              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 h-10 rounded-xl text-xs font-bold border border-slate-200 text-[#64748B] hover:text-[#DC2626] hover:border-red-200 transition-colors"
              >
                <Flag className="w-4 h-4" />
                {isReported ? t('reportedBtn') : t('reportBtn')}
              </button>
            </div>

            <button
              type="button"
              onClick={handleApplyClick}
              className="text-xs font-bold text-[#4F46E5] hover:underline text-center pt-1"
            >
              {isResumeReady ? `${t('quickHandshake')} ->` : `${t('enhanceCvBuilderUnlock')} ->`}
            </button>
          </div>
        </div>

        {/* Structured Facts Matrix (Wellfound-inspired clarity in L2H Bento cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
              {t('locationWorkMode')}
            </span>
            <span className="text-sm font-bold text-[#1E293B] mt-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
              {workMode} &bull; {job.location}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
              {internshipMeta ? t('compensationAndDuration') : t('compensation')}
            </span>
            <span className="text-sm font-bold text-[#1E293B] mt-1 block">
              {job.salary}
              {internshipMeta && <span className="text-xs text-[#4F46E5] ml-1.5">({internshipMeta})</span>}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
              {t('experienceTrack')}
            </span>
            <span className="text-sm font-bold text-[#1E293B] mt-1 block">
              {job.experienceLevelRequired}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
              {t('sourceVerification')}
            </span>
            <span className="text-sm font-bold text-[#1E293B] mt-1 block">
              {job.source} &bull; {job.lastVerifiedAt}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Skills & Responsibilities */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
            <h2 className="font-display text-xl font-bold uppercase text-[#1E293B] pb-3 border-b border-slate-100">
              {t('requiredSkillsFit')}
            </h2>

            <div className="flex flex-wrap gap-2">
              {job.requiredSkills.map((skill) => {
                const isMatched = match.matchedSkills.includes(skill);
                return (
                  <span
                    key={skill}
                    className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border ${
                      isMatched
                        ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                        : 'bg-[#F8FAFC] text-[#1E293B] border-slate-200'
                    }`}
                  >
                    {isMatched && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {skill}
                  </span>
                );
              })}
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#64748B] block">
                {t('coreRoleExpectations')}
              </span>
              <ul className="text-xs sm:text-sm space-y-2 text-[#475569] list-disc pl-5 leading-relaxed">
                <li>{t('expectationBullet1', { company: job.companyName })}</li>
                <li>{t('expectationBullet2')}</li>
                <li>{t('expectationBullet3', { skills: job.requiredSkills.slice(0, 3).join(', ') })}</li>
              </ul>
            </div>

            {job.screeningQuestions && job.screeningQuestions.length > 0 && (
              <div className="pt-4 border-t border-slate-100 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5] block">
                  {t('screeningQuestionsCount', { count: job.screeningQuestions.length })}
                </span>
                <ul className="text-xs space-y-1.5 text-[#1E293B] list-decimal pl-5">
                  {job.screeningQuestions.map((q) => (
                    <li key={q.id}>{q.prompt}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Right: Explainable Match Breakdown & Company Card */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#4F46E5]">
                  {t('realProfileMatch')}
                </span>
                <h3 className="font-display text-xl font-bold text-[#1E293B]">
                  {t('compatibilityVerdict')}
                </h3>
              </div>
              <span className="px-3 py-1 rounded-full text-sm font-bold bg-[#EEF2FF] text-[#4F46E5]">
                {match.overallScore}%
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-slate-200/70 flex justify-between">
                <span className="font-semibold text-[#475569]">{t('roleAlignmentRow')}</span>
                <strong className="text-[#4F46E5]">{match.breakdown.roleScore}%</strong>
              </div>
              <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-slate-200/70 flex justify-between">
                <span className="font-semibold text-[#475569]">{t('skillsMatchedRow')}</span>
                <strong className="text-[#1E293B]">
                  {match.matchedSkills.length} / {job.requiredSkills.length} ({match.breakdown.skillScore}%)
                </strong>
              </div>
              <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-slate-200/70 flex justify-between">
                <span className="font-semibold text-[#475569]">{t('experienceAlignmentRow')}</span>
                <strong className="text-[#1E293B]">{match.breakdown.experienceScore}%</strong>
              </div>
              <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-slate-200/70 flex justify-between">
                <span className="font-semibold text-[#475569]">{t('locationModeFitRow')}</span>
                <strong className="text-[#1E293B]">{match.breakdown.locationScore}%</strong>
              </div>
            </div>

            {match.missingSkills.length > 0 && (
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2">
                <span className="text-[11px] font-bold uppercase text-amber-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#EC4899]" />
                  {t('skillsToBridgeCount', { count: match.missingSkills.length })}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {match.missingSkills.map((ms) => (
                    <span
                      key={ms}
                      className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white border border-amber-200 text-[#1E293B]"
                    >
                      {ms}
                    </span>
                  ))}
                </div>
                <Link href={ROUTES.app.improve.home} className="inline-flex items-center gap-1 text-xs font-bold text-[#4F46E5] hover:underline pt-1">
                  <Sparkles className="w-3.5 h-3.5" /> {t('closeGapsImprove')}
                </Link>
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm flex items-center justify-between gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase text-[#64748B]">{t('hiringCompany')}</span>
              <h4 className="font-display text-base font-bold text-[#1E293B]">{job.companyName}</h4>
              <p className="text-xs text-[#475569]">{t('exploreCompanyRolesDesc')}</p>
            </div>
            <Link href={ROUTES.app.companies.detail(companySlug)}>
              <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold">
                {t('companyHubBtn')}
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Similar Opportunities */}
      {similarJobs.length > 0 && (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold uppercase text-[#1E293B]">
            {t('similarVerifiedOpportunities')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {similarJobs.map((sim) => (
              <Link
                key={sim.id}
                href={ROUTES.app.opportunities.detail(sim.id)}
                className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm hover:border-[#4F46E5] transition-all flex flex-col justify-between space-y-3"
              >
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-[#4F46E5]">{sim.companyName}</span>
                  <h3 className="font-display text-base font-bold text-[#1E293B]">{sim.title}</h3>
                  <p className="text-xs text-[#475569]">{sim.location} &bull; {sim.salary}</p>
                </div>
                <span className="text-xs font-bold text-[#4F46E5]">{t('viewDetailsBtn')}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {applyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full p-6 space-y-5 shadow-xl">
            <div>
              <span className="text-xs font-bold uppercase text-[#4F46E5]">{t('externalHandshakeModalTitle')}</span>
              <h3 className="font-display text-xl font-bold text-[#1E293B] mt-0.5">
                {job.title} &bull; {job.companyName}
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              {t('handshakeBody', { source: job.source })}
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setApplyModalOpen(false)}>
                {t('cancel')}
              </Button>
              <Button
                variant="accent"
                size="sm"
                className="rounded-xl bg-[#4F46E5] text-white"
                onClick={handleConfirmDirectApply}
              >
                {t('openOfficialPortalBtn')} <ExternalLink className="w-3.5 h-3.5 ml-1 inline" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-lg font-bold text-[#1E293B]">
              {t('reportSuspiciousTitle')}
            </h3>
            <form onSubmit={handleReportSubmit} className="space-y-3">
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value as OpportunityReportRecord['reason'])}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#1E293B]"
              >
                <option value="SCAM">{t('optScam')}</option>
                <option value="EXPIRED">{t('optExpired')}</option>
                <option value="MISLEADING_PAY">{t('optMisleadingPay')}</option>
                <option value="DUPLICATE">{t('optDuplicate')}</option>
                <option value="SPAM">{t('optSpam')}</option>
              </select>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder={t('optionalDetailsPlaceholder')}
                className="w-full p-3 rounded-xl border border-slate-200 text-xs text-[#1E293B]"
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setReportOpen(false)}>
                  {t('cancel')}
                </Button>
                <Button type="submit" variant="accent" size="sm" className="rounded-xl bg-[#DC2626] text-white">
                  {t('submitReport')}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
