'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import { OpportunityItem } from '@/lib/data/opportunities-data';
import { useCandidateState } from '@/lib/data/state-store';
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

export function WellfoundJobCard({
  job,
  match,
  resumeKeywords,
  atsScore,
  readinessScore,
  alreadyApplied = false,
}: WellfoundJobCardProps) {
  const { state, applyToOpportunity, confirmSubmission } = useCandidateState();

  const [modalOpen, setModalOpen] = useState(false);
  const [pitchNote, setPitchNote] = useState('');
  const [appliedSuccess, setAppliedSuccess] = useState(alreadyApplied);
  const [noteError, setNoteError] = useState('');

  const isAtsVerified = atsScore >= 75;
  const workMode = job.isRemote ? 'Remote' : job.location.includes('Hybrid') ? 'Hybrid' : 'On-Site';
  const statusPill =
    job.lastVerifiedAt.includes('Recruiter')
      ? 'Recruiter Recently Active'
      : 'Actively Hiring';

  const resumeMatchedCount = job.requiredSkills.filter((req) =>
    resumeKeywords.some((k) => k.toLowerCase().includes(req.toLowerCase()) || req.toLowerCase().includes(k.toLowerCase()))
  ).length;
  const totalReq = Math.max(job.requiredSkills.length, 1);

  // Combined Resume + Readiness Match badge
  const combinedMatchPct = Math.min(
    99,
    Math.max(
      15,
      Math.round(
        match.overallScore * 0.45 +
          (atsScore || 30) * 0.35 +
          (readinessScore || 20) * 0.2
      )
    )
  );

  const handleGenerateTailoredNote = () => {
    const candidateName = state.user.name && state.user.name !== 'Candidate' ? state.user.name : 'Candidate';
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
    await confirmSubmission(job.id);

    // Store note cleanly in localStorage keyed by job id for Tracker display
    try {
      const notesRaw = localStorage.getItem('l2h_application_notes_v1');
      const notesMap = notesRaw ? JSON.parse(notesRaw) : {};
      notesMap[job.id] = pitchNote.trim();
      localStorage.setItem('l2h_application_notes_v1', JSON.stringify(notesMap));
    } catch {}

    setAppliedSuccess(true);
  };

  return (
    <>
      {/* MINIMAL 5-POINT WELLFOUND CARD */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm hover:border-[#4F46E5]/50 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2.5 flex-1">
          {/* 1. Role Title */}
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg sm:text-xl font-bold uppercase text-[#1E293B]">
              {job.title}
            </h3>
            {match.missingSkills.length >= 1 && match.missingSkills.length <= 2 && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FEF3C7] text-[#1E293B]">
                Unlock: Missing {match.missingSkills.join(', ')}
              </span>
            )}
          </div>

          {/* 2. Company + Work Mode + Wellfound Status Pill */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#475569]">
            <span className="text-[#1E293B] font-bold">{job.companyName}</span>
            <span>&bull;</span>
            <span>{workMode}</span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                statusPill === 'Actively Hiring'
                  ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200'
                  : 'bg-[#FEF3C7] text-[#1E293B]'
              }`}
            >
              {statusPill}
            </span>
          </div>

          {/* 3. % Resume & Readiness Match + Keyword Chips */}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#4F46E5]">
              {combinedMatchPct}% Resume &amp; Readiness Match
            </span>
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
        </div>

        {/* 4. Salary / Stipend + 5. Apply Now CTA */}
        <div className="flex md:flex-col items-center md:items-end justify-between gap-3 shrink-0">
          <div className="text-sm font-bold text-[#1E293B]">{job.salary}</div>
          {appliedSuccess ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-[#16A34A] border border-emerald-200 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" /> Applied
              </span>
              <Link
                href={`${ROUTES.app.interview.mock}?jobId=${encodeURIComponent(job.id)}`}
                className="text-xs font-bold text-[#4F46E5] hover:underline"
              >
                Prep Interview &rarr;
              </Link>
            </div>
          ) : (
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={() => setModalOpen(true)}
              className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold px-5"
            >
              Apply Now &rarr;
            </Button>
          )}
        </div>
      </div>

      {/* WELLFOUND DIRECT APPLY MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-slate-200 shadow-lg max-w-lg w-full p-6 space-y-5"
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
                    Application submitted! Added to Application Tracker (Stage: Applied).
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
            ) : !isAtsVerified ? (
              /* Enforces Strict ATS Score >= 75 Gate */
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
                {/* Attached ATS Verified Resume */}
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#16A34A] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Attached: {state.resume.title || 'Verified CV'} (ATS Verified &check; {atsScore}/100)
                  </span>
                </div>

                {/* Required Note to Hiring Manager */}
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
    </>
  );
}
