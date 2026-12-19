import { NextResponse, type NextRequest } from 'next/server';
import createIntlMiddleware from 'next-intl/middleware';
import { routing } from '@/i18n/routing';
import { updateSession } from '@/lib/supabase/middleware';

const handleI18nRouting = createIntlMiddleware(routing);

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Preserve root OAuth PKCE callback forwarding before locale redirects
  if (
    pathname === '/' &&
    (request.nextUrl.searchParams.has('code') || request.nextUrl.searchParams.has('error'))
  ) {
    const callbackUrl = request.nextUrl.clone();
    callbackUrl.pathname = '/auth/callback';
    return NextResponse.redirect(callbackUrl);
  }

  // Never locale-prefix API routes or OAuth callback route handler
  if (pathname.startsWith('/auth/callback') || pathname.startsWith('/api/')) {
    return NextResponse.next({ request });
  }

  // 1. Run next-intl locale routing (adds x-next-intl-locale header / NEXT_LOCALE cookie / locale redirect)
  const intlResponse = handleI18nRouting(request);

  // 2. Run Supabase session refresh, protected-route enforcement, and RBAC checks on top
  return await updateSession(request, intlResponse);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - site.webmanifest
     */
    '/((?!_next/static|_next/image|api/|favicon.ico|site\\.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
