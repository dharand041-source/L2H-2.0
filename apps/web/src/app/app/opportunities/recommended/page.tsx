'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { OPPORTUNITIES_CATALOG, calculateExplainableMatch } from '@/lib/data/opportunities-data';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function RecommendedOpportunitiesPage() {
  const { state } = useCandidateState();

  const ranked = useMemo(() => {
    return OPPORTUNITIES_CATALOG.map((job) => ({
      job,
      match: calculateExplainableMatch(job, state.skills, state.targetCareerSlug),
    }))
      .sort((a, b) => b.match.overallScore - a.match.overallScore)
      .slice(0, 9);
  }, [state.skills, state.targetCareerSlug]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.opportunities.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Opportunities Hub
        </Link>
        <Badge variant="yellow">Calibrated Match Engine</Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase text-brand-ink">Recommended Opportunities</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          Ranked strictly by your calibrated non-L0 skills and target career alignment.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ranked.map(({ job, match }) => (
          <Card key={job.id} accentBorder="orange" className="flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between mb-2">
                <Badge variant={match.overallScore >= 70 ? 'yellow' : 'default'}>{match.overallScore}% Match</Badge>
                <span className="text-xs font-semibold text-brand-ink/65">{job.location}</span>
              </div>
              <h2 className="font-display text-xl uppercase text-brand-ink">{job.title}</h2>
              <p className="text-xs font-bold text-brand-ink/70">{job.companyName}</p>
              <p className="text-xs text-brand-ink/75 mt-2">
                {match.matchedSkills.length}/{job.requiredSkills.length} required skills matched
              </p>
            </div>
            <Link href={ROUTES.app.opportunities.detail(job.id)}>
              <Button variant="primary" size="sm" fullWidth>Inspect &amp; Apply &rarr;</Button>
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
