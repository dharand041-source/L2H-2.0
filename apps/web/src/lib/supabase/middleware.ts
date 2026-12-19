import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseEnv, isValidSupabaseConfig } from './config';
import {
  extractLocaleFromPathname,
  isSupportedLocale,
  LOCALE_COOKIE_NAME,
  prefixPathnameWithLocale,
} from '@/i18n/locale-utils';
import type { AppLocale } from '@/i18n/routing';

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

function resolveRequestLocale(request: NextRequest, baseResponse?: NextResponse): AppLocale {
  const fromPath = extractLocaleFromPathname(request.nextUrl.pathname).locale;
  if (fromPath) return fromPath;

  const fromHeader = baseResponse?.headers.get('x-next-intl-locale');
  if (isSupportedLocale(fromHeader)) return fromHeader;

  const fromCookie = request.cookies.get(LOCALE_COOKIE_NAME)?.value;
  if (isSupportedLocale(fromCookie)) return fromCookie;

  return 'en';
}

function redirectPreservingIntl(
  request: NextRequest,
  baseResponse: NextResponse | undefined,
  targetPath: string,
  searchParams?: Record<string, string>
): NextResponse {
  const redirectRes = NextResponse.redirect(getSafeRedirectUrl(request, targetPath, searchParams));
  if (baseResponse) {
    baseResponse.cookies.getAll().forEach((c) => {
      redirectRes.cookies.set(c);
    });
  }
  return redirectRes;
}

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

/**
 * Refreshes the Supabase auth session on incoming requests and protects
 * private routes (/[locale]/app/*, /[locale]/onboarding, and /[locale]/dashboard)
 * while integrating cleanly with next-intl locale routing.
 */
export async function updateSession(request: NextRequest, baseResponse?: NextResponse) {
  let supabaseResponse = baseResponse ?? NextResponse.next({ request });

  const pathname = request.nextUrl.pathname;

  // Forward root OAuth PKCE callbacks (if Supabase fell back to Site URL) to /auth/callback
  if (pathname === '/' && (request.nextUrl.searchParams.has('code') || request.nextUrl.searchParams.has('error'))) {
    const callbackUrl = request.nextUrl.clone();
    callbackUrl.pathname = '/auth/callback';
    return NextResponse.redirect(callbackUrl);
  }

  const activeLocale = resolveRequestLocale(request, baseResponse);
  const { pathnameWithoutLocale } = extractLocaleFromPathname(pathname);

  const allCookies = request.cookies.getAll();
  const hasAuthCookie = allCookies.some(
    (c) => c.name.startsWith('sb-') && c.name.includes('-auth-token')
  );

  // Protected application routes (locale-agnostic)
  const isDashboardAlias = pathnameWithoutLocale === '/dashboard';
  const isProtectedPath =
    pathnameWithoutLocale.startsWith('/app') ||
    pathnameWithoutLocale.startsWith('/onboarding') ||
    isDashboardAlias;
  const isAuthPath =
    pathnameWithoutLocale === '/auth/login' || pathnameWithoutLocale === '/auth/signup';
  const isRoleRestrictedPath =
    pathnameWithoutLocale.startsWith('/app/admin') || pathnameWithoutLocale.startsWith('/app/employer');

  const localizedLoginPath = prefixPathnameWithLocale('/auth/login', activeLocale);
  const localizedDashboardPath = prefixPathnameWithLocale('/app/dashboard', activeLocale);
  const canonicalRequestedPath = isDashboardAlias
    ? localizedDashboardPath
    : prefixPathnameWithLocale(pathnameWithoutLocale, activeLocale);
  const fullRequestedPath = request.nextUrl.search
    ? `${canonicalRequestedPath}${request.nextUrl.search}`
    : canonicalRequestedPath;

  // Fast-path: internal Next.js RSC requests for non-protected paths
  const isRSC =
    request.headers.get('rsc') === '1' ||
    request.nextUrl.searchParams.has('_rsc') ||
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('next-router-state-tree') !== null;

  if (isRSC && !isProtectedPath && !isAuthPath) {
    return supabaseResponse;
  }

  // If no auth cookie exists on a protected path, redirect immediately to localized login
  if (!hasAuthCookie) {
    if (isProtectedPath) {
      return redirectPreservingIntl(request, supabaseResponse, localizedLoginPath, {
        next: fullRequestedPath,
      });
    }
    return supabaseResponse;
  }

  // If Supabase is not configured, avoid calling an invalid/placeholder endpoint
  if (!isValidSupabaseConfig()) {
    if (isProtectedPath) {
      return redirectPreservingIntl(request, supabaseResponse, localizedLoginPath, {
        next: fullRequestedPath,
      });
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
          if (!baseResponse) {
            supabaseResponse = NextResponse.next({ request });
          }
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    });

    const {
      data: { session },
    } = await supabase.auth.getSession();

    const accessToken = session?.access_token;
    const jwtExpiresAt = session?.expires_at ? session.expires_at * 1000 : Infinity;

    if (accessToken && jwtExpiresAt - Date.now() > 60_000) {
      if (isRSC && !isRoleRestrictedPath && !isDashboardAlias && session?.user) {
        if (isAuthPath) {
          return redirectPreservingIntl(request, supabaseResponse, localizedDashboardPath);
        }
        return supabaseResponse;
      }

      const cached = MW_AUTH_CACHE.get(accessToken);
      if (cached && cached.expiresAt > Date.now()) {
        if (isRoleRestrictedPath) {
          if (pathnameWithoutLocale.startsWith('/app/admin') && cached.role !== 'admin') {
            return redirectPreservingIntl(request, supabaseResponse, localizedDashboardPath);
          }
          if (
            pathnameWithoutLocale.startsWith('/app/employer') &&
            cached.role !== 'employer' &&
            cached.role !== 'recruiter' &&
            cached.role !== 'admin'
          ) {
            return redirectPreservingIntl(request, supabaseResponse, localizedDashboardPath);
          }
        }
        if (isDashboardAlias || isAuthPath) {
          return redirectPreservingIntl(request, supabaseResponse, localizedDashboardPath);
        }
        return supabaseResponse;
      }
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user && isProtectedPath) {
      if (accessToken) MW_AUTH_CACHE.delete(accessToken);
      return redirectPreservingIntl(request, supabaseResponse, localizedLoginPath, {
        next: fullRequestedPath,
      });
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
      if (pathnameWithoutLocale.startsWith('/app/admin') && userRole !== 'admin') {
        return redirectPreservingIntl(request, supabaseResponse, localizedDashboardPath);
      }
      if (
        pathnameWithoutLocale.startsWith('/app/employer') &&
        userRole !== 'employer' &&
        userRole !== 'recruiter' &&
        userRole !== 'admin'
      ) {
        return redirectPreservingIntl(request, supabaseResponse, localizedDashboardPath);
      }
    }

    if (user && (isAuthPath || isDashboardAlias)) {
      return redirectPreservingIntl(request, supabaseResponse, localizedDashboardPath);
    }
  } catch (err) {
    console.error('Supabase middleware auth error:', err);
    if (isProtectedPath) {
      return redirectPreservingIntl(request, supabaseResponse, localizedLoginPath, {
        next: fullRequestedPath,
      });
    }
  }

  return supabaseResponse;
}
