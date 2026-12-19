'use client';

import { Link } from '@/i18n/navigation';
import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import { ArrowLeft, FileText } from 'lucide-react';
import { ResumeStore, ATSAnalysisResult } from '@/lib/resume';
import { ROUTES } from '@/lib/routes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function ResumeHistoryPage() {
  const tRes = useTranslations('Resume');
  const [analyses, setAnalyses] = useState<ATSAnalysisResult[]>([]);

  useEffect(() => {
    setAnalyses(ResumeStore.getAnalyses());
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.resume.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {tRes('backToHub')}
        </Link>
        <Badge variant="yellow">{tRes('recordedScansCount', { count: analyses.length })}</Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase text-brand-ink">{tRes('atsScanHistoryHeading')}</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          {tRes('atsScanHistorySub')}
        </p>
      </div>

      {analyses.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <FileText className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">{tRes('noScansTitle')}</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            {tRes('noScansDesc')}
          </p>
          <Link href={ROUTES.app.resume.analyzer}>
            <Button variant="primary">{tRes('openAnalyzerBtn')} &rarr;</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {analyses.map((a) => (
            <Card key={a.id} accentBorder={a.compatibilityScore >= 70 ? 'orange' : 'rose'} className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="default">{a.scoringModelVersion}</Badge>
                  <span className="text-xs font-mono text-brand-ink/60">
                    {new Date(a.analyzedAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs font-bold text-brand-ink">
                  {tRes('matchedColon')} {a.matchedRequiredSkills.join(', ') || tRes('noneLabel')}
                </p>
                <p className="text-xs text-brand-ink/70">
                  {tRes('missingColon')} {a.missingRequiredSkills.join(', ') || tRes('noneLabel')}
                </p>
              </div>
              <div className="font-display text-3xl text-brand-orange shrink-0">
                {a.compatibilityScore}%
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
