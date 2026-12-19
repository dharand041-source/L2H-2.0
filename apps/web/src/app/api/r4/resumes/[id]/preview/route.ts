import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: { id: string } }
) {
  const resolved = await resolveServerLearner(request);
  if (!resolved.authenticated) {
    return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
  }

  const rid = encodeURIComponent(context.params.id || '');
  const page = encodeURIComponent(request.nextUrl.searchParams.get('page') || '1');
  const zoom = encodeURIComponent(request.nextUrl.searchParams.get('zoom') || '1.25');

  const res = await forwardToFastApiV1(
    `/r2/resumes/${rid}/preview?page=${page}&zoom=${zoom}`,
    { headers: buildFastApiAuthHeaders(resolved) },
    18000
  );

  if (!res) {
    return NextResponse.json(
      { ok: false, error: 'Document preview backend is temporarily offline.' },
      { status: 503 }
    );
  }

  return NextResponse.json(await res.json(), { status: res.status });
}
