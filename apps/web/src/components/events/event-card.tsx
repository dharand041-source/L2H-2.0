'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import {
  Calendar,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  Sparkles,
  Tag,
  Users,
} from 'lucide-react';
import { CAREER_ROLES_CATALOG } from '@/lib/data/careers-data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export interface EventItem {
  event_id: string;
  title: string;
  description?: string | null;
  organizer?: string | null;
  event_type: 'HACKATHON' | 'WORKSHOP' | 'COMPETITION' | 'MEETUP';
  categories: string[];
  required_skills: string[];
  related_roles: string[];
  difficulty_level?: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | null;
  start_date?: string | null;
  end_date?: string | null;
  registration_deadline?: string | null;
  event_mode: 'ONLINE' | 'OFFLINE' | 'HYBRID';
  city?: string | null;
  country?: string | null;
  is_free?: boolean | null;
  registration_url: string;
  source_name: string;
  status: 'UPCOMING' | 'REGISTRATION_CLOSED' | 'EXPIRED';
  match_score?: number;
  match_confidence?: string;
  matched_skills?: string[];
  match_explanation?: string;
}

interface EventCardProps {
  event: EventItem;
}

const ROLE_TITLE_BY_SLUG = new Map<string, string>(
  CAREER_ROLES_CATALOG.map((r) => [r.slug, r.title])
);

export const EventCard: React.FC<EventCardProps> = ({ event }) => {
  const t = useTranslations('Events');

  const typeLabel =
    event.event_type === 'HACKATHON'
      ? t('typeHackathon')
      : event.event_type === 'WORKSHOP' || event.event_type === 'MEETUP'
      ? t('typeWorkshop')
      : t('typeCompetition');

  const modeLabel =
    event.event_mode === 'ONLINE'
      ? t('modeOnline')
      : event.event_mode === 'HYBRID'
      ? t('modeHybrid')
      : t('modeOffline');

  const levelLabel =
    event.difficulty_level === 'BEGINNER'
      ? t('levelBeginner')
      : event.difficulty_level === 'INTERMEDIATE'
      ? t('levelIntermediate')
      : event.difficulty_level === 'ADVANCED'
      ? t('levelAdvanced')
      : null;

  const priceLabel =
    event.is_free === true
      ? t('freeBadge')
      : event.is_free === false
      ? t('paidBadge')
      : t('priceUnknown');

  const locationDisplay =
    [event.city, event.country].filter(Boolean).join(', ') ||
    (event.event_mode === 'ONLINE' ? t('onlineLocation') : t('deadlineTba'));

  const dateDisplay = event.start_date
    ? event.end_date && event.end_date !== event.start_date
      ? `${event.start_date} – ${event.end_date}`
      : event.start_date
    : t('dateTba');

  const displaySkills =
    event.matched_skills && event.matched_skills.length > 0
      ? event.matched_skills
      : event.required_skills;

  const roleNames = (event.related_roles || [])
    .slice(0, 3)
    .map((slug) => ROLE_TITLE_BY_SLUG.get(slug) || slug.replace(/-/g, ' '));

  return (
    <article
      data-testid="event-card"
      className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm hover:border-[#4F46E5]/50 transition-all flex flex-col justify-between space-y-4"
    >
      <div className="space-y-3">
        {/* Top Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="default" className="text-[10px]">
              {typeLabel}
            </Badge>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EEF2FF] text-[#4F46E5]">
              <Globe className="w-3 h-3" /> {modeLabel}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                event.is_free === true
                  ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200'
                  : 'bg-[#F8FAFC] text-[#475569] border border-slate-200'
              }`}
            >
              {priceLabel}
            </span>
            {levelLabel && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FDE68A]/70 text-[#1E293B]">
                {levelLabel}
              </span>
            )}
            {event.status === 'REGISTRATION_CLOSED' && (
              <Badge variant="rose" className="text-[10px]">
                {t('statusClosed')}
              </Badge>
            )}
          </div>

          <span className="text-[11px] font-mono text-[#64748B]">
            {t('sourceLabel')}: {event.source_name}
          </span>
        </div>

        {/* Title & Organizer */}
        <div className="space-y-1">
          <h3 className="font-display text-lg sm:text-xl font-bold text-[#1E293B] leading-snug">
            {event.title}
          </h3>
          {event.organizer && (
            <div className="text-xs font-semibold text-[#475569] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#4F46E5]" />
              <span>{t('organizerLabel')}: {event.organizer}</span>
            </div>
          )}
        </div>

        {/* Description (if provided by source) */}
        {event.description && (
          <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
            {event.description}
          </p>
        )}

        {/* Categories */}
        {event.categories && event.categories.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {event.categories.slice(0, 4).map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-slate-200 text-[10px] font-semibold text-[#475569]"
              >
                <Tag className="w-2.5 h-2.5" /> {cat}
              </span>
            ))}
          </div>
        )}

        {/* Dates, Deadline, Location Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200/70">
            <span className="text-[10px] font-bold uppercase text-[#64748B] block">
              {t('datesLabel')}
            </span>
            <span className="font-semibold text-[#1E293B] flex items-center gap-1 mt-0.5">
              <Calendar className="w-3 h-3 text-[#4F46E5] shrink-0" /> {dateDisplay}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200/70">
            <span className="text-[10px] font-bold uppercase text-[#64748B] block">
              {t('deadlineLabel')}
            </span>
            <span className="font-semibold text-[#1E293B] flex items-center gap-1 mt-0.5">
              <Clock className="w-3 h-3 text-[#4F46E5] shrink-0" />{' '}
              {event.registration_deadline || t('deadlineTba')}
            </span>
          </div>
          <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200/70">
            <span className="text-[10px] font-bold uppercase text-[#64748B] block">
              {t('locationLabel')}
            </span>
            <span className="font-semibold text-[#1E293B] flex items-center gap-1 mt-0.5 truncate">
              <MapPin className="w-3 h-3 text-[#4F46E5] shrink-0" /> {locationDisplay}
            </span>
          </div>
        </div>

        {/* Matched / Required Skills & Roles */}
        {(displaySkills.length > 0 || roleNames.length > 0) && (
          <div className="space-y-1.5 text-[11px]">
            {displaySkills.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-[#64748B]">{t('skillsLabel')}:</span>
                {displaySkills.slice(0, 5).map((sk) => (
                  <span
                    key={sk}
                    className="px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#4F46E5] font-semibold"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            )}
            {roleNames.length > 0 && (
              <div className="text-[#475569]">
                <strong className="text-[#1E293B]">{t('rolesLabel')}:</strong> {roleNames.join(', ')}
              </div>
            )}
          </div>
        )}

        {/* Role Match Explanation */}
        {event.match_explanation && (
          <div className="p-3 rounded-2xl bg-[#EEF2FF]/60 border border-[#4F46E5]/20 text-xs text-[#1E293B] flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-[#4F46E5]">{t('whyRecommended')}: </span>
              <span>{event.match_explanation}</span>
            </div>
          </div>
        )}
      </div>

      {/* Footer CTA */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <a
          href={event.registration_url}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full"
        >
          <Button
            variant="accent"
            size="sm"
            fullWidth
            className="rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold"
          >
            {t('registerBtn')} <ExternalLink className="w-3.5 h-3.5 ml-1.5 inline" />
          </Button>
        </a>
      </div>
    </article>
  );
};
