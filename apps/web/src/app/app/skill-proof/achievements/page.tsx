'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Trophy, CheckCircle2, Lock } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { PracticeHistoryStore, InterviewHistoryStore } from '@/lib/data/activity-stores';
import { ROUTES } from '@/lib/routes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SymbolicBadgeGrid, SymbolicBadgeItem } from '@/components/skill-proof/symbolic-badge-grid';

export default function SkillProofAchievementsPage() {
  const { state } = useCandidateState();
  const [practiceCount, setPracticeCount] = useState(0);
  const [r1CompletedCount, setR1CompletedCount] = useState(0);
  const [r1Badges, setR1Badges] = useState<SymbolicBadgeItem[]>([]);
  const [interviewCount, setInterviewCount] = useState(0);

  useEffect(() => {
    setPracticeCount(PracticeHistoryStore.getAll().filter((p) => p.passed).length);
    setInterviewCount(InterviewHistoryStore.getAll().length);

    const uid = state.user.email || state.user.id || 'demo-learner';
    fetch(`/api/profile/unified?user_id=${encodeURIComponent(uid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        if (d.r1) {
          setR1CompletedCount(Number(d.r1.total_completed_challenges || 0));
          if (Array.isArray(d.r1.badges)) {
            setR1Badges(d.r1.badges.filter((b: SymbolicBadgeItem) => b.status === 'EARNED'));
          }
        }
        if (d.interview_simulator?.total_sessions) {
          setInterviewCount((prev) => Math.max(prev, Number(d.interview_simulator.total_sessions)));
        }
      })
      .catch(() => {});
  }, [state.user.email, state.user.id]);

  const milestones = [
    {
      title: 'Baseline Calibrated',
      desc: 'Submitted a complete baseline diagnostic assessment.',
      unlocked: state.assessmentScore !== undefined && state.assessmentScore > 0,
    },
    {
      title: 'R1 Coding Practitioner',
      desc: 'Passed at least 1 server-evaluated coding challenge.',
      unlocked: r1CompletedCount > 0 || practiceCount > 0,
    },
    {
      title: 'Symbolic Badge Holder',
      desc: 'Earned at least 1 verified R1 skill badge.',
      unlocked: r1Badges.length > 0,
    },
    {
      title: 'Interview Ready',
      desc: 'Completed a structured mock interview round.',
      unlocked: interviewCount > 0 || (state.interviewScore || 0) > 0,
    },
  ];

  const unlockedCount = milestones.filter((m) => m.unlocked).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.skillProof.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Verified Portfolio
        </Link>
        <Badge variant="yellow">{unlockedCount} / {milestones.length} Unlocked</Badge>
      </div>

      <div>
        <h1 className="font-display text-3xl sm:text-4xl uppercase text-brand-ink">Verified Journey Achievements</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          Milestones and symbolic badges unlock strictly from verified actions recorded on your account.
        </p>
      </div>

      <Card className="p-5 space-y-3">
        <h2 className="font-display text-lg font-bold uppercase text-brand-ink">
          Earned Symbolic Badges ({r1Badges.length})
        </h2>
        <SymbolicBadgeGrid badges={r1Badges} />
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {milestones.map((m) => (
          <Card key={m.title} accentBorder={m.unlocked ? 'orange' : 'none'} className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Trophy className={`w-4 h-4 ${m.unlocked ? 'text-brand-orange' : 'text-brand-ink/35'}`} />
                <span className="font-display text-xl uppercase text-brand-ink">{m.title}</span>
              </div>
              <p className="text-xs text-brand-ink/75">{m.desc}</p>
            </div>
            {m.unlocked ? (
              <CheckCircle2 className="w-5 h-5 text-brand-orange shrink-0" />
            ) : (
              <Lock className="w-5 h-5 text-brand-ink/35 shrink-0" />
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
