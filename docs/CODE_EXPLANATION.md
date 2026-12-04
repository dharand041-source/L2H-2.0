# Code Explanation Guide — How Key Modules Work

This document summarizes the key source files across Learn2Hire 2.0 in plain language so a new developer can understand how data flows through them.

## 1. Authentication & Google OAuth (`apps/web/src/lib/supabase/*`, `apps/web/src/app/auth/*`)

- **`lib/supabase/config.ts`**: Reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `ANON_KEY` fallback) and checks that they look valid before enabling sign-in requests.
- **`lib/supabase/client.ts` & `server.ts`**: Create browser and Next.js server Supabase clients using `@supabase/ssr`.
- **`components/auth/google-oauth-button.tsx`**: Saves the user's intended mode (`signin` or `signup`) and safe next page in short-lived cookies (`l2h_oauth_mode`, `l2h_oauth_next`), then redirects through Supabase OAuth with a clean `/auth/callback` URL (without query parameters so strict Supabase redirect allowlists match cleanly).
- **`app/auth/callback/route.ts`**: Exchanges the one-time OAuth `code` for a session, copies every session cookie directly onto `NextResponse.redirect(...)`, ensures a matching `profiles` row exists in PostgreSQL without overwriting custom edits, and sends the user back to their local or production origin.
- **`middleware.ts`**: Refreshes active Supabase cookies on requests and catches accidental root redirects (`/?code=...`), forwarding them to `/auth/callback`.

## 2. Candidate State & Persistence (`apps/web/src/lib/data/*`)

- **`lib/data/state-store.ts`**: Holds the signed-in user's target role, skill gap breakdown, readiness score, and current learning stage in React state + `localStorage`, while syncing key fields (`profiles`, `user_skill_states`, `assessment_sessions`, `applications`) with Supabase when authenticated.
- **`lib/data/activity-stores.ts` & `saved-careers-store.ts`**: Track practice submissions, saved careers, learning bookmarks, project submissions, and interview history using consistent local persistence and validation.

## 3. Safe Code & SQL Practice (`apps/web/src/lib/execution/*`)

- **`lib/execution/sandbox-service.ts`**: Inspects user code on the server for forbidden runtime primitives (`fs`, `child_process`, `fetch`, etc.). It never runs untrusted code in Node `vm` or `eval`; instead, it delegates to an external sandbox URL if configured or instructs the browser to use its Web Worker.
- **`lib/execution/browser-sandbox.ts`**: Runs JavaScript inside an isolated browser Web Worker with shadowed network/storage globals and terminates the worker automatically if execution exceeds the timeout.
- **`lib/execution/sql-evaluator.ts`**: Evaluates read-only `SELECT` SQL statements in memory against sample `candidates` and `applications` datasets, supporting `JOIN`, `WHERE`, `GROUP BY`, aggregates (`COUNT`, `AVG`, `SUM`, `MAX`, `MIN`), `ORDER BY`, and `LIMIT`.

## 4. AI Career Coach & Backend API (`apps/web/src/lib/ai/provider.ts`, `apps/api/app/*`)

- **`lib/ai/provider.ts` & `app/api/coach/chat/route.ts`**: Server-only AI gateway that reads `GEMINI_API_KEY`, `OPENAI_API_KEY`, or `GROQ_API_KEY` from environment variables. Sends only minimal non-personal telemetry (target role, score, strong/weak skill names) and returns an explicit unconfigured notice if no key is present.
- **`apps/api/app/main.py` & `domains/*`**: FastAPI REST backend offering structured endpoints for career roles, deterministic skill-gap analysis, assessment scoring, and public/API job feed integration (`AdzunaJobAdapter` and `RemotiveJobAdapter`).
