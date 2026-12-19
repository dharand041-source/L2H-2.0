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

    // Fast-path for internal Next.js RSC navigations & link prefetches when auth cookie exists:
    // Use local session check (<1ms) unless near expiry, avoiding remote getUser() latency on every click.
    if (isRSC) {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user) {
        const expiresAt = session.expires_at ? session.expires_at * 1000 : Infinity;
        if (expiresAt - Date.now() > 60_000) {
          if (isAuthPath) {
            return NextResponse.redirect(getSafeRedirectUrl(request, '/app/dashboard'));
          }
          return supabaseResponse;
        }
      }
    }

    // Also use fast local session check for standard browser route transitions when token is well within expiry
    const {
      data: { session: activeSession },
    } = await supabase.auth.getSession();
    if (activeSession?.user) {
      const expiresAt = activeSession.expires_at ? activeSession.expires_at * 1000 : Infinity;
      if (expiresAt - Date.now() > 120_000) {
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
      return NextResponse.redirect(getSafeRedirectUrl(request, '/auth/login', { next: fullRequestedPath }));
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
