import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const resolved = await resolveServerLearner(request);
  if (!resolved.authenticated) {
    return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
  }
  const userId = resolved.learnerKey;
  const roleSlug = request.nextUrl.searchParams.get('role_slug') || '';
  const path = `/learning/recommendations?user_id=${encodeURIComponent(userId)}${
    roleSlug ? `&role_slug=${encodeURIComponent(roleSlug)}` : ''
  }`;
  const res = await forwardToFastApiV1(path, { headers: buildFastApiAuthHeaders(resolved) });
  if (res && res.ok) return NextResponse.json(await res.json());
  return NextResponse.json({ user_id: userId, role_slug: roleSlug, recommendations: [], source: 'offline' });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const resolved = await resolveServerLearner(request, body?.user_id);
    if (!resolved.authenticated) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
    }
    const payload = { ...body, user_id: resolved.learnerKey };
    const res = await forwardToFastApiV1('/learning/progress', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildFastApiAuthHeaders(resolved),
      },
      body: JSON.stringify(payload),
    });
    if (res && res.ok) return NextResponse.json(await res.json());
    return NextResponse.json({ ok: true, progress: payload, awards_r1_badge: false, source: 'offline-fallback' });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Invalid payload' }, { status: 400 });
  }
}
