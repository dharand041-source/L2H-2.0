# OAuth Dashboard Configuration — Supabase & Google Cloud

## 1. Supabase Project (`https://vhkpvfjtjrtfofytzrtr.supabase.co`)
- **Callback URL for Google Cloud Console:** `https://vhkpvfjtjrtfofytzrtr.supabase.co/auth/v1/callback`
- **Supabase → Authentication → Sign In / Providers → Google:**
  - Enabled: `true` (verified via `/auth/v1/settings` returning `external.google = true`).
- **Supabase → Authentication → URL Configuration:**
  - **Site URL:** `https://l2-h-2-0.vercel.app` (production) or `http://localhost:3000` (local testing).
  - **Redirect URLs Allowlist:**
    - `http://localhost:3000/auth/callback`
    - `https://l2-h-2-0.vercel.app/auth/callback`
    - `http://localhost:3000/auth/reset-password`
    - `https://l2-h-2-0.vercel.app/auth/reset-password`

## 2. Google Cloud Console (`L2H 2.0 Web` OAuth Client)
- **Authorized JavaScript origins:**
  - `http://localhost:3000`
  - `https://l2-h-2-0.vercel.app`
- **Authorized redirect URIs:**
  - `https://vhkpvfjtjrtfofytzrtr.supabase.co/auth/v1/callback`
- **OAuth Consent Screen:** Ensure Publishing status is Published (or test user emails are added while in Testing).

## 3. Vercel Environment Variables
- `NEXT_PUBLIC_SUPABASE_URL=https://vhkpvfjtjrtfofytzrtr.supabase.co`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_vDhkZmAuNB-Pcmth9NwdTA_eAXifdpu`
- `NEXT_PUBLIC_APP_URL=https://l2-h-2-0.vercel.app`
