# OAuth Verification & Test Report

| Test Case | Status | Observed Evidence |
|---|---|---|
| Supabase `/auth/v1/settings` reachable with publishable key | **PASS** | Returned `google_enabled=True`, `email_enabled=True` |
| Localhost OAuth authorize redirect (`redirect_to=http://localhost:3000/auth/callback`) | **PASS** | Returned HTTP `302` to `accounts.google.com/o/oauth2/v2/auth` with `redirect_uri=https://vhkpvfjtjrtfofytzrtr.supabase.co/auth/v1/callback` |
| Production OAuth authorize redirect (`redirect_to=https://l2-h-2-0.vercel.app/auth/callback`) | **PASS** | Returned HTTP `302` to `accounts.google.com/o/oauth2/v2/auth` |
| Missing `code` callback handling (`/auth/callback`) | **PASS** (code-verified) | Redirects to `/auth/login?error=...` with helper cookies cleared |
| Open-redirect prevention (`next` validation) | **PASS** (code-verified) | `isSafeInternalPath()` blocks `//`, `\`, and `://` in `GoogleOAuthButton` & `callback/route.ts` |
| Protected route guard while logged out (`/app/*`) | **PASS** (code-verified) | `middleware.ts` & `PortalLayout` redirect unauthenticated users to `/auth/login?next=...` |
| Live interactive Google consent & post-login dashboard refresh | **NOT TESTED** (by automated browser) | Automated Chrome DevTools could not attach (`DevToolsActivePort` disabled); user completed Google Cloud setup and can verify interactively at `http://localhost:3000/auth/login` |
