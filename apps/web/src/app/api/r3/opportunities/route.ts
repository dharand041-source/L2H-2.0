import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const qs = request.nextUrl.searchParams.toString();
  const path = `/r3/opportunities${qs ? `?${qs}` : ''}`;
  const res = await forwardToFastApiV1(path, {}, 15000);
  if (!res) {
    return NextResponse.json({
      opportunities: [],
      total: 0,
      feed_state: 'FEED_UNAVAILABLE',
      sync_status: { has_synced: false, status: 'FAILED', last_synced_at: null },
      error: 'Live job feed backend is temporarily unavailable.',
    });
  }
  return NextResponse.json(await res.json(), { status: res.status });
}
