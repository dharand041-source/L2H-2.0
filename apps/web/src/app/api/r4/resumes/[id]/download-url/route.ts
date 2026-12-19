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
  const res = await forwardToFastApiV1(`/r2/resumes/${rid}/download-url`, {
    headers: buildFastApiAuthHeaders(resolved),
  });
  if (!res) {
    return NextResponse.json({ error: 'Private resume storage backend offline.' }, { status: 503 });
  }
  const data = await res.json();
  if (res.ok && typeof data.download_url === 'string' && data.download_url.startsWith('/api/v1/r2/resumes/')) {
    const queryIdx = data.download_url.indexOf('?');
    const qs = queryIdx >= 0 ? data.download_url.slice(queryIdx) : '';
    data.download_url = `/api/r4/resumes/${rid}/download${qs}`;
  }
  return NextResponse.json(data, { status: res.status });
}
