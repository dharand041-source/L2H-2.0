'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Clock, ArrowLeft, ArrowRight } from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ApplicationStore, ApplicationRecord } from '@/lib/applications';

interface TimelineEntry {
  id: string;
  eventType: string;
  description: string;
  timestamp: string;
  company: string;
  title: string;
  appRecordId: string;
}

export default function ApplicationsTimelinePage() {
  const { state } = useCandidateState();
  const [backendApps, setBackendApps] = useState<any[]>([]);
  const userId = state.user.email || state.user.id || 'demo-learner';

  useEffect(() => {
    fetch(`/api/applications/tracker?user_id=${encodeURIComponent(userId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.applications)) setBackendApps(d.applications);
      })
      .catch(() => {});
  }, [userId]);

  const timelineEvents = useMemo(() => {
    const list: TimelineEntry[] = [];
    const seen = new Set<string>();

    backendApps.forEach((b) => {
      const history = Array.isArray(b.history) ? b.history : [];
      history.forEach((h: any, idx: number) => {
        const key = `${b.job_id}-${h.status}-${h.at}`;
        if (seen.has(key)) return;
        seen.add(key);
        list.push({
          id: `${b.application_id}-${idx}`,
          eventType: h.status || b.status,
          description: h.note || `Stage recorded: ${h.status || b.status}`,
          timestamp: h.at || b.updated_at,
          company: b.company_name,
          title: b.job_title,
          appRecordId: b.application_id,
        });
      });
    });

    const localApps: ApplicationRecord[] =
      state.applications && state.applications.length > 0
        ? state.applications
        : ApplicationStore.getApplications();

    localApps.forEach((app) => {
      (app.events || []).forEach((ev) => {
        const key = `${app.opportunityId}-${ev.eventType}-${ev.timestamp}`;
        if (seen.has(key)) return;
        seen.add(key);
        list.push({
          id: ev.id,
          eventType: ev.eventType,
          description: ev.description || ev.reasonText || ev.eventType,
          timestamp: ev.timestamp,
          company: app.company,
          title: app.title,
          appRecordId: app.id,
        });
      });
    });

    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [backendApps, state.applications]);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.applications.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Back to Application Tracker
        </Link>
        <span className="text-xs font-bold text-brand-orange uppercase">Audit Chronology</span>
      </div>

      <div className="border-b-[1.5px] border-brand-ink pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl uppercase tracking-tight text-brand-ink">
            Application Timeline
          </h1>
          <p className="text-sm text-brand-ink/80 max-w-2xl mt-1">
            Chronological audit log of every application lifecycle event: saves, external opens, confirmed submissions, assessments, interviews, and outcomes.
          </p>
        </div>

        <Link href={ROUTES.app.applications.kanban}>
          <Button variant="outline" size="sm">
            Kanban View &rarr;
          </Button>
        </Link>
      </div>

      <div className="space-y-4">
        {timelineEvents.length === 0 ? (
          <div className="bg-brand-paper border-[1.5px] border-brand-ink p-10 text-center shadow-editorial space-y-3">
            <Clock className="w-8 h-8 text-brand-orange mx-auto" />
            <h3 className="font-display text-xl uppercase tracking-tight text-brand-ink font-bold">
              No Timeline Events Recorded Yet
            </h3>
            <p className="text-xs text-brand-ink/75 max-w-md mx-auto leading-relaxed">
              Events are recorded when you save opportunities, open external portals, confirm submissions, and log interview or outcome updates.
            </p>
            <div className="pt-2">
              <Link href={ROUTES.app.opportunities.jobs}>
                <Button variant="primary" size="sm">
                  Find Verified Vacancies &rarr;
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          timelineEvents.map((ev) => (
            <div
              key={ev.id}
              className="bg-brand-paper border-[1.5px] border-brand-ink p-5 shadow-editorial flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={ev.eventType === 'REJECTED' ? 'rose' : 'yellow'}>
                    {ev.eventType.replace(/_/g, ' ')}
                  </Badge>
                  <span className="text-xs font-mono text-brand-ink/60">
                    {new Date(ev.timestamp).toLocaleString()}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold uppercase text-brand-ink">
                  {ev.title} &bull; {ev.company}
                </h3>
                <p className="text-xs text-brand-ink/75">{ev.description}</p>
              </div>

              <Link href={ROUTES.app.applications.detail(ev.appRecordId)} className="shrink-0">
                <Button variant="outline" size="sm">
                  View Application <ArrowRight className="w-3.5 h-3.5 ml-1 inline" />
                </Button>
              </Link>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
