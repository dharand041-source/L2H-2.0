import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseEnv, isValidSupabaseConfig } from './config';

/**
 * Builds a safe redirect URL on the current site, preventing open redirects
 * and keeping localhost development on http://localhost instead of production.
 */
function getSafeRedirectUrl(request: NextRequest, targetPath: string, searchParams?: Record<string, string>): URL {
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';

  let url: URL;
  if (forwardedHost && !forwardedHost.includes('localhost')) {
    const host = forwardedHost.split(',')[0].trim();
    url = new URL(targetPath, `${forwardedProto}://${host}`);
  } else if (process.env.NEXT_PUBLIC_APP_URL && !process.env.NEXT_PUBLIC_APP_URL.includes('localhost')) {
    url = new URL(targetPath, process.env.NEXT_PUBLIC_APP_URL);
  } else {
    url = request.nextUrl.clone();
    url.pathname = targetPath;
  }

  if (searchParams) {
    Object.entries(searchParams).forEach(([k, v]) => {
      url.searchParams.set(k, v);
    });
  }
  return url;
}

/**
 * Refreshes the Supabase auth session on incoming requests and protects
 * private routes (/app/* and /onboarding) by redirecting signed-out users to /auth/login.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const pathname = request.nextUrl.pathname;

  // Forward root OAuth PKCE callbacks (if Supabase fell back to Site URL) to /auth/callback
  if (pathname === '/' && (request.nextUrl.searchParams.has('code') || request.nextUrl.searchParams.has('error'))) {
    const callbackUrl = request.nextUrl.clone();
    callbackUrl.pathname = '/auth/callback';
    return NextResponse.redirect(callbackUrl);
  }
  
  const allCookies = request.cookies.getAll();
  const hasAuthCookie = allCookies.some(
    (c) => c.name.startsWith('sb-') && c.name.includes('-auth-token')
  );

  // Protected application routes
  const isProtectedPath = pathname.startsWith('/app') || pathname.startsWith('/onboarding');
  const isAuthPath = pathname === '/auth/login' || pathname === '/auth/signup';

  // Fast-path: internal Next.js RSC requests for non-protected paths
  const isRSC =
    request.headers.get('rsc') === '1' ||
    request.nextUrl.searchParams.has('_rsc') ||
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('next-router-state-tree') !== null;

  if (isRSC && !isProtectedPath && !isAuthPath) {
    return supabaseResponse;
  }

  // If no auth cookie exists on a protected path, redirect immediately to login
  const fullRequestedPath = request.nextUrl.search ? `${pathname}${request.nextUrl.search}` : pathname;
  if (!hasAuthCookie) {
    if (isProtectedPath) {
      return NextResponse.redirect(getSafeRedirectUrl(request, '/auth/login', { next: fullRequestedPath }));
    }
    return supabaseResponse;
  }

  // If Supabase is not configured, avoid calling an invalid/placeholder endpoint
  if (!isValidSupabaseConfig()) {
    if (isProtectedPath) {
      return NextResponse.redirect(getSafeRedirectUrl(request, '/auth/login', { next: fullRequestedPath }));
    }
    return supabaseResponse;
  }

  // Active auth cookie exists: verify session with Supabase
  const { url: supabaseUrl, key: supabaseKey } = getSupabaseEnv();

  try {
    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    });

interface MwCacheEntry {
  userId: string;
  role: string;
  expiresAt: number;
}

const globalForMwCache = globalThis as typeof globalThis & {
  __l2hMwAuthCache?: Map<string, MwCacheEntry>;
};
const MW_AUTH_CACHE =
  globalForMwCache.__l2hMwAuthCache ??
  (globalForMwCache.__l2hMwAuthCache = new Map<string, MwCacheEntry>());
const MW_CACHE_TTL_MS = 30_000;

    // Fast-path for verified Supabase sessions within 30s cache window (prevents slow remote
    // getUser() network hops on every link click while preserving expiry & role security).
    const isRoleRestrictedPath = pathname.startsWith('/app/admin') || pathname.startsWith('/app/employer');
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const accessToken = session?.access_token;
    const jwtExpiresAt = session?.expires_at ? session.expires_at * 1000 : Infinity;

    if (accessToken && jwtExpiresAt - Date.now() > 60_000) {
      if (isRSC && !isRoleRestrictedPath && session?.user) {
        if (isAuthPath) {
          return NextResponse.redirect(getSafeRedirectUrl(request, '/app/dashboard'));
        }
        return supabaseResponse;
      }

      const cached = MW_AUTH_CACHE.get(accessToken);
      if (cached && cached.expiresAt > Date.now()) {
        if (isRoleRestrictedPath) {
          if (pathname.startsWith('/app/admin') && cached.role !== 'admin') {
            return NextResponse.redirect(getSafeRedirectUrl(request, '/app/dashboard'));
          }
          if (
            pathname.startsWith('/app/employer') &&
            cached.role !== 'employer' &&
            cached.role !== 'recruiter' &&
            cached.role !== 'admin'
          ) {
            return NextResponse.redirect(getSafeRedirectUrl(request, '/app/dashboard'));
          }
        }
        if (isAuthPath) {
          return NextResponse.redirect(getSafeRedirectUrl(request, '/app/dashboard'));
        }
        return supabaseResponse;
      }
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user && isProtectedPath) {
      if (accessToken) MW_AUTH_CACHE.delete(accessToken);
      return NextResponse.redirect(getSafeRedirectUrl(request, '/auth/login', { next: fullRequestedPath }));
    }

    let userRole = 'student';
    if (user && (isRoleRestrictedPath || accessToken)) {
      const { data: profileRow } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();
      userRole = String(profileRow?.role || 'student').toLowerCase();

      if (accessToken) {
        if (MW_AUTH_CACHE.size > 300) MW_AUTH_CACHE.clear();
        MW_AUTH_CACHE.set(accessToken, {
          userId: user.id,
          role: userRole,
          expiresAt: Math.min(Date.now() + MW_CACHE_TTL_MS, jwtExpiresAt - 5_000),
        });
      }
    }

    if (user && isRoleRestrictedPath) {
      if (pathname.startsWith('/app/admin') && userRole !== 'admin') {
        return NextResponse.redirect(getSafeRedirectUrl(request, '/app/dashboard'));
      }
      if (
        pathname.startsWith('/app/employer') &&
        userRole !== 'employer' &&
        userRole !== 'recruiter' &&
        userRole !== 'admin'
      ) {
        return NextResponse.redirect(getSafeRedirectUrl(request, '/app/dashboard'));
      }
    }

    if (user && isAuthPath) {
      return NextResponse.redirect(getSafeRedirectUrl(request, '/app/dashboard'));
    }
  } catch (err) {
    console.error('Supabase middleware auth error:', err);
    if (isProtectedPath) {
      return NextResponse.redirect(getSafeRedirectUrl(request, '/auth/login', { next: fullRequestedPath }));
    }
  }

  return supabaseResponse;
}
