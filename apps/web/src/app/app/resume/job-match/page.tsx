'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { OPPORTUNITIES_CATALOG } from '@/lib/data/opportunities-data';
import { ResumeStore, ResumeVersion, parseJobDescription, calculateATSAnalysis, ATSAnalysisResult } from '@/lib/resume';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function ResumeJobMatchPage() {
  const { state } = useCandidateState();
  const [activeVersion, setActiveVersion] = useState<ResumeVersion | null>(null);
  const [matches, setMatches] = useState<Array<{ job: (typeof OPPORTUNITIES_CATALOG)[0]; analysis: ATSAnalysisResult }>>([]);

  useEffect(() => {
    const active = ResumeStore.getActiveVersion();
    setActiveVersion(active);
    if (active) {
      const computed = OPPORTUNITIES_CATALOG.slice(0, 8)
        .map((job) => {
          const parsedJob = parseJobDescription(`${job.title} ${job.description} ${job.requiredSkills.join(', ')}`);
          const analysis = calculateATSAnalysis(active.id, active.parsedData, parsedJob, state.targetCareerSlug);
          return { job, analysis };
        })
        .sort((a, b) => b.analysis.compatibilityScore - a.analysis.compatibilityScore);
      setMatches(computed);
    }
  }, [state.targetCareerSlug]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.resume.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Back to Resume Hub
        </Link>
        <Badge variant="yellow">Live Resume-to-Job ATS Scoring</Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase text-brand-ink">Resume-to-Job Match Matrix</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          Computed against your active uploaded resume version using <code className="font-mono">ATS-L2H-2026.1</code>.
        </p>
      </div>

      {!activeVersion ? (
        <Card className="p-10 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">No Active Resume Found</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            Upload or paste your real resume in the Resume Hub to evaluate compatibility with opportunities.
          </p>
          <Link href={ROUTES.app.resume.home}>
            <Button variant="primary">Go to Resume Hub &rarr;</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {matches.map(({ job, analysis }) => (
            <Card key={job.id} accentBorder="orange" className="flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Badge variant={analysis.compatibilityScore >= 70 ? 'yellow' : 'rose'}>
                    {analysis.compatibilityScore}% Match
                  </Badge>
                  <span className="text-xs font-semibold text-brand-ink/65">{job.location}</span>
                </div>
                <h2 className="font-display text-xl uppercase text-brand-ink">{job.title}</h2>
                <p className="text-xs font-bold text-brand-ink/70">{job.companyName}</p>
                <p className="text-xs text-brand-ink/75 mt-2">
                  Matched keywords: {analysis.matchedRequiredSkills.slice(0, 4).join(', ') || 'None'}
                </p>
              </div>
              <Link href={ROUTES.app.opportunities.detail(job.id)}>
                <Button variant="outline" size="sm" fullWidth>Inspect Opportunity &rarr;</Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
