import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const resolved = await resolveServerLearner(request);
  if (!resolved.authenticated) {
    return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
  }
  const res = await forwardToFastApiV1('/portfolio/sharing', {
    headers: buildFastApiAuthHeaders(resolved),
  });
  if (!res) {
    return NextResponse.json({ error: 'Portfolio sharing backend offline.' }, { status: 503 });
  }
  return NextResponse.json(await res.json(), { status: res.status });
}

export async function PUT(request: NextRequest) {
  try {
    const resolved = await resolveServerLearner(request);
    if (!resolved.authenticated) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
    }
    const body = await request.json();
    const res = await forwardToFastApiV1('/portfolio/sharing', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...buildFastApiAuthHeaders(resolved),
      },
      body: JSON.stringify(body),
    });
    if (!res) {
      return NextResponse.json({ error: 'Portfolio sharing backend offline.' }, { status: 503 });
    }
    return NextResponse.json(await res.json(), { status: res.status });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid sharing payload.' },
      { status: 400 }
    );
  }
}

export async function POST(request: NextRequest) {
  const resolved = await resolveServerLearner(request);
  if (!resolved.authenticated) {
    return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
  }
  const res = await forwardToFastApiV1('/portfolio/sharing/revoke', {
    method: 'POST',
    headers: buildFastApiAuthHeaders(resolved),
  });
  if (!res) {
    return NextResponse.json({ error: 'Portfolio sharing backend offline.' }, { status: 503 });
  }
  return NextResponse.json(await res.json(), { status: res.status });
}
