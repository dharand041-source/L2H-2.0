import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const resolved = await resolveServerLearner(request, body?.user_id);
    if (!resolved.authenticated) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
    }

    const forwardPayload: Record<string, unknown> = {
      user_id: resolved.learnerKey,
      target_role_slug: body?.target_role_slug || undefined,
      employment_type: body?.employment_type || undefined,
      include_expired: Boolean(body?.include_expired),
      limit: Math.min(Number(body?.limit || 40), 200),
      locale: body?.locale || undefined,
    };
    if (Array.isArray(body?.custom_jobs) && body.custom_jobs.length > 0) {
      forwardPayload.custom_jobs = body.custom_jobs;
    }

    const res = await forwardToFastApiV1(
      '/jobs/unified-match',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildFastApiAuthHeaders(resolved),
        },
        body: JSON.stringify(forwardPayload),
      },
      15000
    );

    if (res && res.ok) {
      return NextResponse.json(await res.json());
    }

    return NextResponse.json({
      user_id: resolved.learnerKey,
      target_role_slug: body?.target_role_slug || '',
      feed_state: 'FEED_UNAVAILABLE',
      sync_status: { has_synced: false, status: 'FAILED', last_synced_at: null },
      matches: [],
      error: 'Live job matching service is temporarily unavailable. Start `npm run dev:api` to sync live opportunities.',
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Matching error' },
      { status: 400 }
    );
  }
}
