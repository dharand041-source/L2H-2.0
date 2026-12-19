'use client';

import { Link } from '@/i18n/navigation';
import React from 'react';
import { useTranslations } from 'next-intl';

import { Bookmark, Trash2, ArrowRight } from 'lucide-react';
import { getCareerBySlug } from '@/lib/data/careers-data';
import { useSavedCareers } from '@/lib/data/saved-careers-store';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function SavedCareersPage() {
  const tCareer = useTranslations('Career');
  const { savedSlugs, toggleSaveCareer } = useSavedCareers();
  const { setTargetRole } = useCandidateState();

  const savedRoles = savedSlugs
    .map((slug) => getCareerBySlug(slug))
    .filter((r): r is NonNullable<ReturnType<typeof getCareerBySlug>> => Boolean(r));

  return (
    <div className="space-y-8">
      <div className="border-b-[1.5px] border-brand-ink pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="editorial-badge bg-brand-yellow text-brand-ink mb-2">
            {tCareer('shortlistedBadge')}
          </span>
          <h1 className="font-display text-4xl uppercase tracking-tight text-brand-ink">
            {tCareer('savedPageTitle', { count: savedRoles.length })}
          </h1>
          <p className="text-sm text-brand-ink/80 max-w-2xl mt-1">
            {tCareer('savedSub')}
          </p>
        </div>
        <Link href={ROUTES.app.career.atlas}>
          <Button variant="primary" size="sm">{tCareer('browseAtlasBtn')} &rarr;</Button>
        </Link>
      </div>

      {savedRoles.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <Bookmark className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">{tCareer('noSavedTitle')}</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            {tCareer('noSavedDesc')}
          </p>
          <Link href={ROUTES.app.career.atlas}>
            <Button variant="primary" size="md">{tCareer('exploreAtlasBtn')}</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedRoles.map((role) => (
            <Card key={role.slug} accentBorder="orange" className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Badge variant="default">{role.track.replace(/_/g, ' ')}</Badge>
                  <button
                    type="button"
                    onClick={() => toggleSaveCareer(role.slug)}
                    className="p-1.5 border border-brand-ink/30 text-brand-rose hover:border-brand-rose"
                    aria-label={`${tCareer('removeBookmark')} ${role.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <h2 className="font-display text-2xl font-bold uppercase text-brand-ink mb-2">
                  {role.title}
                </h2>
                <p className="text-xs text-brand-ink/80 leading-relaxed mb-4">{role.description}</p>
              </div>

              <div className="pt-3 border-t border-brand-ink/15 flex items-center justify-between">
                <Link href={ROUTES.app.career.detail(role.slug)} className="text-xs font-bold uppercase hover:text-brand-orange">
                  {tCareer('detailsLink')}
                </Link>
                <Button variant="accent" size="sm" onClick={() => setTargetRole(role.slug)}>
                  {tCareer('activateTarget')} <ArrowRight className="w-3 h-3 ml-1 inline" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
