import { NextRequest, NextResponse } from 'next/server';
import { forwardToFastApi } from '@/lib/r2/api-proxy';
import { R2_CORE_CAREER_ROLES } from '@/lib/r2/r2-engine';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q') || '';
  const apiRes = await forwardToFastApi(`/career-roles${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  if (apiRes && apiRes.ok) {
    const data = await apiRes.json();
    const roles = Array.isArray(data?.roles)
      ? data.roles.map((r: any) => ({
          ...r,
          slug: r.slug || r.role_slug,
          title: r.title || r.role_title,
        }))
      : [];
    return NextResponse.json({ count: roles.length, roles, source: 'fastapi' });
  }

  const roles = R2_CORE_CAREER_ROLES.filter(
    (r) =>
      !q ||
      r.role_title.toLowerCase().includes(q.toLowerCase()) ||
      r.description.toLowerCase().includes(q.toLowerCase())
  ).map((r) => ({
    ...r,
    slug: r.role_slug,
    title: r.role_title,
  }));

  return NextResponse.json({ count: roles.length, roles, source: 'nextjs-fallback' });
}
