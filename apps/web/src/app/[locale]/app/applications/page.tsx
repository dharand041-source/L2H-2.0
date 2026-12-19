'use client';

import { useLocale, useTranslations } from 'next-intl';
import { getLocaleHeaders } from '@/i18n/locale-utils';
import { Link } from '@/i18n/navigation';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import {
  Briefcase,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Kanban,
  Mic,
  Plus,
  Search,
} from 'lucide-react';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ApplicationStore, ApplicationRecord, ApplicationStatus } from '@/lib/applications';

const FULL_LIFECYCLE: Array<{ status: string; labelKey: string }> = [
  { status: 'SAVED', labelKey: 'stageSaved' },
  { status: 'APPLIED', labelKey: 'stageApplied' },
  { status: 'ASSESSMENT', labelKey: 'stageAssessment' },
  { status: 'INTERVIEW', labelKey: 'stageInterview' },
  { status: 'OFFER', labelKey: 'stageOffer' },
  { status: 'HIRED', labelKey: 'stageHired' },
  { status: 'REJECTED', labelKey: 'stageRejected' },
  { status: 'WITHDRAWN', labelKey: 'stageWithdrawn' },
];

interface BackendAppRecord {
  application_id: string;
  job_id: string;
  company_name: string;
  job_title: string;
  role_slug: string;
  location: string;
  work_mode: string;
  original_job_link: string;
  status: string;
  applied_date?: string | null;
  interview_date?: string | null;
  reminder_at?: string | null;
  notes: string;
  history: Array<{ status: string; at: string; note?: string }>;
  updated_at: string;
}

export default function ApplicationsHubPage() {
  const t = useTranslations('Applications');
  const locale = useLocale();
  const { state, updateApplicationStatus } = useCandidateState();
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [backendApps, setBackendApps] = useState<BackendAppRecord[]>([]);
  const [savedNotes, setSavedNotes] = useState<Record<string, string>>({});
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCompany, setManualCompany] = useState('');
  const [manualTitle, setManualTitle] = useState('');
  const [manualRole, setManualRole] = useState('python-developer');
  const [manualLink, setManualLink] = useState('');
  const [editingMetaId, setEditingMetaId] = useState<string | null>(null);
  const [draftInterviewDate, setDraftInterviewDate] = useState('');
  const [draftReminder, setDraftReminder] = useState('');
  const [draftNotes, setDraftNotes] = useState('');

  const userId = state.user.email || state.user.id || 'demo-learner';

  const loadBackendApps = useCallback(async () => {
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
    loadBackendApps();
    try {
      const raw = localStorage.getItem('l2h_application_notes_v1');
      if (raw) setSavedNotes(JSON.parse(raw));
    } catch {}
  }, [loadBackendApps]);

  const mergedApps = useMemo(() => {
    const byJob = new Map<string, BackendAppRecord>();
    backendApps.forEach((b) => byJob.set(b.job_id, b));

    const localCombined: ApplicationRecord[] = [...ApplicationStore.getApplications(), ...(state.applications || [])];
    localCombined.forEach((a) => {
      if (!byJob.has(a.opportunityId)) {
        byJob.set(a.opportunityId, {
          application_id: a.id,
          job_id: a.opportunityId,
          company_name: a.company,
          job_title: a.title,
          role_slug: a.careerRoleSlug || '',
          location: a.location || 'Remote',
          work_mode: a.workMode || 'Remote',
          original_job_link: a.applyUrl || '',
          status: a.status,
          applied_date: a.appliedDate || null,
          interview_date: null,
          reminder_at: null,
          notes: savedNotes[a.opportunityId] || '',
          history: (a.events || []).map((t) => ({ status: t.eventType, at: t.timestamp, note: t.description || t.reasonText || '' })),
          updated_at: a.createdAt,
        });
      }
    });

    return Array.from(byJob.values()).sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  }, [backendApps, state.applications, savedNotes]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedApps.filter((app) => {
      if (stageFilter !== 'ALL' && app.status !== stageFilter) return false;
      if (roleFilter !== 'ALL' && app.role_slug !== roleFilter) return false;
      if (!q) return true;
      return (
        app.job_title.toLowerCase().includes(q) ||
        app.company_name.toLowerCase().includes(q) ||
        (app.location || '').toLowerCase().includes(q)
      );
    });
  }, [mergedApps, stageFilter, roleFilter, searchQuery]);

  const countByStage = (status: string) =>
    mergedApps.filter((a) => a.status === status).length;

  const handleUpdateStage = async (app: BackendAppRecord, nextStatus: string) => {
    await fetch('/api/applications/tracker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
      body: JSON.stringify({
        user_id: userId,
        job_id: app.job_id,
        company_name: app.company_name,
        job_title: app.job_title,
        role_slug: app.role_slug,
        location: app.location,
        work_mode: app.work_mode,
        original_job_link: app.original_job_link,
        status: nextStatus,
        note: `Updated to ${nextStatus}`,
      }),
    }).catch(() => {});

    const mappedLegacy: ApplicationStatus | null =
      nextStatus === 'SAVED' ||
      nextStatus === 'APPLIED' ||
      nextStatus === 'ASSESSMENT' ||
      nextStatus === 'INTERVIEW' ||
      nextStatus === 'OFFER' ||
      nextStatus === 'REJECTED' ||
      nextStatus === 'WITHDRAWN'
        ? (nextStatus as ApplicationStatus)
        : null;
    if (mappedLegacy) {
      updateApplicationStatus({ applicationId: app.application_id, newStatus: mappedLegacy }).catch(() => {});
    }
    await loadBackendApps();
  };

  const handleSaveMeta = async (app: BackendAppRecord) => {
    await fetch('/api/applications/tracker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
      body: JSON.stringify({
        user_id: userId,
        job_id: app.job_id,
        company_name: app.company_name,
        job_title: app.job_title,
        status: app.status,
        interview_date: draftInterviewDate || null,
        reminder_at: draftReminder || null,
        notes: draftNotes,
      }),
    }).catch(() => {});
    setEditingMetaId(null);
    await loadBackendApps();
  };

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCompany.trim() || !manualTitle.trim()) return;
    const jobId = `manual-${Date.now()}`;
    await fetch('/api/applications/tracker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getLocaleHeaders(locale) },
      body: JSON.stringify({
        user_id: userId,
        job_id: jobId,
        company_name: manualCompany.trim(),
        job_title: manualTitle.trim(),
        role_slug: manualRole,
        original_job_link: manualLink.trim(),
        status: 'SAVED',
      }),
    }).catch(() => {});
    ApplicationStore.saveJobAsApplication({
      opportunityId: jobId,
      company: manualCompany.trim(),
      title: manualTitle.trim(),
      location: 'Remote',
      careerRoleSlug: manualRole,
      applyUrl: manualLink.trim(),
    });
    setManualCompany('');
    setManualTitle('');
    setManualLink('');
    setManualOpen(false);
    await loadBackendApps();
  };

  const uniqueRoles = useMemo(
    () => Array.from(new Set(mergedApps.map((a) => a.role_slug).filter(Boolean))),
    [mergedApps]
  );

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <Badge variant="yellow">{t('lifecycleBadge')}</Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
            {t('hubTitle')}
          </h1>
          <p className="text-sm sm:text-base text-[#475569] max-w-2xl">
            {t('hubSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button type="button" variant="outline" size="sm" onClick={() => setManualOpen(!manualOpen)} className="rounded-xl text-xs font-bold">
            <Plus className="w-3.5 h-3.5 mr-1.5" /> {t('addManualApplication')}
          </Button>
          <Link href={ROUTES.app.applications.kanban}>
            <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold">
              <Kanban className="w-3.5 h-3.5 mr-1.5" /> {t('kanbanView')}
            </Button>
          </Link>
          <Link href={ROUTES.app.applications.timeline}>
            <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold">
              {t('timelineBtn')}
            </Button>
          </Link>
          <Link href={ROUTES.app.resume.jobMatch}>
            <Button variant="accent" size="sm" className="rounded-xl bg-[#4F46E5] text-white text-xs font-bold">
              {t('jobMatchingBtn')}
            </Button>
          </Link>
        </div>
      </div>

      {/* Manual Application Form */}
      {manualOpen && (
        <form onSubmit={handleManualAdd} className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={manualCompany}
            onChange={(e) => setManualCompany(e.target.value)}
            placeholder={t('companyNamePlaceholder')}
            className="h-10 px-3 rounded-xl border border-slate-300 text-xs"
          />
          <input
            type="text"
            required
            value={manualTitle}
            onChange={(e) => setManualTitle(e.target.value)}
            placeholder={t('jobTitlePlaceholder')}
            className="h-10 px-3 rounded-xl border border-slate-300 text-xs"
          />
          <input
            type="url"
            value={manualLink}
            onChange={(e) => setManualLink(e.target.value)}
            placeholder={t('originalUrlPlaceholder')}
            className="h-10 px-3 rounded-xl border border-slate-300 text-xs"
          />
          <div className="flex gap-2">
            <select
              value={manualRole}
              onChange={(e) => setManualRole(e.target.value)}
              className="flex-1 h-10 px-2 rounded-xl border border-slate-300 text-xs"
            >
              <option value="python-developer">Python Developer</option>
              <option value="data-analyst">Data Analyst</option>
              <option value="ai-ml-engineer">AI/ML Engineer</option>
              <option value="full-stack-developer">Full-Stack Developer</option>
            </select>
            <Button type="submit" variant="primary" size="sm" className="rounded-xl">
              {t('saveBtn')}
            </Button>
          </div>
        </form>
      )}

      {/* Lifecycle Pipeline Summary Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {FULL_LIFECYCLE.slice(0, 6).map((step) => {
          const active = stageFilter === step.status;
          return (
            <button
              key={step.status}
              type="button"
              onClick={() => setStageFilter(active ? 'ALL' : step.status)}
              className={`text-left p-4 rounded-2xl border-2 transition-all ${
                active ? 'border-[#4F46E5] bg-[#EEF2FF]' : 'border-slate-200 bg-white hover:border-[#4F46E5]/40'
              }`}
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">{t(step.labelKey)}</div>
              <div className="font-display text-2xl font-bold text-[#1E293B] mt-1">{countByStage(step.status)}</div>
            </button>
          );
        })}
      </div>

      {/* Filter Bar (Company, Role, Status) */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 flex flex-col sm:flex-row items-center gap-3 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-[#475569] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('filterPlaceholder')}
            className="w-full h-10 pl-11 pr-4 rounded-xl border border-slate-300 text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
          />
        </div>
        <select
          aria-label={t('filterByRoleAria')}
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-slate-300 text-xs font-bold text-[#1E293B]"
        >
          <option value="ALL">{t('allRoles')}</option>
          {uniqueRoles.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select
          aria-label={t('filterByStatusAria')}
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-slate-300 text-xs font-bold text-[#1E293B]"
        >
          <option value="ALL">{t('allStatusesCount', { count: mergedApps.length })}</option>
          {FULL_LIFECYCLE.map((s) => (
            <option key={s.status} value={s.status}>{t(s.labelKey)} ({countByStage(s.status)})</option>
          ))}
        </select>
      </div>

      {/* Applications List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4">
          <div className="inline-flex p-4 rounded-2xl bg-[#EEF2FF] text-[#4F46E5]">
            <Briefcase className="w-8 h-8" />
          </div>
          <h2 className="font-display text-2xl font-bold uppercase text-[#1E293B]">
            {t('noMatchingTitle')}
          </h2>
          <p className="text-sm text-[#475569] max-w-md mx-auto">
            {t('noMatchingDesc')}
          </p>
          <Link href={ROUTES.app.resume.jobMatch}>
            <Button variant="accent" className="rounded-xl bg-[#4F46E5] text-white font-bold">
              {t('openJobMatchingBtn')}
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => {
            const isEditing = editingMetaId === app.application_id;
            return (
              <div key={app.application_id} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl font-bold uppercase text-[#1E293B]">{app.job_title}</h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EEF2FF] text-[#4F46E5]">
                        {app.status}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[#475569]">
                      <strong className="text-[#1E293B]">{app.company_name}</strong> &bull; {app.location || 'Remote'}
                      {app.applied_date && <> &bull; {t('appliedPrefix')} {app.applied_date}</>}
                      {app.interview_date && <> &bull; {t('interviewPrefix')} {app.interview_date}</>}
                      {app.reminder_at && <> &bull; {t('reminderPrefix')} {app.reminder_at}</>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {app.original_job_link && (
                      <a href={app.original_job_link} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold">
                          {t('jobLinkBtn')} <ExternalLink className="w-3 h-3 ml-1" />
                        </Button>
                      </a>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingMetaId(isEditing ? null : app.application_id);
                        setDraftInterviewDate(app.interview_date || '');
                        setDraftReminder(app.reminder_at || '');
                        setDraftNotes(app.notes || '');
                      }}
                      className="rounded-xl text-xs font-bold"
                    >
                      <Calendar className="w-3.5 h-3.5 mr-1" /> {isEditing ? t('closeBtn') : t('datesNotesBtn')}
                    </Button>
                    <Link href={`${ROUTES.app.interview.mock}?jobId=${encodeURIComponent(app.job_id)}`}>
                      <Button variant="accent" size="sm" className="rounded-xl bg-[#4F46E5] text-white text-xs font-bold">
                        <Mic className="w-3.5 h-3.5 mr-1" /> {t('prepInterviewBtn')}
                      </Button>
                    </Link>
                  </div>
                </div>

                {app.notes && !isEditing && (
                  <div className="p-3 rounded-2xl bg-[#F8FAFC] border border-slate-200 text-xs text-[#475569]">
                    <strong className="text-[#1E293B]">{t('notesPrefix')} </strong>{app.notes}
                  </div>
                )}

                {isEditing && (
                  <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="font-bold uppercase text-[10px] text-[#475569] block mb-1">{t('interviewDateLabel')}</label>
                      <input type="date" value={draftInterviewDate} onChange={(e) => setDraftInterviewDate(e.target.value)} className="w-full h-9 px-2 rounded-xl border border-slate-300 bg-white" />
                    </div>
                    <div>
                      <label className="font-bold uppercase text-[10px] text-[#475569] block mb-1">{t('reminderLabel')}</label>
                      <input type="text" value={draftReminder} onChange={(e) => setDraftReminder(e.target.value)} placeholder={t('reminderPlaceholder')} className="w-full h-9 px-2 rounded-xl border border-slate-300 bg-white" />
                    </div>
                    <div>
                      <label className="font-bold uppercase text-[10px] text-[#475569] block mb-1">{t('personalNotesLabel')}</label>
                      <input type="text" value={draftNotes} onChange={(e) => setDraftNotes(e.target.value)} placeholder={t('personalNotesPlaceholder')} className="w-full h-9 px-2 rounded-xl border border-slate-300 bg-white" />
                    </div>
                    <div className="md:col-span-3 flex justify-end">
                      <Button type="button" variant="primary" size="sm" onClick={() => handleSaveMeta(app)}>{t('saveDetailsBtn')}</Button>
                    </div>
                  </div>
                )}

                {/* Pipeline Stage Buttons */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold uppercase text-[#475569] mr-1">{t('stagePrefix')}</span>
                  {FULL_LIFECYCLE.map((st) => {
                    const isCurrent = app.status === st.status;
                    return (
                      <button
                        key={st.status}
                        type="button"
                        onClick={() => handleUpdateStage(app, st.status)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border inline-flex items-center gap-1 ${
                          isCurrent ? 'bg-[#16A34A] text-white border-[#16A34A]' : 'bg-white text-[#475569] border-slate-200 hover:border-[#4F46E5]'
                        }`}
                      >
                        {isCurrent && <CheckCircle2 className="w-3 h-3" />}
                        {t(st.labelKey)}
                      </button>
                    );
                  })}
                </div>

                {app.history && app.history.length > 0 && (
                  <div className="text-[11px] text-[#475569]">
                    <strong>{t('historyPrefix')}</strong>{' '}
                    {app.history.map((h, i) => `${h.status} (${(h.at || '').slice(0, 10)})`).join(' → ')}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
