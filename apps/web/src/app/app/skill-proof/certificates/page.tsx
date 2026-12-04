'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Award, ShieldCheck } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { ROUTES } from '@/lib/routes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function SkillProofCertificatesPage() {
  const { state } = useCandidateState();
  const role = getCareerBySlug(state.targetCareerSlug);
  const qualified = state.assessmentScore !== undefined && state.assessmentScore >= 70;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.skillProof.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Skill Proof Hub
        </Link>
        <Badge variant={qualified ? 'yellow' : 'default'}>
          {qualified ? '1 Earned Credential' : '0 Earned Credentials'}
        </Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase text-brand-ink">Earned Skill Certificates</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          Certificates are issued only after passing a calibrated diagnostic assessment (&ge; 70% score).
        </p>
      </div>

      {!qualified ? (
        <Card className="p-10 text-center space-y-4">
          <Award className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">No Certificates Earned Yet</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            Score 70% or higher on your target career baseline or specialty assessment to unlock a verifiable Skill Proof certificate.
          </p>
          <Link href={ROUTES.app.assessments.baseline}>
            <Button variant="primary">Take Assessment &rarr;</Button>
          </Link>
        </Card>
      ) : (
        <Card accentBorder="orange" className="p-6 space-y-3">
          <div className="flex items-center justify-between">
            <Badge variant="yellow">
              <ShieldCheck className="w-3 h-3 mr-1 inline" /> Verified Diagnostic Credential
            </Badge>
            <span className="text-xs font-mono text-brand-ink/70">Score: {state.assessmentScore}%</span>
          </div>
          <h2 className="font-display text-2xl uppercase text-brand-ink">
            {role?.title || state.targetCareerSlug} — Calibrated Readiness Certificate
          </h2>
          <p className="text-xs text-brand-ink/80">
            Awarded to <strong>{state.user.name || 'Candidate'}</strong> based on recorded assessment performance ({state.seenQuestionIds.length} calibrated items).
          </p>
        </Card>
      )}
    </div>
  );
}
