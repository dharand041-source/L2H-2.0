import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApi } from '@/lib/r2/api-proxy';
import { matchLearnerToJobTS } from '@/lib/r2/r2-engine';
import { OPPORTUNITIES_CATALOG } from '@/lib/data/opportunities-data';
import { VERIFIED_OPPORTUNITIES } from '@/lib/opportunities/opportunity-catalog';
import { buildFastApiAuthHeaders, resolveServerLearner } from '@/lib/auth/server-user';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const resolved = await resolveServerLearner(request, body?.user_id);
    if (!resolved.authenticated) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 });
    }

    const payload = { ...body, user_id: resolved.learnerKey };
    const apiRes = await forwardToFastApi('/jobs/match', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildFastApiAuthHeaders(resolved),
      },
      body: JSON.stringify(payload),
    });
    if (apiRes && apiRes.ok) {
      return NextResponse.json(await apiRes.json());
    }

    const learnerSkills: string[] = Array.isArray(body.learner_skills) ? body.learner_skills : [];
    const customJobs: any[] = Array.isArray(body.custom_jobs) ? body.custom_jobs : [];
    const limit = Math.min(Number(body.limit || 10), 200);

    const pool =
      customJobs.length > 0
        ? customJobs
        : [...VERIFIED_OPPORTUNITIES, ...OPPORTUNITIES_CATALOG].filter((j) =>
            !body.target_role_slug ? true : j.roleSlug === body.target_role_slug
          );

    const matches = (pool.length > 0 ? pool : OPPORTUNITIES_CATALOG)
      .slice(0, limit)
      .map((j) => matchLearnerToJobTS(learnerSkills, j))
      .sort((a, b) => (b.match_score ?? -1) - (a.match_score ?? -1));

    return NextResponse.json({
      user_id: resolved.learnerKey,
      learner_skill_count: learnerSkills.length,
      total_matched_jobs: matches.length,
      matches,
      source: 'nextjs-fallback',
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Matching failed.' },
      { status: 400 }
    );
  }
}
