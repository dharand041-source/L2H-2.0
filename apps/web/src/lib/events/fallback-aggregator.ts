import { CAREER_ROLES_CATALOG, getCareerBySlug } from '@/lib/data/careers-data';

export interface FallbackEventItem {
  event_id: string;
  title: string;
  description: string | null;
  organizer: string | null;
  event_type: 'HACKATHON' | 'WORKSHOP' | 'COMPETITION' | 'MEETUP';
  categories: string[];
  required_skills: string[];
  related_roles: string[];
  difficulty_level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | null;
  start_date: string | null;
  end_date: string | null;
  registration_deadline: string | null;
  event_mode: 'ONLINE' | 'OFFLINE' | 'HYBRID';
  city: string | null;
  country: string | null;
  is_free: boolean | null;
  registration_url: string;
  source_name: string;
  source_event_id: string;
  status: 'UPCOMING' | 'REGISTRATION_CLOSED' | 'EXPIRED';
  match_score?: number;
  match_confidence?: string;
  matched_skills?: string[];
  match_explanation?: string;
}

export interface FallbackSourceStatus {
  source_name: string;
  status: string;
  fetched_count: number;
  valid_count: number;
  last_synced_at: string | null;
  error: string | null;
  attribution_url: string | null;
  license: string | null;
  using_cached: boolean;
}

const CACHE_TTL_MS = 30 * 60 * 1000;
let cachedEvents: FallbackEventItem[] = [];
let cachedSources: FallbackSourceStatus[] = [];
let lastFetchedMs = 0;

function isValidHttpUrl(url: unknown): url is string {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const u = new URL(url.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function toIsoDate(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const d = new Date(raw.trim());
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function parsePeriodDates(raw: unknown): { start: string | null; end: string | null } {
  if (typeof raw !== 'string' || !raw.trim()) return { start: null, end: null };
  const txt = raw.trim();
  const sameMonth = txt.match(/^([A-Za-z]+)\s+(\d{1,2})\s*[-–]\s*(\d{1,2}),\s*(\d{4})$/);
  if (sameMonth) {
    const [, mon, d1, d2, yr] = sameMonth;
    return {
      start: toIsoDate(`${mon} ${d1}, ${yr}`),
      end: toIsoDate(`${mon} ${d2}, ${yr}`),
    };
  }
  const cross = txt.match(/^([A-Za-z]+\s+\d{1,2})\s*[-–]\s*([A-Za-z]+\s+\d{1,2}),\s*(\d{4})$/);
  if (cross) {
    const [, p1, p2, yr] = cross;
    return {
      start: toIsoDate(`${p1}, ${yr}`),
      end: toIsoDate(`${p2}, ${yr}`),
    };
  }
  return { start: null, end: null };
}

function makeId(source: string, extId: string, title: string): string {
  let h = 2166136261;
  const s = `${source}:${extId}:${title}`;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `evt-${(h >>> 0).toString(16)}`;
}

function inferRoleMetadata(ev: FallbackEventItem): void {
  const hay = `${ev.title} ${ev.description || ''} ${ev.categories.join(' ')} ${ev.required_skills.join(' ')}`.toLowerCase();
  const matchedRoles: string[] = [];
  const discoveredSkills = new Set(ev.required_skills);

  for (const role of CAREER_ROLES_CATALOG) {
    const skillNames = role.requiredSkills.map((s) => s.name);
    const roleTerms = [
      ...skillNames,
      ...role.codingLanguages,
      role.title,
      role.category,
    ]
      .map((s) => s.toLowerCase())
      .filter((s) => s.length >= 2);

    let hits = 0;
    for (const term of roleTerms) {
      if (hay.includes(term)) {
        hits += 1;
        const matchedSkill = skillNames.find((ps) => ps.toLowerCase() === term);
        if (matchedSkill) {
          discoveredSkills.add(matchedSkill);
        }
      }
    }
    if (hits >= 1) {
      matchedRoles.push(role.slug);
    }
  }

  ev.related_roles = Array.from(new Set(matchedRoles));
  ev.required_skills = Array.from(discoveredSkills).slice(0, 10);
}

function normalizeGeneric(
  raw: Record<string, unknown>,
  sourceName: string,
  defaultType: FallbackEventItem['event_type'],
  todayIso: string
): FallbackEventItem | null {
  const title = String(raw.title || raw.name || '').trim();
  if (title.length < 3) return null;

  const regUrl = raw.apply_url || raw.register_url || raw.registration_url || raw.url || raw.website;
  if (!isValidHttpUrl(regUrl)) return null;

  const startDate = toIsoDate(raw.start_date || raw.startDate || raw.start);
  const endDate = toIsoDate(raw.end_date || raw.endDate || raw.end);
  const deadline = toIsoDate(raw.application_deadline || raw.registration_deadline || raw.deadline) || endDate || startDate;

  const effectiveEnd = endDate || startDate;
  if (effectiveEnd && effectiveEnd < todayIso) return null;

  const rawStatus = String(raw.registration_status || raw.status || '').toLowerCase();
  const status: FallbackEventItem['status'] =
    rawStatus === 'closed' || rawStatus === 'ended' || (deadline && deadline < todayIso)
      ? 'REGISTRATION_CLOSED'
      : 'UPCOMING';

  const modeRaw = String(raw.mode || raw.event_mode || '').toLowerCase();
  const city = raw.city ? String(raw.city).trim() : null;
  const eventMode: FallbackEventItem['event_mode'] =
    modeRaw.includes('hybrid') ? 'HYBRID' : modeRaw.includes('offline') || modeRaw.includes('in-person') || city ? 'OFFLINE' : 'ONLINE';

  const rawType = String(raw.type || raw.event_type || '').toLowerCase();
  const eventType: FallbackEventItem['event_type'] =
    rawType.includes('hackathon')
      ? 'HACKATHON'
      : rawType.includes('workshop') || rawType.includes('bootcamp') || rawType.includes('webinar') || rawType.includes('meetup')
      ? 'WORKSHOP'
      : rawType.includes('competition') || rawType.includes('contest') || rawType.includes('ctf')
      ? 'COMPETITION'
      : defaultType;

  const extId = String(raw.id || raw.source_event_id || regUrl);
  const cats = Array.isArray(raw.categories)
    ? raw.categories.map(String)
    : Array.isArray(raw.topics)
    ? raw.topics.map(String)
    : [];
  const skills = Array.isArray(raw.skills)
    ? raw.skills.map(String)
    : Array.isArray(raw.required_skills)
    ? raw.required_skills.map(String)
    : [];

  const item: FallbackEventItem = {
    event_id: makeId(sourceName, extId, title),
    title,
    description: raw.description ? String(raw.description).trim() : null,
    organizer: raw.organiser || raw.organizer ? String(raw.organiser || raw.organizer).trim() : null,
    event_type: eventType,
    categories: cats,
    required_skills: skills,
    related_roles: [],
    difficulty_level: null,
    start_date: startDate,
    end_date: endDate,
    registration_deadline: deadline,
    event_mode: eventMode,
    city,
    country: raw.country ? String(raw.country).trim() : null,
    is_free: typeof raw.free === 'boolean' ? raw.free : typeof raw.is_free === 'boolean' ? raw.is_free : true,
    registration_url: regUrl.trim(),
    source_name: sourceName,
    source_event_id: extId,
    status,
  };
  inferRoleMetadata(item);
  return item;
}

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'L2H-2.0-EventAggregator/1.0' },
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function syncAllPublicSources(todayIso: string): Promise<{ events: FallbackEventItem[]; sources: FallbackSourceStatus[] }> {
  const nowIso = new Date().toISOString();
  const sources: FallbackSourceStatus[] = [];
  const all: FallbackEventItem[] = [];

  const tasks: Array<{
    name: string;
    attribution: string;
    license: string;
    run: () => Promise<{ fetched: number; valid: FallbackEventItem[] }>;
  }> = [
    {
      name: 'Techsnap',
      attribution: 'https://techsnap.in/hackathons',
      license: 'CC BY 4.0',
      run: async () => {
        const [h, e] = await Promise.allSettled([
          fetchWithTimeout('https://techsnap.in/hackathons/feed.json'),
          fetchWithTimeout('https://techsnap.in/events/feed.json'),
        ]);
        let fetched = 0;
        const valid: FallbackEventItem[] = [];
        for (const [res, defType] of [
          [h, 'HACKATHON'],
          [e, 'WORKSHOP'],
        ] as const) {
          if (res.status === 'fulfilled' && res.value && typeof res.value === 'object') {
            const items = (res.value as { items?: unknown[] }).items;
            if (Array.isArray(items)) {
              fetched += items.length;
              for (const it of items) {
                if (it && typeof it === 'object') {
                  const norm = normalizeGeneric(it as Record<string, unknown>, 'Techsnap', defType, todayIso);
                  if (norm) valid.push(norm);
                }
              }
            }
          }
        }
        if (h.status === 'rejected' && e.status === 'rejected') {
          throw new Error('Techsnap feeds unavailable');
        }
        return { fetched, valid };
      },
    },
    {
      name: 'OpenHackathons',
      attribution: 'https://webdevharsha.github.io/open-hackathons-api/',
      license: 'Open Source Public Hackathon Feed',
      run: async () => {
        const data = (await fetchWithTimeout('https://webdevharsha.github.io/open-hackathons-api/data.json')) as {
          hackathons?: Record<string, unknown>[];
        };
        const items = Array.isArray(data?.hackathons) ? data.hackathons : [];
        const valid: FallbackEventItem[] = [];
        for (const it of items) {
          const dates = parsePeriodDates(it.submission_period_dates);
          const themes = Array.isArray(it.themes)
            ? it.themes.map((t: { name?: string }) => t?.name).filter(Boolean)
            : [];
          const loc = String(it.displayed_location || '');
          const norm = normalizeGeneric(
            {
              id: it.id || it._id || it.url,
              title: it.title,
              url: it.url,
              organizer: it.organization_name,
              categories: themes,
              start_date: dates.start,
              end_date: dates.end,
              registration_deadline: dates.end,
              mode: loc.toLowerCase().includes('online') ? 'online' : loc ? 'offline' : 'online',
              city: loc.toLowerCase().includes('online') ? null : loc || null,
              registration_status: String(it.isOpen || '').toLowerCase() === 'open' ? 'open' : 'closed',
              free: true,
            },
            'OpenHackathons',
            'HACKATHON',
            todayIso
          );
          if (norm) valid.push(norm);
        }
        return { fetched: items.length, valid };
      },
    },
    {
      name: 'Hackalendar',
      attribution: 'https://hackalendar.com',
      license: 'Hackalendar Public Events API',
      run: async () => {
        const data = (await fetchWithTimeout('https://hackalendar.com/api/events')) as {
          data?: Record<string, unknown>[];
        };
        const items = Array.isArray(data?.data) ? data.data : [];
        const valid: FallbackEventItem[] = [];
        for (const it of items) {
          const norm = normalizeGeneric(it, 'Hackalendar', 'HACKATHON', todayIso);
          if (norm) valid.push(norm);
        }
        return { fetched: items.length, valid };
      },
    },
    {
      name: 'Codeforces',
      attribution: 'https://codeforces.com/contests',
      license: 'Codeforces Official Public API',
      run: async () => {
        const data = (await fetchWithTimeout('https://codeforces.com/api/contest.list?gym=false')) as {
          result?: Array<{ id: number; name: string; phase: string; startTimeSeconds?: number; durationSeconds?: number }>;
        };
        const upcoming = (data?.result || []).filter((c) => c.phase === 'BEFORE' || c.phase === 'CODING').slice(0, 25);
        const valid: FallbackEventItem[] = [];
        for (const c of upcoming) {
          const startIso = c.startTimeSeconds ? new Date(c.startTimeSeconds * 1000).toISOString().slice(0, 10) : null;
          const endIso =
            c.startTimeSeconds && c.durationSeconds
              ? new Date((c.startTimeSeconds + c.durationSeconds) * 1000).toISOString().slice(0, 10)
              : startIso;
          const norm = normalizeGeneric(
            {
              id: `cf-${c.id}`,
              title: c.name,
              organizer: 'Codeforces',
              description: 'Official Codeforces rated programming contest.',
              categories: ['Algorithms', 'Competitive Programming', 'Data Structures'],
              skills: ['Algorithms', 'Data Structures', 'Python', 'C++'],
              start_date: startIso,
              end_date: endIso,
              registration_deadline: startIso,
              mode: 'online',
              free: true,
              url: `https://codeforces.com/contest/${c.id}`,
            },
            'Codeforces',
            'COMPETITION',
            todayIso
          );
          if (norm) valid.push(norm);
        }
        return { fetched: upcoming.length, valid };
      },
    },
    {
      name: 'CodeChef',
      attribution: 'https://www.codechef.com/contests',
      license: 'CodeChef Official Public Contests API',
      run: async () => {
        const data = (await fetchWithTimeout('https://www.codechef.com/api/list/contests/all')) as {
          present_contests?: Record<string, unknown>[];
          future_contests?: Record<string, unknown>[];
        };
        const items = [...(data?.present_contests || []), ...(data?.future_contests || [])];
        const valid: FallbackEventItem[] = [];
        for (const c of items) {
          const code = String(c.contest_code || '');
          if (!code) continue;
          const norm = normalizeGeneric(
            {
              id: `cc-${c.contest_id || code}`,
              title: c.contest_name,
              organizer: 'CodeChef',
              description: `CodeChef programming contest (${code}).`,
              categories: ['Algorithms', 'Competitive Programming', 'DSA'],
              skills: ['Algorithms', 'Data Structures', 'Python', 'Java'],
              start_date: c.contest_start_date_iso,
              end_date: c.contest_end_date_iso,
              registration_deadline: c.contest_start_date_iso,
              mode: 'online',
              free: true,
              url: `https://www.codechef.com/${code}`,
            },
            'CodeChef',
            'COMPETITION',
            todayIso
          );
          if (norm) valid.push(norm);
        }
        return { fetched: items.length, valid };
      },
    },
    {
      name: 'HackClub',
      attribution: 'https://hackathons.hackclub.com',
      license: 'Hack Club Public Hackathons API',
      run: async () => {
        const items = (await fetchWithTimeout('https://hackathons.hackclub.com/api/events/upcoming')) as Record<string, unknown>[];
        const valid: FallbackEventItem[] = [];
        if (Array.isArray(items)) {
          for (const it of items) {
            const norm = normalizeGeneric(
              {
                id: it.id,
                title: it.name,
                organizer: 'Hack Club Community',
                categories: ['Student Hackathon', 'Web Development'],
                start_date: it.start,
                end_date: it.end,
                registration_deadline: it.start,
                mode: it.virtual ? 'online' : 'offline',
                city: it.city,
                country: it.country,
                free: true,
                url: it.website,
              },
              'HackClub',
              'HACKATHON',
              todayIso
            );
            if (norm) valid.push(norm);
          }
        }
        return { fetched: Array.isArray(items) ? items.length : 0, valid };
      },
    },
    {
      name: 'Devpost',
      attribution: 'https://devpost.com/hackathons',
      license: 'Devpost Public Hackathons Feed',
      run: async () => {
        const data = (await fetchWithTimeout('https://devpost.com/api/hackathons')) as {
          hackathons?: Record<string, unknown>[];
        };
        const items = Array.isArray(data?.hackathons) ? data.hackathons : [];
        const valid: FallbackEventItem[] = [];
        for (const it of items) {
          const dates = parsePeriodDates(it.submission_period_dates);
          const themes = Array.isArray(it.themes)
            ? it.themes.map((t: { name?: string }) => t?.name).filter(Boolean)
            : [];
          const locObj = it.displayed_location as { location?: string } | undefined;
          const loc = locObj?.location || '';
          const norm = normalizeGeneric(
            {
              id: it.id,
              title: it.title,
              url: it.url,
              organizer: it.organization_name,
              categories: themes,
              start_date: dates.start,
              end_date: dates.end,
              registration_deadline: dates.end,
              mode: loc.toLowerCase().includes('online') ? 'online' : loc ? 'offline' : 'online',
              city: loc.toLowerCase().includes('online') ? null : loc || null,
              registration_status: String(it.open_state || '').toLowerCase() === 'open' ? 'open' : 'closed',
              free: true,
            },
            'Devpost',
            'HACKATHON',
            todayIso
          );
          if (norm) valid.push(norm);
        }
        return { fetched: items.length, valid };
      },
    },
  ];

  const settled = await Promise.allSettled(tasks.map((t) => t.run()));
  for (let i = 0; i < tasks.length; i += 1) {
    const task = tasks[i];
    const res = settled[i];
    if (res.status === 'fulfilled') {
      all.push(...res.value.valid);
      sources.push({
        source_name: task.name,
        status: 'OK',
        fetched_count: res.value.fetched,
        valid_count: res.value.valid.length,
        last_synced_at: nowIso,
        error: null,
        attribution_url: task.attribution,
        license: task.license,
        using_cached: false,
      });
    } else {
      sources.push({
        source_name: task.name,
        status: 'ERROR',
        fetched_count: 0,
        valid_count: 0,
        last_synced_at: nowIso,
        error: res.reason instanceof Error ? res.reason.message : 'Feed unavailable',
        attribution_url: task.attribution,
        license: task.license,
        using_cached: false,
      });
    }
  }

  // Deduplicate by canonical registration URL
  const seenUrls = new Set<string>();
  const deduped: FallbackEventItem[] = [];
  for (const ev of all) {
    const key = ev.registration_url.replace(/\/+$/, '').toLowerCase();
    if (!seenUrls.has(key)) {
      seenUrls.add(key);
      deduped.push(ev);
    }
  }

  return { events: deduped, sources };
}

export async function queryFallbackEvents(
  subpath: string,
  params: URLSearchParams
): Promise<Record<string, unknown>> {
  const todayIso = new Date().toISOString().slice(0, 10);
  const forceRefresh = params.get('refresh') === 'true';
  if (forceRefresh || cachedEvents.length === 0 || Date.now() - lastFetchedMs > CACHE_TTL_MS) {
    const synced = await syncAllPublicSources(todayIso);
    if (synced.events.length > 0 || cachedEvents.length === 0) {
      cachedEvents = synced.events;
      cachedSources = synced.sources;
      lastFetchedMs = Date.now();
    }
  }

  if (subpath === 'sources/status') {
    return { sources: cachedSources };
  }

  if (subpath === 'filters') {
    const skills = new Set<string>();
    const cities = new Set<string>();
    const countries = new Set<string>();
    for (const ev of cachedEvents) {
      ev.required_skills.forEach((s) => skills.add(s));
      if (ev.city) cities.add(ev.city);
      if (ev.country) countries.add(ev.country);
    }
    return {
      roles: CAREER_ROLES_CATALOG.map((r) => ({ slug: r.slug, title: r.title, category: r.category })),
      skills: Array.from(skills).sort(),
      event_types: ['HACKATHON', 'WORKSHOP', 'COMPETITION'],
      levels: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
      modes: ['ONLINE', 'OFFLINE', 'HYBRID'],
      cities: Array.from(cities).sort(),
      countries: Array.from(countries).sort(),
    };
  }

  let items = [...cachedEvents];
  if (subpath === 'hackathons' || params.get('event_type') === 'HACKATHON') {
    items = items.filter((e) => e.event_type === 'HACKATHON');
  } else if (subpath === 'workshops' || params.get('event_type') === 'WORKSHOP') {
    items = items.filter((e) => e.event_type === 'WORKSHOP' || e.event_type === 'MEETUP');
  } else if (subpath === 'competitions' || params.get('event_type') === 'COMPETITION') {
    items = items.filter((e) => e.event_type === 'COMPETITION');
  }

  const roleId = params.get('role_id');
  const skill = (params.get('skill') || '').toLowerCase();
  const mode = (params.get('mode') || '').toUpperCase();
  const freeParam = params.get('free');
  const city = (params.get('city') || '').toLowerCase();
  const country = (params.get('country') || '').toLowerCase();
  const search = (params.get('search') || '').toLowerCase();
  const section = params.get('section') || '';

  if (skill) items = items.filter((e) => e.required_skills.some((s) => s.toLowerCase().includes(skill)));
  if (mode) items = items.filter((e) => e.event_mode === mode);
  if (freeParam === 'true') items = items.filter((e) => e.is_free === true);
  if (freeParam === 'false') items = items.filter((e) => e.is_free === false);
  if (city) items = items.filter((e) => (e.city || '').toLowerCase().includes(city));
  if (country) items = items.filter((e) => (e.country || '').toLowerCase().includes(country));
  if (search) {
    items = items.filter((e) =>
      `${e.title} ${e.organizer || ''} ${e.description || ''} ${e.required_skills.join(' ')} ${e.categories.join(' ')}`
        .toLowerCase()
        .includes(search)
    );
  }
  if (section === 'closing_soon') {
    const cutoff = new Date(Date.now() + 7 * 86400 * 1000).toISOString().slice(0, 10);
    items = items.filter((e) => e.registration_deadline && e.registration_deadline >= todayIso && e.registration_deadline <= cutoff);
  }

  if (roleId) {
    const roleObj = getCareerBySlug(roleId);
    const canonicalSlug = roleObj?.slug || roleId;
    items = items
      .map((ev) => {
        const directMatch = ev.related_roles.includes(canonicalSlug);
        const score = directMatch ? 75 : 25;
        return {
          ...ev,
          match_score: score,
          match_explanation: directMatch && roleObj
            ? `Recommended because this event aligns with your ${roleObj.title} skills.`
            : undefined,
        };
      })
      .filter((ev) => subpath !== 'recommended' || (ev.match_score || 0) >= 50)
      .sort((a, b) => (b.match_score || 0) - (a.match_score || 0));
  }

  const page = Math.max(1, Number(params.get('page') || 1));
  const limit = Math.min(50, Math.max(1, Number(params.get('limit') || 24)));
  const start = (page - 1) * limit;
  const paged = items.slice(start, start + limit);

  return {
    total: items.length,
    page,
    limit,
    total_pages: Math.max(1, Math.ceil(items.length / limit)),
    events: paged,
    sources: cachedSources,
    fallbackMode: true,
  };
}
