'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Bookmark, Trash2 } from 'lucide-react';
import { OPPORTUNITIES_CATALOG } from '@/lib/data/opportunities-data';
import { SavedOpportunitiesStore } from '@/lib/data/activity-stores';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function SavedOpportunitiesPage() {
  const { state } = useCandidateState();
  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    const trackerSaved = state.applications.filter((a) => a.status === 'SAVED').map((a) => a.opportunityId);
    const localSaved = SavedOpportunitiesStore.getAll();
    setSavedIds(Array.from(new Set([...trackerSaved, ...localSaved])));
  }, [state.applications]);

  const savedJobs = OPPORTUNITIES_CATALOG.filter((o) => savedIds.includes(o.id));

  const handleRemove = (id: string) => {
    SavedOpportunitiesStore.toggle(id);
    setSavedIds((prev) => prev.filter((x) => x !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.opportunities.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Opportunities Hub
        </Link>
        <Badge variant="yellow">{savedJobs.length} Saved</Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase text-brand-ink">Saved Opportunities</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          Jobs and internships bookmarked for eligibility verification and application.
        </p>
      </div>

      {savedJobs.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <Bookmark className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">No Saved Opportunities</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            Save opportunities from the Jobs or Internships feed to review eligibility and apply later.
          </p>
          <Link href={ROUTES.app.opportunities.jobs}>
            <Button variant="primary">Browse Opportunities &rarr;</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {savedJobs.map((job) => (
            <Card key={job.id} accentBorder="yellow" className="flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Badge variant="default">{job.employmentType}</Badge>
                  <button
                    type="button"
                    onClick={() => handleRemove(job.id)}
                    className="p-1.5 border border-brand-ink/30 text-brand-rose hover:border-brand-rose"
                    aria-label={`Remove ${job.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <h2 className="font-display text-xl uppercase text-brand-ink">{job.title}</h2>
                <p className="text-xs font-bold text-brand-ink/70">{job.companyName} &bull; {job.location}</p>
              </div>
              <Link href={ROUTES.app.opportunities.detail(job.id)}>
                <Button variant="primary" size="sm" fullWidth>Inspect &amp; Apply &rarr;</Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
