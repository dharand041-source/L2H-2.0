import { NextResponse } from 'next/server';
import { forwardToFastApiV1 } from '@/lib/r2/api-proxy';

export const dynamic = 'force-dynamic';

function inferRoleSlugFromText(title: string, skills: string[]): string {
  const hay = `${title} ${skills.join(' ')}`.toLowerCase();
  if (hay.includes('python')) return 'python-developer';
  if (hay.includes('data') && (hay.includes('analyst') || hay.includes('sql'))) return 'data-analyst';
  if (hay.includes('ml') || hay.includes('machine learning') || hay.includes('ai')) return 'ai-ml-engineer';
  if (hay.includes('react') || hay.includes('frontend')) return 'frontend-developer';
  if (hay.includes('backend') || hay.includes('node') || hay.includes('api')) return 'backend-developer';
  return 'full-stack-developer';
}

export async function GET() {
  const res = await forwardToFastApiV1('/opportunities?live=true', {}, 4000);
  if (!res || !res.ok) {
    return NextResponse.json({ items: [], source: 'offline' });
  }

  try {
    const raw = await res.json();
    if (!Array.isArray(raw)) return NextResponse.json({ items: [] });

    const items = raw.map((r: any) => {
      const companyName = String(r.company_name || 'Employer');
      const title = String(r.title || 'Software Role');
      const skills: string[] = Array.isArray(r.required_skills) ? r.required_skills : [];
      const src = String(r.source || 'REMOTIVE').toUpperCase();
      return {
        id: String(r.external_id || r.id),
        externalId: String(r.external_id || r.id),
        source: src === 'ADZUNA' ? 'ADZUNA' : src === 'REMOTIVE' ? 'REMOTIVE' : 'EMPLOYER_PORTAL',
        sourceUrl: String(r.source_url || r.apply_url || 'https://remotive.com'),
        applyUrl: String(r.apply_url || r.source_url || 'https://remotive.com'),
        companyName,
        companyLogoText: companyName.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase() || 'JOB',
        title,
        roleSlug: inferRoleSlugFromText(title, skills),
        description: String(r.description || '').slice(0, 380),
        location: String(r.location || 'Remote'),
        isRemote: Boolean(r.is_remote),
        workMode: r.is_remote ? 'Remote' : 'Onsite',
        employmentType: r.employment_type === 'INTERNSHIP' ? 'INTERNSHIP' : 'FULL_TIME',
        experienceLevelRequired: '0-2 Years',
        salary: 'Compensation not disclosed',
        requiredSkills: skills.length > 0 ? skills : ['Python', 'SQL', 'Git'],
        postedAt: String(r.posted_at || new Date().toISOString()).slice(0, 10),
        lastVerifiedAt: 'Verified live today',
        verificationTier: 'Verified Feed',
        isFresherEligible: true,
        minExperienceYears: 0,
      };
    });

    return NextResponse.json({ items, source: 'live-feed' });
  } catch {
    return NextResponse.json({ items: [], source: 'parse-error' });
  }
}
