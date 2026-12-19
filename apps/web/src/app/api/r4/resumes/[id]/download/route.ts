import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: { params: { id: string } }
) {
  const rid = encodeURIComponent(context.params.id || '');
  const token = request.nextUrl.searchParams.get('token');
  const resolved = await resolveServerLearner(request);

  if (!token && !resolved.authenticated) {
    return NextResponse.json({ error: 'Authentication or signed token required.' }, { status: 401 });
  }

  const headers: Record<string, string> = resolved.authenticated ? buildFastApiAuthHeaders(resolved) : {};
  const qs = token ? `?token=${encodeURIComponent(token)}` : '';
  const res = await forwardToFastApiV1(`/r2/resumes/${rid}/download${qs}`, { headers }, 5000);
  if (!res) {
    return NextResponse.json({ error: 'Private resume storage backend offline.' }, { status: 503 });
  }
  if (!res.ok) {
    const errBody = await res.text();
    return new NextResponse(errBody, {
      status: res.status,
      headers: { 'Content-Type': res.headers.get('content-type') || 'application/json' },
    });
  }

  const buf = await res.arrayBuffer();
  return new NextResponse(buf, {
    status: 200,
    headers: {
      'Content-Type': res.headers.get('content-type') || 'application/octet-stream',
      'Content-Disposition': res.headers.get('content-disposition') || 'attachment',
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
