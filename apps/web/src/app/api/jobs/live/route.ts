import { NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';

export const dynamic = 'force-dynamic';

export async function GET() {
  const res = await forwardToFastApiV1('/r3/opportunities?bootstrap_if_empty=true&limit=60', {}, 15000);
  if (!res || !res.ok) {
    return NextResponse.json({ items: [], source: 'offline', feed_state: 'FEED_UNAVAILABLE' });
  }

  try {
    const payload = await res.json();
    const raw = Array.isArray(payload?.opportunities) ? payload.opportunities : [];

    const items = raw.map((r: any) => {
      const companyName = String(r.company_name || 'Employer');
      const title = String(r.job_title || 'Role');
      const skills: string[] = Array.isArray(r.required_skills) ? r.required_skills : [];
      const src = String(r.source || 'REMOTIVE').toUpperCase();
      return {
        id: String(r.job_id || r.source_job_id),
        externalId: String(r.source_job_id || r.job_id),
        source: src,
        sourceName: String(r.source_name || src),
        sourceUrl: String(r.original_application_url || ''),
        applyUrl: String(r.original_application_url || ''),
        companyName,
        companyLogoText: companyName.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase() || 'JOB',
        title,
        roleSlug: String(r.role_slug || 'software-engineer'),
        description: String(r.description || '').slice(0, 400),
        location: String(r.location || 'Unspecified'),
        isRemote: String(r.work_mode || '').toLowerCase() === 'remote',
        workMode: String(r.work_mode || 'Not specified'),
        employmentType: String(r.employment_type || 'FULL_TIME'),
        experienceLevelRequired: r.experience_requirements || null,
        educationRequirements: r.education_requirements || null,
        salary: r.salary_information || null,
        requiredSkills: skills,
        preferredSkills: Array.isArray(r.preferred_skills) ? r.preferred_skills : [],
        postedAt: r.posted_at ? String(r.posted_at).slice(0, 10) : null,
        lastVerifiedAt: r.last_verified_at || null,
        availabilityStatus: String(r.availability_status || 'ACTIVE'),
        verificationTier: 'Live Authorized Feed',
        isFresherEligible: Boolean(
          String(r.employment_type || '') === 'INTERNSHIP' ||
          /fresher|entry|0-|new grad|junior/i.test(String(r.experience_requirements || ''))
        ),
        minExperienceYears: 0,
      };
    });

    return NextResponse.json({
      items,
      source: 'live-r3-feed',
      feed_state: payload?.feed_state || (items.length > 0 ? 'LIVE_AVAILABLE' : 'NO_LISTINGS'),
      sync_status: payload?.sync_status || null,
    });
  } catch {
    return NextResponse.json({ items: [], source: 'parse-error', feed_state: 'FEED_UNAVAILABLE' });
  }
}
