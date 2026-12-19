'use client';

import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import React, { useState, useMemo } from 'react';

import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  FileText,
  Building2,
  MapPin,
  Briefcase,
  TrendingUp,
  RefreshCw,
  Calendar,
  XCircle,
  Share2,
  Eye,
  ShieldCheck,
  ChevronRight,
  Info
} from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ApplicationStore,
  ApplicationRecord,
  ApplicationStatus,
  OutcomeSourceType,
  RejectionReasonCategory,
  WithdrawalReasonCategory,
  OfferDeclineReasonCategory,
} from '@/lib/applications';
import { ResumeStore } from '@/lib/resume/resume-store';

const REJECTION_CATEGORIES: { id: RejectionReasonCategory; label: string }[] = [
  { id: 'TECHNICAL_INTERVIEW', label: 'Technical Interview' },
  { id: 'SKILL_REQUIREMENT', label: 'Specific Skill Requirement' },
  { id: 'EXPERIENCE_REQUIREMENT', label: 'Years of Experience Requirement' },
  { id: 'EDUCATION_REQUIREMENT', label: 'Education / Degree Requirement' },
  { id: 'RESUME_NOT_SELECTED', label: 'Resume / ATS Screening Not Selected' },
  { id: 'ASSESSMENT_NOT_PASSED', label: 'Online Assessment / Code Signal' },
  { id: 'BEHAVIORAL_INTERVIEW', label: 'Behavioral / Culture Alignment' },
  { id: 'HR_INTERVIEW', label: 'HR / Managerial Round' },
  { id: 'ROLE_MISMATCH', label: 'Role Scope Mismatch' },
  { id: 'POSITION_FILLED', label: 'Position Filled by Other Candidate' },
  { id: 'HIRING_FREEZE', label: 'Hiring Freeze / Headcount Paused' },
  { id: 'LOCATION_REQUIREMENT', label: 'Location / Relocation Requirement' },
  { id: 'WORK_AUTHORIZATION', label: 'Work Authorization / Visa' },
  { id: 'SALARY_MISMATCH', label: 'Salary Expectation Mismatch' },
  { id: 'UNKNOWN', label: 'No Specific Category Disclosed' },
  { id: 'OTHER', label: 'Other Reason' },
];

const WITHDRAWAL_CATEGORIES: { id: WithdrawalReasonCategory; label: string }[] = [
  { id: 'ACCEPTED_ANOTHER_OFFER', label: 'Accepted another offer' },
  { id: 'FOUND_ANOTHER_OPPORTUNITY', label: 'Found another opportunity' },
  { id: 'ROLE_MISMATCH', label: 'Role no longer matches career goal' },
  { id: 'SALARY_NOT_SUITABLE', label: 'Salary not suitable' },
  { id: 'LOCATION_NOT_SUITABLE', label: 'Location not suitable' },
  { id: 'WORK_MODE_NOT_SUITABLE', label: 'Work mode not suitable' },
  { id: 'PERSONAL_REASON', label: 'Personal / family reason' },
  { id: 'CONTINUING_EDUCATION', label: 'Continuing education / degree' },
  { id: 'MISTAKE_SUBMISSION', label: 'Application submitted by mistake' },
  { id: 'NO_LONGER_INTERESTED', label: 'No longer interested in company' },
  { id: 'OTHER', label: 'Other reason' },
];

const DECLINE_CATEGORIES: { id: OfferDeclineReasonCategory; label: string }[] = [
  { id: 'ANOTHER_OFFER', label: 'Accepted a competing offer' },
  { id: 'SALARY', label: 'Compensation / benefits below expectation' },
  { id: 'LOCATION', label: 'Location / commute constraints' },
  { id: 'WORK_MODE', label: 'In-office vs remote work mode preference' },
  { id: 'ROLE_MISMATCH', label: 'Role responsibilities differed from expectation' },
  { id: 'CAREER_DIRECTION', label: 'Pursuing different career track' },
  { id: 'PERSONAL_REASON', label: 'Personal reasons' },
  { id: 'OTHER', label: 'Other reason' },
];

export default function ApplicationDetailPage() {
  const t = useTranslations('Applications');
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const { state, updateApplicationStatus } = useCandidateState();

  // Find targeted application
  const application: ApplicationRecord | null = useMemo(() => {
    const fromState = state.applications.find((a) => a.id === id);
    if (fromState) return fromState;
    return ApplicationStore.getApplicationById(id);
  }, [state.applications, id]);

  // Modals & form state
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState<ApplicationStatus>('SCREENING');
  const [rejectionSource, setRejectionSource] = useState<OutcomeSourceType>('EMPLOYER_EMAIL');
  const [rejectionCategory, setRejectionCategory] = useState<RejectionReasonCategory>('TECHNICAL_INTERVIEW');
  const [rejectionReasonText, setRejectionReasonText] = useState('');
  const [hasNoRejectionReason, setHasNoRejectionReason] = useState(false);

  const [withdrawalCategory, setWithdrawalCategory] = useState<WithdrawalReasonCategory>('ACCEPTED_ANOTHER_OFFER');
  const [withdrawalNotes, setWithdrawalNotes] = useState('');

  const [offerDetails, setOfferDetails] = useState('');
  const [offerJoiningDate, setOfferJoiningDate] = useState('');
  const [offerDeclineReason, setOfferDeclineReason] = useState<OfferDeclineReasonCategory>('ANOTHER_OFFER');

  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpNotes, setFollowUpNotes] = useState('');

  const [isResumePreviewOpen, setIsResumePreviewOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');

  // Resume used for this application
  const resumeUsed = useMemo(() => {
    if (!application?.resumeVersionId) return null;
    const versions = ResumeStore.getVersions();
    return versions.find((v) => v.id === application.resumeVersionId) || null;
  }, [application?.resumeVersionId]);

  // L2H Observations on candidate gaps
  const l2hObservations = useMemo(() => {
    return ApplicationStore.synthesizeObservations(
      state.applications.length > 0 ? state.applications : application ? [application] : [],
      state.skills
    );
  }, [state.applications, state.skills, application]);

  if (!application) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Link href={ROUTES.app.applications.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {t('backToApplicationHub')}
        </Link>
        <div className="bg-brand-paper border-[1.5px] border-brand-ink p-8 text-center shadow-editorial space-y-3">
          <AlertCircle className="w-8 h-8 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase tracking-tight text-brand-ink font-bold">
            {t('recordNotFoundTitle')}
          </h2>
          <p className="text-xs text-brand-ink/70">
            {t('recordNotFoundDesc', { id })}
          </p>
          <div className="pt-2">
            <Link href={ROUTES.app.applications.home}>
              <Button variant="primary" size="sm">
                {t('viewActiveTracker')}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Next Best Action logic
  const getNextBestAction = () => {
    switch (application.status) {
      case 'SAVED':
      case 'DRAFT':
        return {
          title: t('nbaPrepareTitle'),
          desc: t('nbaPrepareDesc'),
          actionLabel: t('nbaPrepareAction'),
          actionUrl: ROUTES.app.opportunities.apply(application.opportunityId),
        };
      case 'APPLICATION_STARTED':
        return {
          title: t('nbaConfirmTitle'),
          desc: t('nbaConfirmDesc'),
          actionLabel: t('nbaConfirmAction'),
          actionModal: 'APPLIED',
        };
      case 'APPLIED':
        return {
          title: t('nbaAppliedTitle'),
          desc: t('nbaAppliedDesc'),
          actionLabel: t('nbaAppliedAction'),
          openFollowUp: true,
        };
      case 'SCREENING':
      case 'ASSESSMENT':
        return {
          title: t('nbaScreeningTitle'),
          desc: t('nbaScreeningDesc'),
          actionLabel: t('nbaScreeningAction'),
          actionUrl: ROUTES.app.skills.analysis,
        };
      case 'INTERVIEW':
        return {
          title: t('nbaInterviewTitle'),
          desc: t('nbaInterviewDesc'),
          actionLabel: t('nbaInterviewAction'),
          actionUrl: ROUTES.app.interview.home,
        };
      case 'OFFER':
        return {
          title: t('nbaOfferTitle'),
          desc: t('nbaOfferDesc'),
          actionLabel: t('nbaOfferAction'),
          actionModal: 'OFFER_ACCEPTED',
        };
      case 'REJECTED':
        return {
          title: t('nbaRejectedTitle'),
          desc: t('nbaRejectedDesc'),
          actionLabel: t('nbaRejectedAction'),
          actionUrl: ROUTES.app.improve.home,
        };
      default:
        return {
          title: t('nbaDefaultTitle'),
          desc: t('nbaDefaultDesc'),
          actionLabel: t('nbaDefaultAction'),
          actionUrl: ROUTES.app.opportunities.jobs,
        };
    }
  };

  const nextAction = getNextBestAction();

  const handleOpenStatusModal = (status: ApplicationStatus) => {
    setTargetStatus(status);
    setIsStatusModalOpen(true);
  };

  const handleExecuteStatusUpdate = async () => {
    setIsSubmitting(true);

    let effectiveReasonText = rejectionReasonText.trim();
    if (hasNoRejectionReason) {
      effectiveReasonText = 'Employer did not provide a reason.';
    }

    await updateApplicationStatus({
      applicationId: application.id,
      newStatus: targetStatus,
      reasonCategory:
        targetStatus === 'REJECTED'
          ? rejectionCategory
          : targetStatus === 'WITHDRAWN'
          ? withdrawalCategory
          : targetStatus === 'OFFER_DECLINED'
          ? offerDeclineReason
          : undefined,
      reasonText:
        targetStatus === 'REJECTED'
          ? effectiveReasonText
          : targetStatus === 'WITHDRAWN'
          ? withdrawalNotes
          : undefined,
      sourceType:
        targetStatus === 'REJECTED'
          ? rejectionSource
          : targetStatus === 'WITHDRAWN'
          ? 'CANDIDATE_REPORTED'
          : targetStatus === 'OFFER_DECLINED'
          ? 'CANDIDATE_REPORTED'
          : 'CANDIDATE_REPORTED',
      sourceConfidence: 'CONFIRMED',
      offerDetails: targetStatus === 'OFFER' ? offerDetails : undefined,
      joiningDate: targetStatus === 'OFFER_ACCEPTED' ? offerJoiningDate : undefined,
    });

    setIsSubmitting(false);
    setIsStatusModalOpen(false);
    setActionSuccessMsg(t('statusUpdatedMsg', { status: targetStatus }));
    setTimeout(() => setActionSuccessMsg(''), 4000);
  };

  const handleSaveFollowUp = async () => {
    if (!followUpDate) return;
    setIsSubmitting(true);
    ApplicationStore.setFollowUp(application.id, followUpDate, followUpNotes);
    await updateApplicationStatus({
      applicationId: application.id,
      newStatus: application.status,
      followUpDate,
      followUpNotes,
    });
    setIsSubmitting(false);
    setIsFollowUpModalOpen(false);
    setActionSuccessMsg(t('followUpSavedMsg'));
    setTimeout(() => setActionSuccessMsg(''), 4000);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Top Breadcrumb Navigation */}
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.applications.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {t('backToApplicationsPipeline')}
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-brand-ink/60">
            {t('auditIdLabel')} <strong className="text-brand-ink">{application.id}</strong>
          </span>
        </div>
      </div>

      {actionSuccessMsg && (
        <div className="p-3 bg-green-50 border border-green-700 text-green-900 text-xs font-bold flex items-center gap-2 shadow-editorial-sm">
          <CheckCircle2 className="w-4 h-4 text-green-700" /> {actionSuccessMsg}
        </div>
      )}

      {/* Main Application Header Card */}
      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-6 sm:p-8 shadow-editorial space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-brand-ink/15 pb-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="editorial-badge bg-brand-cream text-brand-ink text-xs font-bold uppercase">
                {application.company}
              </span>
              <Badge variant={application.status === 'OFFER' ? 'yellow' : application.status === 'REJECTED' ? 'rose' : 'default'}>
                {application.status === 'APPLICATION_STARTED' ? 'APPLICATION STARTED' : application.status}
              </Badge>
              {application.source && (
                <span className="text-[11px] font-mono text-brand-ink/60">
                  {t('sourceLabel')} {application.source}
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl uppercase tracking-tight text-brand-ink font-bold">
              {application.title}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-xs text-brand-ink/75 pt-1">
              {application.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-brand-ink/60" /> {application.location}
                </span>
              )}
              {application.workMode && (
                <span>&bull; {application.workMode}</span>
              )}
              {application.appliedDate && (
                <span>&bull; {t('appliedPrefix')} <strong>{application.appliedDate}</strong></span>
              )}
              <span>&bull; {t('lastStatusUpdateLabel')} <strong>{new Date(application.lastStatusChangeAt || application.updatedAt).toLocaleDateString()}</strong></span>
            </div>
          </div>

          {/* Status Transition Action Buttons */}
          <div className="shrink-0 flex flex-wrap gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleOpenStatusModal('SCREENING')}
              className="text-xs font-bold uppercase"
            >
              {t('updateStatusBtn')}
            </Button>
            {application.status !== 'WITHDRAWN' && application.status !== 'REJECTED' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleOpenStatusModal('WITHDRAWN')}
                className="text-xs uppercase"
              >
                {t('withdrawBtn')}
              </Button>
            )}
          </div>
        </div>

        {/* 4-Box Key Signals Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Resume Used (Permanent historical snapshot) */}
          <div className="p-4 bg-brand-cream border border-brand-ink/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">{t('resumeUsedLabel')}</span>
              <FileText className="w-4 h-4 text-brand-orange" />
            </div>
            <div className="font-display text-lg font-bold uppercase text-brand-ink truncate">
              {application.resumeTitle || (resumeUsed ? resumeUsed.title : t('historicalSnapshot'))}
            </div>
            <p className="text-[10px] text-brand-ink/65 leading-tight">
              {t('permanentlyLockedNote')}
            </p>
            {resumeUsed && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsResumePreviewOpen(true)}
                className="w-full text-[11px] py-1 mt-1"
              >
                <Eye className="w-3 h-3 mr-1 inline" /> {t('viewResumeBtn')}
              </Button>
            )}
          </div>

          {/* 2. L2H Compatibility */}
          <div className="p-4 bg-brand-cream border border-brand-ink/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">{t('l2hCompatibilityLabel')}</span>
              <TrendingUp className="w-4 h-4 text-brand-orange" />
            </div>
            <div className="font-display text-2xl font-bold text-brand-orange">
              {application.compatibilityScore !== undefined ? `${application.compatibilityScore}%` : 'N/A'}
            </div>
            <p className="text-[10px] text-brand-ink/70 leading-tight">
              {t('compatibilityNote')}
            </p>
          </div>

          {/* 3. Verified Eligibility */}
          <div className="p-4 bg-brand-cream border border-brand-ink/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">{t('eligibilityLabel')}</span>
              <ShieldCheck className="w-4 h-4 text-brand-ink/60" />
            </div>
            <div className={`font-display text-lg font-bold uppercase ${application.eligibilityStatus === 'ELIGIBLE' ? 'text-green-700' : 'text-brand-ink'}`}>
              {application.eligibilityStatus ? application.eligibilityStatus.replace(/_/g, ' ') : t('notEvaluated')}
            </div>
            <p className="text-[10px] text-brand-ink/65 leading-tight">
              {t('eligibilityNote')}
            </p>
          </div>

          {/* 4. Employer Application Destination */}
          <div className="p-4 bg-brand-cream border border-brand-ink/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase text-brand-ink/60">{t('destinationLabel')}</span>
              <ExternalLink className="w-4 h-4 text-brand-ink/60" />
            </div>
            <div className="font-display text-sm font-bold uppercase text-brand-ink truncate">
              {t('companyPortalSuffix', { company: application.company })}
            </div>
            <p className="text-[10px] text-brand-ink/65 leading-tight">
              {t('destinationNote')}
            </p>
            {application.applyUrl ? (
              <a
                href={application.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block pt-1"
              >
                <Button variant="outline" size="sm" className="w-full text-[11px] py-1">
                  {t('openDestinationBtn')} <ExternalLink className="w-3 h-3 ml-1 inline" />
                </Button>
              </a>
            ) : (
              <span className="text-[11px] text-brand-ink/50 italic block pt-1">{t('urlNotRegistered')}</span>
            )}
          </div>
        </div>

        {/* Outcome Feedback Block (Strict Distinction: Employer vs Candidate-Reported) */}
        {application.status === 'REJECTED' && (
          <div className="p-5 bg-brand-paper border-[1.5px] border-brand-rose space-y-3">
            <div className="flex items-center justify-between border-b border-brand-rose/30 pb-2">
              <div className="flex items-center gap-2">
                <XCircle className="w-5 h-5 text-brand-rose" />
                <h3 className="font-display text-xl font-bold uppercase text-brand-rose">
                  {t('applicationRejectedTitle')}
                </h3>
              </div>
              <span className="text-xs font-mono text-brand-ink/70 uppercase">
                {t('sourceLabel')} <strong>{application.outcomeSourceType || 'CANDIDATE_REPORTED'}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-brand-ink/60 block">{t('statedReasonLabel')}</span>
                <p className="font-medium text-brand-ink mt-0.5 text-sm">
                  {application.outcomeReason || t('employerNoReasonDefault')}
                </p>
              </div>

              {application.outcomeReasonCategory && (
                <div>
                  <span className="text-[10px] font-bold uppercase text-brand-ink/60 block">{t('categoryLabel')}</span>
                  <p className="font-bold uppercase text-brand-ink mt-0.5">
                    {application.outcomeReasonCategory.replace(/_/g, ' ')}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-2 flex items-center justify-between border-t border-brand-rose/20">
              <p className="text-[11px] text-brand-ink/80 italic">
                {application.outcomeSourceType === 'EMPLOYER_CONFIRMED' || application.outcomeSourceType === 'EMPLOYER_EMAIL'
                  ? t('employerConfirmedReasonNote')
                  : t('candidateReportedReasonNote')}
              </p>
              <Link href={ROUTES.app.improve.home}>
                <Button variant="accent" size="sm" className="text-xs">
                  <RefreshCw className="w-3.5 h-3.5 mr-1 inline" /> {t('launchRetrainingLoop')}
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Withdrawal Details Block */}
        {application.status === 'WITHDRAWN' && (
          <div className="p-5 bg-brand-cream border-[1.5px] border-brand-ink space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold uppercase text-brand-ink">
                {t('candidateWithdrawalRecord')}
              </h3>
              <span className="text-[10px] font-mono text-brand-ink/60 uppercase">
                {t('sourceLabel')} CANDIDATE_REPORTED
              </span>
            </div>
            <p className="text-brand-ink">
              {t('reasonPrefix')} <strong>{application.withdrawalReasonCategory?.replace(/_/g, ' ') || t('personalReasonFallback')}</strong>
            </p>
            {application.withdrawalReasonText && (
              <p className="text-brand-ink/80">
                {t('notesPrefix')} {application.withdrawalReasonText}
              </p>
            )}
          </div>
        )}

        {/* Offer Details Block */}
        {(application.status === 'OFFER' || application.status === 'OFFER_ACCEPTED') && (
          <div className="p-5 bg-brand-cream border-[1.5px] border-green-700 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold uppercase text-green-800">
                {t('offerReceivedTitle')} 🎉
              </h3>
              <Badge variant="yellow">{application.status}</Badge>
            </div>
            {application.offerDetails && (
              <p className="text-brand-ink">
                {t('detailsPrefix')} <strong>{application.offerDetails}</strong>
              </p>
            )}
            {application.joiningDate && (
              <p className="text-brand-ink">
                {t('targetJoiningDatePrefix')} <strong>{application.joiningDate}</strong>
              </p>
            )}
          </div>
        )}

        {/* L2H Improvement Observation Panel (Clearly separated from employer reason!) */}
        {l2hObservations.length > 0 && (
          <div className="p-5 bg-brand-cream border border-brand-ink/30 space-y-3">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-brand-orange" />
              <h3 className="font-display text-base font-bold uppercase text-brand-ink">
                {t('l2hCompetencyObservation')}
              </h3>
            </div>
            <p className="text-xs text-brand-ink/80 leading-relaxed">
              {l2hObservations[0].observationNote}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-brand-ink/15">
              <span className="text-[11px] font-bold text-brand-orange uppercase">
                {t('l2hObservationDisclaimer')}
              </span>
              <Link href={l2hObservations[0].actionUrl}>
                <Button variant="outline" size="sm" className="text-xs">
                  {l2hObservations[0].suggestedAction} →
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Next Best Action Card */}
        <div className="p-5 bg-brand-paper border-[1.5px] border-brand-ink shadow-editorial-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="editorial-badge bg-brand-orange text-white text-[10px]">
              {t('recommendedNextAction')}
            </span>
            <h4 className="font-display text-xl font-bold uppercase text-brand-ink">
              {nextAction.title}
            </h4>
            <p className="text-xs text-brand-ink/75 max-w-xl">
              {nextAction.desc}
            </p>
          </div>

          <div className="shrink-0">
            {nextAction.actionUrl ? (
              <Link href={nextAction.actionUrl}>
                <Button variant="primary" size="sm" className="text-xs uppercase font-bold">
                  {nextAction.actionLabel} →
                </Button>
              </Link>
            ) : nextAction.openFollowUp ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsFollowUpModalOpen(true)}
                className="text-xs uppercase font-bold"
              >
                {nextAction.actionLabel}
              </Button>
            ) : nextAction.actionModal ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleOpenStatusModal(nextAction.actionModal as ApplicationStatus)}
                className="text-xs uppercase font-bold"
              >
                {nextAction.actionLabel}
              </Button>
            ) : null}
          </div>
        </div>

        {/* Application Timeline Audit Trail */}
        <div className="space-y-4 pt-4 border-t border-brand-ink/15">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-brand-ink" />
              <h3 className="font-display text-2xl font-bold uppercase text-brand-ink">
                {t('timelineTitle')}
              </h3>
            </div>
            <span className="text-xs font-mono text-brand-ink/60">
              {t('historicalEventsLogged', { count: application.events.length })}
            </span>
          </div>

          <div className="space-y-3">
            {application.events.length === 0 ? (
              <div className="p-4 bg-brand-cream border border-brand-ink/20 text-xs text-brand-ink/60 italic text-center">
                {t('noIntermediateEvents')}
              </div>
            ) : (
              application.events.map((ev, idx) => (
                <div
                  key={ev.id || idx}
                  className="p-4 bg-brand-cream border border-brand-ink/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold uppercase text-brand-ink">
                        {ev.eventType.replace(/_/g, ' ')}
                      </span>
                      {ev.newStatus && (
                        <Badge variant="default" className="text-[10px] py-0">
                          {ev.newStatus}
                        </Badge>
                      )}
                      <span className="text-[10px] font-mono text-brand-ink/60">
                        {new Date(ev.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-brand-ink/80 leading-relaxed font-medium">
                      {ev.description}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className="text-[10px] font-mono text-brand-ink/60 uppercase block">
                      {t('sourceLabel')} {ev.sourceType}
                    </span>
                    <span className="text-[10px] font-mono text-brand-orange uppercase block">
                      {t('confidencePrefix')} {ev.sourceConfidence}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* MODAL 1: STATUS UPDATE DIALOG */}
      {isStatusModalOpen && (
        <div className="fixed inset-0 z-50 bg-brand-ink/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-brand-paper border-[2px] border-brand-ink p-6 max-w-lg w-full shadow-editorial space-y-5">
            <div className="flex items-center justify-between border-b border-brand-ink/20 pb-3">
              <h3 className="font-display text-xl font-bold uppercase text-brand-ink">
                {t('updateAppStatusModalTitle')}
              </h3>
              <button
                onClick={() => setIsStatusModalOpen(false)}
                className="text-brand-ink/60 hover:text-brand-ink font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold uppercase text-brand-ink/70 mb-1">
                  {t('targetStatusLabel')}
                </label>
                <select
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value as ApplicationStatus)}
                  className="w-full p-2.5 bg-brand-cream border border-brand-ink font-bold uppercase text-xs text-brand-ink focus:outline-none"
                >
                  <option value="APPLIED">APPLIED</option>
                  <option value="SCREENING">SCREENING</option>
                  <option value="ASSESSMENT">ASSESSMENT</option>
                  <option value="INTERVIEW">INTERVIEW</option>
                  <option value="OFFER">OFFER</option>
                  <option value="OFFER_ACCEPTED">OFFER ACCEPTED</option>
                  <option value="OFFER_DECLINED">OFFER DECLINED</option>
                  <option value="REJECTED">REJECTED</option>
                  <option value="WITHDRAWN">WITHDRAWN</option>
                  <option value="CLOSED">CLOSED</option>
                  <option value="EXPIRED">EXPIRED</option>
                </select>
              </div>

              {/* Conditional Form: REJECTED */}
              {targetStatus === 'REJECTED' && (
                <div className="p-3 bg-brand-cream border border-brand-rose space-y-3">
                  <div>
                    <label className="block font-bold uppercase text-brand-ink/70 mb-1">
                      {t('whoProvidedOutcomeLabel')}
                    </label>
                    <select
                      value={rejectionSource}
                      onChange={(e) => setRejectionSource(e.target.value as OutcomeSourceType)}
                      className="w-full p-2 bg-brand-paper border border-brand-ink text-xs focus:outline-none"
                    >
                      <option value="EMPLOYER_EMAIL">EMPLOYER_EMAIL</option>
                      <option value="EMPLOYER_PORTAL">EMPLOYER_PORTAL</option>
                      <option value="EMPLOYER_CONFIRMED">EMPLOYER_CONFIRMED</option>
                      <option value="CANDIDATE_REPORTED">CANDIDATE_REPORTED</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold uppercase text-brand-ink/70 mb-1">
                      {t('rejectionCategoryLabel')}
                    </label>
                    <select
                      value={rejectionCategory}
                      onChange={(e) => setRejectionCategory(e.target.value as RejectionReasonCategory)}
                      className="w-full p-2 bg-brand-paper border border-brand-ink text-xs focus:outline-none"
                    >
                      {REJECTION_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="noReason"
                        checked={hasNoRejectionReason}
                        onChange={(e) => setHasNoRejectionReason(e.target.checked)}
                      />
                      <label htmlFor="noReason" className="font-bold text-brand-ink/80">
                        {t('employerNoReasonCheckbox')}
                      </label>
                    </div>

                    {!hasNoRejectionReason && (
                      <div>
                        <label className="block font-bold uppercase text-brand-ink/70 mb-1">
                          {t('employerFeedbackTextLabel')}
                        </label>
                        <input
                          type="text"
                          value={rejectionReasonText}
                          onChange={(e) => setRejectionReasonText(e.target.value)}
                          placeholder={t('employerFeedbackPlaceholder')}
                          className="w-full p-2 bg-brand-paper border border-brand-ink text-xs focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Conditional Form: WITHDRAWN */}
              {targetStatus === 'WITHDRAWN' && (
                <div className="p-3 bg-brand-cream border border-brand-ink space-y-3">
                  <div>
                    <label className="block font-bold uppercase text-brand-ink/70 mb-1">
                      {t('whyWithdrawingLabel')}
                    </label>
                    <select
                      value={withdrawalCategory}
                      onChange={(e) => setWithdrawalCategory(e.target.value as WithdrawalReasonCategory)}
                      className="w-full p-2 bg-brand-paper border border-brand-ink text-xs focus:outline-none"
                    >
                      {WITHDRAWAL_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold uppercase text-brand-ink/70 mb-1">
                      {t('additionalDetailsOptional')}
                    </label>
                    <input
                      type="text"
                      value={withdrawalNotes}
                      onChange={(e) => setWithdrawalNotes(e.target.value)}
                      placeholder={t('withdrawalNotesPlaceholder')}
                      className="w-full p-2 bg-brand-paper border border-brand-ink text-xs focus:outline-none"
                    >
                    </input>
                  </div>
                </div>
              )}

              {/* Conditional Form: OFFER */}
              {targetStatus === 'OFFER' && (
                <div className="p-3 bg-brand-cream border border-brand-ink space-y-3">
                  <div>
                    <label className="block font-bold uppercase text-brand-ink/70 mb-1">
                      {t('offerDetailsLabel')}
                    </label>
                    <input
                      type="text"
                      value={offerDetails}
                      onChange={(e) => setOfferDetails(e.target.value)}
                      placeholder={t('offerDetailsPlaceholder')}
                      className="w-full p-2 bg-brand-paper border border-brand-ink text-xs focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Conditional Form: OFFER_ACCEPTED */}
              {targetStatus === 'OFFER_ACCEPTED' && (
                <div className="p-3 bg-brand-cream border border-brand-ink space-y-3">
                  <div>
                    <label className="block font-bold uppercase text-brand-ink/70 mb-1">
                      {t('targetJoiningDateLabel')}
                    </label>
                    <input
                      type="date"
                      value={offerJoiningDate}
                      onChange={(e) => setOfferJoiningDate(e.target.value)}
                      className="w-full p-2 bg-brand-paper border border-brand-ink text-xs focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Conditional Form: OFFER_DECLINED */}
              {targetStatus === 'OFFER_DECLINED' && (
                <div className="p-3 bg-brand-cream border border-brand-ink space-y-3">
                  <div>
                    <label className="block font-bold uppercase text-brand-ink/70 mb-1">
                      {t('whyDeclineOfferLabel')}
                    </label>
                    <select
                      value={offerDeclineReason}
                      onChange={(e) => setOfferDeclineReason(e.target.value as OfferDeclineReasonCategory)}
                      className="w-full p-2 bg-brand-paper border border-brand-ink text-xs focus:outline-none"
                    >
                      {DECLINE_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-brand-ink/20">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsStatusModalOpen(false)}
                disabled={isSubmitting}
              >
                {t('cancelBtn')}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleExecuteStatusUpdate}
                disabled={isSubmitting}
                className="font-bold uppercase"
              >
                {isSubmitting ? t('savingBtn') : t('confirmStatusUpdateBtn')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: FOLLOW-UP REMINDER DIALOG */}
      {isFollowUpModalOpen && (
        <div className="fixed inset-0 z-50 bg-brand-ink/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-brand-paper border-[2px] border-brand-ink p-6 max-w-md w-full shadow-editorial space-y-4">
            <div className="flex items-center justify-between border-b border-brand-ink/20 pb-3">
              <h3 className="font-display text-xl font-bold uppercase text-brand-ink">
                {t('scheduleFollowUpTitle')}
              </h3>
              <button
                onClick={() => setIsFollowUpModalOpen(false)}
                className="text-brand-ink/60 hover:text-brand-ink font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold uppercase text-brand-ink/70 mb-1">
                  {t('followUpDateLabel')}
                </label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full p-2 bg-brand-cream border border-brand-ink text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold uppercase text-brand-ink/70 mb-1">
                  {t('followUpNotesLabel')}
                </label>
                <textarea
                  value={followUpNotes}
                  onChange={(e) => setFollowUpNotes(e.target.value)}
                  placeholder={t('followUpNotesPlaceholder')}
                  rows={3}
                  className="w-full p-2 bg-brand-cream border border-brand-ink text-xs focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-brand-ink/20">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsFollowUpModalOpen(false)}
              >
                {t('cancelBtn')}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveFollowUp}
                disabled={!followUpDate || isSubmitting}
                className="font-bold uppercase"
              >
                {isSubmitting ? t('savingBtn') : t('setReminderBtn')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: RESUME DOCUMENT VIEWER */}
      {isResumePreviewOpen && resumeUsed && (
        <div className="fixed inset-0 z-50 bg-brand-ink/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-brand-paper border-[2px] border-brand-ink p-6 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-editorial space-y-4">
            <div className="flex items-center justify-between border-b border-brand-ink/20 pb-3">
              <div>
                <span className="editorial-badge bg-brand-cream text-brand-ink text-[10px]">
                  {t('versionBadge', { num: resumeUsed.versionNumber })}
                </span>
                <h3 className="font-display text-xl font-bold uppercase text-brand-ink">
                  {resumeUsed.title}
                </h3>
              </div>
              <button
                onClick={() => setIsResumePreviewOpen(false)}
                className="text-brand-ink/60 hover:text-brand-ink font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 p-4 bg-brand-cream border border-brand-ink/20 text-xs">
              <div className="border-b border-brand-ink/15 pb-2">
                <span className="text-[10px] font-bold uppercase text-brand-ink/60 block">{t('documentDetailsLabel')}</span>
                <p className="font-bold text-brand-ink">{t('filenamePrefix')} {resumeUsed.fileName}</p>
                <p className="text-[11px] text-brand-ink/70">{t('uploadedPrefix')} {new Date(resumeUsed.createdAt).toLocaleString()}</p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-brand-ink/60 block mb-1">{t('extractedSummaryLabel')}</span>
                <p className="font-medium text-brand-ink leading-relaxed">
                  {resumeUsed.parsedData?.summary || t('defaultResumeSummary')}
                </p>
              </div>

              {resumeUsed.parsedData?.extractedSkills && (
                <div>
                  <span className="text-[10px] font-bold uppercase text-brand-ink/60 block mb-1">{t('identifiedSkillsLabel')}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {resumeUsed.parsedData.extractedSkills.map((sk, i) => (
                      <span key={i} className="px-2 py-0.5 bg-brand-paper border border-brand-ink/30 font-mono text-[10px]">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <span className="text-[10px] font-bold uppercase text-brand-ink/60 block mb-1">{t('rawContentPreviewLabel')}</span>
                <pre className="p-3 bg-brand-paper border border-brand-ink/30 text-[11px] font-mono whitespace-pre-wrap max-h-48 overflow-y-auto text-brand-ink/80">
                  {resumeUsed.rawText?.slice(0, 1500) || t('noTextExtracted')}
                </pre>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-brand-ink/20">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsResumePreviewOpen(false)}
              >
                {t('closePreviewBtn')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
