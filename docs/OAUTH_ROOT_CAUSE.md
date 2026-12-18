# OAuth Root Cause Analysis

## Observed Failure
Clicking **Continue with Google** on `/auth/login` navigated to:
`https://l2h-prod.supabase.co/auth/v1/authorize?provider=google&redirect_to=...`
producing Chrome error `DNS_PROBE_FINISHED_NXDOMAIN`.

## Contributing Root Causes Identified
1. **Missing `apps/web/.env.local`:** Next.js runs in workspace `apps/web` and had no `.env.local` configured with `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
2. **Dead Fallback URL in `client.ts`:** `apps/web/src/lib/supabase/client.ts` fell back to `'https://l2h-prod.supabase.co'`, a nonexistent domain, and `login`/`signup` did not guard on `isSupabaseConfigured()`.
3. **Query-String `redirectTo` Risk:** `signInWithOAuth` appended `?mode=...&next=...` directly onto `redirectTo`, which can fail Supabase's exact Redirect URL allowlist check if wildcards are omitted.
4. **Route Handler Redirect Cookie Loss Risk:** `/auth/callback/route.ts` relied on `cookies()` mutation from `server.ts` while returning a separate `NextResponse.redirect(...)` instance.
5. **Localhost Origin Override Risk:** `getOrigin()` checked `NEXT_PUBLIC_APP_URL` before `host`, which could bounce local callbacks to production if `NEXT_PUBLIC_APP_URL` pointed to Vercel.
