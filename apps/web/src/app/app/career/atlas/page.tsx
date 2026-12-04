'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Bookmark, Search, ArrowRight, Scale, CheckCircle2 } from 'lucide-react';
import { CAREER_ROLES_CATALOG } from '@/lib/data/careers-data';
import { useCandidateState } from '@/lib/data/state-store';
import { useSavedCareers } from '@/lib/data/saved-careers-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TiltedCard } from '@/components/reactbits';

export default function CareerAtlasPage() {
  const { state, setTargetRole } = useCandidateState();
  const { isSaved, toggleSaveCareer } = useSavedCareers();
  const [query, setQuery] = useState('');
  const [track, setTrack] = useState<'ALL' | 'TECHNICAL' | 'NON_TECHNICAL' | 'HYBRID'>('ALL');
  const [sortBy, setSortBy] = useState<'TITLE' | 'DEMAND' | 'ROLES'>('TITLE');

  const filtered = useMemo(() => {
    const items = CAREER_ROLES_CATALOG.filter((r) => {
      const q = query.toLowerCase();
      const matchesQuery =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.requiredSkills.some((s) => s.name.toLowerCase().includes(q));
      const matchesTrack = track === 'ALL' || r.track === track;
      return matchesQuery && matchesTrack;
    });

    return [...items].sort((a, b) => {
      if (sortBy === 'ROLES') return b.openRolesCount - a.openRolesCount;
      if (sortBy === 'DEMAND') return b.growthRate.localeCompare(a.growthRate);
      return a.title.localeCompare(b.title);
    });
  }, [query, track, sortBy]);

  return (
    <div className="space-y-8">
      <div className="border-b-[1.5px] border-brand-ink pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="editorial-badge bg-brand-orange text-white mb-2">Career Atlas</span>
          <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-brand-ink">
            Occupational Blueprints
          </h1>
          <p className="text-sm sm:text-base text-brand-ink/80 max-w-2xl mt-1">
            Search, bookmark, and compare verified career paths backed by ESCO &amp; O*NET competency maps.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={ROUTES.app.career.saved}>
            <Button variant="outline" size="sm">Saved Careers</Button>
          </Link>
          <Link href={ROUTES.app.career.compare}>
            <Button variant="accent" size="sm">
              <Scale className="w-3.5 h-3.5 mr-1.5" /> Compare Roles
            </Button>
          </Link>
        </div>
      </div>

      <div className="bg-brand-paper border-[1.5px] border-brand-ink p-4 shadow-editorial flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-brand-ink/60 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search career, category, or skill..."
            className="w-full pl-9 pr-4 py-2 bg-brand-cream border border-brand-ink text-xs font-semibold text-brand-ink focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['ALL', 'TECHNICAL', 'NON_TECHNICAL', 'HYBRID'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTrack(t)}
              className={`px-3 py-1.5 text-xs font-bold uppercase border ${
                track === t ? 'bg-brand-ink text-white border-brand-ink' : 'bg-brand-cream text-brand-ink border-brand-ink/40'
              }`}
            >
              {t.replace(/_/g, ' ')}
            </button>
          ))}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'TITLE' | 'DEMAND' | 'ROLES')}
            className="px-3 py-1.5 bg-brand-cream border border-brand-ink text-xs font-bold uppercase text-brand-ink"
            aria-label="Sort careers"
          >
            <option value="TITLE">Sort: A-Z</option>
            <option value="ROLES">Sort: Open Roles</option>
            <option value="DEMAND">Sort: Growth Rate</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((role) => {
          const active = state.targetCareerSlug === role.slug;
          const saved = isSaved(role.slug);
          return (
            <TiltedCard key={role.slug} accentBorder={role.track === 'TECHNICAL' ? 'orange' : 'yellow'} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge variant={role.track === 'TECHNICAL' ? 'default' : 'yellow'}>
                    {role.track.replace(/_/g, ' ')}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => toggleSaveCareer(role.slug)}
                    className={`p-1.5 border border-brand-ink transition-colors ${
                      saved ? 'bg-brand-yellow text-brand-ink' : 'bg-brand-cream text-brand-ink/60 hover:text-brand-orange'
                    }`}
                    aria-label={saved ? `Unsave ${role.title}` : `Save ${role.title}`}
                  >
                    <Bookmark className="w-3.5 h-3.5" fill={saved ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-ink/60">
                  {role.category} &bull; {role.marketDemand.replace(/_/g, ' ')}
                </span>
                <h2 className="font-display text-2xl font-bold uppercase text-brand-ink mt-1 mb-2">
                  {role.title}
                </h2>
                <p className="text-xs text-brand-ink/80 leading-relaxed mb-3 line-clamp-3">
                  {role.description}
                </p>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {role.requiredSkills.slice(0, 4).map((s) => (
                    <span key={s.name} className="text-[10px] font-semibold px-2 py-0.5 bg-brand-cream border border-brand-ink/30">
                      {s.name} ({s.level})
                    </span>
                  ))}
                </div>
                <p className="text-[11px] text-brand-ink/65 font-semibold">
                  Illustrative Benchmark ({role.category}): {role.averageSalary} &bull; {role.growthRate}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-brand-ink/15 flex items-center justify-between gap-2">
                <Link href={ROUTES.app.career.detail(role.slug)} className="text-xs font-bold uppercase text-brand-ink hover:text-brand-orange">
                  View Blueprint &rarr;
                </Link>
                {active ? (
                  <span className="text-[10px] font-extrabold uppercase text-brand-orange flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Active Goal
                  </span>
                ) : (
                  <Button variant="primary" size="sm" onClick={() => setTargetRole(role.slug)}>
                    Set Target <ArrowRight className="w-3 h-3 ml-1 inline" />
                  </Button>
                )}
              </div>
            </TiltedCard>
          );
        })}
      </div>
    </div>
  );
}
