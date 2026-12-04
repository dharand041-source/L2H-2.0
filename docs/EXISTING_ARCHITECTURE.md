# Existing Architecture — Learn2Hire 2.0

## 1. Monorepo Topology

```
L2H-2.0/
├── apps/
│   ├── web/                  # Next.js 14.2.35 (App Router, React 18.3.1, TypeScript 5.7.3, Tailwind 3.4.17)
│   └── api/                  # Python 3.11+ FastAPI (>=0.110.0) + Uvicorn (>=0.28.0) + Pydantic v2
├── packages/
│   ├── database/             # PostgreSQL 15+ DDL migrations (001..007) & seed SQL + test-ddl.js
│   ├── design-system/        # @learn2hire/design-system (COLOR_TOKENS, TYPOGRAPHY_TOKENS, helpers)
│   ├── types/                # @learn2hire/types (Canonical TypeScript domain interfaces)
│   └── validation/           # @learn2hire/validation (Zod schemas)
├── scripts/                  # Engine validation scripts (tsx) & question bank generators
└── docs/                     # Architecture spec, TRL-4 docs, audit & team docs
```

## 2. Verified Runtime Stack

| Layer | Technology (Observed) | Notes |
|---|---|---|
| Frontend | Next.js `14.2.35`, React `18.3.1`, TypeScript `5.7.3` | Uses `@supabase/ssr` (`^0.12.7`), `framer-motion` (`^11.18.2`), `gsap` (`^3.15.0`), `lucide-react` (`^0.475.0`) |
| Styling | Tailwind CSS `3.4.17`, `globals.css` | Swiss Editorial tokens; no dark-mode toggle or CSS dark palette defined |
| Backend API | FastAPI + Uvicorn (`apps/api/app/main.py`) | Port `8000`, prefix `/api/v1`; currently stateless mock responses; no active DB pool |
| Database & Auth | Supabase (PostgreSQL 15+ w/ `pgvector`, Supabase Auth) | Accessed directly from `apps/web` via `@supabase/ssr` + `localStorage` offline/sync store (`state-store.ts`) |
| State Management | React hooks + `localStorage` (`l2h_candidate_state_v3`, etc.) + Supabase sync | Client libraries under `apps/web/src/lib/*` hold deterministic business logic |
| Package Manager | `npm` workspaces (`>=20.0.0` Node engine) | `concurrently` runs `dev` (`3000`) and `dev:api` (`8000`) |

## 3. Data Flow Architecture (Current vs Target)

- **Current:** `Browser UI` -> `Client Engines (apps/web/src/lib/*)` -> `localStorage` + direct `@supabase/ssr` queries (`profiles`, `assessment_attempts`, `user_skills`, `learning_paths`, `applications`, `interview_sessions`). `apps/api` is isolated and uncalled.
- **Target Enhancement:** Preserve working Supabase + client state persistence while activating `apps/api` with real AI provider adapters (Gemini / OpenAI / Groq via server-side keys), real external job API adapters (Remotive / Adzuna), real FastAPI domain routers (AI Coach, Interview Eval, Resume Analysis, Jobs, Careers, Skills), and Next.js server proxy/route handlers so secrets never touch the browser.
