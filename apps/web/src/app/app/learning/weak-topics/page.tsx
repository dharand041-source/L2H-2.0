'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, AlertTriangle, CheckCircle2, BookOpen, Code2 } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { mapCareerSlugToR1Pathway } from '@/lib/data/careers-data';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { buildDetailedSkillGapAnalysisTS, R2ExtractedSkill } from '@/lib/r2/r2-engine';
import { readR2ConfirmedSkills, readR2WorkflowProgress } from '@/lib/r2/workflow-state';

export default function WeakTopicsPage() {
  const { state } = useCandidateState();
  const [r2Skills, setR2Skills] = useState<R2ExtractedSkill[]>([]);
  const [targetSlug, setTargetSlug] = useState('');
  const [weakChallengeRecs, setWeakChallengeRecs] = useState<
    Array<{
      topic_id: string;
      topic_title: string;
      skill: string;
      reasons: string[];
      retry_challenge_id: string | null;
    }>
  >([]);

  const learnerUid = state.user.email || state.user.id || 'demo-learner';

  useEffect(() => {
    const prog = readR2WorkflowProgress();
    setTargetSlug(prog.targetRoleSlug || state.targetCareerSlug || 'full-stack-developer');
    const local = readR2ConfirmedSkills();
    if (local.length > 0) setR2Skills(local);

    fetch(`/api/r2/learner/skills?user_id=${encodeURIComponent(learnerUid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.skills) && d.skills.length > 0) setR2Skills(d.skills);
      })
      .catch(() => {});

    fetch(
      `/api/learning/hub?user_id=${encodeURIComponent(learnerUid)}&role_slug=${encodeURIComponent(
        state.targetCareerSlug || 'python-developer'
      )}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.recommendations)) {
          setWeakChallengeRecs(
            d.recommendations.filter((rec: any) =>
              Array.isArray(rec.reasons) &&
              rec.reasons.some((r: string) => r.toLowerCase().includes('coding challenge'))
            )
          );
        }
      })
      .catch(() => {});
  }, [learnerUid, state.targetCareerSlug]);

  const r2Gaps = useMemo(() => {
    const confirmedIds = r2Skills.filter((s) => s.is_confirmed).map((s) => s.skill_id);
    return buildDetailedSkillGapAnalysisTS(
      confirmedIds,
      targetSlug || state.targetCareerSlug || 'full-stack-developer'
    ).missingRequired;
  }, [r2Skills, targetSlug, state.targetCareerSlug]);

  const weakSkills = state.skills.filter((s) => s.gap > 0).sort((a, b) => b.gap - a.gap);
  const r1Pathway = mapCareerSlugToR1Pathway(targetSlug || state.targetCareerSlug);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link
          href={ROUTES.app.learning.home}
          className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> Learning Hub
        </Link>
        <Badge variant="rose">{r2Gaps.length + weakSkills.length} Active Skill Gap(s)</Badge>
      </div>

      <div>
        <h1 className="font-display text-3xl sm:text-4xl uppercase text-brand-ink">
          Weak Topics &amp; Gap Remediation
        </h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          Combined from R2 missing required skills, failed Coding Arena attempts, and baseline assessments.
        </p>
      </div>

      {/* R1 Failed Challenge Recommendations */}
      {weakChallengeRecs.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold uppercase text-brand-ink">
            From Failed Coding Arena Submissions
          </h2>
          {weakChallengeRecs.map((rec) => (
            <Card key={rec.topic_id} accentBorder="rose" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <Badge variant="rose">R1 Remediation &bull; {rec.skill}</Badge>
                <div className="font-bold text-base text-brand-ink mt-1">{rec.topic_title}</div>
                <p className="text-xs text-brand-ink/75">{rec.reasons[0]}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <Link href={`${ROUTES.app.learning.home}?skill=${encodeURIComponent(rec.skill)}`}>
                  <Button variant="outline" size="sm">
                    <BookOpen className="w-3.5 h-3.5 mr-1" /> Study
                  </Button>
                </Link>
                {rec.retry_challenge_id && (
                  <Link
                    href={`${ROUTES.app.practice.home}?challenge=${encodeURIComponent(rec.retry_challenge_id)}`}
                  >
                    <Button variant="primary" size="sm">
                      <Code2 className="w-3.5 h-3.5 mr-1" /> Retry Challenge
                    </Button>
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* R2 Missing Required Skills */}
      {r2Gaps.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold uppercase text-brand-ink">
            From R2 Target Role Skill Gaps
          </h2>
          {r2Gaps.map((g) => (
            <Card key={g.skill_id} accentBorder="orange" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="yellow">{g.priority}</Badge>
                  <span className="font-bold text-sm text-brand-ink">{g.skill_name}</span>
                </div>
                <p className="text-xs text-brand-ink/75">{g.whyNeededForRole}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <Link href={`${ROUTES.app.learning.home}?skill=${encodeURIComponent(g.skill_id)}`}>
                  <Button variant="outline" size="sm">Study in Hub</Button>
                </Link>
                <Link
                  href={
                    r1Pathway
                      ? `${ROUTES.app.practice.home}?role=${encodeURIComponent(r1Pathway)}`
                      : ROUTES.app.practice.home
                  }
                >
                  <Button variant="primary" size="sm">Coding Arena &rarr;</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Baseline Assessment Skill Gaps */}
      {weakSkills.length === 0 && r2Gaps.length === 0 && weakChallengeRecs.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">Zero Unresolved Skill Gaps</h2>
          <p className="text-xs text-brand-ink/75">All tracked skills meet or exceed target role thresholds.</p>
        </Card>
      ) : (
        weakSkills.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold uppercase text-brand-ink">
              From Calibrated Role Assessments
            </h2>
            {weakSkills.map((t) => (
              <Card
                key={t.name}
                accentBorder={t.priority === 'CRITICAL' ? 'rose' : 'orange'}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={t.priority === 'CRITICAL' ? 'rose' : 'yellow'}>{t.priority} GAP</Badge>
                    <span className="text-xs font-mono text-brand-ink/70">
                      Current {t.currentLevel} &rarr; Target {t.requiredLevel} ({t.gap} level step
                      {t.gap > 1 ? 's' : ''})
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold uppercase text-brand-ink flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-brand-rose" /> {t.name}
                  </h3>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Link href={`${ROUTES.app.learning.home}?skill=${encodeURIComponent(t.name)}`}>
                    <Button variant="outline" size="sm">Study</Button>
                  </Link>
                  <Link href={`${ROUTES.app.practice.coding}?skill=${encodeURIComponent(t.name)}`}>
                    <Button variant="primary" size="sm">Practice {t.name} &rarr;</Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )
      )}
    </div>
  );
}
