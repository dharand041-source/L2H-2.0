'use client';

import { useLocale, useTranslations } from 'next-intl';
import { getLocaleHeaders } from '@/i18n/locale-utils';
import { Link, useRouter } from '@/i18n/navigation';
import React, { useState, useEffect } from 'react';

import { useParams } from 'next/navigation';
import {
  Briefcase,
  Building2,
  MapPin,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  FileText,
  ShieldCheck,
  ChevronRight,
  RefreshCw,
  Upload,
  Check,
  AlertCircle
} from 'lucide-react';
import { VERIFIED_OPPORTUNITIES, OpportunityItem } from '@/lib/opportunities';
import { OPPORTUNITIES_CATALOG } from '@/lib/data/opportunities-data';
import { useAllOpportunities } from '@/lib/opportunities/opportunity-utils';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProgressRing } from '@/components/ui/progress-ring';
import {
  ResumeStore,
  ResumeVersion,
  parseJobDescription,
  calculateATSAnalysis,
  ATSAnalysisResult
} from '@/lib/resume';

export default function DirectApplyRoutePage() {
  const t = useTranslations('Opportunities');
  const locale = useLocale();
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const { state, applyToOpportunity, confirmSubmission } = useCandidateState();
  const { findById } = useAllOpportunities();
  const [returnStatusResponse, setReturnStatusResponse] = useState<'IDLE' | 'NOT_YET' | 'NOT_SURE'>('IDLE');

  // Find job from merged catalog (including employer-posted jobs) or verified catalog
  const job: any =
    findById(id) ||
    VERIFIED_OPPORTUNITIES.find((o) => o.id === id) ||
    OPPORTUNITIES_CATALOG.find((o) => o.id === id) ||
    VERIFIED_OPPORTUNITIES[0];

  // Resume versions
  const [resumeVersions, setResumeVersions] = useState<ResumeVersion[]>([]);
  const [selectedResume, setSelectedResume] = useState<ResumeVersion | null>(null);

  // Editable Application Specific Data (hydrated from learner profile, zero hardcoded phone/location)
  const [applicantName, setApplicantName] = useState(state.user.name || '');
  const [applicantEmail, setApplicantEmail] = useState(state.user.email || '');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [applicantLocation, setApplicantLocation] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [isSavingAppInfo, setIsSavingAppInfo] = useState(false);
  const [appInfoSaved, setAppInfoSaved] = useState(false);

  // ATS and Eligibility Analysis
  const [analysis, setAnalysis] = useState<ATSAnalysisResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  // Application submission flow states
  const [hasOpenedDestination, setHasOpenedDestination] = useState(false);
  const [submissionConfirmed, setSubmissionConfirmed] = useState(false);

  // Duplicate application detection
  const existingApp = state.applications.find((a) => a.opportunityId === job.id);

  // Load candidate's real uploaded resumes (Zero demo/example resume)
  useEffect(() => {
    const list = ResumeStore.getVersions();
    setResumeVersions(list);
    const active = ResumeStore.getActiveVersion();
    setSelectedResume(active);

    if (active) {
      runEligibilityAndATS(active);
    }

    try {
      const rawExt = localStorage.getItem('l2h_profile_extended_v1');
      if (rawExt) {
        const ext = JSON.parse(rawExt);
        if (ext.phone) setApplicantPhone(ext.phone);
        if (ext.location) setApplicantLocation(ext.location);
        if (ext.portfolioUrl || ext.githubUrl) setPortfolioUrl(ext.portfolioUrl || ext.githubUrl);
      }
    } catch {}
  }, [id]);

  const runEligibilityAndATS = (resumeDoc: ResumeVersion) => {
    setIsCalculating(true);
    const jobSpecText = `${job.title} at ${job.companyName || job.company}\nLocation: ${job.location}\nExperience: ${job.experienceLevelRequired || job.minExperienceYears || '1'} years\nRequired: ${(job.requiredSkills || []).join(', ')}\n${job.description || ''}`;
    const parsedJob = parseJobDescription(jobSpecText);
    const result = calculateATSAnalysis(
      resumeDoc.id,
      resumeDoc.parsedData,
      parsedJob,
      state.targetCareerSlug
    );
    setAnalysis(result);
    setIsCalculating(false);
  };

  const handleSelectResumeVersion = (versionId: string) => {
    const found = resumeVersions.find((v) => v.id === versionId);
    if (found) {
      setSelectedResume(found);
      ResumeStore.setActiveVersion(versionId);
      runEligibilityAndATS(found);
    }
  };

  const handleSaveApplicationInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingAppInfo(true);
    try {
      const rawExt = localStorage.getItem('l2h_profile_extended_v1');
      const existing = rawExt ? JSON.parse(rawExt) : {};
      localStorage.setItem(
        'l2h_profile_extended_v1',
        JSON.stringify({
          ...existing,
          phone: applicantPhone.trim(),
          location: applicantLocation.trim(),
          portfolioUrl: portfolioUrl.trim(),
        })
      );
      await fetch('/api/profile/unified', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
        body: JSON.stringify({
          section: 'details',
          full_name: applicantName.trim(),
          phone: applicantPhone.trim(),
          location: applicantLocation.trim(),
          portfolio_url: portfolioUrl.trim(),
        }),
      });
    } catch {}
    setIsSavingAppInfo(false);
    setAppInfoSaved(true);
    setTimeout(() => setAppInfoSaved(false), 3000);
  };

  const handleOpenOfficialApplication = () => {
    // Record that application was initiated (APPLICATION_STARTED)
    // Strictly does NOT mark APPLIED until user confirms
    const targetUrl = job.applyUrl || job.sourceUrl;
    applyToOpportunity({
      id: job.id,
      companyName: job.companyName || job.company,
      title: job.title,
      location: job.location,
      workMode: job.workMode,
      careerRoleSlug: state.targetCareerSlug,
      resumeVersionId: selectedResume?.id,
      resumeTitle: selectedResume?.title,
      compatibilityScore: analysis?.compatibilityScore,
      eligibilityStatus: analysis?.eligibilityStatus,
      applyUrl: targetUrl,
      jobUrl: job.sourceUrl,
      source: job.source,
    });

    setHasOpenedDestination(true);

    // Open actual verified employer application URL in new tab
    if (targetUrl) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleConfirmSubmission = async () => {
    await confirmSubmission(job.id);
    try {
      await fetch('/api/applications/tracker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
        body: JSON.stringify({
          job_id: job.id,
          company_name: job.companyName || job.company,
          job_title: job.title,
          role_slug: state.targetCareerSlug || '',
          location: job.location || '',
          work_mode: job.workMode || '',
          original_job_link: job.applyUrl || job.sourceUrl || '',
          status: 'APPLIED',
        }),
      });
    } catch {}
    setSubmissionConfirmed(true);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link
          href={ROUTES.app.opportunities.detail(job.id)}
          className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> {t('backToOpportunityDetails')}
        </Link>
        <div className="flex items-center gap-2">
          <span className="editorial-badge bg-brand-yellow text-brand-ink text-[10px]">
            {t('directApplyGateway')}
          </span>
          <span className="text-xs font-mono text-brand-ink/60">
            {t('sourceLabel', { source: job.source || 'EMPLOYER_CAREER_PORTAL' })}
          </span>
        </div>
      </div>

      {/* Target Job Header Card */}
      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-6 sm:p-8 shadow-editorial">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-brand-ink/15">
          <div className="space-y-1">
            <span className="editorial-badge bg-brand-cream text-brand-ink text-xs font-bold">
              {job.companyName || job.company}
            </span>
            <h1 className="font-display text-3xl sm:text-4xl uppercase tracking-tight text-brand-ink">
              {job.title}
            </h1>
            <div className="text-xs text-brand-ink/75 font-semibold flex flex-wrap gap-3 pt-1">
              <span>{t('locationPrefix')} <strong>{job.location}</strong></span>
              <span>&bull;</span>
              <span>{t('verifiedPrefix')} <strong>{job.lastVerifiedAt || t('recentlyVerified')}</strong></span>
            </div>
          </div>

          {analysis && (
            <div className="flex items-center gap-4 p-3 bg-brand-cream border border-brand-ink/30 shrink-0">
              <ProgressRing
                progress={analysis.compatibilityScore}
                size={68}
                strokeWidth={6}
                color="#FFA2B6"
              />
              <div>
                <div className="font-display text-2xl font-bold text-brand-ink">
                  {analysis.compatibilityScore}%
                </div>
                <div className="text-[10px] font-extrabold uppercase text-brand-ink/60">
                  {t('l2hCompatibility')}
                </div>
                <Badge
                  variant={
                    analysis.eligibilityStatus === 'ELIGIBLE'
                      ? 'yellow'
                      : analysis.eligibilityStatus === 'POTENTIALLY_ELIGIBLE'
                      ? 'default'
                      : 'rose'
                  }
                  className="mt-1 text-[10px]"
                >
                  {analysis.eligibilityStatus.replace(/_/g, ' ')}
                </Badge>
              </div>
            </div>
          )}
        </div>

        <p className="text-xs text-brand-ink/80 font-medium leading-relaxed pt-3">
          {t('directApplyNotice')}
        </p>
      </div>

      {/* CRITICAL BUG FIX #1: REAL RESUME SELECTION (Zero Demo / Example Resume) */}
      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-6 sm:p-8 shadow-editorial space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-brand-ink/15 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase text-brand-ink">
              {t('activeResumeTitle')}
            </h2>
            <p className="text-xs text-brand-ink/70">
              {t('activeResumeSubtitle')}
            </p>
          </div>
          <Link href={ROUTES.app.resume.home}>
            <Button variant="outline" size="sm" className="text-xs">
              <Upload className="w-3.5 h-3.5 mr-1" /> {t('uploadNewVersion')}
            </Button>
          </Link>
        </div>

        {resumeVersions.length === 0 ? (
          <div className="p-6 bg-brand-cream border border-brand-ink/30 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-brand-orange mx-auto" />
            <h3 className="font-display text-lg font-bold uppercase text-brand-ink">
              {t('noResumeTitle')}
            </h3>
            <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
              {t('noResumeDesc')}
            </p>
            <Link href={ROUTES.app.resume.home}>
              <Button variant="primary" size="md">
                {t('goToResumeHub')}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Version Switcher */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold uppercase text-brand-ink/70">
                {t('chooseDocumentVersion')}
              </span>
              {resumeVersions.map((v) => (
                <button
                  key={v.id}
                  onClick={() => handleSelectResumeVersion(v.id)}
                  className={`px-3 py-1.5 text-xs font-bold uppercase border transition-all ${
                    selectedResume?.id === v.id
                      ? 'bg-brand-ink text-white border-brand-ink'
                      : 'bg-brand-cream text-brand-ink border-brand-ink/30 hover:bg-brand-paper'
                  }`}
                >
                  {t('versionLabel', { num: v.versionNumber, title: v.title })}
                </button>
              ))}
            </div>

            {selectedResume && (
              <div className="p-4 bg-brand-cream border border-brand-ink/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-brand-orange" />
                    <span className="font-bold text-sm text-brand-ink">{selectedResume.fileName}</span>
                    <Badge variant="yellow">{selectedResume.fileType}</Badge>
                  </div>
                  <div className="text-[11px] text-brand-ink/70 font-mono">
                    {t('parsedSkillsSummary', {
                      count: selectedResume.parsedData.extractedSkills.length,
                      years: selectedResume.parsedData.totalYearsExperience,
                      checksum: selectedResume.checksum.slice(0, 10),
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link href={ROUTES.app.resume.analyzer}>
                    <Button variant="ghost" size="sm" className="text-xs">
                      {t('inspectAtsScan')}
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Application-Specific Information Form (Editable application data separate from resume) */}
      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-6 sm:p-8 shadow-editorial space-y-5">
        <div className="border-b border-brand-ink/15 pb-3">
          <h2 className="font-display text-2xl font-bold uppercase text-brand-ink">
            {t('appSubmissionProfile')}
          </h2>
          <p className="text-xs text-brand-ink/70">
            {t('appSubmissionProfileDesc')}
          </p>
        </div>

        <form onSubmit={handleSaveApplicationInfo} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-brand-ink/70 mb-1">
                {t('candidateFullName')}
              </label>
              <input
                type="text"
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                className="w-full p-2.5 bg-brand-cream border border-brand-ink text-xs font-bold text-brand-ink focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-brand-ink/70 mb-1">
                {t('contactEmail')}
              </label>
              <input
                type="email"
                value={applicantEmail}
                onChange={(e) => setApplicantEmail(e.target.value)}
                className="w-full p-2.5 bg-brand-cream border border-brand-ink text-xs font-mono text-brand-ink focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-brand-ink/70 mb-1">
                {t('phoneNumber')}
              </label>
              <input
                type="text"
                value={applicantPhone}
                onChange={(e) => setApplicantPhone(e.target.value)}
                className="w-full p-2.5 bg-brand-cream border border-brand-ink text-xs font-bold text-brand-ink focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-brand-ink/70 mb-1">
                {t('locationRegion')}
              </label>
              <input
                type="text"
                value={applicantLocation}
                onChange={(e) => setApplicantLocation(e.target.value)}
                className="w-full p-2.5 bg-brand-cream border border-brand-ink text-xs font-bold text-brand-ink focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button variant="outline" size="sm" type="submit" disabled={isSavingAppInfo}>
              {isSavingAppInfo ? t('saving') : t('saveChanges')}
            </Button>
            {appInfoSaved && (
              <span className="text-xs font-bold text-green-700 flex items-center gap-1">
                <Check className="w-4 h-4" /> {t('appCoordsSaved')}
              </span>
            )}
          </div>
        </form>
      </div>

      {/* Verified Destination & Submission Pipeline Gate */}
      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-6 sm:p-8 shadow-editorial space-y-6">
        <div className="border-b border-brand-ink/15 pb-3">
          <h2 className="font-display text-2xl font-bold uppercase text-brand-ink">
            {t('officialDestinationTitle')}
          </h2>
          <p className="text-xs text-brand-ink/70">
            {t('officialDestinationDesc')}
          </p>
        </div>

        <div className="p-4 bg-brand-cream border border-brand-ink/30 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase text-brand-ink block">
                {t('destinationLabel', { company: job.companyName || job.company })}
              </span>
              <span className="text-[11px] font-mono text-brand-ink/70 break-all">
                URL: {job.applyUrl || job.sourceUrl || t('officialPortalFallback')}
              </span>
            </div>
            <Badge variant="yellow">{t('verifiedDestination')}</Badge>
          </div>

          <p className="text-[11px] text-brand-ink/80 leading-relaxed font-medium">
            {t('continueNotice')}
          </p>

          <div className="pt-2">
            <Button
              variant="primary"
              size="lg"
              onClick={handleOpenOfficialApplication}
              disabled={!selectedResume}
              className="text-sm font-bold uppercase"
            >
              {t('continueToOfficialApp')} <ExternalLink className="w-4 h-4 ml-2 inline" />
            </Button>
          </div>
        </div>

        {/* Duplicate Application Protection Banner */}
        {existingApp && existingApp.status !== 'SAVED' && existingApp.status !== 'DRAFT' && (
          <div className="p-4 bg-brand-yellow/30 border-[1.5px] border-brand-ink space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-orange block">
                  {t('existingAppDetected')}
                </span>
                <h3 className="font-display text-base font-bold uppercase text-brand-ink">
                  {t('existingAppHeading')}
                </h3>
                <p className="text-xs text-brand-ink/75">
                  {t('existingAppStatusPrefix')} <strong className="uppercase">{existingApp.status}</strong> &bull; {t('existingAppResumePrefix')} <strong>{existingApp.resumeTitle || existingApp.resumeVersionId || t('historicalLabel')}</strong>
                </p>
              </div>
              <Link href={ROUTES.app.applications.detail(existingApp.id)}>
                <Button variant="primary" size="sm" className="text-xs uppercase shrink-0">
                  {t('viewApplicationRecord')}
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Phase 14: After returning manual submission confirmation */}
        {hasOpenedDestination && !submissionConfirmed && (
          <div className="p-5 bg-brand-yellow/30 border border-brand-ink space-y-3">
            <h3 className="font-display text-lg font-bold uppercase text-brand-ink">
              {t('didCompletePrompt')}
            </h3>
            <p className="text-xs text-brand-ink/80">
              {t('didCompleteDesc')}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmSubmission}
                className="text-xs font-bold uppercase"
              >
                {t('yesApplied')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReturnStatusResponse('NOT_YET')}
                className={`text-xs uppercase ${returnStatusResponse === 'NOT_YET' ? 'border-brand-orange bg-brand-cream' : ''}`}
              >
                {t('notYet')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReturnStatusResponse('NOT_SURE')}
                className={`text-xs uppercase ${returnStatusResponse === 'NOT_SURE' ? 'border-brand-orange bg-brand-cream' : ''}`}
              >
                {t('notSure')}
              </Button>
              <Link href={ROUTES.app.applications.home}>
                <Button variant="secondary" size="sm" className="text-xs">
                  {t('viewInPipelineTracker')}
                </Button>
              </Link>
            </div>

            {returnStatusResponse === 'NOT_YET' && (
              <div className="p-3 bg-brand-paper border border-brand-ink/30 text-xs text-brand-ink/80 space-y-1">
                <strong>{t('notYetTitle')}</strong> {t('notYetDesc')}
              </div>
            )}

            {returnStatusResponse === 'NOT_SURE' && (
              <div className="p-3 bg-brand-paper border border-brand-ink/30 text-xs text-brand-ink/80 space-y-1">
                <strong>{t('notSureTitle')}</strong> {t('notSureDesc', { company: job.companyName || job.company })}
              </div>
            )}
          </div>
        )}

        {submissionConfirmed && (
          <div className="p-4 bg-green-50 border border-green-700 text-green-900 space-y-2">
            <div className="font-bold text-xs uppercase flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-green-700" /> {t('confirmedLoggedTitle')}
            </div>
            <p className="text-[11px] leading-relaxed">
              {t('confirmedLoggedDesc', {
                jobTitle: job.title,
                company: job.companyName || job.company,
                resumeTitle: selectedResume?.title || '',
              })}
            </p>
            <div className="pt-1">
              <Link href={ROUTES.app.applications.home}>
                <Button variant="outline" size="sm" className="text-xs font-bold uppercase">
                  {t('openPipelineTracker')}
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
