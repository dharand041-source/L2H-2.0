'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { PracticeHistoryStore, PracticeAttemptRecord } from '@/lib/data/activity-stores';
import { ROUTES } from '@/lib/routes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface R1Attempt {
  submission_id: string;
  challenge_id: string;
  role_slug: string;
  language: string;
  score: number;
  status: string;
  attempt_number: number;
  created_at: string;
}

export default function EvidenceVaultPage() {
  const { state } = useCandidateState();
  const [practiceAttempts, setPracticeAttempts] = useState<PracticeAttemptRecord[]>([]);
  const [r1Attempts, setR1Attempts] = useState<R1Attempt[]>([]);

  useEffect(() => {
    setPracticeAttempts(PracticeHistoryStore.getAll().filter((p) => p.passed));
    const uid = state.user.email || state.user.id || 'demo-learner';
    fetch(`/api/r1/challenges?portfolio=1&user_id=${encodeURIComponent(uid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.attempts)) {
          setR1Attempts(d.attempts);
        }
      })
      .catch(() => {});
  }, [state.user.email, state.user.id]);

  const demonstratedSkills = state.skills.filter((s) => s.currentLevel !== 'L0');
  const totalCount = demonstratedSkills.length + practiceAttempts.length + r1Attempts.length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.skillProof.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Verified Portfolio
        </Link>
        <Badge variant="yellow">{totalCount} Evidence Records</Badge>
      </div>

      <div>
        <h1 className="font-display text-3xl sm:text-4xl uppercase text-brand-ink">Verified Evidence Vault</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          Auditable artifacts strictly derived from your R1 Coding Arena submissions, assessments, and Practice I/O checks.
        </p>
      </div>

      {totalCount === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <ShieldCheck className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">Evidence Vault Empty</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            Solve a sequential coding challenge in Coding Arena or complete a diagnostic assessment to log verified evidence.
          </p>
          <Link href={ROUTES.app.practice.home}>
            <Button variant="primary">Open Coding Arena</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {r1Attempts.map((att) => (
            <Card key={att.submission_id} accentBorder="orange" className="flex items-center justify-between gap-4">
              <div>
                <Badge variant={att.status === 'ACCEPTED' ? 'orange' : 'paper'} className="mb-1">
                  R1 {att.status} &bull; {att.language}
                </Badge>
                <h2 className="font-display text-lg uppercase text-brand-ink">
                  {att.challenge_id} ({att.role_slug})
                </h2>
                <p className="text-xs text-brand-ink/70">
                  Attempt #{att.attempt_number} &bull; {att.created_at.slice(0, 10)}
                </p>
              </div>
              <span className="font-display text-2xl text-brand-orange">{att.score}%</span>
            </Card>
          ))}

          {practiceAttempts.map((pa) => (
            <Card key={pa.id} accentBorder="yellow" className="flex items-center justify-between gap-4">
              <div>
                <Badge variant="default" className="mb-1">{pa.category} PRACTICE</Badge>
                <h2 className="font-display text-lg uppercase text-brand-ink">{pa.challengeTitle}</h2>
                <p className="text-xs text-brand-ink/70">{pa.skillName} &bull; {pa.details}</p>
              </div>
              <span className="font-display text-2xl text-brand-orange">{pa.score}%</span>
            </Card>
          ))}

          {demonstratedSkills.map((sk) => (
            <Card key={sk.name} className="flex items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase text-brand-ink/60">Assessment / Skill Calibration</span>
                <h2 className="font-display text-lg uppercase text-brand-ink">{sk.name}</h2>
              </div>
              <Badge level={sk.currentLevel}>{sk.currentLevel}</Badge>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
