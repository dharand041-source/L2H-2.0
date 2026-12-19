import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isValidSupabaseConfig } from '@/lib/supabase/config';

export interface ResolvedServerUser {
  authenticated: boolean;
  learnerKey: string;
  userId?: string;
  email?: string;
  accessToken?: string;
  status?: number;
  error?: string;
}

/**
 * Resolves the active learner from the verified Supabase server session cookie.
 * When Supabase is configured, rejects unauthenticated API callers (401) and prevents
 * cross-user spoofing via query/body `user_id` parameters.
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
    };
  }

  try {
    const supabase = createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return {
        authenticated: false,
        learnerKey: '',
        status: 401,
        error: 'Authentication required. Please sign in to access your learner data.',
      };
    }

    const {
      data: { session },
    } = await supabase.auth.getSession();

    const learnerKey = user.email || user.id;
    return {
      authenticated: true,
      learnerKey,
      userId: user.id,
      email: user.email || undefined,
      accessToken: session?.access_token || undefined,
    };
  } catch {
    return {
      authenticated: false,
      learnerKey: '',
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
