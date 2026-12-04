'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck, ExternalLink } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { PracticeHistoryStore, ProjectSubmissionsStore, PracticeAttemptRecord, ProjectSubmissionRecord } from '@/lib/data/activity-stores';
import { ROUTES } from '@/lib/routes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function EvidenceVaultPage() {
  const { state } = useCandidateState();
  const [practiceAttempts, setPracticeAttempts] = useState<PracticeAttemptRecord[]>([]);
  const [submissions, setSubmissions] = useState<ProjectSubmissionRecord[]>([]);

  useEffect(() => {
    setPracticeAttempts(PracticeHistoryStore.getAll().filter((p) => p.passed));
    setSubmissions(ProjectSubmissionsStore.getAll());
  }, []);

  const demonstratedSkills = state.skills.filter((s) => s.currentLevel !== 'L0');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.skillProof.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Skill Proof Hub
        </Link>
        <Badge variant="yellow">
          {demonstratedSkills.length + practiceAttempts.length + submissions.length} Evidence Records
        </Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase text-brand-ink">Cryptographic Evidence Vault</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          Auditable artifacts strictly derived from your actual assessments, passed practice runs, and submitted projects.
        </p>
      </div>

      {demonstratedSkills.length === 0 && practiceAttempts.length === 0 && submissions.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <ShieldCheck className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">Evidence Vault Empty</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            Complete a diagnostic assessment, pass a coding/SQL practice challenge, or submit a project repository to log verified evidence.
          </p>
          <Link href={ROUTES.app.assessments.baseline}>
            <Button variant="primary">Start Baseline Assessment</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {submissions.map((sub) => (
            <Card key={sub.id} accentBorder="orange" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <Badge variant="yellow" className="mb-1">PROJECT · {sub.status}</Badge>
                <h2 className="font-display text-xl uppercase text-brand-ink">{sub.projectTitle}</h2>
                <p className="text-xs text-brand-ink/70 font-mono">{sub.githubUrl}</p>
              </div>
              <a href={sub.githubUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-brand-orange hover:underline flex items-center gap-1 shrink-0">
                Inspect Repo <ExternalLink className="w-3.5 h-3.5" />
              </a>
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
