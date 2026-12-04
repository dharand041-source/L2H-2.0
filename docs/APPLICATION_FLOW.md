# Application Flow — End-to-End User Journeys

This guide traces how data moves through Learn2Hire 2.0 from the first click to saved progress.

## 1. Sign-Up & Google OAuth Flow

```text
User clicks "Continue with Google" (/auth/login or /auth/signup)
  -> GoogleOAuthButton writes short-lived cookies (mode + safe next path)
  -> Redirects to Supabase Authorize -> Google Sign-In Screen
  -> Google redirects back to Supabase -> App /auth/callback?code=...
  -> /auth/callback exchanges code for session via @supabase/ssr
  -> Copies session cookies onto NextResponse.redirect(...)
  -> Ensures row exists in public.profiles
  -> Lands on /onboarding (new users) or /app/dashboard (returning users)
```

## 2. Career Exploration -> Skill Gap Calculation

1. The user explores career tracks on `/app/career`, `/app/career/atlas`, `/app/career/recommended`, or `/app/career/compare`.
2. Selecting a target role calls `setTargetRole(...)` in `state-store.ts`.
3. If the role slug exists in `career_roles` inside Supabase, the store updates `profiles.target_role_id` and populates the required skills checklist (`L0`–`L5`).
4. Subsequent assessments and practice updates recalculate skill gaps and the overall readiness score.

## 3. Assessment & Practice Execution Flow

- **Assessments (`/app/assessments/*`)**: Users choose technical, aptitude, logical, role-aligned, or company-pattern tests. Completed scores are recorded into history and update skill telemetry.
- **JavaScript Practice (`/app/practice/coding`)**: Submitted code goes through `inspectCodeSafety()` and runs inside an isolated Web Worker (`executeInBrowserWorker`), returning actual pass/fail test assertions.
- **SQL Practice (`/app/practice/sql`)**: `SELECT` queries run inside `executeSqlQuery()`, returning live tabular rows or exact syntax error messages.

## 4. AI Career Coach Flow (`/app/coach`)

1. The client loads `/api/coach/chat` (`GET`) to see whether a server AI key is configured.
2. When the user sends a prompt, `POST /api/coach/chat` validates the payload with Zod and forwards only non-PII career context (target role, readiness %, weak/strong skills) to the active provider (`GEMINI`, `OPENAI`, or `GROQ`).
3. If no server AI key is set, the endpoint returns `configured: false, aiPowered: false` with setup guidance rather than pretending a canned template came from an AI model.

## 5. Improvement Loop

When an application ends in rejection or feedback is logged in `/app/opportunities` or `/app/improve`, weak competencies are highlighted so the user can jump straight to targeted practice and re-assessment.
