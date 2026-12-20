import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';
import { queryFallbackEvents } from '@/lib/events/fallback-aggregator';

export const dynamic = 'force-dynamic';

const ALLOWED_SUBPATHS = new Set([
  '',
  'hackathons',
  'workshops',
  'competitions',
  'recommended',
  'filters',
  'sources/status',
]);

export async function GET(request: NextRequest) {
  const resolved = await resolveServerLearner(request);
  const url = new URL(request.url);
  const subpath = (url.searchParams.get('endpoint') || '').replace(/^\/+|\/+$/g, '');
  const safeSubpath = ALLOWED_SUBPATHS.has(subpath) ? subpath : '';

  const forwardParams = new URLSearchParams();
  url.searchParams.forEach((value, key) => {
    if (key !== 'endpoint' && value !== '') {
      forwardParams.set(key, value);
    }
  });

  const targetPath = safeSubpath ? `/events/${safeSubpath}` : '/events';
  const qs = forwardParams.toString();
  const fullPath = qs ? `${targetPath}?${qs}` : targetPath;

  const headers: Record<string, string> = {};
  if (resolved.authenticated) {
    Object.assign(headers, buildFastApiAuthHeaders(resolved));
  }
  const reqLocale = request.headers.get('x-l2h-locale');
  if (reqLocale) {
    headers['X-L2H-Locale'] = reqLocale;
  }

  const res = await forwardToFastApiV1(fullPath, { headers }, 12000);
  if (res && res.ok) {
    return NextResponse.json(await res.json());
  }

  // Fallback to direct Next.js server-side public feed aggregation when FastAPI is unreachable (e.g. serverless deployment)
  try {
    const fallbackPayload = await queryFallbackEvents(safeSubpath, forwardParams);
    return NextResponse.json(fallbackPayload);
  } catch {
    return NextResponse.json({
      total: 0,
      page: 1,
      limit: 24,
      total_pages: 1,
      events: [],
      sources: [
        {
          source_name: 'EventsAggregator',
          status: 'ERROR',
          fetched_count: 0,
          valid_count: 0,
          error: 'Event feeds are temporarily unreachable.',
          using_cached: false,
        },
      ],
      backendOffline: true,
    });
  }
}
