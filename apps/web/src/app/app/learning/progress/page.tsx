'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { generateCareerRoadmap } from '@/lib/roadmap';
import { ROUTES } from '@/lib/routes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function LearningProgressPage() {
  const { state } = useCandidateState();
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(`l2h_completed_nodes_${state.targetCareerSlug}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCompletedIds(parsed);
      }
    } catch {}
  }, [state.targetCareerSlug]);

  const roadmap = generateCareerRoadmap({
    targetRoleSlug: state.targetCareerSlug,
    userSkills: state.skills,
    assessmentScore: state.assessmentScore,
    completedNodeIds: completedIds,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.learning.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Learning Hub
        </Link>
        <Badge variant="yellow">{roadmap.targetRoleTitle}</Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase text-brand-ink">Learning Progress Analytics</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          Computed strictly from recorded roadmap node completions and calibrated skill readiness.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card accentBorder="orange" className="p-6">
          <span className="text-xs font-bold uppercase text-brand-ink/60">Completed Milestones</span>
          <div className="font-display text-4xl font-bold text-brand-orange mt-1">
            {roadmap.completedNodes} / {roadmap.totalNodes}
          </div>
          <p className="text-xs text-brand-ink/60 mt-1">Recorded in roadmap progress</p>
        </Card>
        <Card accentBorder="yellow" className="p-6">
          <span className="text-xs font-bold uppercase text-brand-ink/60">Roadmap Completion</span>
          <div className="font-display text-4xl font-bold text-brand-ink mt-1">{roadmap.progressPercent}%</div>
          <p className="text-xs text-brand-ink/60 mt-1">Estimated {roadmap.estimatedTotalHours} total hrs</p>
        </Card>
        <Card accentBorder="rose" className="p-6">
          <span className="text-xs font-bold uppercase text-brand-ink/60">Role Readiness</span>
          <div className="font-display text-4xl font-bold text-brand-rose mt-1">
            {state.assessmentScore !== undefined ? `${state.readinessScore}%` : 'NOT ASSESSED'}
          </div>
          <p className="text-xs text-brand-ink/60 mt-1">{roadmap.criticalGapsCount} critical gap(s) remaining</p>
        </Card>
      </div>

      <Link href={ROUTES.app.learning.roadmap}>
        <Button variant="primary">Resume Personalized Roadmap &rarr;</Button>
      </Link>
    </div>
  );
}
