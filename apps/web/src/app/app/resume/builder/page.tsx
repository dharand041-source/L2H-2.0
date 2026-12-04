'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { ProjectSubmissionsStore, ProjectSubmissionRecord } from '@/lib/data/activity-stores';
import { ResumeStore, parseJobDescription, calculateATSAnalysis } from '@/lib/resume';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function ResumeBuilderPage() {
  const { state, updateState } = useCandidateState();
  const currentRole = getCareerBySlug(state.targetCareerSlug);

  const [headline, setHeadline] = useState(state.user.headline || currentRole?.title || 'Candidate');
  const [summary, setSummary] = useState('');
  const [githubProfile, setGithubProfile] = useState(state.activeProject?.githubUrl || '');
  const [submissions, setSubmissions] = useState<ProjectSubmissionRecord[]>([]);
  const [savedScore, setSavedScore] = useState<number | null>(null);

  useEffect(() => {
    setSubmissions(ProjectSubmissionsStore.getAll());
    if (!summary) {
      const demonstrated = state.skills
        .filter((s) => s.currentLevel !== 'L0')
        .map((s) => `${s.name} (${s.currentLevel})`)
        .join(', ');
      setSummary(
        demonstrated
          ? `Candidate targeting ${currentRole?.title || state.targetCareerSlug} with calibrated skills in ${demonstrated}.`
          : `Candidate targeting ${currentRole?.title || state.targetCareerSlug}. Currently building verified skill evidence.`
      );
    }
  }, [currentRole?.title, state.skills, state.targetCareerSlug, summary]);

  const handleSave = () => {
    const skillLines = state.skills.map((s) => `${s.name} (${s.currentLevel})`).join(', ');
    const projectLines = submissions
      .map((p) => `${p.projectTitle}: ${p.notes} (${p.githubUrl})`)
      .join('\n');

    const rawText = [
      state.user.name || 'Candidate',
      state.user.email || '',
      headline,
      githubProfile,
      'SUMMARY',
      summary,
      'SKILLS',
      skillLines,
      'PROJECTS',
      projectLines || 'No project deliverables submitted yet.',
    ]
      .filter(Boolean)
      .join('\n');

    const { version } = ResumeStore.saveVersion(
      `${currentRole?.title || 'Target'} Verified Draft`,
      rawText,
      'TXT',
      'verified-builder-resume.txt',
      state.targetCareerSlug
    );

    const roleJobText = `${currentRole?.title || ''} ${(currentRole?.requiredSkills || []).map((r) => r.name).join(', ')}`;
    const parsedJob = parseJobDescription(roleJobText);
    const analysis = calculateATSAnalysis(version.id, version.parsedData, parsedJob, state.targetCareerSlug);
    ResumeStore.saveAnalysis(analysis);

    setSavedScore(analysis.compatibilityScore);
    updateState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        headline,
      },
      resume: {
        ...prev.resume,
        title: version.title,
        status: analysis.compatibilityScore >= 70 ? 'READY' : 'NEEDS_IMPROVEMENT',
        compatibilityScore: analysis.compatibilityScore,
        matchedKeywords: analysis.matchedRequiredSkills,
        missingKeywords: analysis.missingRequiredSkills,
      },
    }));
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.resume.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Back to Resume Hub
        </Link>
        <span className="text-xs font-bold text-brand-orange uppercase">Interactive Document Builder</span>
      </div>

      <div className="border-b-[1.5px] border-brand-ink pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-brand-ink">
            Verified Resume Builder
          </h1>
          <p className="text-base text-brand-ink/80 max-w-2xl mt-1">
            Compiled strictly from your actual calibrated skill levels and submitted project deliverables.
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleSave}>
            Save &amp; Score Version
          </Button>
          <Link href={ROUTES.app.resume.analyzer}>
            <Button variant="primary" size="sm">
              ATS Compatibility Scan &rarr;
            </Button>
          </Link>
        </div>
      </div>

      {savedScore !== null && (
        <div className="p-3 bg-brand-cream border border-brand-orange text-xs font-bold text-brand-orange flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> Resume saved to ResumeStore &amp; scored at {savedScore}% against {currentRole?.title || state.targetCareerSlug} requirements.
        </div>
      )}

      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-8 sm:p-12 shadow-editorial max-w-4xl mx-auto space-y-8">
        <div className="border-b-[1.5px] border-brand-ink pb-6 space-y-2">
          <h2 className="font-display text-4xl font-bold uppercase text-brand-ink">
            {state.user.name || 'Candidate'}
          </h2>
          <input
            type="text"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="w-full text-base font-bold text-brand-orange uppercase bg-transparent border-b border-dashed border-brand-ink/30 focus:outline-none focus:border-brand-orange pb-0.5"
          />
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center text-xs font-medium text-brand-ink/70">
            <span>{state.user.email || 'Add email in Profile'}</span>
            <input
              type="url"
              value={githubProfile}
              onChange={(e) => setGithubProfile(e.target.value)}
              placeholder="https://github.com/your-username"
              className="p-1.5 bg-brand-cream border border-brand-ink/30 text-xs font-mono text-brand-ink flex-1"
            />
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-extrabold uppercase tracking-widest text-brand-ink/60 block">
            Profile Summary
          </span>
          <textarea
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="w-full p-3 bg-brand-cream border border-brand-ink/30 text-xs font-medium text-brand-ink leading-relaxed focus:outline-none"
          />
        </div>

        <div className="space-y-3">
          <span className="text-xs font-extrabold uppercase tracking-widest text-brand-ink/60 block">
            Calibrated Core Competencies
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {state.skills.map((s) => (
              <div key={s.name} className="p-2.5 bg-brand-cream border border-brand-ink/20 text-xs">
                <span className="font-bold text-brand-ink block">{s.name}</span>
                <span className="text-[10px] text-brand-ink/70">
                  Calibrated Level: <strong>{s.currentLevel}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <span className="text-xs font-extrabold uppercase tracking-widest text-brand-ink/60 block">
            Submitted Project Deliverables ({submissions.length})
          </span>
          {submissions.length === 0 ? (
            <p className="text-xs text-brand-ink/70 bg-brand-cream border border-brand-ink/20 p-4">
              No project deliverables submitted yet. Submit a project in the Projects Hub to include verified portfolio entries here.
            </p>
          ) : (
            submissions.map((sub) => (
              <div key={sub.id} className="p-4 bg-brand-cream border border-brand-ink/30 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-bold uppercase text-brand-ink">{sub.projectTitle}</h3>
                  <Badge variant="yellow">{sub.status.replace(/_/g, ' ')}</Badge>
                </div>
                <p className="text-xs text-brand-ink/80">{sub.notes}</p>
                <div className="text-[11px] font-mono text-brand-ink/70">{sub.githubUrl}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
