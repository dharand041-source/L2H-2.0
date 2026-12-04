'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';
import { CAREER_ROLES_CATALOG } from '@/lib/data/careers-data';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function RecommendedCareersPage() {
  const { state, setTargetRole } = useCandidateState();

  const ranked = useMemo(() => {
    const candidateSkillSet = new Set(
      state.skills
        .filter((s) => s.currentLevel !== 'L0')
        .map((s) => s.name.toLowerCase())
    );

    return CAREER_ROLES_CATALOG.map((role) => {
      const matched = role.requiredSkills.filter((rs) =>
        candidateSkillSet.has(rs.name.toLowerCase())
      ).length;
      const overlapPct = role.requiredSkills.length > 0
        ? Math.round((matched / role.requiredSkills.length) * 100)
        : 0;
      return { role, matched, overlapPct };
    }).sort((a, b) => b.overlapPct - a.overlapPct);
  }, [state.skills]);

  return (
    <div className="space-y-8">
      <div className="border-b-[1.5px] border-brand-ink pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="editorial-badge bg-brand-yellow text-brand-ink mb-2">
            Skill-Weighted Fit
          </span>
          <h1 className="font-display text-4xl uppercase tracking-tight text-brand-ink">
            Recommended Careers
          </h1>
          <p className="text-sm text-brand-ink/80 max-w-2xl mt-1">
            Ranked strictly by overlap between your demonstrated skills ({state.skills.filter((s) => s.currentLevel !== 'L0').length} non-L0 skills) and each role&apos;s ESCO/O*NET requirements.
          </p>
        </div>
        <Link href={ROUTES.app.career.atlas}>
          <Button variant="outline" size="sm">Open Full Atlas</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {ranked.map(({ role, matched, overlapPct }) => (
          <Card key={role.slug} accentBorder="orange" className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <Badge variant="yellow">{overlapPct}% Skill Overlap</Badge>
                <span className="text-xs font-mono font-bold text-brand-ink/70">
                  {matched}/{role.requiredSkills.length} Skills
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold uppercase text-brand-ink mb-2">
                {role.title}
              </h2>
              <p className="text-xs text-brand-ink/80 leading-relaxed mb-4">{role.description}</p>
            </div>

            <div className="pt-3 border-t border-brand-ink/15 flex items-center justify-between">
              <Link href={ROUTES.app.career.detail(role.slug)} className="text-xs font-bold uppercase hover:text-brand-orange">
                Inspect &rarr;
              </Link>
              {state.targetCareerSlug === role.slug ? (
                <span className="text-xs font-bold uppercase text-brand-orange flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Active
                </span>
              ) : (
                <Button variant="primary" size="sm" onClick={() => setTargetRole(role.slug)}>
                  Select <ArrowRight className="w-3 h-3 ml-1 inline" />
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
