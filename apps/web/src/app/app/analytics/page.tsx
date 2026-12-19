'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useCandidateState, getNextBestAction } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SymbolicBadgeGrid, SymbolicBadgeItem } from '@/components/skill-proof/symbolic-badge-grid';
import { InterviewHistoryStore } from '@/lib/data/activity-stores';

export default function CareerProgressReadinessPage() {
  const { state } = useCandidateState();
  const currentRole = getCareerBySlug(state.targetCareerSlug);
  const nextAction = getNextBestAction(state);
  const isAssessed = state.assessmentScore !== undefined && state.assessmentScore > 0;

  const [unified, setUnified] = useState<any>(null);
  const [localInterviewAvg, setLocalInterviewAvg] = useState<number | null>(null);
  const [localInterviewCount, setLocalInterviewCount] = useState<number>(0);

  const learnerUid = state.user.email || state.user.id || 'demo-learner';

  useEffect(() => {
    const localInts = InterviewHistoryStore.getAll();
    setLocalInterviewCount(localInts.length);
    if (localInts.length > 0) {
      setLocalInterviewAvg(
        Math.round(localInts.reduce((s, i) => s + i.overallScore, 0) / localInts.length)
      );
    }

    fetch(`/api/profile/unified?user_id=${encodeURIComponent(learnerUid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && !d.error) setUnified(d);
      })
      .catch(() => {});
  }, [learnerUid]);

  const r1Completed = Number(unified?.r1?.total_completed_challenges || 0);
  const r1Badges: SymbolicBadgeItem[] = (unified?.r1?.badges || []).filter(
    (b: SymbolicBadgeItem) => b.status === 'EARNED'
  );
  const r1VerifiedCount = (unified?.r1?.verified_skills || []).length;
  const learningDone = Number(unified?.learning_hub?.completed_count || 0);
  const learningOpened = Number(unified?.learning_hub?.opened_count || 0);
  const interviewTotal = Math.max(
    Number(unified?.interview_simulator?.total_sessions || 0),
    localInterviewCount
  );
  const interviewScore =
    unified?.interview_simulator?.latest_score ?? localInterviewAvg ?? (state.interviewScore || null);
  const appliedCount = Math.max(
    Number(unified?.applications?.applied_count || 0),
    (state.applications || []).filter((a) => a.status !== 'SAVED').length
  );
  const savedCount = Math.max(
    Number(unified?.applications?.saved_count || 0),
    (state.applications || []).filter((a) => a.status === 'SAVED').length
  );

  // Explicit, documented weighted career-readiness index derived solely from real records
  const hasAnyEvidence =
    isAssessed || r1Completed > 0 || learningDone > 0 || interviewTotal > 0 || appliedCount > 0;
  const readinessBreakdown = {
    skillAssessment40: isAssessed ? Math.round((state.readinessScore / 100) * 40) : 0,
    codingProof25: Math.min(25, Math.round((r1Completed / 10) * 25)),
    learning15: Math.min(15, learningDone * 3),
    interview10: interviewScore ? Math.round((interviewScore / 100) * 10) : 0,
    applications10: Math.min(10, appliedCount * 5),
  };
  const compositeReadiness = hasAnyEvidence
    ? Math.min(
        100,
        readinessBreakdown.skillAssessment40 +
          readinessBreakdown.codingProof25 +
          readinessBreakdown.learning15 +
          readinessBreakdown.interview10 +
          readinessBreakdown.applications10
      )
    : 0;

  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="border-b border-slate-900/10 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="yellow">Career Progress &amp; Readiness</Badge>
            <span className="text-xs font-mono text-brand-ink/70 font-bold uppercase tracking-wider">
              Target Role: {currentRole?.title || 'Select Target Role'}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-brand-ink">
            Career Progress &amp; Readiness
          </h1>
          <p className="text-sm sm:text-base text-brand-ink/75 max-w-2xl mt-1">
            Transparent progress across Learning Hub, R1 Coding Challenges, Verified Skills, Interview Performance, and Job Applications.
          </p>
        </div>

        <Link href={unified?.next_action?.href || nextAction.ctaUrl}>
          <Button variant="accent" size="md">
            {unified?.next_action?.cta || nextAction.ctaText} &rarr;
          </Button>
        </Link>
      </div>

      {/* 5 Core Progress Dimensions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card accentBorder="orange" className="p-5 space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-ink/60">
            Learning Completion
          </span>
          <div className="font-display text-3xl font-bold text-brand-ink">{learningDone} Done</div>
          <span className="text-xs text-brand-ink/70">{learningOpened} topic(s) studied</span>
        </Card>

        <Card accentBorder="yellow" className="p-5 space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-ink/60">
            Coding Challenges
          </span>
          <div className="font-display text-3xl font-bold text-brand-orange">{r1Completed}</div>
          <span className="text-xs text-brand-ink/70">R1 server-passed challenges</span>
        </Card>

        <Card accentBorder="pink" className="p-5 space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-ink/60">
            Verified Skills
          </span>
          <div className="font-display text-3xl font-bold text-brand-ink">{r1VerifiedCount}</div>
          <span className="text-xs text-brand-ink/70">{r1Badges.length} symbolic badge(s)</span>
        </Card>

        <Card accentBorder="rose" className="p-5 space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-ink/60">
            Interview Performance
          </span>
          <div className="font-display text-3xl font-bold text-brand-rose">
            {interviewScore !== null ? `${interviewScore}%` : '—'}
          </div>
          <span className="text-xs text-brand-ink/70">{interviewTotal} completed session(s)</span>
        </Card>

        <Card accentBorder="none" className="p-5 space-y-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-ink/60">
            Application Progress
          </span>
          <div className="font-display text-3xl font-bold text-brand-ink">{appliedCount} Applied</div>
          <span className="text-xs text-brand-ink/70">{savedCount} saved opportunity(s)</span>
        </Card>
      </div>

      {/* Documented Career Readiness Breakdown */}
      <div className="bg-white rounded-3xl border border-slate-900/10 p-6 shadow-editorial space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/10 pb-3">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-ink/60">
              Auditable Formula (40% Assessment + 25% R1 Challenges + 15% Learning + 10% Interview + 10% Applications)
            </span>
            <h2 className="font-display text-xl font-bold uppercase text-brand-ink mt-0.5">
              Overall Career Readiness Index: {hasAnyEvidence ? `${compositeReadiness}%` : 'Not Yet Started (0%)'}
            </h2>
          </div>
          <Link href={ROUTES.app.skillProof.home} className="text-xs font-bold text-brand-orange hover:underline">
            Inspect Verified Portfolio &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
          <div className="p-3 rounded-2xl bg-brand-cream/60 border border-slate-900/10">
            <div className="font-bold text-brand-ink">Skill Baseline (40)</div>
            <div className="font-display text-xl text-brand-orange mt-1">{readinessBreakdown.skillAssessment40}/40</div>
          </div>
          <div className="p-3 rounded-2xl bg-brand-cream/60 border border-slate-900/10">
            <div className="font-bold text-brand-ink">R1 Coding Proof (25)</div>
            <div className="font-display text-xl text-brand-orange mt-1">{readinessBreakdown.codingProof25}/25</div>
          </div>
          <div className="p-3 rounded-2xl bg-brand-cream/60 border border-slate-900/10">
            <div className="font-bold text-brand-ink">Learning Study (15)</div>
            <div className="font-display text-xl text-brand-orange mt-1">{readinessBreakdown.learning15}/15</div>
          </div>
          <div className="p-3 rounded-2xl bg-brand-cream/60 border border-slate-900/10">
            <div className="font-bold text-brand-ink">Interview Score (10)</div>
            <div className="font-display text-xl text-brand-orange mt-1">{readinessBreakdown.interview10}/10</div>
          </div>
          <div className="p-3 rounded-2xl bg-brand-cream/60 border border-slate-900/10">
            <div className="font-bold text-brand-ink">Applications (10)</div>
            <div className="font-display text-xl text-brand-orange mt-1">{readinessBreakdown.applications10}/10</div>
          </div>
        </div>
      </div>

      {/* Symbolic Badges Earned */}
      <div className="bg-white rounded-3xl border border-slate-900/10 p-6 shadow-editorial space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold uppercase text-brand-ink">
            Earned Symbolic Skill Badges ({r1Badges.length})
          </h2>
          <Link href={ROUTES.app.practice.home} className="text-xs font-bold text-brand-orange hover:underline">
            Coding Arena &rarr;
          </Link>
        </div>
        <SymbolicBadgeGrid badges={r1Badges} />
      </div>

      {/* Competency Matrix */}
      <div className="bg-white rounded-3xl border border-slate-900/10 p-6 shadow-editorial space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-900/10">
          <h2 className="font-display text-lg font-bold uppercase text-brand-ink">
            Role Skill Benchmark Breakdown
          </h2>
          <Link href={ROUTES.app.skills.analysis} className="text-xs font-bold text-brand-orange hover:underline">
            Full Skill Gap Matrix &rarr;
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-900/10 bg-brand-cream/60 text-brand-ink font-bold uppercase">
                <th className="p-3">Competency</th>
                <th className="p-3">Current Level</th>
                <th className="p-3">Target Level</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/10">
              {state.skills.map((s) => {
                const isTargetMet = s.gap === 0;
                return (
                  <tr key={s.name}>
                    <td className="p-3 font-bold text-brand-ink">{s.name}</td>
                    <td className="p-3">
                      <Badge level={s.currentLevel}>{isAssessed ? s.currentLevel : 'NOT ASSESSED'}</Badge>
                    </td>
                    <td className="p-3">
                      <Badge level={s.requiredLevel}>{s.requiredLevel}</Badge>
                    </td>
                    <td className="p-3">
                      <span className={`text-[11px] font-bold ${isTargetMet ? 'text-emerald-700' : 'text-brand-rose'}`}>
                        {isTargetMet ? 'Target Met' : `${s.gap} Level Gap`}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <Link href={ROUTES.app.practice.home} className="font-bold text-brand-orange hover:underline">
                        Practice &rarr;
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
