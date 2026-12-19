'use client';

import { Link } from '@/i18n/navigation';
import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import { Scale, ArrowLeft } from 'lucide-react';
import { CAREER_ROLES_CATALOG, getCareerBySlug } from '@/lib/data/careers-data';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function CompareCareersPage() {
  const tCareer = useTranslations('Career');
  const { state, isHydrated, setTargetRole } = useCandidateState();
  const [leftSlug, setLeftSlug] = useState(state.targetCareerSlug || 'full-stack-developer');
  const [rightSlug, setRightSlug] = useState(
    CAREER_ROLES_CATALOG.find((r) => r.slug !== (state.targetCareerSlug || 'full-stack-developer'))?.slug ||
      'data-scientist'
  );
  const [hasEditedLeft, setHasEditedLeft] = useState(false);

  // Sync Role A selector with hydrated/active user targetCareerSlug when not manually overridden
  useEffect(() => {
    if (!isHydrated || hasEditedLeft || !state.targetCareerSlug) return;
    setLeftSlug(state.targetCareerSlug);
    if (rightSlug === state.targetCareerSlug) {
      const alt = CAREER_ROLES_CATALOG.find((r) => r.slug !== state.targetCareerSlug)?.slug || 'data-scientist';
      setRightSlug(alt);
    }
  }, [isHydrated, state.targetCareerSlug, hasEditedLeft, rightSlug]);

  const leftRole = getCareerBySlug(leftSlug);
  const rightRole = getCareerBySlug(rightSlug);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.career.atlas} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {tCareer('backToAtlas')}
        </Link>
        <span className="text-xs font-mono font-bold text-brand-orange uppercase flex items-center gap-1.5">
          <Scale className="w-3.5 h-3.5" /> {tCareer('sideBySideBadge')}
        </span>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase tracking-tight text-brand-ink">
          {tCareer('compareHeading')}
        </h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          {tCareer('compareSub')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            role: leftRole,
            slug: leftSlug,
            onChange: (val: string) => {
              setHasEditedLeft(true);
              setLeftSlug(val);
            },
            label: tCareer('roleALabel'),
            isLeft: true,
          },
          { role: rightRole, slug: rightSlug, onChange: setRightSlug, label: tCareer('roleBLabel'), isLeft: false },
        ].map(({ role, slug, onChange, label, isLeft }) => (
          <Card key={label} accentBorder={isLeft ? 'orange' : 'yellow'} className="space-y-5">
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-widest text-brand-ink/60 mb-1">
                {tCareer('selectLabel', { label })}
              </label>
              <select
                value={slug}
                onChange={(e) => onChange(e.target.value)}
                className="w-full p-2.5 bg-brand-cream border border-brand-ink text-xs font-bold text-brand-ink"
              >
                {CAREER_ROLES_CATALOG.map((r) => (
                  <option key={r.slug} value={r.slug}>
                    {r.title} ({r.track})
                  </option>
                ))}
              </select>
            </div>

            {role && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Badge variant={role.track === 'TECHNICAL' ? 'default' : 'yellow'}>
                    {role.track.replace(/_/g, ' ')}
                  </Badge>
                  <span className="text-xs font-mono font-bold text-brand-ink/70">{role.category}</span>
                </div>
                <h2 className="font-display text-2xl uppercase text-brand-ink">{role.title}</h2>
                <p className="text-xs text-brand-ink/80 leading-relaxed">{role.description}</p>

                <div className="p-3 bg-brand-cream border border-brand-ink/20 text-xs space-y-1">
                  <div><strong>{tCareer('benchmarkIllustrative')}</strong> {role.averageSalary}</div>
                  <div><strong>{tCareer('demandGrowth')}</strong> {role.marketDemand.replace(/_/g, ' ')} ({role.growthRate})</div>
                  <div><strong>{tCareer('openCatalogRoles')}</strong> {role.openRolesCount.toLocaleString()}</div>
                </div>

                <div>
                  <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-brand-ink/70 mb-2">
                    {tCareer('requiredCompetencies')}
                  </h3>
                  <div className="space-y-1.5">
                    {role.requiredSkills.map((s) => (
                      <div key={s.name} className="flex items-center justify-between text-xs p-2 bg-brand-cream border border-brand-ink/15">
                        <span className="font-bold">{s.name}</span>
                        <Badge level={s.level}>{s.level}</Badge>
                      </div>
                    ))}
                  </div>
                </div>

                <Button variant="primary" size="sm" fullWidth onClick={() => setTargetRole(role.slug)}>
                  {tCareer('setRoleAsTarget', { role: role.title })}
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
