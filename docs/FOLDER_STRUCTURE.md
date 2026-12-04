# Folder Structure Guide — Learn2Hire 2.0

This guide explains what lives in each folder of the repository so any contributor can find files quickly.

## Top-Level Folders

- `apps/web/` — The Next.js 14 web application (both UI pages and Next.js Route Handlers).
- `apps/api/` — The Python FastAPI backend service and its automated pytest suite.
- `packages/database/` — Numbered PostgreSQL migrations (`migrations/001` through `008`) and starter catalog data (`seeds/`).
- `packages/design-system/` — Shared brand color tokens, fonts, and layout constants.
- `packages/shared/` & `packages/types/` — Shared helpers and TypeScript type definitions across workspaces.
- `scripts/` — Command-line test suites for routes, schema validation, question banks, and roadmaps.
- `docs/` — Architecture notes, guides, security reviews, and developer documentation.

## Inside `apps/web/src/`

- `app/` — File-system routes using the Next.js App Router:
  - `app/page.tsx` — Public landing page (`/`).
  - `app/auth/` — Sign in, sign up, password reset, forgot password, and `/auth/callback` for OAuth.
  - `app/app/` — Authenticated student workspace (`/app/dashboard`, `/app/career/*`, `/app/assessments/*`, `/app/practice/*`, `/app/projects/*`, `/app/resume`, `/app/interview/*`, `/app/coach`, `/app/opportunities`, `/app/improve/*`, `/app/analytics/*`, `/app/profile`, `/app/settings`, `/app/admin`).
  - `app/api/` — Server endpoints inside Next.js (`/api/coach/chat`, `/api/contact`, `/api/curriculum/personalized`, `/api/practice/execute`).
- `components/` — Reusable UI elements (`ui/` buttons, tabs, cards, inputs; `layout/` topbar/sidebar; `auth/` Google OAuth button; `reactbits/` visual motion wrappers).
- `lib/` — Core application logic:
  - `lib/supabase/` — Browser client, server client, middleware session helper, and environment validation.
  - `lib/data/` — Candidate state store, career catalog data, assessment stores, saved careers, and activity logs.
  - `lib/execution/` — Safe JavaScript Web Worker sandbox, static guardrails, and in-memory SQL evaluator.
  - `lib/ai/` — Server-side AI gateway (`provider.ts`) supporting Gemini, OpenAI, or Groq keys.
  - `lib/routes.ts` — Central map of internal application routes.

## Inside `apps/api/`

- `app/main.py` — FastAPI application setup, health endpoint, and v1 router mounting.
- `app/core/config.py` — Environment configuration loader (database, Supabase, AI keys, job feeds).
- `app/domains/` — Modular API routers (`careers.py`, `skills.py`, `assessments.py`, `opportunities.py`, `coach.py`).
- `app/providers/` — Pluggable AI (`ai.py`) and job-board (`job.py`) adapters.
- `tests/test_api_smoke.py` — Pytest smoke suite verifying API routes and deterministic skill-gap math.
