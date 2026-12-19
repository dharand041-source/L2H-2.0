import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApi } from '@/lib/r2/api-proxy';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

export async function PUT(
  request: NextRequest,
  context: { params: { id: string } }
) {
  try {
    const resolved = await resolveServerLearner(request);
    if (!resolved.authenticated) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
    }
    const rid = encodeURIComponent(context.params.id || '');
    const body = await request.json();
    const res = await forwardToFastApi(
      `/resumes/${rid}/extracted`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...buildFastApiAuthHeaders(resolved),
        },
        body: JSON.stringify(body),
      },
      4000
    );
    if (!res) {
      return NextResponse.json({ error: 'Resume extraction service offline.' }, { status: 503 });
    }
    return NextResponse.json(await res.json(), { status: res.status });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save extracted resume updates.' },
      { status: 400 }
    );
  }
}
