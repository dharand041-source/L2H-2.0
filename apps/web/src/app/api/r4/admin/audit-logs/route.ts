import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const resolved = await resolveServerLearner(request);
  if (!resolved.authenticated) {
    return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
  }
  if (resolved.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden: administrator role required.' }, { status: 403 });
  }
  const limit = request.nextUrl.searchParams.get('limit') || '100';
  const res = await forwardToFastApiV1(`/admin/audit-logs?limit=${encodeURIComponent(limit)}`, {
    headers: buildFastApiAuthHeaders(resolved),
  });
  if (!res) {
    return NextResponse.json({ count: 0, logs: [] });
  }
  return NextResponse.json(await res.json(), { status: res.status });
}
