'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  Lock,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { ResumeStore } from '@/lib/resume/resume-store';
import { ResumeVersion } from '@/lib/resume/resume-types';
import {
  extractTextFromUploadedResume,
  scoreResumeAgainstRole,
} from '@/lib/resume/role-ats-enhancer';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function ResumeAndATSPage() {
  const { state, updateState } = useCandidateState();
  const activeRole = getCareerBySlug(state.targetCareerSlug || '');

  const [allVersions, setAllVersions] = useState<ResumeVersion[]>([]);
  const [activeVersion, setActiveVersion] = useState<ResumeVersion | null>(null);
  const [draftText, setDraftText] = useState<string>('');
  const [isEditingRaw, setIsEditingRaw] = useState<boolean>(false);

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [pasteModalOpen, setPasteModalOpen] = useState<boolean>(false);
  const [pastedTitle, setPastedTitle] = useState<string>('');
  const [pastedText, setPastedText] = useState<string>('');
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    const versions = ResumeStore.getVersions();
    const active = ResumeStore.getActiveVersion();
    setAllVersions(versions);
    setActiveVersion(active);
    if (active) {
      setDraftText(active.rawText);
    }
  }, []);

  const atsAnalysis = useMemo(() => {
    if (!activeRole || !draftText.trim()) return null;
    return scoreResumeAgainstRole(draftText, activeRole);
  }, [draftText, activeRole]);

  // Synchronize ATS Score >= 75 gate cleanly with CandidateState & localStorage
  useEffect(() => {
    if (!atsAnalysis || !activeRole) return;
    const nextStatus = atsAnalysis.atsVerified ? 'READY' : 'NEEDS_IMPROVEMENT';
    if (
      state.resume.compatibilityScore !== atsAnalysis.score ||
      state.resume.status !== nextStatus
    ) {
      updateState((prev) => ({
        ...prev,
        resume: {
          title: activeVersion?.title || `${activeRole.title} CV`,
          status: nextStatus,
          compatibilityScore: atsAnalysis.score,
          matchedKeywords: atsAnalysis.matchedKeywords,
          missingKeywords: atsAnalysis.missingKeywords,
        },
      }));
    }
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('l2h_verified_resume_text', draftText);
        localStorage.setItem('l2h_verified_resume_score', String(atsAnalysis.score));
      } catch {}
    }
  }, [atsAnalysis, activeRole, activeVersion, draftText]);

  const persistDraftUpdate = (nextText: string, label?: string) => {
    setDraftText(nextText);
    if (!activeRole) return;
    const saved = ResumeStore.saveVersion(
      label || activeVersion?.title || `${activeRole.title} Enhanced CV`,
      nextText,
      activeVersion?.fileType || 'TXT',
      activeVersion?.fileName || 'enhanced_cv.txt',
      activeRole.slug
    );
    setAllVersions(ResumeStore.getVersions());
    setActiveVersion(saved.version);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeRole) return;

    setIsProcessing(true);
    setNotification(null);
    try {
      const extracted = await extractTextFromUploadedResume(file);
      const extUpper = file.name.toLowerCase().endsWith('.pdf')
        ? 'PDF'
        : file.name.toLowerCase().endsWith('.docx')
        ? 'DOCX'
        : 'TXT';
      const saved = ResumeStore.saveVersion(
        file.name.replace(/\.[^.]+$/, ''),
        extracted,
        extUpper,
        file.name,
        activeRole.slug
      );
      setAllVersions(ResumeStore.getVersions());
      setActiveVersion(saved.version);
      setDraftText(saved.version.rawText);
      setNotification({
        type: 'success',
        message: `Scanned ${file.name} against ${activeRole.title} requirements.`,
      });
    } catch (err: unknown) {
      setNotification({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to extract text from file.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRole) return;
    if (pastedText.trim().length < 40) {
      setNotification({
        type: 'error',
        message: 'Paste at least 40 characters of resume content to evaluate.',
      });
      return;
    }
    const saved = ResumeStore.saveVersion(
      pastedTitle.trim() || `${activeRole.title} Resume V${allVersions.length + 1}`,
      pastedText.trim(),
      'TXT',
      'pasted_resume.txt',
      activeRole.slug
    );
    setAllVersions(ResumeStore.getVersions());
    setActiveVersion(saved.version);
    setDraftText(saved.version.rawText);
    setPasteModalOpen(false);
    setPastedText('');
    setPastedTitle('');
  };

  const handleLoadRoleDraft = () => {
    if (!activeRole) return;
    const starter = `${state.user.name || 'Alex Morgan'}
${state.user.email || 'candidate@learn2hire.app'} | linkedin.com/in/candidate

SUMMARY
Aspiring ${activeRole.title} focusing on ${activeRole.requiredSkills.slice(0, 2).map((s) => s.name).join(' and ')}.

SKILLS
${activeRole.codingLanguages.slice(0, 2).join(', ')}

EXPERIENCE
Project Intern | Campus Tech Lab
- Worked on building dashboard workflows for student teams
- Helped with testing application updates and writing reports`;

    persistDraftUpdate(starter, `${activeRole.title} Draft CV`);
  };

  const handleEnhanceBullet = (lineIndex: number, rewritten: string) => {
    const lines = draftText.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lineIndex >= 0 && lineIndex < lines.length) {
      lines[lineIndex] = rewritten;
      persistDraftUpdate(lines.join('\n'));
      setNotification({
        type: 'success',
        message: 'Bullet upgraded with action verb, metric, and role context.',
      });
    }
  };

  const handleAddMissingKeyword = (kw: string) => {
    const lines = draftText.split('\n');
    const skillsIdx = lines.findIndex((l) => /^skills:?$/i.test(l.trim()));
    if (skillsIdx !== -1 && skillsIdx + 1 < lines.length) {
      lines[skillsIdx + 1] = `${lines[skillsIdx + 1].trim()}, ${kw}`;
    } else if (skillsIdx !== -1) {
      lines.splice(skillsIdx + 1, 0, kw);
    } else {
      lines.push('', 'SKILLS', kw);
    }
    persistDraftUpdate(lines.join('\n'));
  };

  const handleEnhanceAll = () => {
    if (!atsAnalysis || !activeRole) return;
    let lines = draftText.split('\n').map((l) => l.trim()).filter(Boolean);

    // Upgrade all weak bullets
    for (const wb of atsAnalysis.weakBullets) {
      if (wb.lineIndex >= 0 && wb.lineIndex < lines.length) {
        lines[wb.lineIndex] = wb.suggestedRewrite;
      }
    }

    // Inject missing top keywords into SKILLS section cleanly
    if (atsAnalysis.missingKeywords.length > 0) {
      const additions = atsAnalysis.missingKeywords.slice(0, 6).join(', ');
      const skillsIdx = lines.findIndex((l) => /^skills:?$/i.test(l.trim()));
      if (skillsIdx !== -1 && skillsIdx + 1 < lines.length) {
        lines[skillsIdx + 1] = `${lines[skillsIdx + 1]}, ${additions}`;
      } else {
        lines.push('SKILLS', additions);
      }
    }

    persistDraftUpdate(lines.join('\n'), `${activeRole.title} ATS-Enhanced CV`);
    setNotification({
      type: 'success',
      message: 'All weak bullets upgraded and missing role keywords integrated.',
    });
  };

  const handleDownloadATSPdf = () => {
    if (typeof window === 'undefined') return;
    const printWin = window.open('', '_blank', 'width=820,height=900');
    if (!printWin) {
      window.print();
      return;
    }
    const safeHtml = draftText
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .split('\n')
      .map((line) => {
        const trimmed = line.trim();
        if (!trimmed) return '<div style="height:8px"></div>';
        if (/^(SUMMARY|SKILLS|EXPERIENCE|EDUCATION|PROJECTS):?$/i.test(trimmed)) {
          return `<h2 style="font-size:12px;letter-spacing:1px;text-transform:uppercase;border-bottom:1px solid #1E293B;margin:14px 0 6px;padding-bottom:3px;color:#1E293B;">${trimmed}</h2>`;
        }
        return `<p style="margin:3px 0;font-size:11.5px;line-height:1.45;color:#1E293B;">${trimmed}</p>`;
      })
      .join('');

    printWin.document.write(
      `<!DOCTYPE html><html><head><title>${activeVersion?.title || 'ATS Resume'}</title><style>body{font-family:Inter,Arial,sans-serif;padding:36px 44px;max-width:740px;margin:0 auto;}@media print{body{padding:16px;}}</style></head><body>${safeHtml}</body></html>`
    );
    printWin.document.close();
    printWin.focus();
    printWin.print();
  };

  const weakLineSet = useMemo(
    () => new Map((atsAnalysis?.weakBullets || []).map((w) => [w.lineIndex, w])),
    [atsAnalysis]
  );

  if (!activeRole) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4">
        <Badge variant="yellow">Mandatory Prerequisite</Badge>
        <h1 className="font-display text-2xl font-bold uppercase text-[#1E293B]">
          Select an Active Career Goal First
        </h1>
        <p className="text-sm text-[#475569] max-w-md mx-auto">
          The ATS Scanner benchmarks your CV directly against your selected Career Goal&apos;s coding languages and competency keywords.
        </p>
        <Link href={ROUTES.app.career.goals}>
          <Button variant="accent" className="rounded-xl bg-[#4F46E5] text-white">
            Select Career Goal &rarr;
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header & ATS Gate Status */}
      <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="yellow">ATS Score Checker &amp; Enhance CV Studio</Badge>
            <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#4F46E5]">
              Goal: {activeRole.title}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
            Resume &amp; ATS Optimizer
          </h1>
          <p className="text-sm sm:text-base text-[#475569] max-w-2xl">
            Scored across Parsability (25%), Role Keywords &amp; Languages (35%), Quantified Impact (25%), and Completeness (15%). Score 75+ unlocks Direct Apply &amp; Verified Interview Prep.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {atsAnalysis && (
            <div
              className={`px-4 py-2 rounded-2xl border font-bold text-xs flex items-center gap-2 ${
                atsAnalysis.atsVerified
                  ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                  : 'bg-red-50 text-[#DC2626] border-red-200'
              }`}
            >
              {atsAnalysis.atsVerified ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  ATS Verified &check; ({atsAnalysis.score}/100)
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  Needs Enhancement (&lt; 75) &bull; {atsAnalysis.score}/100
                </>
              )}
            </div>
          )}

          <Link href={ROUTES.app.resume.analyzer}>
            <Button variant="outline" size="sm" className="rounded-xl">
              Job Spec Matcher
            </Button>
          </Link>
        </div>
      </div>

      {/* Notification */}
      {notification && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
            notification.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-[#16A34A]'
              : 'bg-red-50 border-red-200 text-[#DC2626]'
          }`}
        >
          <span className="text-xs font-bold">{notification.message}</span>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-xs font-bold uppercase hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Upload / Empty State */}
      {!draftText.trim() ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 shadow-sm text-center space-y-6">
          <div className="inline-flex p-4 rounded-2xl bg-[#EEF2FF] text-[#4F46E5]">
            <FileText className="w-10 h-10" />
          </div>
          <div className="max-w-lg mx-auto space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#1E293B]">
              Upload CV to Scan Against {activeRole.title}
            </h2>
            <p className="text-sm text-[#475569]">
              Supports PDF, DOCX, or TXT up to 5 MB, or paste resume text directly.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <label className="cursor-pointer">
              <input
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={handleFileUpload}
                className="hidden"
                disabled={isProcessing}
              />
              <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold transition-colors">
                <Upload className="w-4 h-4" />
                {isProcessing ? 'Scanning File...' : 'Upload PDF / DOCX / TXT'}
              </span>
            </label>

            <Button
              type="button"
              variant="outline"
              onClick={() => setPasteModalOpen(true)}
              className="rounded-xl text-xs font-bold"
            >
              <ClipboardList className="w-4 h-4 mr-1.5" />
              Paste Resume Text
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={handleLoadRoleDraft}
              className="rounded-xl text-xs font-bold"
            >
              Start With Role Sample Draft
            </Button>
          </div>
        </div>
      ) : (
        /* SPLIT-SCREEN ENHANCE CV STUDIO */
        <div className="space-y-6">
          {/* 4-Factor Scoring Strip */}
          {atsAnalysis && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'ATS Parsability', val: atsAnalysis.breakdown.parsability, max: 25 },
                { label: 'Role Keywords & Languages', val: atsAnalysis.breakdown.keywordMatch, max: 35 },
                { label: 'Quantified Impact & Verbs', val: atsAnalysis.breakdown.impactVerbs, max: 25 },
                { label: 'Grammar & Completeness', val: atsAnalysis.breakdown.grammarCompleteness, max: 15 },
              ].map((m) => (
                <div
                  key={m.label}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm"
                >
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                    {m.label}
                  </div>
                  <div className="font-display text-2xl font-bold text-[#1E293B] mt-1">
                    {m.val} <span className="text-sm text-[#475569] font-normal">/ {m.max}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Split-Screen Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT CARD: Interactive Resume Preview */}
            <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div>
                  <h2 className="font-display text-lg font-bold uppercase text-[#1E293B]">
                    Interactive Resume Preview
                  </h2>
                  <p className="text-xs text-[#475569]">
                    Weak bullets appear highlighted in red; missing keywords appear in yellow.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingRaw(!isEditingRaw)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-[#1E293B] hover:border-[#4F46E5]"
                  >
                    {isEditingRaw ? 'View Highlights' : 'Edit Text'}
                  </button>
                  <label className="cursor-pointer px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-[#1E293B] hover:border-[#4F46E5]">
                    <input
                      type="file"
                      accept=".pdf,.docx,.txt"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    Re-upload
                  </label>
                </div>
              </div>

              {atsAnalysis && atsAnalysis.missingKeywords.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-[#FEF3C7] border border-amber-200 text-xs text-[#1E293B] space-y-1">
                  <div className="font-bold">
                    Keyword Gaps Detected ({atsAnalysis.missingKeywords.length} missing for {activeRole.title})
                  </div>
                  <p>
                    Missing: {atsAnalysis.missingKeywords.slice(0, 6).join(', ')}
                  </p>
                </div>
              )}

              {isEditingRaw ? (
                <textarea
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  onBlur={() => persistDraftUpdate(draftText)}
                  className="w-full h-96 p-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] font-mono text-xs text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
                />
              ) : (
                <div className="space-y-1.5 max-h-[460px] overflow-y-auto pr-1">
                  {draftText
                    .split('\n')
                    .map((l) => l.trim())
                    .filter(Boolean)
                    .map((line, idx) => {
                      const weakFinding = weakLineSet.get(idx);
                      if (weakFinding) {
                        return (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-red-50 border-l-4 border-[#DC2626] space-y-2"
                          >
                            <div className="text-xs font-semibold text-[#DC2626]">
                              {line}
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569]">
                              <span>Issue: {weakFinding.reason}</span>
                              <button
                                type="button"
                                onClick={() => handleEnhanceBullet(idx, weakFinding.suggestedRewrite)}
                                className="px-2.5 py-1 rounded-lg bg-[#4F46E5] text-white font-bold hover:bg-[#4338CA]"
                              >
                                &#10024; Enhance Bullet
                              </button>
                            </div>
                          </div>
                        );
                      }

                      const isHeader = /^(SUMMARY|SKILLS|EXPERIENCE|EDUCATION|PROJECTS):?$/i.test(line);
                      return (
                        <div
                          key={idx}
                          className={
                            isHeader
                              ? 'pt-3 pb-1 text-xs font-extrabold uppercase tracking-wider text-[#1E293B] border-b border-slate-200'
                              : 'text-xs text-[#1E293B] py-0.5 leading-relaxed'
                          }
                        >
                          {line}
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            {/* RIGHT CARD: Missing Keywords + One-Click Enhance + Export */}
            <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold uppercase text-[#1E293B]">
                  Enhance CV Actions
                </h2>
                <span className="font-display text-2xl font-bold text-[#4F46E5]">
                  {atsAnalysis?.score || 0}%
                </span>
              </div>

              {/* One-Click Full Enhancement */}
              <Button
                type="button"
                variant="accent"
                fullWidth
                onClick={handleEnhanceAll}
                className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold py-3"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                &#10024; Enhance All Weak Sections &amp; Keywords
              </Button>

              {/* Missing Role Keywords */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#1E293B]">
                  Missing Role Keywords (Click to Insert)
                </div>
                {atsAnalysis && atsAnalysis.missingKeywords.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {atsAnalysis.missingKeywords.map((kw) => (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => handleAddMissingKeyword(kw)}
                        className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#1E293B] border border-amber-200 hover:bg-amber-200 transition-colors"
                      >
                        + {kw}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs font-semibold text-[#16A34A]">
                    All core role &amp; coding language keywords present.
                  </p>
                )}
              </div>

              {/* Matched Role Keywords */}
              {atsAnalysis && atsAnalysis.matchedKeywords.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                    Matched Keywords ({atsAnalysis.matchedKeywords.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {atsAnalysis.matchedKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#1E293B] text-white"
                      >
                        &#10003; {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Download & Next Step Gate */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <Button
                  type="button"
                  variant="outline"
                  fullWidth
                  onClick={handleDownloadATSPdf}
                  className="rounded-xl text-xs font-bold"
                >
                  <Download className="w-4 h-4 mr-1.5" />
                  Download ATS-Ready PDF
                </Button>

                {atsAnalysis?.atsVerified ? (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                    <div className="text-xs font-bold text-[#16A34A] flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      ATS Verified &check; Unlocked Direct Job Apply &amp; Interview Simulator
                    </div>
                    <div className="flex gap-2">
                      <Link href={ROUTES.app.opportunities.jobs} className="flex-1">
                        <Button variant="primary" size="sm" fullWidth className="rounded-xl text-xs">
                          Direct Apply Jobs &rarr;
                        </Button>
                      </Link>
                      <Link href={ROUTES.app.interview.mock} className="flex-1">
                        <Button variant="outline" size="sm" fullWidth className="rounded-xl text-xs">
                          Mock Interview &rarr;
                        </Button>
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-[#DC2626] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Direct Job Apply stays locked until your ATS compatibility reaches at least 75/100.
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Paste Resume Modal */}
      {pasteModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setPasteModalOpen(false)}
        >
          <form
            onSubmit={handlePasteSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-slate-200 shadow-lg max-w-xl w-full p-6 space-y-4"
          >
            <h3 className="font-display text-xl font-bold uppercase text-[#1E293B]">
              Paste Resume Content
            </h3>
            <input
              type="text"
              value={pastedTitle}
              onChange={(e) => setPastedTitle(e.target.value)}
              placeholder={`e.g. ${activeRole.title} CV`}
              className="w-full h-11 px-4 rounded-xl border border-slate-300 text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
            />
            <textarea
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              rows={9}
              placeholder="Paste your plain resume text (summary, skills, experience bullets)..."
              className="w-full p-4 rounded-xl border border-slate-300 text-xs font-mono text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setPasteModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="accent" className="bg-[#4F46E5] text-white">
                Scan Resume &rarr;
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
