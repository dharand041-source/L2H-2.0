import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const resolved = await resolveServerLearner(request);
  if (!resolved.authenticated) {
    return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
  }
  if (resolved.role !== 'recruiter' && resolved.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden: recruiter or admin role required.' }, { status: 403 });
  }
  const res = await forwardToFastApiV1('/recruiter/candidates', {
    headers: buildFastApiAuthHeaders(resolved),
  });
  if (!res) {
    return NextResponse.json({ count: 0, candidates: [] });
  }
  return NextResponse.json(await res.json(), { status: res.status });
}
