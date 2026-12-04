# Project Reverse Engineering — Learn2Hire 2.0

## 1. Repository & Stack Discovery
- **Frontend:** Next.js `14.2.35` (App Router), React `18.3.1`, TypeScript `5.7.3`, Tailwind CSS `3.4.17`, `@supabase/ssr` (`^0.12.7`), `framer-motion` (`^11.18.2`), `lucide-react` (`^0.475.0`), `zod` (`^3.24.2`).
- **Backend:** FastAPI + Uvicorn (`apps/api/app/main.py`) on Python `3.11.9` with Pydantic v2 (`pydantic-settings`).
- **Database:** Supabase PostgreSQL 15+ (`https://vhkpvfjtjrtfofytzrtr.supabase.co`) with `pgvector`, `pgcrypto`, `uuid-ossp`, and migrations `001`–`008` in `packages/database/migrations/`.
- **Workspace Packages:** `@learn2hire/design-system`, `@learn2hire/types`, `@learn2hire/validation`, `@learn2hire/database`.

## 2. Core Architectural Pattern
- Client-side domain engines (`apps/web/src/lib/{assessment,roadmap,practice,resume,applications,data}`) compute deterministic diagnostics, gap deltas, ATS compatibility, and application lifecycle transitions.
- Persistence operates as a dual layer: instant `localStorage` state hydration (`state-store.ts`, `activity-stores.ts`, `resume-store.ts`, `application-store.ts`) synchronized with Supabase (`profiles`, `assessment_attempts`, `user_skills`, `user_question_history`, `learning_paths`, `applications`, `application_events`, `interview_sessions`, `project_submissions`, `saved_careers`).
- Server-side Next.js routes (`/api/coach/chat`, `/api/contact`, `/api/curriculum/personalized`, `/api/practice/execute`, `/auth/callback`) keep AI keys and OAuth session code exchange isolated from browser bundles.
