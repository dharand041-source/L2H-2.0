# API Inventory — Learn2Hire 2.0

## 1. Next.js Route Handlers (`apps/web/src/app/`)

| Endpoint | Method | File | Status | Notes |
|---|---|---|---|---|
| `/auth/callback` | `GET` | `apps/web/src/app/auth/callback/route.ts` | **Working** | Exchanges OAuth code for Supabase session, initializes `public.profiles`, redirects safely. |
| `/api/curriculum/personalized` | `GET` | `apps/web/src/app/api/curriculum/personalized/route.ts` | **Needs Fix** | Queries Supabase if authenticated and runs `generateCareerRoadmap`, but uses `'https://fake-project.supabase.co'` fallback when unconfigured. |
| `/api/practice/execute` | `POST` | `apps/web/src/app/api/practice/execute/route.ts` | **Security Risk** | Calls `executeCodeSafely` (`sandbox-service.ts`), which executes untrusted JS in Node `vm` on the server. |

## 2. FastAPI Endpoints (`apps/api/app/`)

Base URL: `http://localhost:8000` | Prefix: `/api/v1`

| Endpoint | Method | File | Status | Notes |
|---|---|---|---|---|
| `/health` | `GET` | `apps/api/app/main.py` | **Working** | Returns service health, version, environment. |
| `/api/v1/careers` | `GET` | `apps/api/app/domains/careers.py` | **Mock** | Ignores query filters; returns 2 hardcoded `CareerRoleRead` records. |
| `/api/v1/skills/analysis/{user_id}` | `GET` | `apps/api/app/domains/skills.py` | **Mock** | Returns hardcoded `72.5` score & 2 hardcoded `SkillGapRead` items. |
| `/api/v1/assessments/questions/next` | `GET` | `apps/api/app/domains/assessments.py` | **Mock** | Returns 1 hardcoded `QuestionRead`. |
| `/api/v1/assessments/submit` | `POST` | `apps/api/app/domains/assessments.py` | **Mock** | Always returns `score: 100.0, passed: True`. |
| `/api/v1/assessments/execute-code` | `POST` | `apps/api/app/domains/assessments.py` | **Stub** | Substring check only; returns fake `"Code executed inside verified sandbox."`. |
| `/api/v1/opportunities` | `GET` | `apps/api/app/domains/opportunities.py` | **Mock** | Returns 1 hardcoded `OpportunityRead`. |
| `/api/v1/opportunities/eligibility/{opp_id}/{user_id}` | `GET` | `apps/api/app/domains/opportunities.py` | **Mock** | Returns hardcoded `78.0` `POSSIBLY_ELIGIBLE`. |

## 3. Missing API Endpoints Required for Full Platform

- **AI Coach:** `POST /api/coach/chat` (Next.js server route + FastAPI `/api/v1/coach/chat`) using configured Gemini/OpenAI/Groq providers with safe fallback.
- **AI Interview & Skill Gap & Resume:** Real AI-backed evaluation endpoints (with transparent heuristic fallback + explicit `ai_powered: boolean` flag when keys are absent).
- **Real Job Feed Proxy:** `GET /api/opportunities/live` / `/api/v1/opportunities/live` calling real Remotive public API & Adzuna API (when configured).
- **Safe Code / SQL Execution:** Client-side Web Worker JS sandbox + in-browser SQL evaluator (zero server `vm` execution).
- **Contact / Leaderboard / Admin:** Endpoints or server-verified Supabase mutations with role checks.
