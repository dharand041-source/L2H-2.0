'use client';

import React from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ShieldCheck,
  Terminal,
  Lock,
} from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SymbolicBadgeGrid, SymbolicBadgeItem } from '@/components/skill-proof/symbolic-badge-grid';
import { SettingsStore } from '@/lib/settings';

export default function SkillProofHubPage() {
  const { state } = useCandidateState();
  const [highlightedSubmissionId, setHighlightedSubmissionId] = React.useState<string>('');
  const [allowPublic, setAllowPublic] = React.useState(true);
  const [r1Portfolio, setR1Portfolio] = React.useState<{
    verified_skills: string[];
    badges: SymbolicBadgeItem[];
    languages_used: string[];
    attempts: Array<{
      submission_id: string;
      challenge_id: string;
      role_slug: string;
      language: string;
      score: number;
      status: string;
      attempt_number: number;
      created_at: string;
    }>;
    completed_challenges_count: number;
  } | null>(null);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const sub = new URLSearchParams(window.location.search).get('submission') || '';
      if (sub) setHighlightedSubmissionId(sub);
      setAllowPublic(SettingsStore.getSettings().allowEmployerSkillReceipts);
    }
    const uid = state.user.email || state.user.id || 'demo-learner';
    fetch(`/api/r1/challenges?portfolio=1&user_id=${encodeURIComponent(uid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.badges)) setR1Portfolio(d);
      })
      .catch(() => {});
  }, [state.user.email, state.user.id]);

  const proofTabs = [
    { label: 'Verified Skills Ledger', href: ROUTES.app.skillProof.skills },
    { label: 'Artifact Evidence', href: ROUTES.app.skillProof.evidence },
    { label: 'Coding Arena', href: ROUTES.app.practice.home },
    { label: 'Open Certifications', href: ROUTES.app.skillProof.certificates },
    { label: 'Achievements', href: ROUTES.app.skillProof.achievements },
    { label: 'Public Passport', href: ROUTES.app.skillProof.public },
  ];

  const earnedBadges = (r1Portfolio?.badges || []).filter((b) => b.status === 'EARNED');

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="border-b border-slate-900/10 pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="yellow">Verified Portfolio</Badge>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink/70 uppercase tracking-wider">
                {allowPublic ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" /> Recruiter Receipt Opt-In
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-brand-rose" /> Private Portfolio
                  </>
                )}
              </span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-brand-ink">
              Verified Portfolio &amp; Badges
            </h1>
            <p className="text-sm sm:text-base text-brand-ink/75 max-w-2xl mt-1">
              Symbolic badges and auditable evidence awarded strictly upon passing server-evaluated R1 challenges and calibrated assessments.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link href={ROUTES.app.practice.home}>
              <Button variant="outline" size="md">
                <Terminal className="w-4 h-4 mr-1.5" /> Coding Arena
              </Button>
            </Link>
            <Link href={ROUTES.app.interview.mock}>
              <Button variant="primary" size="md">
                Interview Prep &rarr;
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Symbolic Badge Showcase */}
      <div className="bg-white rounded-3xl border border-slate-900/10 p-6 sm:p-8 shadow-editorial space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/10 pb-4">
          <div>
            <Badge variant="orange">Symbolic R1 Badges ({earnedBadges.length})</Badge>
            <h2 className="font-display text-xl sm:text-2xl font-bold uppercase text-brand-ink mt-1.5">
              Earned Skill Icons &amp; Programming Evidence
            </h2>
            <p className="text-xs text-brand-ink/75">
              Select any badge icon to inspect challenge details and evidence. Completed Challenges:{' '}
              <strong>{r1Portfolio?.completed_challenges_count || 0}</strong> &bull; Languages:{' '}
              <strong>{r1Portfolio?.languages_used?.join(', ') || 'None yet'}</strong>
            </p>
          </div>
          <Link href={ROUTES.app.profile} className="text-xs font-bold text-brand-orange hover:underline">
            Control Visibility in Profile &rarr;
          </Link>
        </div>

        <SymbolicBadgeGrid badges={earnedBadges} />

        {r1Portfolio && r1Portfolio.attempts.length > 0 && (
          <div className="pt-4 border-t border-slate-900/10 space-y-2.5">
            <div className="text-xs font-extrabold uppercase text-brand-ink">
              Recent Submission Evidence ({r1Portfolio.attempts.length})
            </div>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {r1Portfolio.attempts.slice(0, 12).map((att) => {
                const isHighlighted = highlightedSubmissionId === att.submission_id;
                return (
                  <div
                    key={att.submission_id}
                    className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
                      isHighlighted
                        ? 'bg-[#EEF2FF] border-brand-orange ring-1 ring-brand-orange/30'
                        : 'bg-brand-cream/55 border-slate-900/10'
                    }`}
                  >
                    <span>
                      <strong>{att.challenge_id}</strong> ({att.role_slug}) &bull; Attempt #{att.attempt_number} &bull;{' '}
                      {att.language} &bull; <span className="text-brand-ink/60">{att.created_at.slice(0, 10)}</span>
                    </span>
                    <span className="font-mono font-bold text-brand-ink">
                      {att.status} ({att.score}/100)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Subpage Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {proofTabs.map((tab) => (
          <Link
            key={tab.label}
            href={tab.href}
            className="px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap bg-white border border-slate-900/10 hover:bg-brand-orange hover:text-white transition-all shadow-editorial-sm"
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {/* Calibrated Assessment Ledger */}
      <div className="bg-white rounded-3xl border border-slate-900/10 p-6 sm:p-8 shadow-editorial space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-900/10">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-ink/60 block">
              Portfolio Holder: {state.user.name || 'Candidate'}
            </span>
            <h2 className="font-display text-xl font-bold uppercase text-brand-ink">
              Role Competency Calibration Ledger
            </h2>
          </div>
          <Badge variant={state.skills.filter((s) => s.currentLevel !== 'L0').length > 0 ? 'yellow' : 'rose'}>
            {state.skills.filter((s) => s.currentLevel !== 'L0').length} Calibrated Skills
          </Badge>
        </div>

        <div className="space-y-2.5">
          {state.skills.map((skill) => {
            const isVerified =
              skill.currentLevel !== 'L0' &&
              (skill.evidenceCount > 0 || (state.assessmentScore !== undefined && state.assessmentScore > 0));

            return (
              <div
                key={skill.name}
                className="p-4 rounded-2xl bg-brand-cream/55 border border-slate-900/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-brand-ink">{skill.name}</span>
                    <Badge variant={isVerified ? 'yellow' : 'paper'}>{skill.currentLevel}</Badge>
                  </div>
                  <div className="text-xs text-brand-ink/70 mt-1">
                    {isVerified ? (
                      <>
                        Evidence: {skill.evidenceCount || 1} verified artifact(s) &bull; Confidence:{' '}
                        {Math.round((skill.confidence || 0.8) * 100)}%
                      </>
                    ) : (
                      <>Pending demonstration &bull; Target Benchmark: {skill.requiredLevel}</>
                    )}
                  </div>
                </div>

                <div>
                  {isVerified ? (
                    <span className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Demonstrated
                    </span>
                  ) : (
                    <Link href={ROUTES.app.practice.home}>
                      <Button variant="outline" size="sm" className="text-xs">
                        Verify in Arena &rarr;
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
