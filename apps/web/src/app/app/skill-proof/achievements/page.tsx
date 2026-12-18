'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Trophy, CheckCircle2, Lock } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { PracticeHistoryStore, ProjectSubmissionsStore, InterviewHistoryStore } from '@/lib/data/activity-stores';
import { ROUTES } from '@/lib/routes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function SkillProofAchievementsPage() {
  const { state } = useCandidateState();
  const [practiceCount, setPracticeCount] = useState(0);
  const [projectCount, setProjectCount] = useState(0);
  const [interviewCount, setInterviewCount] = useState(0);

  useEffect(() => {
    setPracticeCount(PracticeHistoryStore.getAll().filter((p) => p.passed).length);
    setProjectCount(ProjectSubmissionsStore.getAll().length);
    setInterviewCount(InterviewHistoryStore.getAll().length);
  }, []);

  const milestones = [
    {
      title: 'Baseline Calibrated',
      desc: 'Submitted a complete baseline diagnostic assessment.',
      unlocked: state.assessmentScore !== undefined,
    },
    {
      title: 'Sandbox Practitioner',
      desc: 'Passed at least 1 coding or SQL practice challenge.',
      unlocked: practiceCount > 0,
    },
    {
      title: 'Project Builder',
      desc: 'Submitted a real repository deliverable with architectural notes.',
      unlocked: projectCount > 0,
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
          <ArrowLeft className="w-4 h-4" /> Skill Proof Hub
        </Link>
        <Badge variant="yellow">{unlockedCount} / {milestones.length} Unlocked</Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase text-brand-ink">Verified Journey Achievements</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          Milestones unlock strictly from verified actions recorded on your account.
        </p>
      </div>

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
