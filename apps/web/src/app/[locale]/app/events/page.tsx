'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  AlertTriangle,
  Calendar,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { getLocaleHeaders } from '@/i18n/locale-utils';
import { CAREER_ROLES_CATALOG, getCareerBySlug } from '@/lib/data/careers-data';
import { useCandidateState } from '@/lib/data/state-store';
import { ROUTES } from '@/lib/routes';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EventCard, EventItem } from '@/components/events/event-card';

type SectionTab =
  | 'recommended'
  | 'hackathons'
  | 'workshops'
  | 'competitions'
  | 'closing_soon'
  | 'recent';

interface SourceStatus {
  source_name: string;
  status: string;
  valid_count: number;
  error?: string | null;
  using_cached?: boolean;
}

export default function EventsPage() {
  const t = useTranslations('Events');
  const locale = useLocale();
  const { state } = useCandidateState();

  const activeRoleSlug = state.targetCareerSlug || 'full-stack-developer';
  const activeRole = getCareerBySlug(activeRoleSlug);

  const [section, setSection] = useState<SectionTab>('recommended');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('');
  const [skillFilter, setSkillFilter] = useState<string>('');
  const [levelFilter, setLevelFilter] = useState<string>('');
  const [modeFilter, setModeFilter] = useState<string>('');
  const [freeFilter, setFreeFilter] = useState<string>('');
  const [cityFilter, setCityFilter] = useState<string>('');
  const [countryFilter, setCountryFilter] = useState<string>('');
  const [deadlineFilter, setDeadlineFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [sources, setSources] = useState<SourceStatus[]>([]);
  const [availableCities, setAvailableCities] = useState<string[]>([]);
  const [availableCountries, setAvailableCountries] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const effectiveRole = roleFilter || activeRoleSlug;

  const uniqueRoleOptions = useMemo(() => {
    return CAREER_ROLES_CATALOG.filter((r) => !r.isLegacyCompat);
  }, []);

  const loadFiltersMeta = useCallback(async () => {
    try {
      const res = await fetch('/api/events?endpoint=filters', {
        headers: getLocaleHeaders(locale),
      });
      if (res.ok) {
        const d = await res.json();
        if (Array.isArray(d.cities)) setAvailableCities(d.cities);
        if (Array.isArray(d.countries)) setAvailableCountries(d.countries);
      }
    } catch {}
  }, [locale]);

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (section === 'recommended') params.set('endpoint', 'recommended');
      else if (section === 'hackathons') params.set('endpoint', 'hackathons');
      else if (section === 'workshops') params.set('endpoint', 'workshops');
      else if (section === 'competitions') params.set('endpoint', 'competitions');
      else if (section === 'closing_soon') {
        params.set('closing_soon', 'true');
        params.set('sort', 'deadline');
      } else if (section === 'recent') {
        params.set('recently_added', 'true');
        params.set('sort', 'recent');
      }

      params.set('role_id', effectiveRole);
      if (eventTypeFilter && section !== 'hackathons' && section !== 'workshops' && section !== 'competitions') {
        params.set('event_type', eventTypeFilter);
      }
      if (skillFilter.trim()) params.set('skill', skillFilter.trim());
      if (levelFilter) params.set('level', levelFilter);
      if (modeFilter) params.set('mode', modeFilter);
      if (freeFilter) params.set('free', freeFilter);
      if (cityFilter) params.set('city', cityFilter);
      if (countryFilter) params.set('country', countryFilter);
      if (deadlineFilter) params.set('deadline', deadlineFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      params.set('page', String(page));
      params.set('limit', '12');

      const res = await fetch(`/api/events?${params.toString()}`, {
        headers: getLocaleHeaders(locale),
      });
      if (res.ok) {
        const data = await res.json();
        setEvents(Array.isArray(data.events) ? data.events : []);
        setTotal(Number(data.total || 0));
        setTotalPages(Number(data.total_pages || 1));
        if (Array.isArray(data.sources)) setSources(data.sources);
      } else {
        setEvents([]);
      }
    } catch {
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  }, [
    section,
    effectiveRole,
    eventTypeFilter,
    skillFilter,
    levelFilter,
    modeFilter,
    freeFilter,
    cityFilter,
    countryFilter,
    deadlineFilter,
    searchQuery,
    page,
    locale,
  ]);

  useEffect(() => {
    loadFiltersMeta();
  }, [loadFiltersMeta]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleForceRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetch('/api/events?endpoint=sources/status&refresh=true', {
        headers: getLocaleHeaders(locale),
      });
      await loadEvents();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleResetFilters = () => {
    setRoleFilter('');
    setEventTypeFilter('');
    setSkillFilter('');
    setLevelFilter('');
    setModeFilter('');
    setFreeFilter('');
    setCityFilter('');
    setCountryFilter('');
    setDeadlineFilter('');
    setSearchQuery('');
    setPage(1);
  };

  const degradedSources = sources.filter((s) => s.status !== 'OK');

  const tabs: Array<{ id: SectionTab; label: string }> = [
    { id: 'recommended', label: t('sectionRecommended') },
    { id: 'hackathons', label: t('sectionHackathons') },
    { id: 'workshops', label: t('sectionWorkshops') },
    { id: 'competitions', label: t('sectionCompetitions') },
    { id: 'closing_soon', label: t('sectionClosingSoon') },
    { id: 'recent', label: t('sectionRecent') },
  ];

  return (
    <div className="space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="yellow">{t('badge')}</Badge>
            <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-[#EEF2FF] text-[#4F46E5]">
              {t('activeGoalLabel', { role: activeRole?.title || activeRoleSlug })}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#1E293B]">
            {t('pageTitle')}
          </h1>
          <p className="text-sm sm:text-base text-[#475569] max-w-2xl">
            {t('pageSubtitle', { role: activeRole?.title || activeRoleSlug })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link href={ROUTES.app.career.goals}>
            <Button variant="outline" size="sm" className="rounded-xl text-xs font-bold">
              {t('changeRoleLink')}
            </Button>
          </Link>
          <Button
            type="button"
            variant="accent"
            size="sm"
            onClick={handleForceRefresh}
            disabled={isRefreshing}
            className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? t('refreshing') : t('refreshFeeds')}
          </Button>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSection(tab.id);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition-all inline-flex items-center gap-1.5 ${
                active
                  ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                  : 'bg-white text-[#475569] border-slate-200 hover:border-[#4F46E5]/50'
              }`}
            >
              {tab.id === 'recommended' && <Sparkles className="w-3.5 h-3.5" />}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search & Multi-Facet Filter Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#475569] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder={t('searchPlaceholder')}
            className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-300 bg-white text-sm text-[#1E293B] focus:outline-none focus:border-[#4F46E5]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
          <select
            aria-label={t('filterRole')}
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl border border-slate-300 bg-white font-semibold text-[#1E293B]"
          >
            <option value="">{t('allRoles', { role: activeRole?.title || activeRoleSlug })}</option>
            {uniqueRoleOptions.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.title}
              </option>
            ))}
          </select>

          <select
            aria-label={t('filterType')}
            value={eventTypeFilter}
            onChange={(e) => {
              setEventTypeFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl border border-slate-300 bg-white font-semibold text-[#1E293B]"
          >
            <option value="">{t('allTypes')}</option>
            <option value="HACKATHON">{t('typeHackathon')}</option>
            <option value="WORKSHOP">{t('typeWorkshop')}</option>
            <option value="COMPETITION">{t('typeCompetition')}</option>
          </select>

          <input
            type="text"
            aria-label={t('filterSkill')}
            value={skillFilter}
            onChange={(e) => {
              setSkillFilter(e.target.value);
              setPage(1);
            }}
            placeholder={t('filterSkillPlaceholder')}
            className="h-10 px-3 rounded-xl border border-slate-300 bg-white font-semibold text-[#1E293B]"
          />

          <select
            aria-label={t('filterLevel')}
            value={levelFilter}
            onChange={(e) => {
              setLevelFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl border border-slate-300 bg-white font-semibold text-[#1E293B]"
          >
            <option value="">{t('allLevels')}</option>
            <option value="BEGINNER">{t('levelBeginner')}</option>
            <option value="INTERMEDIATE">{t('levelIntermediate')}</option>
            <option value="ADVANCED">{t('levelAdvanced')}</option>
          </select>

          <select
            aria-label={t('filterMode')}
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl border border-slate-300 bg-white font-semibold text-[#1E293B]"
          >
            <option value="">{t('allModes')}</option>
            <option value="ONLINE">{t('modeOnline')}</option>
            <option value="OFFLINE">{t('modeOffline')}</option>
            <option value="HYBRID">{t('modeHybrid')}</option>
          </select>

          <select
            aria-label={t('filterPricing')}
            value={freeFilter}
            onChange={(e) => {
              setFreeFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl border border-slate-300 bg-white font-semibold text-[#1E293B]"
          >
            <option value="">{t('allPricing')}</option>
            <option value="true">{t('freeOnly')}</option>
            <option value="false">{t('paidOnly')}</option>
          </select>

          <select
            aria-label={t('filterCity')}
            value={cityFilter}
            onChange={(e) => {
              setCityFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl border border-slate-300 bg-white font-semibold text-[#1E293B]"
          >
            <option value="">{t('allCities')}</option>
            {availableCities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label={t('filterCountry')}
            value={countryFilter}
            onChange={(e) => {
              setCountryFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl border border-slate-300 bg-white font-semibold text-[#1E293B]"
          >
            <option value="">{t('allCountries')}</option>
            {availableCountries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label={t('filterDeadline')}
            value={deadlineFilter}
            onChange={(e) => {
              setDeadlineFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-xl border border-slate-300 bg-white font-semibold text-[#1E293B]"
          />

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetFilters}
            className="h-10 rounded-xl text-xs font-bold"
          >
            {t('resetFilters')}
          </Button>
        </div>
      </div>

      {/* Non-blocking Source Availability Notice */}
      {degradedSources.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">{t('sourceWarningTitle')}</div>
            <p className="text-amber-900">
              {t('sourceWarningDesc')}{' '}
              {degradedSources
                .map(
                  (s) =>
                    `${s.source_name} (${s.status}${s.using_cached ? ` · ${t('cachedLabel')}` : ''})`
                )
                .join(', ')}
            </p>
          </div>
        </div>
      )}

      {/* Results Area */}
      {isLoading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-sm font-semibold text-[#475569]">
          {t('loadingEvents')}
        </div>
      ) : events.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4">
          <div className="inline-flex p-4 rounded-2xl bg-[#EEF2FF] text-[#4F46E5]">
            <Calendar className="w-8 h-8" />
          </div>
          <h2 className="font-display text-2xl font-bold uppercase text-[#1E293B]">
            {t('emptyTitle')}
          </h2>
          <p className="text-sm text-[#475569] max-w-md mx-auto">
            {t('emptySubtitle')}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
            {t('resetFilters')}
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {events.map((ev) => (
              <EventCard key={ev.event_id} event={ev} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-semibold text-[#475569]">
                {t('pageOf', { page, totalPages, total })}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  {t('prevPage')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  {t('nextPage')}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
