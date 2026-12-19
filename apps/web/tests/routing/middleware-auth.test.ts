// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockGetSession = vi.fn();
const mockGetUser = vi.fn();
const mockProfileMaybeSingle = vi.fn();

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn(() => ({
    auth: {
      getSession: mockGetSession,
      getUser: mockGetUser,
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: mockProfileMaybeSingle,
        })),
      })),
    })),
  })),
}));

vi.mock('@/lib/supabase/config', () => ({
  getSupabaseEnv: () => ({ url: 'https://example.supabase.co', key: 'sb_publishable_test_key' }),
  isValidSupabaseConfig: () => true,
}));

import { middleware } from '@/middleware';

describe('Multilingual Routing & Supabase Auth Middleware Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (globalThis as { __l2hMwAuthCache?: Map<string, unknown> }).__l2hMwAuthCache?.clear();
  });

  it('allows public localized routes (/en, /te, /hi) without forcing login', async () => {
    for (const loc of ['en', 'te', 'hi']) {
      const req = new NextRequest(`http://localhost:3000/${loc}`);
      const res = await middleware(req);
      expect(res.status).toBe(200);
    }
  });

  it('redirects unprefixed public routes with locale prefix and enforces protected /dashboard redirect', async () => {
    const publicReq = new NextRequest('http://localhost:3000/careers?track=technical');
    const publicRes = await middleware(publicReq);
    expect(publicRes.status).toBe(307);
    expect(publicRes.headers.get('location')).toContain('/en/careers?track=technical');

    const dashReq = new NextRequest('http://localhost:3000/dashboard?tab=overview');
    const dashRes = await middleware(dashReq);
    expect(dashRes.status).toBe(307);
    const location = decodeURIComponent(dashRes.headers.get('location') || '');
    expect(location).toContain('/en/auth/login');
    expect(location).toContain('next=/en/app/dashboard?tab=overview');
  });

  it('never locale-prefixes /api/* or /auth/callback routes', async () => {
    const apiReq = new NextRequest('http://localhost:3000/api/health');
    const apiRes = await middleware(apiReq);
    expect(apiRes.status).toBe(200);

    const cbReq = new NextRequest('http://localhost:3000/auth/callback?code=pkce123');
    const cbRes = await middleware(cbReq);
    expect(cbRes.status).toBe(200);

    const rootPkce = new NextRequest('http://localhost:3000/?code=pkce123');
    const rootPkceRes = await middleware(rootPkce);
    expect(rootPkceRes.status).toBe(307);
    expect(rootPkceRes.headers.get('location')).toContain('/auth/callback?code=pkce123');
  });

  it('blocks unauthenticated access to /[locale]/app/* and redirects to /[locale]/auth/login preserving next and query params', async () => {
    for (const loc of ['en', 'te', 'hi']) {
      const req = new NextRequest(`http://localhost:3000/${loc}/app/resume?step=ats`);
      const res = await middleware(req);
      expect(res.status).toBe(307);
      const location = decodeURIComponent(res.headers.get('location') || '');
      expect(location).toContain(`/${loc}/auth/login`);
      expect(location).toContain(`next=/${loc}/app/resume?step=ats`);
    }
  });

  it('redirects authenticated learners away from /[locale]/auth/login into /[locale]/app/dashboard and enforces admin RBAC', async () => {
    mockGetSession.mockResolvedValue({ data: { session: null } });
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'user-1', email: 'learner@example.com' } },
    });
    mockProfileMaybeSingle.mockResolvedValue({ data: { role: 'learner' } });

    const loginReq = new NextRequest('http://localhost:3000/te/auth/login', {
      headers: { cookie: 'sb-project-auth-token=valid-token' },
    });
    const loginRes = await middleware(loginReq);
    expect(loginRes.status).toBe(307);
    expect(loginRes.headers.get('location')).toContain('/te/app/dashboard');

    const adminReq = new NextRequest('http://localhost:3000/hi/app/admin', {
      headers: { cookie: 'sb-project-auth-token=valid-token' },
    });
    const adminRes = await middleware(adminReq);
    expect(adminRes.status).toBe(307);
    expect(adminRes.headers.get('location')).toContain('/hi/app/dashboard');
  });

  it('allows admin users onto /[locale]/app/admin in Telugu/Hindi', async () => {
    mockGetSession.mockResolvedValue({ data: { session: null } });
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'admin-1', email: 'admin@example.com' } },
    });
    mockProfileMaybeSingle.mockResolvedValue({ data: { role: 'admin' } });

    const adminReq = new NextRequest('http://localhost:3000/te/app/admin', {
      headers: { cookie: 'sb-project-auth-token=admin-token' },
    });
    const adminRes = await middleware(adminReq);
    expect(adminRes.status).toBe(200);
  });
});
