'use client';

import { Link } from '@/i18n/navigation';
import React from 'react';
import { useTranslations } from 'next-intl';

import { ArrowLeft, Award, ShieldCheck } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { ROUTES } from '@/lib/routes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function SkillProofCertificatesPage() {
  const tSkills = useTranslations('Skills');
  const tDyn = useTranslations('Dynamic');
  const { state } = useCandidateState();
  const role = getCareerBySlug(state.targetCareerSlug);
  const qualified = state.assessmentScore !== undefined && state.assessmentScore >= 70;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.skillProof.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {tSkills('skillProofHubLink')}
        </Link>
        <Badge variant={qualified ? 'yellow' : 'default'}>
          {qualified ? tSkills('cert1Earned') : tSkills('cert0Earned')}
        </Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase text-brand-ink">{tSkills('certTitle')}</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          {tSkills('certSub')}
        </p>
      </div>

      {!qualified ? (
        <Card className="p-10 text-center space-y-4">
          <Award className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">{tSkills('noCertTitle')}</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            {tSkills('noCertDesc')}
          </p>
          <Link href={ROUTES.app.assessments.baseline}>
            <Button variant="primary">{tSkills('takeAssessmentBtn')} &rarr;</Button>
          </Link>
        </Card>
      ) : (
        <Card accentBorder="orange" className="p-6 space-y-3">
          <div className="flex items-center justify-between">
            <Badge variant="yellow">
              <ShieldCheck className="w-3 h-3 mr-1 inline" /> {tSkills('verifiedCredentialBadge')}
            </Badge>
            <span className="text-xs font-mono text-brand-ink/70">{tSkills('certScorePrefix', { score: state.assessmentScore ?? 0 })}</span>
          </div>
          <h2 className="font-display text-2xl uppercase text-brand-ink">
            {tSkills('certCardTitle', { role: role?.title || state.targetCareerSlug })}
          </h2>
          <p className="text-xs text-brand-ink/80">
            {tSkills('certAwardedDesc', { name: state.user.name || tDyn('candidate'), count: state.seenQuestionIds.length })}
          </p>
        </Card>
      )}
    </div>
  );
}
