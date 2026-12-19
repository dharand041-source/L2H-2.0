'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Eye,
  FileWarning,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  RoleATSBenchmarkResult,
  isCorruptedPdfBinaryDump,
} from '@/lib/resume/role-ats-enhancer';

export interface ResumeTextHighlightsBoxProps {
  roleTitle: string;
  draftText: string;
  atsAnalysis: RoleATSBenchmarkResult | null;
  onChangeText: (nextText: string) => void;
  onEnhanceBullet: (lineIndex: number, rewritten: string) => void;
  onAddKeyword: (kw: string) => void;
  onRequestReupload: () => void;
}

function renderLineWithMatchedHighlights(
  line: string,
  matchedKeywords: string[]
): React.ReactNode {
  if (!line || matchedKeywords.length === 0) return line;

  const sorted = [...matchedKeywords]
    .filter((k) => k.trim().length >= 2)
    .sort((a, b) => b.length - a.length);
  if (sorted.length === 0) return line;

  const escaped = sorted.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = line.split(pattern);

  return parts.map((part, i) => {
    const isHit = sorted.some((k) => k.toLowerCase() === part.toLowerCase());
    if (isHit) {
      return (
        <mark
          key={i}
          className="px-1 py-0.5 rounded bg-emerald-100 text-emerald-900 font-semibold"
        >
          {part}
        </mark>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export function ResumeTextHighlightsBox({
  roleTitle,
  draftText,
  atsAnalysis,
  onChangeText,
  onEnhanceBullet,
  onAddKeyword,
  onRequestReupload,
}: ResumeTextHighlightsBoxProps) {
  const [editMode, setEditMode] = useState(false);

  const isBinaryCorrupt = useMemo(
    () => isCorruptedPdfBinaryDump(draftText),
    [draftText]
  );

  const nonEmptyLines = useMemo(
    () =>
      draftText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
    [draftText]
  );

  const weakByIndex = useMemo(() => {
    const map = new Map<
      number,
      RoleATSBenchmarkResult['weakBullets'][number]
    >();
    if (atsAnalysis?.weakBullets) {
      for (const wb of atsAnalysis.weakBullets) {
        map.set(wb.lineIndex, wb);
      }
    }
    return map;
  }, [atsAnalysis]);

  const structuralGaps = useMemo(() => {
    const gaps: string[] = [];
    if (!draftText.trim() || isBinaryCorrupt) return gaps;
    if (!/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(draftText)) {
      gaps.push('Missing contact email address');
    }
    if (!/(\+?\d[\d\s\-()]{7,}|linkedin\.com|github\.com)/i.test(draftText)) {
      gaps.push('Add phone number or GitHub / LinkedIn URL');
    }
    if (!/(skills|technologies|tools)/i.test(draftText)) {
      gaps.push('Add explicit SKILLS section heading');
    }
    if (!/(experience|education|work|intern|projects?)/i.test(draftText)) {
      gaps.push('Add EXPERIENCE or PROJECTS section');
    }
    if (!/\d+(%|\+|x|k|m|ms|hrs?|hours?|days?)/i.test(draftText)) {
      gaps.push('Add quantified metrics (e.g. %, ms, users, revenue)');
    }
    return gaps;
  }, [draftText, isBinaryCorrupt]);

  const matchedKeywords = atsAnalysis?.matchedKeywords || [];
  const missingKeywords = atsAnalysis?.missingKeywords || [];

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm flex flex-col space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-200">
        <div>
          <h2 className="font-display text-lg font-bold uppercase text-[#1E293B]">
            Full Resume Text &amp; ATS Highlights
          </h2>
          <p className="text-[11px] text-[#475569]">
            Weak bullets highlight in <span className="font-bold text-[#DC2626]">red</span>; missing keywords in{' '}
            <span className="font-bold text-amber-700">yellow</span>; matched skills in{' '}
            <span className="font-bold text-[#16A34A]">green</span>.
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEditMode((v) => !v)}
            className="rounded-xl text-xs font-bold h-8 px-2.5"
          >
            {editMode ? (
              <>
                <Eye className="w-3.5 h-3.5 mr-1" /> View Highlights
              </>
            ) : (
              <>
                <Edit3 className="w-3.5 h-3.5 mr-1" /> Edit Text
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRequestReupload}
            className="rounded-xl text-xs font-bold h-8 px-2.5"
          >
            <Upload className="w-3.5 h-3.5 mr-1" /> Re-upload
          </Button>
        </div>
      </div>

      {/* Keyword Gap Banner (Highlighted Yellow) */}
      {!isBinaryCorrupt && missingKeywords.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-[#FEF3C7] border border-amber-300 space-y-2">
          <div className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              Keyword Gaps Detected ({missingKeywords.length} missing for {roleTitle})
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {missingKeywords.slice(0, 8).map((kw) => (
              <button
                key={kw}
                type="button"
                onClick={() => onAddKeyword(kw)}
                className="px-2 py-0.5 rounded-full bg-white border border-amber-400 text-[11px] font-bold text-[#1E293B] hover:bg-amber-100 transition-colors"
                title={`Click to insert "${kw}" into SKILLS`}
              >
                + {kw}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Structural ATS Improvements Highlight Banner */}
      {!isBinaryCorrupt && structuralGaps.length > 0 && (
        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wide text-amber-900">
            Needed ATS Structure Improvements ({structuralGaps.length})
          </div>
          <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-amber-900">
            {structuralGaps.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Body: Safe recovery for legacy corrupted cache, Editable Textarea, or Highlighted Line-by-Line View */}
      {isBinaryCorrupt ? (
        <div className="p-6 rounded-2xl bg-amber-50 border border-amber-300 text-center space-y-3">
          <FileWarning className="w-8 h-8 text-amber-700 mx-auto" />
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase text-[#1E293B]">
              Cached Binary PDF Stream Detected
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              An older upload stored raw PDF stream operators instead of readable text. Click Re-upload to extract clean text with the Python PyMuPDF parser.
            </p>
          </div>
          <Button
            type="button"
            variant="accent"
            size="sm"
            onClick={onRequestReupload}
            className="rounded-xl bg-[#4F46E5] text-white text-xs font-bold"
          >
            <Upload className="w-3.5 h-3.5 mr-1.5" /> Re-upload Clean Resume
          </Button>
        </div>
      ) : editMode ? (
        <div className="space-y-2">
          <textarea
            value={draftText}
            onChange={(e) => onChangeText(e.target.value)}
            rows={18}
            aria-label="Editable full resume text"
            className="w-full p-3.5 rounded-2xl border border-slate-300 bg-[#F8FAFC] text-xs font-mono text-[#1E293B] leading-relaxed focus:outline-none focus:border-[#4F46E5]"
          />
          <p className="text-[11px] text-[#475569]">
            Edits save automatically and recalculate your ATS highlights &amp; readiness score in real time.
          </p>
        </div>
      ) : nonEmptyLines.length === 0 ? (
        <div className="p-6 rounded-2xl bg-[#F8FAFC] border border-slate-200 text-xs text-[#475569] text-center">
          Upload or paste your resume to inspect the complete extracted text and ATS improvement highlights here.
        </div>
      ) : (
        <div className="max-h-[560px] overflow-y-auto pr-1 space-y-1.5 text-xs leading-relaxed">
          {nonEmptyLines.map((line, idx) => {
            const weak = weakByIndex.get(idx);
            const isSectionHeader =
              /^(SUMMARY|OBJECTIVE|PROFILE|SKILLS|TECHNICAL SKILLS|EXPERIENCE|WORK EXPERIENCE|EDUCATION|PROJECTS|CERTIFICATIONS|ACHIEVEMENTS):?$/i.test(
                line
              );

            if (weak) {
              return (
                <div
                  key={idx}
                  className="p-2.5 rounded-r-xl rounded-l-sm bg-red-50 border-l-4 border-[#DC2626] space-y-1.5"
                >
                  <div className="font-medium text-[#1E293B]">
                    {renderLineWithMatchedHighlights(line, matchedKeywords)}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-[#DC2626]">
                      Needs ATS fix: {weak.reason}
                    </span>
                    <button
                      type="button"
                      onClick={() => onEnhanceBullet(idx, weak.suggestedRewrite)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white font-bold transition-colors shrink-0"
                    >
                      <Sparkles className="w-3 h-3" /> Apply ATS Fix
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={idx}
                className={
                  isSectionHeader
                    ? 'pt-2.5 pb-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-[#1E293B] border-b border-slate-200'
                    : 'px-2 py-0.5 rounded text-[#1E293B] hover:bg-[#F8FAFC]'
                }
              >
                {isSectionHeader
                  ? line
                  : renderLineWithMatchedHighlights(line, matchedKeywords)}
              </div>
            );
          })}

          {atsAnalysis &&
            atsAnalysis.weakBullets.length === 0 &&
            missingKeywords.length === 0 && (
              <div className="mt-3 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#16A34A] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Every line and keyword meets current ATS benchmarks for {roleTitle}.
              </div>
            )}
        </div>
      )}
    </div>
  );
}
