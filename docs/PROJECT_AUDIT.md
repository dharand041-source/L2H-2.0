# Learn2Hire 2.0 — Project Audit

> **Audit Date:** 2026-12-04  
> **Repository:** `L2H-2.0` (`apps/web`, `apps/api`, `packages/*`, `scripts/*`)  
> **Baseline Checks:** `npm run typecheck` (PASS), `npm run lint` (PASS), `npm run test` (PASS), `test:phase0` (PASS), `test:universal` (PASS), `test:practice` (PASS), `test:roadmap` (PASS), `test:master` (87/87 PASS), `python apps/api/tests/test_api_unittest.py` (3/3 PASS).

---

## 1. Executive Summary

Learn2Hire 2.0 is a TypeScript + Python monorepo implementing a Swiss-editorial styled career development platform (**LEARN → PROVE → GET HIRED**). The frontend (`apps/web`, Next.js 14.2 App Router) contains substantial client-side domain engines (career taxonomy, adaptive question bank, roadmap DAG, ATS resume parser/scorer, opportunity matching, application lifecycle state machine, and in-browser SEVA validation lab) backed primarily by `localStorage` with partial Supabase synchronization.

However, the audit identified **major structural, backend, security, and completeness gaps** that prevent the platform from functioning as a complete full-stack AI-powered system:

1. **Missing & Colliding Routes (22 of 115 `ROUTES` entries):**
   - **11 Hard 404s:** `/auth/reset-password`, `/app/projects/[id]/evaluation`, `/app/skill-proof/public`, `/app/interview/[id]/results`, and all 7 `/app/analytics/*` sub-routes (`skills`, `assessments`, `learning`, `practice`, `projects`, `interviews`, `applications`).
   - **11 Catch-All Collisions:** `/app/career/{atlas,recommended,saved,compare}` fall through to `/app/career/[slug]` (`Career Blueprint Not Found`), and `/app/assessments/{technical,aptitude,logical,role,advanced,company,history}` fall through to `/app/assessments/[id]` (where `logical`, `role`, `advanced`, `history` silently default to `BASELINE`).
2. **Missing Platform Modules:**
   - **AI Career Coach** (`/app/coach`) is absent.
   - **Student Leaderboard** (`/app/leaderboard`) is absent.
   - **Admin Dashboard** (`/app/admin`) and role-based admin access are absent.
3. **Critical Security & Safety Findings:**
   - `apps/web/src/lib/execution/sandbox-service.ts` + `/api/practice/execute` execute submitted JavaScript on the Next.js server via Node's `vm.createContext` / `vm.Script`, which is not a security boundary against arbitrary code execution.
   - `apps/web/src/app/api/curriculum/personalized/route.ts` falls back to `'https://fake-project.supabase.co'` and `'fake-anon-key'` when env vars are unset.
   - `packages/database/migrations/001_initial_canonical_schema.sql` omits RLS on `questions` (exposing `correct_answer` to PostgREST), `project_evaluations`, `improvement_plans`, and `audit_logs`, and lacks an `INSERT` policy on `profiles`.
   - `packages/database/migrations/006_resume_ats_opportunity_engine.sql` uses `CREATE TABLE IF NOT EXISTS` for `resume_versions` and `resume_analyses`, which were already created in `001`, causing new columns to be skipped if `006` runs after `001`.
4. **Disconnected FastAPI Backend & AI Providers:**
   - `apps/api` returns static hardcoded JSON in all 4 routers (`careers`, `skills`, `assessments`, `opportunities`).
   - `apps/api/app/providers/ai.py` only implements `MockAIAdapter` (no real Gemini/OpenAI/Groq client).
   - `apps/api/app/providers/job.py` (`AdzunaJobAdapter`, `RemotiveJobAdapter`) and `career.py` (`ESCOCareerAdapter`, `ONetCareerAdapter`) are unimplemented stubs returning `[]`/`None`.
   - `apps/web/src/lib/api-client.ts` is unused across all frontend pages.
5. **Stubbed Sub-Pages in Frontend:**
   - `contact`, `learning/bookmarks`, `learning/progress`, `learning/weak-topics`, `practice/sql`, `practice/history`, `projects/[id]/submit` (auto-assigns `94` on `setTimeout`), `skill-proof/{evidence,projects,certificates,achievements}`, `interview/{history,[id]}`, `resume/{job-match,history}`, and `opportunities/{recommended,saved,eligibility/[id]}` rely on hardcoded sample arrays or timers rather than real user state/DB.

---

## 2. Classification Matrix

| Status | Count / Examples |
|---|---|
| **Working (Real Logic)** | Landing page, Public Career Atlas, Auth (Login/Signup/Forgot Password/Callback with `isSupabaseConfigured()` guard), Dashboard (`useCandidateState`), Adaptive Baseline Assessment, Personalized Roadmap DAG (`roadmap-engine.ts`), Role Practice Arena (`role-practice-engine.ts`), ATS Parser & Scoring (`ats-engine.ts`), Application Lifecycle Tracker & Kanban (`application-store.ts`), Validation Lab (`/app/validation`) |
| **Partially Working** | `onboarding` (discards education/experience/skills), `career/goals` (timeline/seniority ephemeral), `learning/roadmap` (client + partial Supabase), `projects/[id]/submit` (hardcoded `project_id` + fake `94` score), `profile` (syncs `profiles`, local state elsewhere), `notifications` & `settings` (`localStorage` only) |
| **Broken / Colliding** | 11 hard 404 routes in `ROUTES` (`/auth/reset-password`, `/app/analytics/*`, `/app/skill-proof/public`, etc.), 11 dynamic `[slug]`/`[id]` catch-all collisions, `api/practice/execute` using unsafe Node `vm` |
| **Stub / Hardcoded** | All FastAPI endpoints (`apps/api/app/domains/*`), `MockAIAdapter`, `AdzunaJobAdapter`/`RemotiveJobAdapter`, `ESCOCareerAdapter`/`ONetCareerAdapter`, `practice/sql`, `learning/{bookmarks,progress,weak-topics}`, `interview/history`, `resume/{job-match,history}`, `opportunities/{recommended,saved}` |
| **Missing** | AI Career Coach (`/app/coach`), Leaderboard (`/app/leaderboard`), Admin Dashboard (`/app/admin`), real Gemini/LLM provider integration, real Remotive/Adzuna job fetchers, SQL sandbox evaluator, DB migration `008` |
