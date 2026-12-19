'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SymbolicBadgeGrid, SymbolicBadgeItem } from '@/components/skill-proof/symbolic-badge-grid';

export default function VerifiedSkillsMatrixPage() {
  const { state } = useCandidateState();
  const [r1Badges, setR1Badges] = useState<SymbolicBadgeItem[]>([]);

  useEffect(() => {
    const uid = state.user.email || state.user.id || 'demo-learner';
    fetch(`/api/r1/challenges?portfolio=1&user_id=${encodeURIComponent(uid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.badges)) {
          setR1Badges(d.badges.filter((b: SymbolicBadgeItem) => b.status === 'EARNED'));
        }
      })
      .catch(() => {});
  }, [state.user.email, state.user.id]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.skillProof.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Verified Portfolio
        </Link>
        <Link href={ROUTES.app.skillProof.public} className="text-xs font-bold text-brand-orange uppercase hover:underline">
          Preview Public Passport &rarr;
        </Link>
      </div>

      <div>
        <h1 className="font-display text-3xl sm:text-4xl uppercase text-brand-ink">Verified Competency Matrix</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          R1 coding badges and calibrated skill levels backed by real assessment or submission evidence.
        </p>
      </div>

      <Card className="p-5 space-y-3">
        <h2 className="font-display text-lg font-bold uppercase text-brand-ink">
          R1 Challenge-Verified Skill Badges ({r1Badges.length})
        </h2>
        <SymbolicBadgeGrid badges={r1Badges} />
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {state.skills.map((s) => {
          const isVerified = s.currentLevel !== 'L0' && (s.evidenceCount || 0) > 0;
          return (
            <Card key={s.name} accentBorder={isVerified ? 'orange' : 'none'} className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm uppercase text-brand-ink">{s.name}</span>
                <Badge level={s.currentLevel}>{s.currentLevel}</Badge>
              </div>
              <div className="flex items-center justify-between text-xs text-brand-ink/70">
                <span>Target: {s.requiredLevel}</span>
                <span>{s.evidenceCount || 0} evidence log(s)</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold">
                {isVerified ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-orange" />
                    <span className="text-brand-orange">Verified Evidence Recorded</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-3.5 h-3.5 text-brand-ink/50" />
                    <span className="text-brand-ink/60">Not Yet Demonstrated</span>
                  </>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {state.skills.every((s) => s.currentLevel === 'L0') && r1Badges.length === 0 && (
        <Link href={ROUTES.app.practice.home}>
          <Button variant="primary" size="md">Open Coding Arena to Verify Skills &rarr;</Button>
        </Link>
      )}
    </div>
  );
}
