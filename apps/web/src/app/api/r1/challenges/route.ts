import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';
import {
  getFallbackR1ChallengeDetail,
  getFallbackR1Portfolio,
  getFallbackR1RoleChallenges,
  getFallbackR1Roles,
  R1_CHALLENGE_BY_ID,
  validateCodeSafetyOnly,
} from '@/lib/practice/r1-fallback-engine';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const resolved = await resolveServerLearner(request);
  if (!resolved.authenticated) {
    return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
  }
  const userId = resolved.learnerKey;
  const roleSlug = request.nextUrl.searchParams.get('role_slug');
  const challengeId = request.nextUrl.searchParams.get('challenge_id');
  const portfolio = request.nextUrl.searchParams.get('portfolio');

  let path = `/r1/roles?user_id=${encodeURIComponent(userId)}`;
  if (portfolio === '1') {
    path = `/r1/portfolio?user_id=${encodeURIComponent(userId)}`;
  } else if (challengeId) {
    path = `/r1/challenges/${encodeURIComponent(challengeId)}?user_id=${encodeURIComponent(userId)}`;
  } else if (roleSlug) {
    path = `/r1/roles/${encodeURIComponent(roleSlug)}/challenges?user_id=${encodeURIComponent(userId)}`;
  }

  const res = await forwardToFastApiV1(
    path,
    {
      headers: buildFastApiAuthHeaders(resolved),
    },
    12000
  );
  if (res && res.status < 500) {
    const payload = await res.json().catch(() => ({}));
    return NextResponse.json(payload, { status: res.status });
  }

  // Next.js Serverless Fallback (used on Vercel when external FastAPI API_URL is not connected)
  if (portfolio === '1') {
    return NextResponse.json(getFallbackR1Portfolio(userId));
  }
  if (challengeId) {
    const detail = getFallbackR1ChallengeDetail(challengeId);
    if (!detail) {
      return NextResponse.json({ error: `Challenge '${challengeId}' not found.` }, { status: 404 });
    }
    return NextResponse.json(detail);
  }
  if (roleSlug) {
    return NextResponse.json(getFallbackR1RoleChallenges(roleSlug));
  }
  return NextResponse.json(getFallbackR1Roles(userId));
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const resolved = await resolveServerLearner(request, body?.user_id);
    if (!resolved.authenticated) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
    }
    const action = body?.action === 'run' ? '/r1/run' : '/r1/submit';
    const payload = { ...body, user_id: resolved.learnerKey };
    const res = await forwardToFastApiV1(
      action,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildFastApiAuthHeaders(resolved),
        },
        body: JSON.stringify(payload),
      },
      12000
    );
    if (res && res.status < 500) {
      const data = await res.json();
      return NextResponse.json(data, { status: res.status });
    }

    // Offline / Vercel serverless fallback: validate safety without running untrusted code in Node.js;
    // delegate safe isolated execution of public/custom tests to browser Web Worker.
    const code = String(body?.code || '');
    const challengeId = String(body?.challenge_id || '');
    const ch = R1_CHALLENGE_BY_ID[challengeId];
    if (!ch) {
      return NextResponse.json({ error: `Challenge '${challengeId}' not found.` }, { status: 404 });
    }

    const safety = validateCodeSafetyOnly(code);
    if (!safety.isSafe) {
      return NextResponse.json({
        status: 'RUNTIME_ERROR',
        error_category: 'SECURITY_VIOLATION',
        error: safety.reason,
        passed: false,
        passed_count: 0,
        total_count: ch.public_tests.length,
        public_results: [],
      });
    }

    return NextResponse.json({
      sandbox_fallback: true,
      mode: body?.custom_stdin !== undefined ? 'CUSTOM_INPUT' : 'PUBLIC_SAMPLE_RUN',
      action: body?.action === 'run' ? 'run' : 'submit',
      challenge_id: challengeId,
      language: String(body?.language || 'python'),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid code execution payload.' },
      { status: 400 }
    );
  }
}
