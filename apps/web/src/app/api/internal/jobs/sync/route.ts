import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

async function handleProtectedSync(request: NextRequest) {
  const syncSecret = (process.env.JOB_SYNC_SECRET || process.env.CRON_SECRET || '').trim();
  const reqSecretHeader = request.headers.get('x-job-sync-secret') || '';
  const authHeader = request.headers.get('authorization') || '';
  const bearerSecret = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';

  const headers: Record<string, string> = {};
  if (syncSecret && (reqSecretHeader === syncSecret || bearerSecret === syncSecret)) {
    headers['X-Job-Sync-Secret'] = syncSecret;
  } else {
    const resolved = await resolveServerLearner(request);
    if (!resolved.authenticated) {
      return NextResponse.json({ error: 'Unauthorized: scheduler secret or admin session required.' }, { status: 401 });
    }
    if (resolved.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: administrator authorization required.' }, { status: 403 });
    }
    Object.assign(headers, buildFastApiAuthHeaders(resolved));
  }

  const res = await forwardToFastApiV1('/internal/jobs/sync', { method: 'POST', headers }, 20000);
  if (!res) {
    return NextResponse.json({ ok: false, error: 'Synchronization backend is offline.' }, { status: 503 });
  }
  return NextResponse.json(await res.json(), { status: res.status });
}

export async function POST(request: NextRequest) {
  return handleProtectedSync(request);
}

export async function GET(request: NextRequest) {
  return handleProtectedSync(request);
}
