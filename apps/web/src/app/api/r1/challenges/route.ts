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
  const roleSlug = request.nextUrl.searchParams.get('role_slug');
  const challengeId = request.nextUrl.searchParams.get('challenge_id');
  const portfolio = request.nextUrl.searchParams.get('portfolio');

  let path = `/r1/roles?user_id=${encodeURIComponent(userId)}`;
  if (portfolio === '1') {
    path = `/r1/portfolio?user_id=${encodeURIComponent(userId)}`;
  } else if (challengeId) {
    path = `/r1/challenges/${encodeURIComponent(challengeId)}?user_id=${encodeURIComponent(userId)}`;
  } else if (roleSlug) {
    path = `/r1/roles/${encodeURIComponent(roleSlug)}/challenges?user_id=${encodeURIComponent(userId)}`;
  }

  const res = await forwardToFastApiV1(path, {
    headers: buildFastApiAuthHeaders(resolved),
  }, 15000);
  if (res) {
    const payload = await res.json().catch(() => ({}));
    return NextResponse.json(payload, { status: res.status });
  }
  return NextResponse.json(
    { error: 'Coding challenge service is offline. Start `npm run dev:api` to load sequential skill pathways.' },
    { status: 503 }
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const resolved = await resolveServerLearner(request, body?.user_id);
    if (!resolved.authenticated) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
    }
    const action = body?.action === 'run' ? '/r1/run' : '/r1/submit';
    const payload = { ...body, user_id: resolved.learnerKey };
    const res = await forwardToFastApiV1(action, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildFastApiAuthHeaders(resolved),
      },
      body: JSON.stringify(payload),
    }, 8000);
    if (!res) {
      return NextResponse.json(
        { error: 'Code execution sandbox is offline. Ensure the backend service is running.' },
        { status: 503 }
      );
    }
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid code execution payload.' },
      { status: 400 }
    );
  }
}
