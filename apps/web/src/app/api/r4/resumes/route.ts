import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const resolved = await resolveServerLearner(request);
  if (!resolved.authenticated) {
    return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
  }
  const res = await forwardToFastApiV1('/r2/resumes', {
    headers: buildFastApiAuthHeaders(resolved),
  });
  if (!res) {
    return NextResponse.json({ user_id: resolved.learnerKey, count: 0, resumes: [] });
  }
  return NextResponse.json(await res.json(), { status: res.status });
}
