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
  const res = await forwardToFastApiV1(`/interview/history?user_id=${encodeURIComponent(userId)}`, {
    headers: buildFastApiAuthHeaders(resolved),
  });
  if (res && res.ok) return NextResponse.json(await res.json());
  return NextResponse.json({ user_id: userId, count: 0, sessions: [] });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const resolved = await resolveServerLearner(request, body?.user_id);
    if (!resolved.authenticated) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
    }
    const endpoint = body?.action === 'evaluate' ? '/interview/evaluate' : '/interview/start';
    const payload = { ...body, user_id: resolved.learnerKey };
    const res = await forwardToFastApiV1(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildFastApiAuthHeaders(resolved),
      },
      body: JSON.stringify(payload),
    }, 4000);
    if (res) return NextResponse.json(await res.json(), { status: res.status });
    return NextResponse.json({ error: 'Interview API offline' }, { status: 503 });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Invalid interview request' }, { status: 400 });
  }
}
