import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: { identifier: string } }
) {
  const resolved = await resolveServerLearner(request);
  if (!resolved.authenticated) {
    return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
  }
  const ident = encodeURIComponent(context.params.identifier || '');
  const res = await forwardToFastApiV1(`/portfolio/shared/${ident}`, {
    headers: buildFastApiAuthHeaders(resolved),
  });
  if (!res) {
    return NextResponse.json({ error: 'Portfolio service offline.' }, { status: 503 });
  }
  return NextResponse.json(await res.json(), { status: res.status });
}
