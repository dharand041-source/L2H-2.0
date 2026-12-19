/**
 * OAuth PKCE callback Route Handler (`/auth/callback`).
 *
 * Google -> Supabase redirects the user back here with `?code=...` (or `?error=...`).
 * Responsibilities:
 * 1. Read the one-time authorization `code` and exchange it for a Supabase session.
 * 2. Copy all session cookies produced by `@supabase/ssr` directly onto the outgoing
 *    `NextResponse.redirect(...)` object (critical so the browser keeps the session!).
 * 3. Create the user's `profiles` row if it does not exist yet without overwriting existing edits.
 * 4. Redirect safely back to localhost during local dev or the live host in production.
 */
import { NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSupabaseEnv, isValidSupabaseConfig, SUPABASE_CONFIG_ERROR } from '@/lib/supabase/config';
import { isSupportedLocale, LOCALE_COOKIE_NAME, prefixPathnameWithLocale } from '@/i18n/locale-utils';
import type { AppLocale } from '@/i18n/routing';

function getOrigin(request: Request): string {
  const host = request.headers.get('host');
  const forwardedHost = request.headers.get('x-forwarded-host');
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https';

  // 1. Respect reverse-proxy forwarded host in production (Vercel, etc.) when non-local
  if (forwardedHost && !forwardedHost.includes('localhost') && !forwardedHost.includes('127.0.0.1')) {
    const firstHost = forwardedHost.split(',')[0].trim();
    return `${forwardedProto}://${firstHost}`;
  }

  // 2. Keep localhost development redirects on localhost even if NEXT_PUBLIC_APP_URL is production
  if (host && (host.includes('localhost') || host.includes('127.0.0.1'))) {
    return `http://${host}`;
  }

  // 3. Explicit public app URL if configured
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, '');
  }

  // 4. Fall back to host header or request.url origin
  if (host) {
    return `${forwardedProto}://${host}`;
  }

  return new URL(request.url).origin;
}

function isSafeInternalPath(path?: string | null): path is string {
  return Boolean(
    path &&
      path.startsWith('/') &&
      !path.startsWith('//') &&
      !path.includes('\\') &&
      !path.includes('://')
  );
}

function createRedirectUrl(origin: string, path: string, params?: Record<string, string | null | undefined>): URL {
  const safePath = isSafeInternalPath(path) ? path : '/app/dashboard';
  const redirectUrl = new URL(safePath, origin);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        redirectUrl.searchParams.set(key, value);
      }
    });
  }
  return redirectUrl;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const cookieStore = cookies();
  const code = requestUrl.searchParams.get('code');
  const mode =
    requestUrl.searchParams.get('mode') ||
    cookieStore.get('l2h_oauth_mode')?.value ||
    null;
  const rawNext =
    requestUrl.searchParams.get('next') ||
    cookieStore.get('l2h_oauth_next')?.value ||
    null;
  const next = isSafeInternalPath(rawNext) ? rawNext : null;
  const error = requestUrl.searchParams.get('error');
  const errorDescription = requestUrl.searchParams.get('error_description');
  const origin = getOrigin(request);
  const rawLocaleCookie = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  const preferredLocale: AppLocale = isSupportedLocale(rawLocaleCookie) ? rawLocaleCookie : 'en';
  const target = prefixPathnameWithLocale(mode === 'signup' ? '/auth/signup' : '/auth/login', preferredLocale);

  // Collect all auth session cookies written by Supabase SSR so every one is
  // explicitly attached to the final NextResponse.redirect(...) response.
  const pendingCookies: Array<{ name: string; value: string; options: CookieOptions }> = [];

  const redirectWithCookies = (url: URL) => {
    const response = NextResponse.redirect(url);
    pendingCookies.forEach(({ name, value, options }) => {
      response.cookies.set(name, value, options);
    });
    // Clear short-lived OAuth helper cookies
    response.cookies.set('l2h_oauth_mode', '', { path: '/', maxAge: 0 });
    response.cookies.set('l2h_oauth_next', '', { path: '/', maxAge: 0 });
    return response;
  };

  if (error) {
    console.error('OAuth provider error:', error, errorDescription);
    return redirectWithCookies(
      createRedirectUrl(origin, target, { error: errorDescription || error })
    );
  }

  if (code) {
    if (!isValidSupabaseConfig()) {
      return redirectWithCookies(
        createRedirectUrl(origin, target, { error: SUPABASE_CONFIG_ERROR })
      );
    }

    try {
      const { url: supabaseUrl, key: supabaseKey } = getSupabaseEnv();
      const supabase = createServerClient(supabaseUrl, supabaseKey, {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              pendingCookies.push({ name, value, options });
              try {
                cookieStore.set(name, value, options);
              } catch {
                // Cookie mutation on NextResponse handles Route Handler redirects
              }
            });
          },
        },
      });

      const { data: exchangeData, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

      if (exchangeError) {
        console.error('Failed to exchange OAuth code for session:', exchangeError.message);
        return redirectWithCookies(
          createRedirectUrl(origin, target, { error: exchangeError.message })
        );
      }

      const user = exchangeData?.user;
      if (user) {
        try {
          const { data: existingProfile, error: profileSelectError } = await supabase
            .from('profiles')
            .select('id, target_role_id, onboarding_completed, full_name, created_at')
            .eq('id', user.id)
            .maybeSingle();

          if (profileSelectError) {
            console.warn('Profile select warning:', profileSelectError.message);
          }

          // Idempotent first-login profile creation (never grants admin role)
          if (!existingProfile) {
            const fullName =
              user.user_metadata?.full_name ||
              user.user_metadata?.name ||
              user.email?.split('@')[0] ||
              'Candidate';

            const avatarUrl =
              user.user_metadata?.avatar_url ||
              user.user_metadata?.picture ||
              null;

            const { error: insertError } = await supabase.from('profiles').upsert(
              {
                id: user.id,
                full_name: fullName,
                avatar_url: avatarUrl,
                career_track: 'TECHNICAL',
                readiness_score: 0,
                is_public_profile: false,
                preferred_work_modes: ['REMOTE', 'HYBRID'],
              },
              { onConflict: 'id' }
            );

            if (insertError) {
              console.warn('Profile initialization upsert notice:', insertError.message);
            }
          }

          if (next) {
            return redirectWithCookies(
              createRedirectUrl(origin, prefixPathnameWithLocale(next, preferredLocale))
            );
          }

          const hasCompletedOnboarding = Boolean(
            existingProfile?.onboarding_completed || existingProfile?.target_role_id
          );
          const pendingRole = cookieStore.get('l2h_pending_role')?.value || null;
          const shouldOnboard = !existingProfile || !hasCompletedOnboarding || mode === 'signup';
          const defaultDest = prefixPathnameWithLocale(
            shouldOnboard ? '/onboarding' : '/app/dashboard',
            preferredLocale
          );
          return redirectWithCookies(
            createRedirectUrl(
              origin,
              defaultDest,
              shouldOnboard && pendingRole ? { role: pendingRole } : undefined
            )
          );
        } catch (profileErr) {
          console.error('Profile verification or creation error:', profileErr);
          return redirectWithCookies(createRedirectUrl(origin, prefixPathnameWithLocale('/', preferredLocale)));
        }
      }
    } catch (callbackErr: unknown) {
      const msg = callbackErr instanceof Error ? callbackErr.message : 'OAuth session exchange failed.';
      console.error('OAuth callback error:', msg);
      return redirectWithCookies(createRedirectUrl(origin, target, { error: msg }));
    }
  }

  return redirectWithCookies(
    createRedirectUrl(origin, target, {
      error: 'Authentication authorization code was not received.',
    })
  );
}
