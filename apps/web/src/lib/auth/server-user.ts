import { createHash } from 'crypto';
import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isValidSupabaseConfig } from '@/lib/supabase/config';

export type CanonicalRole = 'learner' | 'recruiter' | 'admin';

interface CachedSessionEntry {
  resolved: ResolvedServerUser;
  expiresAt: number;
}

const globalForAuthCache = globalThis as typeof globalThis & {
  __l2hVerifiedSessionCache?: Map<string, CachedSessionEntry>;
};
const VERIFIED_SESSION_CACHE =
  globalForAuthCache.__l2hVerifiedSessionCache ??
  (globalForAuthCache.__l2hVerifiedSessionCache = new Map<string, CachedSessionEntry>());
const SESSION_CACHE_TTL_MS = 60_000;

export interface ResolvedServerUser {
  authenticated: boolean;
  learnerKey: string;
  userId?: string;
  email?: string;
  role: CanonicalRole;
  accessToken?: string;
  status?: number;
  error?: string;
}

export function normalizeRole(rawRole?: string | null): CanonicalRole {
  const clean = (rawRole || '').trim().toLowerCase();
  if (clean === 'admin') return 'admin';
  if (clean === 'recruiter' || clean === 'employer') return 'recruiter';
  return 'learner';
}

/**
 * Resolves the active user from the verified Supabase server session cookie.
 * Uses immutable `user.id` UUID as the primary identity key and loads the trusted
 * role from `public.profiles` server-side. Rejects unauthenticated callers (401)
 * when Supabase is configured.
 */
export async function resolveServerLearner(
  request: NextRequest,
  fallbackUserId?: string | null
): Promise<ResolvedServerUser> {
  if (!isValidSupabaseConfig()) {
    const uid = (fallbackUserId || request.nextUrl.searchParams.get('user_id') || 'demo-learner').trim();
    return {
      authenticated: true,
      learnerKey: uid || 'demo-learner',
      role: 'learner',
    };
  }

  try {
    const supabase = createClient();
    const {
      data: { session: localSession },
    } = await supabase.auth.getSession();

    const accessToken = localSession?.access_token;
    const tokenKey = accessToken
      ? createHash('sha256').update(accessToken).digest('hex')
      : null;

    const now = Date.now();
    if (tokenKey) {
      const cached = VERIFIED_SESSION_CACHE.get(tokenKey);
      if (cached && cached.expiresAt > now) {
        return cached.resolved;
      }
    }

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      if (tokenKey) VERIFIED_SESSION_CACHE.delete(tokenKey);
      return {
        authenticated: false,
        learnerKey: '',
        role: 'learner',
        status: 401,
        error: 'Authentication required. Please sign in to access your account.',
      };
    }

    const { data: profileRow } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    const role = normalizeRole(profileRow?.role);
    const resolved: ResolvedServerUser = {
      authenticated: true,
      learnerKey: user.id,
      userId: user.id,
      email: user.email || undefined,
      role,
      accessToken: accessToken || undefined,
    };

    if (tokenKey) {
      const jwtExpMs = localSession?.expires_at ? localSession.expires_at * 1000 : now + SESSION_CACHE_TTL_MS;
      const cacheUntil = Math.min(now + SESSION_CACHE_TTL_MS, jwtExpMs - 5_000);
      if (cacheUntil > now) {
        if (VERIFIED_SESSION_CACHE.size > 200) VERIFIED_SESSION_CACHE.clear();
        VERIFIED_SESSION_CACHE.set(tokenKey, { resolved, expiresAt: cacheUntil });
      }
    }

    return resolved;
  } catch {
    return {
      authenticated: false,
      learnerKey: '',
      role: 'learner',
      status: 401,
      error: 'Unable to verify authentication session.',
    };
  }
}

export function buildFastApiAuthHeaders(resolved: ResolvedServerUser): Record<string, string> {
  const headers: Record<string, string> = {
    'X-L2H-User-Id': resolved.learnerKey,
  };
  if (resolved.accessToken) {
    headers['Authorization'] = `Bearer ${resolved.accessToken}`;
  }
  return headers;
}
