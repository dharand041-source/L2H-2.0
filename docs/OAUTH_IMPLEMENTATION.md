# OAuth Implementation Details — Learn2Hire 2.0

## Code Changes Applied
1. **`apps/web/.env.local` (gitignored):** Configured `NEXT_PUBLIC_SUPABASE_URL=https://vhkpvfjtjrtfofytzrtr.supabase.co` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
2. **`apps/web/src/lib/supabase/config.ts` & `client.ts` & `server.ts`:** Shared `getSupabaseEnv()` and `isValidSupabaseConfig()` rejecting placeholder domains (`l2h-prod.supabase.co`, `placeholder.supabase.co`).
3. **`apps/web/src/components/auth/google-oauth-button.tsx`:**
   - Checks `isSupabaseConfigured()` before calling `signInWithOAuth`.
   - Persists `mode` and validated relative `next` path in short-lived `SameSite=Lax` cookies (`l2h_oauth_mode`, `l2h_oauth_next`).
   - Initiates PKCE OAuth with clean `redirectTo: ${window.location.origin}/auth/callback`.
4. **`apps/web/src/app/auth/callback/route.ts`:**
   - Captures all `setAll` Supabase auth cookies and attaches them explicitly onto the `NextResponse.redirect(...)` response.
   - Prioritizes localhost `host` header in development and reverse-proxy `x-forwarded-host` in production.
   - Performs idempotent `public.profiles` upsert on first sign-in without granting admin role.
   - Clears helper cookies and redirects safely to validated `next`, `/onboarding`, or `/app/dashboard`.
5. **`apps/web/src/lib/supabase/middleware.ts`:** Forwards accidental root `/?code=...` / `/?error=...` callbacks to `/auth/callback`.
6. **`apps/web/src/lib/data/state-store.ts`:** Idempotently creates `profiles` row on client sync if absent and looks up `career_roles.id` before setting `target_role_id`.
