# Security Guide — Learn2Hire 2.0

This document explains the main security boundaries built into Learn2Hire 2.0 and the practices maintainers must preserve.

## 1. Environment Variables & Secrets Separation

- Only `NEXT_PUBLIC_*` values (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_URL`) are safe to ship to the browser.
- Private credentials (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY`, `ADZUNA_APP_KEY`, `DATABASE_URL`) must remain strictly on the server (`.env.local` on your machine, never committed to Git).
- The AI provider gateway (`apps/web/src/lib/ai/provider.ts`) strips personal identifiers and sends only career role/skill context.

## 2. Authentication & Open-Redirect Prevention

- Google OAuth uses PKCE flow handled by `@supabase/ssr`.
- All post-login destinations pass through `isSafeInternalPath()` (must start with `/`, cannot start with `//` or contain `\` or `://`) so attackers cannot redirect authenticated users to external phishing URLs.
- Session cookies written during OAuth code exchange in `/auth/callback` are copied explicitly onto `NextResponse.redirect(...)` so sessions never silently drop.

## 3. Safe Code & SQL Practice Execution

- **No Server-Side `vm` / `eval` / `child_process`:** `apps/web/src/lib/execution/sandbox-service.ts` never executes untrusted code on the Node.js server.
- **Static Guard + Browser Web Worker:** Submitted JavaScript passes `inspectCodeSafety()` and runs inside an ephemeral browser Web Worker (`browser-sandbox.ts`) with shadowed network/storage globals and a strict execution timeout.
- **Read-Only In-Memory SQL:** User queries in `/app/practice/sql` run inside `sql-evaluator.ts` against in-memory sample tables (`candidates`, `applications`), completely isolated from PostgreSQL.

## 4. Database Row-Level Security (RLS)

Migration `008_security_rls_and_new_modules.sql` ensures:
- Every personal table scopes reads and writes to `auth.uid()`.
- The `questions` table allows reads only to authenticated users on active questions.
- Audit log reads require `profiles.role = 'admin'`.
