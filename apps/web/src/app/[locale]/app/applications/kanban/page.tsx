'use client';

import { useLocale, useTranslations } from 'next-intl';
import { getLocaleHeaders } from '@/i18n/locale-utils';
import { Link } from '@/i18n/navigation';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import {
  ArrowLeft,
  Plus,
  ChevronRight,
  FileText,
} from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { ApplicationRecord, ApplicationStatus, ApplicationStore } from '@/lib/applications';

type ColumnStatus =
  | 'SAVED'
  | 'APPLICATION_STARTED'
  | 'APPLIED'
  | 'ASSESSMENT'
  | 'INTERVIEW'
  | 'OFFER'
  | 'HIRED'
  | 'REJECTED'
  | 'WITHDRAWN';

interface UnifiedKanbanApp {
  id: string;
  jobId: string;
  company: string;
  title: string;
  status: string;
  compatibilityScore?: number;
  resumeTitle?: string;
  appliedDate?: string;
  updatedAt: string;
}

export default function ApplicationsKanbanPage() {
  const t = useTranslations('Applications');
  const locale = useLocale();
  const { state, updateApplicationStatus } = useCandidateState();
  const [backendApps, setBackendApps] = useState<any[]>([]);
  const userId = state.user.email || state.user.id || 'demo-learner';

  const loadBackend = useCallback(async () => {
    try {
      const res = await fetch(`/api/applications/tracker?user_id=${encodeURIComponent(userId)}`, {
        headers: getLocaleHeaders(locale),
      });
      if (res.ok) {
        const d = await res.json();
        if (Array.isArray(d.applications)) setBackendApps(d.applications);
      }
    } catch {}
  }, [userId, locale]);

  useEffect(() => {
    loadBackend();
  }, [loadBackend]);

  const allApplications: UnifiedKanbanApp[] = useMemo(() => {
    const byJob = new Map<string, UnifiedKanbanApp>();
    backendApps.forEach((b) => {
      byJob.set(b.job_id, {
        id: b.application_id,
        jobId: b.job_id,
        company: b.company_name,
        title: b.job_title,
        status: b.status,
        appliedDate: b.applied_date || undefined,
        updatedAt: b.updated_at,
      });
    });

    const localList: ApplicationRecord[] =
      state.applications && state.applications.length > 0
        ? state.applications
        : ApplicationStore.getApplications();

    localList.forEach((a) => {
      if (!byJob.has(a.opportunityId)) {
        byJob.set(a.opportunityId, {
          id: a.id,
          jobId: a.opportunityId,
          company: a.company,
          title: a.title,
          status: a.status,
          compatibilityScore: a.compatibilityScore,
          resumeTitle: a.resumeTitle,
          appliedDate: a.appliedDate,
          updatedAt: a.lastStatusChangeAt || a.updatedAt,
        });
      }
    });

    return Array.from(byJob.values());
  }, [backendApps, state.applications]);

  const columns: { id: ColumnStatus; label: string }[] = [
    { id: 'SAVED', label: t('stageSaved') },
    { id: 'APPLICATION_STARTED', label: t('stageStarted') },
    { id: 'APPLIED', label: t('stageApplied') },
    { id: 'ASSESSMENT', label: t('stageAssessment') },
    { id: 'INTERVIEW', label: t('stageInterview') },
    { id: 'OFFER', label: t('stageOffer') },
    { id: 'HIRED', label: t('stageHired') },
    { id: 'REJECTED', label: t('stageRejected') },
    { id: 'WITHDRAWN', label: t('stageWithdrawn') },
  ];

  const handleStatusChange = async (app: UnifiedKanbanApp, newStatus: ColumnStatus) => {
    await fetch('/api/applications/tracker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
      body: JSON.stringify({
        user_id: userId,
        job_id: app.jobId,
        company_name: app.company,
        job_title: app.title,
        status: newStatus,
        note: `Moved in Kanban to ${newStatus}`,
      }),
    }).catch(() => {});

    if (newStatus !== 'HIRED') {
      await updateApplicationStatus({
        applicationId: app.id,
        newStatus: newStatus as ApplicationStatus,
        sourceType: 'CANDIDATE_REPORTED',
        sourceConfidence: 'CONFIRMED',
        reasonText: newStatus === 'REJECTED' ? 'Employer did not provide a reason.' : undefined,
      }).catch(() => {});
    }
    await loadBackend();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.applications.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {t('backToApplicationTracker')}
        </Link>
        <span className="text-xs font-bold text-brand-orange uppercase">{t('interactiveKanbanBoard')}</span>
      </div>

      <div className="border-b-[1.5px] border-brand-ink pb-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl uppercase tracking-tight text-brand-ink">
            {t('kanbanTitle')}
          </h1>
          <p className="text-sm text-brand-ink/80 mt-1">
            {t('kanbanSubtitle')}
          </p>
        </div>

        <Link href={ROUTES.app.opportunities.jobs}>
          <Button variant="primary" size="sm">
            <Plus className="w-3.5 h-3.5 mr-1 inline" /> {t('findNewOpportunities')}
          </Button>
        </Link>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-4 min-h-[520px]">
        {columns.map((col) => {
          const colApps = allApplications.filter((a) => {
            if (col.id === 'ASSESSMENT') return a.status === 'ASSESSMENT' || a.status === 'SCREENING';
            if (col.id === 'OFFER') return a.status === 'OFFER' || a.status === 'OFFER_ACCEPTED' || a.status === 'OFFER_DECLINED';
            return a.status === col.id;
          });

          return (
            <div
              key={col.id}
              className="bg-brand-paper border-[1.5px] border-brand-ink p-3 shadow-editorial flex flex-col min-w-[220px] flex-1"
            >
              <div className="flex items-center justify-between pb-2 mb-3 border-b border-brand-ink/20">
                <span className="font-display text-sm font-bold uppercase text-brand-ink truncate">
                  {col.label}
                </span>
                <span className="w-5 h-5 rounded-full bg-brand-cream border border-brand-ink text-brand-ink text-xs font-bold flex items-center justify-center shrink-0">
                  {colApps.length}
                </span>
              </div>

              <div className="space-y-2.5 flex-1">
                {colApps.map((app) => (
                  <div
                    key={app.jobId}
                    className="p-3 bg-brand-cream border border-brand-ink/30 shadow-editorial-sm space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold uppercase text-brand-ink/60 truncate">
                        {app.company}
                      </span>
                      {app.compatibilityScore !== undefined && (
                        <span className="font-mono text-[10px] font-bold text-brand-orange">
                          {app.compatibilityScore}%
                        </span>
                      )}
                    </div>

                    <Link href={ROUTES.app.applications.detail(app.id)} className="block hover:underline">
                      <h4 className="font-bold text-brand-ink line-clamp-2">{app.title}</h4>
                    </Link>

                    {app.resumeTitle && (
                      <div className="text-[10px] font-mono text-brand-ink/70 flex items-center gap-1">
                        <FileText className="w-3 h-3 text-brand-ink/50" /> {app.resumeTitle}
                      </div>
                    )}

                    <div className="text-[10px] text-brand-ink/60">
                      {app.appliedDate ? `${t('appliedPrefix')} ${app.appliedDate}` : `${t('updatedPrefix')} ${new Date(app.updatedAt).toLocaleDateString()}`}
                    </div>

                    <div className="pt-2 border-t border-brand-ink/10 flex items-center justify-between gap-1">
                      <select
                        value={
                          app.status === 'SCREENING'
                            ? 'ASSESSMENT'
                            : app.status === 'OFFER_ACCEPTED'
                            ? 'OFFER'
                            : app.status
                        }
                        onChange={(e) => handleStatusChange(app, e.target.value as ColumnStatus)}
                        className="p-1 bg-brand-paper border border-brand-ink text-[9px] font-bold uppercase text-brand-ink focus:outline-none flex-1 truncate"
                      >
                        {columns.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>

                      <Link href={ROUTES.app.applications.detail(app.id)} title={t('viewDetailRecordTitle')}>
                        <button className="p-1 text-brand-ink hover:text-brand-orange">
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </Link>
                    </div>
                  </div>
                ))}

                {colApps.length === 0 && (
                  <div className="p-4 text-center text-[10px] font-bold text-brand-ink/40 uppercase border border-dashed border-brand-ink/20">
                    {t('noItems')}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
