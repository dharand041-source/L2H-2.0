'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Flag,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { OpportunityItem } from '@/lib/data/opportunities-data';
import { OpportunityReportRecord } from '@/lib/data/activity-stores';
import { useCandidateState } from '@/lib/data/state-store';
import {
  deriveWorkMode,
  getCompensationCategory,
  getExpiryLabel,
  getInternshipMetaLabel,
  getVerificationTier,
  isFresherFriendly,
  slugifyCompany,
  useOpportunityReports,
  useSavedOpportunities,
} from '@/lib/opportunities/opportunity-utils';
import { R2ExtractedSkill, matchLearnerToJobTS } from '@/lib/r2/r2-engine';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';

export interface WellfoundJobMatchInfo {
  overallScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  isExactRole: boolean;
}

interface WellfoundJobCardProps {
  job: OpportunityItem;
  match: WellfoundJobMatchInfo;
  resumeKeywords: string[];
  atsScore: number;
  readinessScore: number;
  alreadyApplied?: boolean;
}

export const WellfoundJobCard = React.memo(function WellfoundJobCard({
  job,
  match,
  resumeKeywords,
  atsScore,
  readinessScore,
  alreadyApplied = false,
}: WellfoundJobCardProps) {
  const { state, applyToOpportunity, confirmSubmission } = useCandidateState();
  const { isSaved, toggleSave } = useSavedOpportunities();
  const { reportedSet, submitReport } = useOpportunityReports();

  const [modalOpen, setModalOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<OpportunityReportRecord['reason']>('SCAM');
  const [reportDetails, setReportDetails] = useState('');
  const [screeningAnswers, setScreeningAnswers] = useState<Record<string, string>>({});
  const [pitchNote, setPitchNote] = useState('');
  const [applicationStarted, setApplicationStarted] = useState(false);
  const [appliedSuccess, setAppliedSuccess] = useState(alreadyApplied);
  const [noteError, setNoteError] = useState('');

  const isBookmarked = isSaved(job.id);
  const isReported = reportedSet.has(job.id);
  const isAtsVerified = atsScore >= 75;
  const workMode = deriveWorkMode(job);
  const verificationTier = getVerificationTier(job);
  const companySlug = job.companySlug || slugifyCompany(job.companyName);
  const expiryLabel = getExpiryLabel(job);
  const internshipMeta = getInternshipMetaLabel(job);
  const fresherEligible = isFresherFriendly(job);
  const compCategory = getCompensationCategory(job);
  const r2Score = React.useMemo(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem('l2h_r2_learner_skills_v1');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as R2ExtractedSkill[];
      if (!Array.isArray(parsed) || parsed.length === 0) return null;
      const skillIds = parsed
        .filter((s) => s.is_confirmed !== false)
        .map((s) => s.skill_id || s.canonical_name);
      if (skillIds.length === 0) return null;
      return matchLearnerToJobTS(skillIds, job);
    } catch {
      return null;
    }
  }, [job]);

  const resumeMatchedCount = job.requiredSkills.filter((req) =>
    resumeKeywords.some(
      (k) =>
        k.toLowerCase().includes(req.toLowerCase()) ||
        req.toLowerCase().includes(k.toLowerCase())
    )
  ).length;
  const totalReq = Math.max(job.requiredSkills.length, 1);

  const combinedMatchPct = Math.min(
    99,
    Math.max(
      18,
      Math.round(
        match.overallScore * 0.45 +
          (atsScore || 30) * 0.35 +
          (readinessScore || 20) * 0.2
      )
    )
  );

  const handleGenerateTailoredNote = () => {
    const candidateName =
      state.user.name && state.user.name !== 'Candidate' ? state.user.name : 'Candidate';
    const topMatched =
      match.matchedSkills.length > 0
        ? match.matchedSkills.slice(0, 3).join(', ')
        : job.requiredSkills.slice(0, 2).join(' and ');

    setPitchNote(
      `Hi ${job.companyName} Hiring Team — I am ${candidateName}, excited to apply for the ${job.title} opening. My ATS-verified CV (${atsScore}/100) and ${readinessScore}% role readiness align directly with ${topMatched}, backed by verified Practice Arena I/O checks. I would welcome the chance to contribute from week one.`
    );
    setNoteError('');
  };

  const handleSubmitDirectApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAtsVerified) return;
    if (pitchNote.trim().length < 20) {
      setNoteError('Please enter a brief Note to Hiring Manager (min 20 characters).');
      return;
    }

    await applyToOpportunity({
      id: job.id,
      title: job.title,
      companyName: job.companyName,
      location: job.location,
      workMode,
      careerRoleSlug: job.roleSlug,
      resumeTitle: state.resume.title || 'Verified CV',
      compatibilityScore: combinedMatchPct,
      eligibilityStatus: 'ELIGIBLE',
      applyUrl: job.applyUrl,
      source: job.source,
    });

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
          work_mode: workMode,
          original_job_link: job.applyUrl || job.sourceUrl || '',
          status: 'SAVED',
          notes: pitchNote.trim(),
        }),
      });
    } catch {}

    try {
      const notesRaw = localStorage.getItem('l2h_application_notes_v1');
      const notesMap = notesRaw ? JSON.parse(notesRaw) : {};
      notesMap[job.id] = pitchNote.trim();
      localStorage.setItem('l2h_application_notes_v1', JSON.stringify(notesMap));
      if (Object.keys(screeningAnswers).length > 0) {
        const answersRaw = localStorage.getItem('l2h_screening_answers_v1');
        const answersMap = answersRaw ? JSON.parse(answersRaw) : {};
        answersMap[job.id] = screeningAnswers;
        localStorage.setItem('l2h_screening_answers_v1', JSON.stringify(answersMap));
      }
    } catch {}

    const targetUrl = job.applyUrl || job.sourceUrl;
    if (targetUrl) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
    setApplicationStarted(true);
  };

  const handleConfirmApplied = async () => {
    await confirmSubmission(job.id);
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
          work_mode: workMode,
          original_job_link: job.applyUrl || job.sourceUrl || '',
          status: 'APPLIED',
          notes: pitchNote.trim(),
        }),
      });
    } catch {}
    setAppliedSuccess(true);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitReport(job.id, reportReason, reportDetails.trim() || 'Flagged from feed card.');
    setReportOpen(false);
    setReportDetails('');
  };

  return (
    <>
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm hover:border-[#4F46E5]/50 transition-all space-y-4">
        {/* Top Row: Company Identity, Verification Badge & Save / Report Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={ROUTES.app.companies.detail(companySlug)}
              className="inline-flex items-center gap-2 group"
              title={`View ${job.companyName} company profile`}
            >
              <span className="w-8 h-8 rounded-xl bg-[#EEF2FF] border border-[#4F46E5]/20 text-[#4F46E5] font-display text-xs font-bold flex items-center justify-center shrink-0">
                {job.companyLogoText}
              </span>
              <span className="text-sm font-bold text-[#1E293B] group-hover:text-[#4F46E5] inline-flex items-center gap-0.5 transition-colors">
                {job.companyName}
                <ArrowUpRight className="w-3.5 h-3.5 text-[#4F46E5]" />
              </span>
            </Link>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                verificationTier === 'Verified Employer'
                  ? 'bg-[#A7F3D0]/50 text-[#065F46] border border-emerald-200'
                  : verificationTier === 'Official ATS'
                  ? 'bg-[#EEF2FF] text-[#4F46E5] border border-[#4F46E5]/20'
                  : 'bg-[#FEF3C7] text-[#1E293B] border border-amber-200'
              }`}
            >
              <ShieldCheck className="w-3 h-3" />
              {verificationTier}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleSave(job)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                isBookmarked
                  ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                  : 'bg-white text-[#475569] border-slate-200 hover:border-[#4F46E5] hover:text-[#4F46E5]'
              }`}
              aria-label={isBookmarked ? `Unsave ${job.title}` : `Save ${job.title}`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
              {isBookmarked ? 'Saved' : 'Save'}
            </button>

            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                isReported
                  ? 'bg-red-50 text-[#DC2626] border-red-200'
                  : 'bg-white text-[#64748B] border-slate-200 hover:text-[#DC2626] hover:border-red-200'
              }`}
              title="Report suspicious or expired listing"
            >
              <Flag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isReported ? 'Reported' : 'Report'}</span>
            </button>
          </div>
        </div>

        {/* Middle Row: Role Title, Fresher / Type Badges & Compensation */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link href={ROUTES.app.opportunities.detail(job.id)} className="hover:text-[#4F46E5] transition-colors">
                <h3 className="font-display text-lg sm:text-xl font-bold uppercase text-[#1E293B] hover:text-[#4F46E5]">
                  {job.title}
                </h3>
              </Link>
              {fresherEligible && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FDE68A]/70 text-[#1E293B]">
                  Fresher Eligible
                </span>
              )}
              {job.employmentType === 'INTERNSHIP' && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-pink-50 text-[#EC4899] border border-pink-200">
                  Internship
                </span>
              )}
              {match.missingSkills.length > 0 && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FEF3C7] text-[#1E293B]">
                  Top Missing: {match.missingSkills.slice(0, 3).join(', ')}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#475569]">
              <span className="text-[#1E293B] font-bold">
                {compCategory === 'NOT_DISCLOSED' ? 'Compensation not disclosed' : job.salary}
              </span>
              {internshipMeta && (
                <>
                  <span>&bull;</span>
                  <span className="text-[#4F46E5] font-bold">{internshipMeta}</span>
                </>
              )}
              <span>&bull;</span>
              <span>{workMode}</span>
              <span>&bull;</span>
              <span>{job.location}</span>
              <span>&bull;</span>
              <span className="text-[11px] text-[#64748B]">
                Source: {job.source} ({job.lastVerifiedAt})
              </span>
              <span>&bull;</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                <Clock className="w-3 h-3" /> {expiryLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Row: Real Match Badges + Action CTAs */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#4F46E5]">
              {combinedMatchPct}% Real Match
            </span>
            {r2Score && r2Score.match_score !== null && (
              <span
                className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-[#92400E] border border-amber-200"
                title={r2Score.explanation}
              >
                Verified Match 60/20/20: {r2Score.match_score}/100
              </span>
            )}
            <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#1E293B] text-white">
              &#10003; {Math.max(resumeMatchedCount, match.matchedSkills.length)}/{totalReq} Keywords
            </span>
            {isAtsVerified ? (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-[#16A34A] border border-emerald-200">
                &#10003; ATS Verified
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-50 text-[#DC2626] border border-red-200">
                ATS &lt; 75
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {appliedSuccess ? (
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-[#16A34A] border border-emerald-200 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" /> Applied
              </span>
            ) : (
              <Button
                type="button"
                variant="accent"
                size="sm"
                onClick={() => setModalOpen(true)}
                className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold px-4"
              >
                Apply Now &rarr;
              </Button>
            )}
            <Link
              href={ROUTES.app.opportunities.detail(job.id)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#1E293B] hover:border-[#4F46E5] hover:text-[#4F46E5] transition-colors"
            >
              View Details
            </Link>
            <Link
              href={`${ROUTES.app.interview.mock}?jobId=${encodeURIComponent(job.id)}`}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-bold text-[#4F46E5] hover:border-[#4F46E5] transition-colors"
            >
              Prep Interview
            </Link>
          </div>
        </div>
      </div>

      {/* DIRECT APPLY MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-slate-200 shadow-lg max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#4F46E5]">
                  Direct Application &bull; {job.companyName}
                </span>
                <h3 className="font-display text-xl font-bold uppercase text-[#1E293B] mt-0.5">
                  {job.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200 text-[#475569] hover:text-[#1E293B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {appliedSuccess ? (
              <div className="space-y-4 py-2">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#16A34A] flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>
                    Application confirmed! Added to Application Tracker (Stage: Applied).
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Link href={ROUTES.app.applications.home} className="flex-1">
                    <Button variant="outline" size="sm" fullWidth className="rounded-xl text-xs font-bold">
                      Open Application Tracker
                    </Button>
                  </Link>
                  <Link
                    href={`${ROUTES.app.interview.mock}?jobId=${encodeURIComponent(job.id)}`}
                    className="flex-1"
                  >
                    <Button variant="accent" size="sm" fullWidth className="rounded-xl bg-[#4F46E5] text-white text-xs font-bold">
                      Prep Interview for This Job &rarr;
                    </Button>
                  </Link>
                </div>
              </div>
            ) : applicationStarted ? (
              <div className="space-y-4 py-2">
                <div className="p-4 rounded-2xl bg-[#EEF2FF] border border-[#4F46E5]/25 text-xs text-[#1E293B] space-y-2">
                  <div className="font-bold text-[#4F46E5]">
                    External Application Link Opened — Confirmation Required
                  </div>
                  <p>
                    Visiting an employer website does not mark an application as submitted. Confirm below only after you finish submitting on the official site.
                  </p>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
                    Not Yet (Keep Saved)
                  </Button>
                  <Button
                    type="button"
                    variant="accent"
                    size="sm"
                    onClick={handleConfirmApplied}
                    className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold px-5"
                  >
                    Confirm I Applied &rarr;
                  </Button>
                </div>
              </div>
            ) : !isAtsVerified ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 space-y-2">
                  <div className="text-xs font-bold text-[#DC2626] flex items-center gap-1.5">
                    <Lock className="w-4 h-4" />
                    Direct Apply Locked: Needs Enhancement (&lt; 75)
                  </div>
                  <p className="text-xs text-[#475569]">
                    Your current ATS Resume Score is <strong>{atsScore}/100</strong>. Boost your CV to at least <strong>75/100</strong> in Enhance CV Studio to unlock Direct Apply.
                  </p>
                </div>
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
                    Close
                  </Button>
                  <Link href={ROUTES.app.resume.home}>
                    <Button variant="accent" size="sm" className="rounded-xl bg-[#4F46E5] text-white text-xs font-bold">
                      Enhance CV to 75+ &rarr;
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitDirectApply} className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#16A34A] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Attached: {state.resume.title || 'Verified CV'} (ATS Verified &check; {atsScore}/100)
                  </span>
                </div>

                {job.screeningQuestions && job.screeningQuestions.length > 0 && (
                  <div className="space-y-3 p-3.5 rounded-2xl bg-[#EEF2FF]/50 border border-[#4F46E5]/15">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
                      Employer Screening Questions
                    </div>
                    {job.screeningQuestions.map((q) => (
                      <div key={q.id} className="space-y-1">
                        <label className="text-xs font-bold text-[#1E293B] block">{q.prompt}</label>
                        {q.type === 'SINGLE' && q.options && q.options.length > 0 ? (
                          <select
                            required
                            value={screeningAnswers[q.id] || ''}
                            onChange={(e) =>
                              setScreeningAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                            }
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-[#1E293B]"
                          >
                            <option value="">Select an option...</option>
                            {q.options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            required
                            type="text"
                            value={screeningAnswers[q.id] || ''}
                            onChange={(e) =>
                              setScreeningAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                            }
                            placeholder="Your brief answer..."
                            className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-[#1E293B]"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
                      Note to Hiring Manager (Required)
                    </label>
                    <button
                      type="button"
                      onClick={handleGenerateTailoredNote}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EEF2FF] text-[#4F46E5] text-xs font-bold hover:bg-[#4F46E5] hover:text-white transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Generate Tailored Note &#10024;
                    </button>
                  </div>

                  <textarea
                    value={pitchNote}
                    onChange={(e) => {
                      setPitchNote(e.target.value);
                      if (noteError) setNoteError('');
                    }}
                    rows={4}
                    placeholder={`Write why your ${job.roleSlug} experience fits ${job.companyName}...`}
                    className="w-full p-3.5 rounded-2xl border border-slate-200 bg-[#F8FAFC] text-xs text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
                  />
                  {noteError && (
                    <p className="text-xs font-bold text-[#DC2626]">{noteError}</p>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="accent"
                    size="sm"
                    className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold px-5"
                  >
                    Submit Application &rarr;
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* SCAM / EXPIRED REPORT MODAL */}
      {reportOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setReportOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-slate-200 shadow-lg max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[11px] font-bold uppercase text-[#DC2626]">
                  Student Safety Guard
                </span>
                <h3 className="font-display text-lg font-bold text-[#1E293B]">
                  Report Suspicious or Expired Listing
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200 text-[#475569]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleReportSubmit} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-[#1E293B] block mb-1">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value as OpportunityReportRecord['reason'])}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-[#1E293B]"
                >
                  <option value="SCAM">Asking for registration/training fee (Scam)</option>
                  <option value="EXPIRED">Link closed / Expired position</option>
                  <option value="MISLEADING_PAY">Misleading stipend or salary details</option>
                  <option value="DUPLICATE">Duplicate posting</option>
                  <option value="SPAM">Spam / Irrelevant</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[#1E293B] block mb-1">Details (Optional)</label>
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Share what looked suspicious or broken..."
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs text-[#1E293B]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="outline" size="sm" onClick={() => setReportOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="accent"
                  size="sm"
                  className="rounded-xl bg-[#DC2626] hover:bg-red-700 text-white text-xs font-bold"
                >
                  Submit Report
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
});
