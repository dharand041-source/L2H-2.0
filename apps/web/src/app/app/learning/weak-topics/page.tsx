'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function WeakTopicsPage() {
  const { state } = useCandidateState();
  const weakSkills = state.skills
    .filter((s) => s.gap > 0)
    .sort((a, b) => b.gap - a.gap);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.learning.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Learning Hub
        </Link>
        <Badge variant="rose">{weakSkills.length} Active Skill Gap(s)</Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase text-brand-ink">Weak Topics &amp; Gap Remediation</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          Derived dynamically from your calibrated levels vs target role requirements.
        </p>
      </div>

      {weakSkills.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">Zero Unresolved Skill Gaps</h2>
          <p className="text-xs text-brand-ink/75">All tracked skills meet or exceed target role thresholds.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {weakSkills.map((t) => (
            <Card key={t.name} accentBorder={t.priority === 'CRITICAL' ? 'rose' : 'orange'} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant={t.priority === 'CRITICAL' ? 'rose' : 'yellow'}>{t.priority} GAP</Badge>
                  <span className="text-xs font-mono text-brand-ink/70">
                    Current {t.currentLevel} &rarr; Target {t.requiredLevel} ({t.gap} level step{t.gap > 1 ? 's' : ''})
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold uppercase text-brand-ink flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-brand-rose" /> {t.name}
                </h2>
              </div>
              <div className="flex gap-2 shrink-0">
                <Link href={`${ROUTES.app.practice.coding}?skill=${encodeURIComponent(t.name)}`}>
                  <Button variant="primary" size="sm">Practice {t.name} &rarr;</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
