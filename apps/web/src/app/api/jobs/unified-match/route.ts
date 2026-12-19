import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';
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

    let customJobs: any[] = [];
    if (Array.isArray(body?.custom_jobs) && body.custom_jobs.length > 0) {
      customJobs = body.custom_jobs;
    } else {
      const seen = new Set<string>();
      const pushUnique = (item: any) => {
        const key = `${String(item.company_name || '').toLowerCase()}::${String(item.job_title || '').toLowerCase()}`;
        if (seen.has(key)) return;
        seen.add(key);
        customJobs.push(item);
      };

      OPPORTUNITIES_CATALOG.forEach((j) =>
        pushUnique({
          job_id: j.id,
          company_name: j.companyName,
          job_title: j.title,
          role_slug: j.roleSlug,
          location: j.location,
          work_mode: j.workMode || (j.isRemote ? 'Remote' : 'Onsite'),
          experience_level: j.experienceLevelRequired,
          fresher_eligible: j.isFresherEligible ?? true,
          description: j.description,
          original_application_url: j.applyUrl || j.sourceUrl,
          source_name: j.source,
          last_verified_at: j.lastVerifiedAt,
          required_skills: j.requiredSkills,
        })
      );

      VERIFIED_OPPORTUNITIES.filter((v) => v.isActive && v.verificationStatus !== 'HISTORICAL').forEach((v) =>
        pushUnique({
          job_id: v.id,
          company_name: v.companyName,
          job_title: v.title,
          role_slug: v.roleSlug,
          location: v.location,
          work_mode: v.isRemote ? 'Remote' : 'Onsite',
          experience_level: v.experienceLevelRequired,
          fresher_eligible: v.isFresherEligible,
          description: v.description,
          original_application_url: v.applyUrl || v.sourceUrl,
          source_name: v.source,
          last_verified_at: v.lastVerifiedAt,
          required_skills: v.requiredSkills,
        })
      );
    }

    const res = await forwardToFastApiV1(
      '/jobs/unified-match',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...buildFastApiAuthHeaders(resolved),
        },
        body: JSON.stringify({ ...body, user_id: resolved.learnerKey, custom_jobs: customJobs }),
      },
      4000
    );
    if (res && res.ok) return NextResponse.json(await res.json());
    return NextResponse.json({ user_id: resolved.learnerKey, matches: [] });
  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Matching error' }, { status: 400 });
  }
}
