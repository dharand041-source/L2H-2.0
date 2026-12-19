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
  const status = request.nextUrl.searchParams.get('status') || '';
  const company = request.nextUrl.searchParams.get('company') || '';
  const qs = new URLSearchParams({ user_id: userId });
  if (status) qs.set('status', status);
  if (company) qs.set('company', company);

  const res = await forwardToFastApiV1(`/applications?${qs.toString()}`, {
    headers: buildFastApiAuthHeaders(resolved),
  });
  if (res && res.ok) return NextResponse.json(await res.json());
  return NextResponse.json({ user_id: userId, count: 0, applications: [] });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const resolved = await resolveServerLearner(request, body?.user_id);
    if (!resolved.authenticated) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
    }
    const payload = { ...body, user_id: resolved.learnerKey };
    const res = await forwardToFastApiV1('/applications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildFastApiAuthHeaders(resolved),
      },
      body: JSON.stringify(payload),
    });
    if (res && res.ok) return NextResponse.json(await res.json());
    return NextResponse.json({ ok: true, application: payload, source: 'offline-fallback' });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Application save failed' }, { status: 400 });
  }
}
