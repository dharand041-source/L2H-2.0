# Authentication Audit — Learn2Hire 2.0

## 1. Mechanisms Audited
- **Supabase SSR Auth (`@supabase/ssr` `^0.12.7`):** Browser client (`lib/supabase/client.ts`), Server client (`lib/supabase/server.ts`), Middleware (`lib/supabase/middleware.ts`), and PKCE Callback (`app/auth/callback/route.ts`).
- **Auth Routes:** `/auth/login`, `/auth/signup`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/callback`.
- **Protected Routes:** `/app/*` and `/onboarding` enforced both in Next.js Middleware (`updateSession`) and `PortalLayout` (`apps/web/src/app/app/layout.tsx`).

## 2. Security Controls Verified
- `isSupabaseConfigured()` (`apps/web/src/lib/supabase/config.ts`) rejects empty or placeholder URLs/keys before auth calls.
- Open-redirect prevention via `isSafeInternalPath()` in both `GoogleOAuthButton` and `/auth/callback/route.ts` (blocks `//`, `\`, `://`).
- Zero private secrets (`SUPABASE_SERVICE_ROLE_KEY`, OAuth client secret, AI keys) in client bundles or `NEXT_PUBLIC_*` variables.
- Admin dashboard (`/app/admin`) verifies `profiles.role === 'admin'` via Supabase and enforces database RLS (`008`).
