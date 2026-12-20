# Learn-2-Hire 2.0

![CI](https://github.com/dharand041-source/L2H-2.0/actions/workflows/ci-tests.yml/badge.svg)

**AI-Powered Skill-to-Employment Platform**  
**LEARN → PROVE → MATCH → GET HIRED**

- **Source Repository:** [https://github.com/dharand041-source/L2H-2.0](https://github.com/dharand041-source/L2H-2.0)
- **Live Frontend Deployment:** [https://l2-h-2-0.vercel.app/](https://l2-h-2-0.vercel.app/)
- **Evaluation & Architecture Docs:** [EVALUATION.md](./EVALUATION.md) | [ARCHITECTURE.md](./ARCHITECTURE.md) | [SECURITY.md](./SECURITY.md) | [TESTING.md](./TESTING.md) | [DEMO.md](./DEMO.md)
- **Version:** `2.0.0`

---

## 1. Project Header & Introduction

**Learn-2-Hire 2.0** (`learn-2-hire`) is an end-to-end career readiness, adaptive skill assessment, personalized learning, coding/SQL practice, resume evaluation, mock interview, and job-matching platform built as a TypeScript and Python monorepo (`apps/web`, `apps/api`, `packages/*`, `scripts/*`).

### Problem Statement
Students, freshers, and early-career job seekers face fragmented tools between learning and hiring:
- **Unclear role benchmarks:** Learners lack structured visibility into the exact technical and non-technical competencies (`L0`–`L5`) required for target roles.
- **Uncalibrated testing:** Traditional screening platforms penalize beginners with uncalibrated advanced questions instead of diagnosing starting baselines safely.
- **Unverified resume claims:** Self-listed skills without executable coding, SQL, or assessment evidence fail to demonstrate readiness to recruiters.
- **Opaque ATS & eligibility filtering:** Candidates frequently confuse keyword matching with hard qualification criteria (experience, degrees, work mode) and receive no actionable feedback after rejections.

### Solution
Learn-2-Hire 2.0 connects career discovery, entry-calibrated assessments, difficulty-weighted skill gap analysis, curated open-access learning roadmaps, sandboxed practice, ATS resume evaluation, mock interviews, and curated/live job discovery into one shared state and database architecture.

### Project Objectives
1. Calibrate candidate baselines without penalizing beginners (`BEGINNER`, `AMATEUR`, `PROFESSIONAL`).
2. Produce auditable skill evidence through isolated coding/SQL practice and anti-repetition assessments.
3. Explain skill gaps and job match scores transparently with actionable, open-resource remediation paths.
4. Enforce strict server-side secret isolation, PostgreSQL Row-Level Security (RLS), and client-sandboxed code execution.

### Target Users
- **Students & Freshers** preparing for internships, entry-level software/data/product roles, and campus placements.
- **Career Switchers** benchmarking transferable skills against 20 role blueprints.
- **Verified Employers / Recruiters** posting fresher-friendly roles/internships with screening prompts.
- **Platform Administrators** auditing catalog health, submissions, and `audit_logs`.

### Current Development Status
Learn-2-Hire 2.0 is in **active Phase-2 incremental development**: core Next.js 14 frontend modules, deterministic TypeScript engines, Supabase SSR authentication, FastAPI v1 domain routers, and PostgreSQL migrations (`001`–`010`) are implemented; external LLM coaching, live Adzuna job feeds, and multi-language Telugu/Hindi localization remain configuration-dependent or planned as detailed in Sections 3, 4, and 21.

---

## 2. Project Overview

Learn-2-Hire 2.0 guides learners through seven connected stages:

1. **Discover Career Opportunities:** Explore 20 technical, hybrid, and non-technical roles in the Career Atlas (`/careers`, `/app/career/*`) with `L1`–`L5` competency requirements, salary ranges, and side-by-side role comparisons (`/app/career/compare`).
2. **Identify Skill Gaps:** Complete the calibrated baseline diagnostic (`/app/assessments/baseline`) or domain checks (`/app/assessments/{technical,aptitude,logical,role,advanced,company}`) to compute `requiredLevel - currentLevel` gaps (`/app/skill-analysis`).
3. **Learn Relevant Skills:** Follow prerequisite-ordered DAG roadmaps (`/app/learning/roadmap`, `GET /api/curriculum/personalized`) linking to verified open educational resources (MDN Web Docs, freeCodeCamp, W3Schools, CS50, MIT OCW, SQLBolt, SWAYAM/NPTEL).
4. **Complete Skill Assessments:** Answer non-repeating items guarded by SHA-256 prompt/option normalization and `questionFamily` cooldowns across 366 calibrated questions (`UNIVERSAL_QUESTION_BANK` + `TIERED_ROLE_BANK`).
5. **Build Verified Skill Evidence:** Solve JavaScript challenges in an isolated browser Web Worker (`browser-sandbox.ts`), run read-only `SELECT` SQL queries (`sql-evaluator.ts`), practice mock interviews with Web Speech API voice capture (`/app/interview/mock`), and inspect proof ledgers (`/app/skill-proof/*`).
6. **Discover Suitable Jobs:** Browse curated India/Tamil Nadu and remote opportunities (`/app/opportunities/*`) or live Remotive/Adzuna feeds via FastAPI (`GET /api/v1/opportunities?live=true`), inspect 9-dimension ATS and eligibility fit (`/app/resume/*`), and manage applications on Kanban/Timeline boards (`/app/applications/*`).
7. **Connect with Recruiters & Retrain:** View verified company hubs (`/app/companies/*`), employer-posted roles (`/app/employer`), and feed missed assessments or rejected applications back into `/app/improve/*`.

---

## 3. Key Features

Status definitions: `IMPLEMENTED` | `PARTIALLY IMPLEMENTED` | `IN DEVELOPMENT` | `PLANNED` | `MOCKED`

| Feature | Status | Primary Routes / Modules | Implementation Notes |
|---|---|---|---|
| **AI Career Coach** | `PARTIALLY IMPLEMENTED` | `/app/coach`, `POST/GET /api/coach/chat`, `/api/v1/coach/*`, `apps/web/src/lib/ai/provider.ts` | Server-side Gemini, OpenAI, and Groq REST adapters strip PII and send only role/skill context. When no API key is set, returns an explicit unconfigured notice. Chat history currently stores in `localStorage` while DB tables (`ai_coach_conversations`, `ai_coach_messages`) exist in migration `008`. |
| **Resume Builder** | `PARTIALLY IMPLEMENTED` | `/app/resume/builder` | Interactive headline/summary editor updating candidate state and compatibility status; binary PDF export is not yet implemented. |
| **Resume Analyzer (R2)** | `IMPLEMENTED` | `/app/resume`, `/app/resume/{analyzer,versions,job-match,history}`, `/api/v1/r2/*` | FastAPI + TypeScript resume parsing (`PDF`/`DOCX`/`TXT`), canonical skill extraction & confirmation, career role recommendation, 5-level learning path, and 60/20/20 + 5-Factor job matching. Preserves distinction between resume-extracted, learner-confirmed, and R1 challenge-verified skills. |
| **Skill Gap Detection** | `IMPLEMENTED` | `/app/skill-analysis`, `POST /api/v1/skills/analysis`, `apps/api/app/r2/*` | Deterministic gap computation verified in both TypeScript engines, R2 module, and FastAPI `compute_deterministic_skill_gaps()`. |
| **Personalized Learning Hub** | `IMPLEMENTED` | `/app/learning`, `/app/learning/roadmap`, `GET /api/v1/learning/hub`, `POST /api/v1/learning/progress` | Dynamic prerequisite DAG roadmaps, 119 curated resources, plus R1 weak-challenge + R2 missing-skill study queue (`OPENED` / `COMPLETED`). Explicitly never awards an R1 badge automatically. |
| **R1 Sequential Coding Challenges** | `IMPLEMENTED` | `/app/practice`, `GET/POST /api/v1/r1/*`, `apps/api/app/services/{r1_challenge_bank,r1_sandbox}.py` | 3 pathways (`Python Developer`, `Data Analyst`, `AI/ML Engineer`) × 10 beginner-to-advanced challenges each with server-enforced sequential unlocking (`403`), separate `Run` (custom/sample I/O) vs `Submit` (public + hidden tests), isolated Python `-I` / Node sandbox (2.5s timeout, 16 KB output cap, AST/regex firewall), and immutable attempt history. |
| **Verified Skill Portfolio** | `IMPLEMENTED` | `/app/skill-proof`, `GET /api/v1/r1/portfolio`, `GET /api/v1/r1/badges` | Displays server-awarded R1 verified skill badges (`NOT_EARNED` / `IN_PROGRESS` / `EARNED` / `REVOKED`), immutable attempt history, and distinct separation from R2 resume/confirmed claims. |
| **AI Mock Interviews** | `IMPLEMENTED` | `/app/interview/mock`, `POST /api/v1/interview/start`, `POST /api/v1/interview/submit`, `GET /api/v1/interview/history` | Role-calibrated interview rounds grounded in R2 target role/gaps, R1 verified vs unverified skills, and Learning Hub progress, with persisted session scoring and evaluation feedback in SQLite. |
| **Job & Internship Discovery + Matching** | `IMPLEMENTED` | `/app/opportunities/*`, `/app/resume/job-match`, `POST /api/v1/jobs/unified-match` | Preserves 60/20/20 R2 comparison and adds 5-Factor Unified Matching (`40% Required + 20% R1 Verified + 15% Exp/Edu + 15% Role + 10% Location/Work`) with skill-origin tags and one-click Save to Application Tracker. |
| **Application Tracker** | `IMPLEMENTED` | `/app/applications`, `GET/POST /api/v1/applications` | Persisted lifecycle tracking (`SAVED` → `APPLIED` → `ASSESSMENT` → `INTERVIEW` → `OFFER` → `HIRED` / `REJECTED` / `WITHDRAWN`) with manual add, interview dates, reminders, notes, and role/company/status filters. |
| **Recruiter Dashboard** | `PARTIALLY IMPLEMENTED` | `/app/employer` | Allows posting roles/internships with corporate domain check, stipend/duration/PPO fields, screening prompts, and reviewing applicants using `EmployerOpportunitiesStore` (`localStorage`); backed by `employer_members` schema in migration `009`. |
| **Unified Career Dashboard** | `IMPLEMENTED` | `/app/dashboard`, `GET /api/v1/profile/unified` | Consolidates R2 onboarding/resume status, R1 challenge completions & earned badges, Learning Hub counts, Interview Simulator score/history, Upcoming interviews, and next recommended action. |
| **Multilingual Experience** | `PLANNED` | — | Currently English-only UI; Telugu and Hindi localization has not yet been implemented in `apps/web` or `apps/api`. |

---

## 4. Phase-2 Requirements

### R1 — Skill Evidence and Coding Challenges (Target: 10 points)
- **Description:** Replace self-reported skill claims with role-based beginner-to-advanced sequential coding challenges that run inside an isolated sandbox against hidden and public test cases and award verifiable skill badges.
- **Implementation Approach:**
  - **3 Initial Career Pathways × 10 Sequential Challenges (`apps/api/app/services/r1_challenge_bank.py`):** Independent ordered sequences (`LEVEL_1_BEGINNER` → `LEVEL_4_ADVANCED`) for `python-developer`, `data-analyst`, and `ai-ml-engineer`. Server enforces prerequisite completion (`403` on locked submissions) while preserving independent multi-role progress.
  - **Programiz-Inspired Workspace (`apps/web/src/components/practice/{r1-sequential-workspace,code-editor-pane}.tsx`):** Preserves Learn2Hire's editorial light theme; separates `Run` (custom/sample I/O) from `Submit` (server grading against public + sanitized hidden tests); supports 360px+ responsive vertical stacking.
  - **Isolated Execution Sandbox (`apps/api/app/services/r1_sandbox.py`):** Static Python AST & Node regex firewall blocking `os`, `subprocess`, `socket`, `eval`, `fs`, `child_process`, etc.; runs Python in `-I` isolated mode with minimal `env`, bounded concurrency (`Semaphore(4)`), `2.5s` timeout (`TIME_LIMIT_EXCEEDED`), `16 KB` output cap (`OUTPUT_LIMIT_EXCEEDED`), `32 KB` code cap, and temp workspace cleanup. Hidden test inputs/outputs are never sent to the browser.
- **Relevant Modules:** `apps/api/app/domains/r1.py`, `apps/api/app/services/{r1_challenge_bank,r1_sandbox,platform_store}.py`, `apps/web/src/components/practice/*`, `apps/web/src/app/app/{practice,skill-proof}/page.tsx`, `packages/database/migrations/012_shared_platform_r1_integration.sql`.
- **API Endpoints:** `GET /api/v1/r1/roles`, `GET /api/v1/r1/roles/{role_slug}/challenges`, `POST /api/v1/r1/run`, `POST /api/v1/r1/submit`, `GET /api/v1/r1/badges`, `GET /api/v1/r1/attempts`, `GET /api/v1/r1/portfolio`, plus Next.js proxy `/api/r1/challenges`.
- **Database Dependencies:** SQLite runtime store (`apps/api/data/l2h_phase2.db`: `r1_challenge_attempts`, `r1_role_progress`, `r1_skill_badges`) and Supabase PostgreSQL migration `012` (`r1_role_pathways`, `r1_sequential_challenges`, `r1_challenge_attempts`, `r1_role_progress`, `r1_skill_badges`).
- **Acceptance Criteria:** Locked challenges rejected by server (`403`); hidden tests never leaked; `Run` never unlocks or awards badges; `Submit` saves immutable attempts, unlocks next challenge on pass, and awards non-duplicate skill badges.
- **Completion Status:** **Implemented (FastAPI + SQLite + Verified via pytest & UI).** Migration `012` DDL is created for Supabase PostgreSQL (manual Supabase SQL execution pending remote connection).

### R2 — Skill Gap and Job Match Scoring (Target: 9 points)
- **Description:** Compute deterministic, explainable skill-gap and job-fit scores using normalized skill taxonomies and aliases, feeding missing skills into learning paths.
- **Implementation Approach:** Canonical lowercase skill tags and aliases (`canonical_skills`, `canonical_skill_aliases`, `user_skill_gaps` in migration `010`), deterministic gap calculator (`compute_deterministic_skill_gaps` and `compute_deterministic_eligibility` in `apps/api/app/providers/ai.py`), 9-dimension ATS scoring (`ats-engine.ts`), and `OpportunityMatcher`.
- **Relevant Modules:** `apps/api/app/domains/skills.py`, `apps/api/app/providers/ai.py`, `apps/web/src/lib/resume/{ats-engine,eligibility-engine}.ts`, `apps/web/src/lib/opportunities/opportunity-matcher.ts`.
- **API Endpoints:** `POST /api/v1/skills/analysis`, `GET /api/v1/skills/analysis/{user_id}`, `GET /api/v1/opportunities/eligibility/{opportunity_id}/{user_id}`, `GET /api/curriculum/personalized`.
- **Database Dependencies:** `canonical_skills`, `canonical_skill_aliases`, `user_skill_gaps`, `user_skills`, `skill_gaps`, `resume_analyses`.
- **Acceptance Criteria:** Achieve ≥ 80% classification accuracy on labeled resume–job fit evaluation pairs with transparent missing-skill explanations.
- **Completion Status:** **Implemented (Evaluated on 50-pair benchmark).** Measured result in `apps/api/eval/evaluation_report.json`: `50` pairs across 8 canonical roles (threshold `45`), `100.0%` accuracy (`26` TP, `24` TN, `0` FP, `0` FN; precision `1.0`, recall `1.0`, F1 `1.0`). *(Note: `evaluation_report.json` was generated offline against a curated 50-pair CSV benchmark; live Supabase `user_skill_gaps` sync is not yet wired to FastAPI.)*

### R3 — Live Jobs and Internships (Target: 7 points)
- **Description:** Provide verified fresher jobs, paid internships, company hubs, live external feed adapters without HTML scraping, and scam/expiry reporting.
- **Implementation Approach:** Curated catalog (`opportunities-data.ts` + `opportunity-catalog.ts`) paired with live `RemotiveJobAdapter` and `AdzunaJobAdapter` in `apps/api/app/providers/job.py`, SHA-256 `(company_name, title, location)` deduplication in `apps/api/app/domains/opportunities.py`, company directory (`/app/companies/*`), employer posting UI (`/app/employer`), and reporting endpoint (`POST /api/v1/opportunities/reports`).
- **Relevant Modules:** `apps/api/app/providers/job.py`, `apps/api/app/domains/opportunities.py`, `apps/web/src/app/app/{opportunities,companies,employer}/*`, `apps/web/src/lib/opportunities/opportunity-utils.ts`.
- **API Endpoints:** `GET /api/v1/opportunities`, `POST /api/v1/opportunities/reports`.
- **Database Dependencies:** `companies`, `opportunities`, `employer_members`, `opportunity_reports`, `applications`, `application_events`.
- **Acceptance Criteria:** Deduplicated listings, fresher/internship transparency (`stipend_min/max`, `duration_months`, `ppo_available`), and student reporting workflow.
- **Completion Status:** **Partially Implemented.** Curated feeds, FastAPI Remotive/Adzuna adapters, SHA-256 deduplication, and UI portals exist; `/app/employer` and reporting persistence currently operate primarily via client stores/stateless FastAPI responses rather than full Supabase write flows.

### R4 — Role-Based Access and Security (Target: 7 points)
- **Description:** Enforce authentication, role-based access (`student`, `employer`, `admin`), Supabase RLS, secret isolation, open-redirect protection, and safe code execution.
- **Implementation Approach:** Next.js middleware (`src/middleware.ts` -> `src/lib/supabase/middleware.ts`), PKCE OAuth callback (`src/app/auth/callback/route.ts`), `isSafeInternalPath()` redirect validation, admin gate (`/app/admin`), RLS policies across migrations `001`–`010` (protecting `questions` answer keys, `audit_logs`, and personal tables), and PII-stripped AI coach telemetry (`apps/web/src/lib/ai/provider.ts`).
- **Relevant Modules:** `apps/web/src/middleware.ts`, `apps/web/src/lib/supabase/{middleware,config,client,server}.ts`, `apps/web/src/app/auth/callback/route.ts`, `apps/web/src/app/app/admin/page.tsx`, `packages/database/migrations/008_security_rls_and_new_modules.sql`.
- **API Endpoints:** `GET /auth/callback`, `POST /api/practice/execute`, `POST /api/v1/assessments/execute-code`.
- **Database Dependencies:** `profiles.role` (`student | employer | admin`), `audit_logs`, `employer_members`, RLS policies in `001`, `008`, `009`, `010`.
- **Acceptance Criteria:** Unauthenticated users redirected from `/app/*` and `/onboarding`; non-admins receive 403 UI on `/app/admin`; no server `vm`/`eval`; no secrets in client bundles.
- **Completion Status:** **Partially Implemented.** Supabase Auth/SSR middleware, RLS SQL migrations `008`/`009`, `/app/admin` role gate, and static/Web Worker code sandboxing are implemented; FastAPI routers do not yet validate Supabase JWTs directly, and rate-limiting middleware is configured in env templates but not yet enforced in code.

### R5 — English, Telugu and Hindi Accessibility (Target: 5 points)
- **Description:** Provide localized UI and accessible career/learning workflows across English, Telugu, and Hindi, alongside keyboard/contrast accessibility.
- **Implementation Approach:** Semantic HTML landmarks, crisp high-contrast light editorial tokens (`#171714` ink on `#EBE9E1` cream / `#F7F5EF` paper), responsive desktop/mobile navigation (`portal-sidebar.tsx`, `mobile-bottom-nav.tsx`).
- **Relevant Modules:** `apps/web/src/components/layout/*`, `packages/design-system/src/tokens.ts`.
- **API Endpoints / DB Dependencies:** None implemented yet for translations.
- **Acceptance Criteria:** Language switcher and localized copy across English, Telugu, and Hindi; accessible controls.
- **Completion Status:** **Planned (0% localization implemented).** Only English copy is currently present across `apps/web` and `apps/api`; Telugu and Hindi i18n bundles remain to be implemented.

### NFR — Performance, Automated Testing and One-Command Setup (Target: 4 points)
- **Description:** Provide single-command local startup, request latency telemetry, and reproducible automated tests across frontend, engines, SQL DDL, and FastAPI.
- **Implementation Approach:** `npm run dev:all` (`concurrently` launching Next.js `:3000` and Uvicorn `:8000`), `X-Process-Time` middleware header in `apps/api/app/main.py`, 9 TypeScript/Node verification scripts in `scripts/`, `packages/database/test-ddl.js`, and `pytest`/`unittest` suites in `apps/api/tests/`.
- **Relevant Modules:** `package.json`, `apps/api/app/main.py`, `scripts/*`, `apps/api/tests/*`.
- **Acceptance Criteria:** One command starts full stack; typecheck, lint, build, JS/TS suites, and pytest pass cleanly.
- **Completion Status:** **Implemented** for automated checks and one-command local launch (exact measured run results reported in Section 14 / Section 21 after verification).

---

## 5. Technology Stack

Only technologies confirmed in `package.json`, `apps/web/package.json`, `apps/api/pyproject.toml`, `apps/api/requirements.txt`, and source code are listed as active:

| Category | Verified Technologies | Notes |
|---|---|---|
| **Frontend** | Next.js `^14.2.24` (App Router), React `^18.3.1`, TypeScript `^5.7.3`, Tailwind CSS `^3.4.17` | Also uses `framer-motion ^11.18.2`, `gsap ^3.15.0`, `lucide-react ^0.475.0`, `zod ^3.24.2`, `clsx`, `tailwind-merge` |
| **Backend** | Python `>=3.11`, FastAPI `>=0.110.0`, Uvicorn `>=0.28.0`, Pydantic `>=2.6.0` | Also uses `pydantic-settings`, `python-dotenv`, `httpx`, `asyncpg`, `redis` |
| **Database & Auth** | Supabase (`@supabase/supabase-js ^2.117.1`, `@supabase/ssr ^0.12.7`), PostgreSQL + `pgvector` + Row-Level Security | Plus local SQLite artifact (`apps/api/data/l2h_phase2.db`) for R1/R2 prototype storage |
| **AI & NLP** | Google Gemini REST (`gemini-2.0-flash`), OpenAI REST (`gpt-4o-mini`), Groq REST (`llama-3.3-70b-versatile`), Web Speech API, deterministic keyword/rubric engines | `spaCy`, `scikit-learn`, and `sentence-transformers` are **NOT** installed in `requirements.txt` (planned/optional only) |
| **Sandboxing** | Browser Web Worker (`browser-sandbox.ts`), in-memory SQL evaluator (`sql-evaluator.ts`), regex static analyzer (`sandbox-service.ts`) | Optional external sandbox via `CODE_EXECUTION_SANDBOX_URL` |
| **Infrastructure & Hosting** | Git, GitHub, Vercel (`apps/web`), npm Workspaces (`concurrently ^9.1.2`) | No `Dockerfile` or `docker-compose.yml` exists in the repository (containerization is optional/planned) |
| **Testing** | `pytest >=8.0.0`, `pytest-asyncio >=0.23.0`, Python `unittest`, Node.js / `tsx` test scripts, `eslint`, `tsc --noEmit` | `Vitest`, `Jest`, and `Playwright` are **NOT** installed in `package.json` (planned/optional only) |

---

## 6. System Architecture

```mermaid
flowchart TB
    User["User (Student / Employer / Admin)"]

    subgraph Browser["Browser Client"]
        NextUI["Next.js 14 App Router UI<br/>(Tailwind, Framer Motion, GSAP)"]
        WebSpeech["Web Speech API<br/>(SpeechRecognitionService)"]
        WebWorker["Isolated Browser Web Worker<br/>(JS Sandbox + SQL Evaluator)"]
        LocalState["localStorage State Cache<br/>(state-store.ts, activity-stores.ts)"]
    end

    subgraph NextServer["Next.js Server (apps/web, :3000)"]
        Middleware["Auth Middleware<br/>(src/middleware.ts)"]
        NextAPI["Next.js Route Handlers<br/>/api/coach/chat, /api/contact,<br/>/api/curriculum/personalized,<br/>/api/practice/execute, /auth/callback"]
        AIGateway["Server AI Gateway<br/>(src/lib/ai/provider.ts)"]
    end

    subgraph FastAPI["FastAPI Backend (apps/api, :8000)"]
        MainApp["FastAPI App + CORS + X-Process-Time"]
        Domains["Domain Routers (/api/v1)<br/>careers, assessments, skills,<br/>opportunities, coach"]
        Providers["Provider Adapters<br/>GeminiAIAdapter / MockAIAdapter<br/>RemotiveJobAdapter / AdzunaJobAdapter<br/>ESCO / O*NET Career Stubs"]
    end

    subgraph Data["Data & External Services"]
        SupabaseAuth["Supabase Auth (Email + Google OAuth PKCE)"]
        SupabasePG["Supabase PostgreSQL + RLS<br/>(Migrations 001–010)"]
        ExtAI["External LLM APIs<br/>(Gemini / OpenAI / Groq)"]
        ExtJobs["External Job Feeds<br/>(Remotive Public API / Adzuna API)"]
    end

    User --> NextUI
    NextUI --> WebSpeech
    NextUI --> WebWorker
    NextUI --> LocalState
    NextUI --> Middleware
    Middleware --> SupabaseAuth
    NextUI --> NextAPI
    NextAPI --> AIGateway
    AIGateway --> ExtAI
    NextAPI --> SupabasePG
    NextUI -. "Optional /api-client.ts" .-> MainApp
    MainApp --> Domains
    Domains --> Providers
    Providers --> ExtAI
    Providers --> ExtJobs
    NextUI --> SupabasePG
```

### Architecture Notes
- **Active Runtime:** `apps/web` currently executes most candidate workflows via Next.js App Router pages, client-side TypeScript domain engines (`apps/web/src/lib/*`), Next.js Route Handlers (`/api/*`), and `@supabase/ssr` queries, with `localStorage` fallback when unauthenticated.
- **FastAPI Service (`apps/api`):** Exposes `/health` and `/api/v1/*` domain routers (`careers`, `assessments`, `skills`, `opportunities`, `coach`). `apps/web/src/lib/api-client.ts` defines a typed client for `NEXT_PUBLIC_API_URL`, ready to unify frontend calls to FastAPI.
- **Background Workers:** `REDIS_URL` is declared in `.env.example` and `apps/api/app/core/config.py`, but no standalone Celery/RQ worker directory exists in the repository (planned).

---

## 7. Project Directory Structure

Generated directly from the repository (excluding `.git`, `node_modules`, `.next`, `dist`, `build`, `__pycache__`, `.venv`, and `.pytest_cache`):

```text
L2H-2.0/
├── .env.example                      # Full-stack environment variable template
├── .gitignore                        # Git ignore rules
├── CHANGELOG.md                      # Summary of recent platform updates
├── CONTRIBUTING.md                   # Contributor guidelines & pre-PR checklist
├── README.md                         # Master project documentation (this file)
├── package.json                      # Root npm workspace scripts & Node >=20 engine
├── package-lock.json                 # Locked npm dependency tree
├── tsconfig.json                     # Root TypeScript configuration
├── apps/
│   ├── api/                          # Python FastAPI service (:8000)
│   │   ├── app/
│   │   │   ├── main.py               # FastAPI factory, CORS, /health, v1 + r1/r2/profile routers
│   │   │   ├── core/
│   │   │   │   ├── config.py         # Pydantic settings loader
│   │   │   │   └── auth.py           # Bearer JWT claim extraction & user resolution
│   │   │   ├── domains/              # careers, assessments, skills, opportunities, coach,
│   │   │   │                         # profile, r1, platform
│   │   │   ├── providers/            # base, ai (Gemini/Mock), career, job (Remotive/Adzuna)
│   │   │   ├── r2/                   # R2 resume parser, skill extractor/normalizer, matcher, store
│   │   │   ├── schemas/domain_schemas.py
│   │   │   └── services/             # platform_store, r1_challenge_bank, r1_sandbox
│   │   ├── data/l2h_phase2.db        # Local SQLite database (R1, R2, Learning, Interview, Tracker)
│   │   ├── eval/evaluation_report.json # 50-pair R2 matching evaluation report
│   │   ├── pyproject.toml            # Python package & pytest config
│   │   ├── requirements.txt          # Python runtime & test dependencies
│   │   └── tests/                    # test_api_smoke.py, test_api_unittest.py,
│   │                                 # test_r1_and_platform_integration.py
│   └── web/                          # Next.js 14 App Router frontend (:3000)
│       ├── .env.example              # Frontend public Supabase env template
│       ├── .eslintrc.json            # ESLint config
│       ├── next.config.js            # Next.js configuration
│       ├── package.json              # Web workspace scripts & dependencies
│       ├── postcss.config.js         # PostCSS config
│       ├── tailwind.config.ts        # Tailwind editorial theme config
│       ├── tsconfig.json             # Web TypeScript config
│       ├── public/                   # favicon.ico, favicon.svg, site.webmanifest
│       └── src/
│           ├── middleware.ts         # Auth session refresh & route protection
│           ├── styles/globals.css    # Global styles & design tokens
│           ├── components/           # assessment, auth, career, interview, judge, layout,
│           │                         # opportunities, reactbits, ui
│           ├── lib/                  # ai, applications, assessment, curriculum, data,
│           │                         # execution, notifications, opportunities, practice,
│           │                         # resume, roadmap, settings, speech, supabase, validation,
│           │                         # api-client.ts, routes.ts, utils.ts
│           └── app/                  # Public pages, /auth/*, /onboarding, /api/*, /app/*
│               ├── api/              # coach/chat, contact, curriculum/personalized, practice/execute
│               ├── auth/             # callback, login, signup, forgot-password, reset-password
│               └── app/              # admin, analytics, applications, assessments, career, coach,
│                                     # companies, dashboard, employer, improve, interview, leaderboard,
│                                     # learning, notifications, opportunities, practice, profile,
│                                     # resume, settings, skill-analysis, skill-proof, validation
├── docs/                             # Engineering specs, audits, guides & TRL-4 evidence
│   └── architecture/ARCHITECTURE_SPECIFICATION.md
├── packages/
│   ├── database/                     # PostgreSQL migrations (001–010), seed SQL, test-ddl.js
│   ├── design-system/                # @learn2hire/design-system (COLOR_TOKENS, TYPOGRAPHY_TOKENS)
│   ├── types/                        # @learn2hire/types canonical TypeScript interfaces
│   └── validation/                   # @learn2hire/validation Zod schemas
└── scripts/                          # CLI verification & question-bank scripts
```

---

## 8. Installation and Setup

### Prerequisites
- **Node.js:** `>= 20.0.0` (verified in root `package.json` `engines`)
- **npm:** Included with Node.js (manages `apps/*` and `packages/*` workspaces)
- **Python:** `>= 3.11` with `pip` (verified in `apps/api/pyproject.toml`)
- **Git:** For cloning and branch management
- **Supabase Account:** Required for PostgreSQL database and Email/Google OAuth

### Step-by-Step Setup

1. **Clone the repository and enter the directory:**
   ```bash
   git clone https://github.com/dharand041-source/L2H-2.0.git
   cd L2H-2.0
   ```

2. **Install Node.js workspace dependencies:**
   ```bash
   npm install
   ```

3. **Install Python backend dependencies:**
   ```bash
   python -m venv .venv
   # Windows PowerShell: .venv\Scripts\Activate.ps1
   # macOS / Linux: source .venv/bin/activate
   pip install -r apps/api/requirements.txt
   ```

4. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   cp apps/web/.env.example apps/web/.env.local
   ```
   Fill in your Supabase URL, publishable/anon key, and any optional AI or job-feed API keys (see Section 9).

5. **Apply database migrations and seeds in Supabase:**
   Execute `packages/database/migrations/001_*.sql` through `010_*.sql` in order in the Supabase SQL Editor (or via `psql "$DIRECT_URL"`), followed by `packages/database/seeds/001_initial_seed.sql`.

6. **Start the application:**
   ```bash
   npm run dev:all
   ```
   - Frontend: `http://localhost:3000`
   - FastAPI Swagger docs: `http://127.0.0.1:8000/docs`

---

## 9. Environment Variables

Variables discovered across `.env.example`, `apps/web/.env.example`, `apps/web/src/**`, and `apps/api/app/core/config.py`:

| Variable | Purpose | Required | Example |
|---|---|---|---|
| `NODE_ENV` | Runtime environment (`development`/`production`) | Optional | `development` |
| `PORT` | Next.js server port | Optional | `3000` |
| `NEXT_PUBLIC_APP_URL` | Public web origin for OAuth & redirects | Recommended | `http://localhost:3000` |
| `API_URL` | Server-side FastAPI URL | Optional | `http://localhost:8000` |
| `NEXT_PUBLIC_API_URL` | Public FastAPI v1 base URL (`api-client.ts`) | Optional | `http://localhost:8000/api/v1` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (frontend & API) | **Yes (Auth/DB)** | `https://your-project-ref.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase public client key (frontend) | **Yes (Auth/DB)** | `sb_publishable_your_key` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Legacy fallback Supabase anon key | Optional | `your-supabase-anon-key` |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase admin key (**NEVER expose**) | Server-only | `your-service-role-key` |
| `SUPABASE_JWT_SECRET` | Server-only Supabase JWT verification secret | Server-only | `your-jwt-secret` |
| `DATABASE_URL` | Pooled PostgreSQL connection string | Backend DB | `postgresql://postgres:PASS@db.REF.supabase.co:6543/postgres?pgbouncer=true` |
| `DIRECT_URL` | Direct PostgreSQL connection for DDL migrations | Migrations | `postgresql://postgres:PASS@db.REF.supabase.co:5432/postgres` |
| `REDIS_URL` | Redis connection URL (optional worker/cache config) | Optional | `redis://localhost:6379/0` |
| `REDIS_TOKEN` | Redis auth token | Optional | `your-redis-token` |
| `AI_PROVIDER_DEFAULT` | Preferred AI provider (`gemini` \| `openai` \| `groq`) | Optional | `gemini` |
| `GEMINI_API_KEY` | Server-only Google Gemini API key | Optional (Coach/API) | `your-gemini-api-key` |
| `GEMINI_MODEL` | Override Gemini model in `apps/web/src/lib/ai/provider.ts` | Optional | `gemini-2.0-flash` |
| `OPENAI_API_KEY` | Server-only OpenAI API key | Optional (Coach) | `your-openai-api-key` |
| `OPENAI_MODEL` | Override OpenAI model in `provider.ts` | Optional | `gpt-4o-mini` |
| `ANTHROPIC_API_KEY` | Anthropic API key placeholder in `.env.example` | Planned | `your-anthropic-api-key` |
| `GROQ_API_KEY` | Server-only Groq API key | Optional (Coach) | `your-groq-api-key` |
| `GROQ_MODEL` | Override Groq model in `provider.ts` | Optional | `llama-3.3-70b-versatile` |
| `OLLAMA_BASE_URL` | Local Ollama endpoint placeholder in `.env.example` | Planned | `http://localhost:11434` |
| `CODE_EXECUTION_SANDBOX_URL` | Remote code sandbox URL for `sandbox-service.ts` | Optional | `https://sandbox.example.com/execute` |
| `CODE_EXECUTION_SANDBOX_TOKEN` | Bearer token for remote code sandbox | Server-only | `your-sandbox-token` |
| `ESCO_API_BASE_URL` | ESCO API base URL | Optional | `https://ec.europa.eu/esco/api` |
| `ONET_API_USERNAME` / `ONET_API_PASSWORD` / `ONET_API_BASE_URL` | O*NET Web Services credentials | Optional | `https://services.onetcenter.org/ws` |
| `ADZUNA_APP_ID` / `ADZUNA_APP_KEY` / `ADZUNA_COUNTRY` | Adzuna live job feed credentials (`config.py` defaults country to `in`) | Optional (Live jobs) | `in` |
| `JOOBLE_API_KEY` / `THE_MUSE_API_KEY` / `REMOTIVE_API_BASE_URL` | Additional job provider config in `.env.example` | Optional | `https://remotive.com/api/remote-jobs` |
| `VOICE_PROVIDER_DEFAULT` / `ELEVENLABS_API_KEY` / `DEEPGRAM_API_KEY` | Voice synthesis/transcription config (`webspeech` active) | Optional | `webspeech` |
| `SENTRY_DSN` / `SENTRY_AUTH_TOKEN` / `LOG_LEVEL` / `ADMIN_SECRET_KEY` / `RATE_LIMIT_MAX_REQUESTS_PER_MINUTE` | Observability & security config placeholders in `.env.example` | Optional | `info` |

### Secret Separation Rules
- **Frontend (`apps/web/.env.local`):** Only `NEXT_PUBLIC_*` variables are safe for browser bundles. Server-only secrets (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY`, `CODE_EXECUTION_SANDBOX_TOKEN`) can live in `.env.local` without the `NEXT_PUBLIC_` prefix so Next.js Route Handlers can read them on the server.
- **Backend (`apps/api` / root `.env` or `.env.local`):** `apps/api/app/core/config.py` reads `.env` (or process environment variables). Never commit `.env` or `.env.local` to Git.

---

## 10. Development Commands

All commands below were verified directly against `package.json`, `apps/web/package.json`, `apps/api/pyproject.toml`, and `scripts/`:

| Task | Command | Notes |
|---|---|---|
| **Install JS workspaces** | `npm install` | Installs root, `apps/web`, and `packages/*` |
| **Run frontend only** | `npm run dev` | Starts `next dev --turbo` on port `3000` |
| **Run backend only** | `npm run dev:api` | Starts `uvicorn app.main:app --reload --app-dir apps/api --port 8000` |
| **Run full stack** | `npm run dev:all` | Runs frontend and FastAPI concurrently |
| **Build workspaces** | `npm run build` | Runs `next build` (stop `next dev` first to avoid `.next` lock) |
| **Lint frontend** | `npm run lint` | Runs `next lint` |
| **Typecheck workspaces** | `npm run typecheck` | Runs `tsc --noEmit` in `apps/web` |
| **Database DDL test** | `npm run test` | Executes `node packages/database/test-ddl.js` (`packages/database`) |
| **Phase 0 gate** | `npm run test:phase0` | Runs `node scripts/test-phase0.js` (structure, colors, DDL, Python unittest) |
| **Universal question bank** | `npm run test:universal` | Runs `npx tsx scripts/test-universal-question-engine.ts` |
| **Role practice arena** | `npm run test:practice` | Runs `npx tsx scripts/test-role-practice-arena.ts` |
| **Roadmap engine** | `npm run test:roadmap` | Runs `npx tsx scripts/test-roadmap-engine.ts` |
| **Master engine suite** | `npm run test:master` | Runs `npx tsx scripts/test-master-l2h-engine.ts` |
| **Platform enhancements & route check** | `npx tsx scripts/test-platform-enhancements.ts` | Checks 113 `ROUTES` against `page.tsx` files, SQL evaluator, and color tokens |
| **Additional TS engine scripts** | `npx tsx scripts/test-adaptive-career-engine.ts` / `test-curriculum-engine.ts` / `test-role-switch-matrix.ts` / `test-speech-recognition.ts` | Standalone subsystem checks |
| **Backend pytest suite** | `python -m pytest -c apps/api/pyproject.toml apps/api/tests/ -q` | Runs FastAPI smoke and schema tests |
| **Backend unittest suite** | `python apps/api/tests/test_api_unittest.py` | Runs standard-library `unittest` checks |

---

## 11. Database Documentation

### Migration Sequence (`packages/database/`)
Apply SQL files sequentially in Supabase SQL Editor or `psql`:
1. `migrations/001_initial_canonical_schema.sql` — 40 core tables (`profiles`, `education`, `experience`, `career_categories`, `career_roles`, `competencies`, `skills`, `career_role_skills`, `user_skills`, `skill_evidence`, `skill_gaps`, `question_sources`, `questions`, `assessment_blueprints`, `assessment_attempts`, `assessment_answers`, `resource_providers`, `resources`, `learning_paths`, `learning_path_items`, `practice_challenges`, `practice_attempts`, `projects`, `project_milestones`, `project_submissions`, `project_evaluations`, `companies`, `company_patterns`, `interview_sessions`, `interview_feedback`, `resume_versions`, `resume_analyses`, `job_providers`, `opportunities`, `saved_opportunities`, `applications`, `application_events`, `improvement_plans`, `notifications`, `audit_logs`) + baseline RLS.
2. `migrations/002_universal_question_engine.sql` — Adds `user_question_history` and universal question bank metadata.
3. `migrations/003_adaptive_career_entry.sql` — Adds `validation_test_runs` and entry calibration columns.
4. `migrations/004_career_aware_practice_arena.sql` — Adds `practice_categories` and practice challenge role metadata.
5. `migrations/005_career_aware_roadmap_engine.sql` — Extends `learning_paths` and `learning_path_items` for DAG roadmaps.
6. `migrations/006_resume_ats_opportunity_engine.sql` — Adds `job_snapshots` and resume/opportunity structures (note: `008` alters `resume_versions` and `resume_analyses` cleanly if `001` already created them).
7. `migrations/007_application_tracker_lifecycle.sql` — Adds lifecycle status columns and audit event tracking to `applications` / `application_events`.
8. `migrations/008_security_rls_and_new_modules.sql` — Adds `profiles.role` (`'student' | 'admin'`), `profiles` INSERT RLS, RLS on `questions` (`auth.role() = 'authenticated' AND is_active = true`), `audit_logs` admin-only SELECT, `project_evaluations`, `improvement_plans`, plus `saved_careers`, `learning_bookmarks`, `ai_coach_conversations`, `ai_coach_messages`, and `contact_messages`.
9. `migrations/009_opportunities_employer_and_reports.sql` — Expands `profiles.role` to `'student' | 'employer' | 'admin'`, enhances `companies` & `opportunities`, and adds `employer_members` and `opportunity_reports` with RLS.
10. `migrations/010_r1_r2_8role_taxonomy.sql` — Phase-2 R1/R2 schema: `canonical_skills`, `canonical_skill_aliases`, `canonical_roles` (8 roles), `challenges` (12 core challenges), `role_challenge_map`, `submissions`, `verified_badges`, and `user_skill_gaps` with RLS.
11. `migrations/011_r2_resume_workflow_tables.sql` — R2 persisted onboarding progress, resume extraction snapshots, and learner skill confirmations.
12. `migrations/012_shared_platform_r1_integration.sql` — Unified platform integration schema: `profiles` preference columns, `r1_role_pathways`, `r1_sequential_challenges`, `r1_challenge_attempts`, `r1_role_progress`, `r1_skill_badges`, `learning_hub_progress`, `r1_interview_sessions`, `r1_learner_applications`, and `platform_audit_logs` with strict per-user RLS policies.
13. `seeds/001_initial_seed.sql` — Seeds initial career categories, roles, skills, resource providers, and company patterns.

### Private Resume Storage
Migration `006_resume_ats_opportunity_engine.sql` defines `resume_versions.storage_path` using the private path convention `resumes/{user_id}/{version_id}.pdf`; however, Supabase Storage bucket creation SQL is not included in the migration files and must be provisioned manually in Supabase Storage if binary PDF uploads are enabled.

### Core Entity-Relationship Diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "id"
    PROFILES ||--o{ USER_SKILLS : "user_id"
    PROFILES ||--o{ ASSESSMENT_ATTEMPTS : "user_id"
    PROFILES ||--o{ LEARNING_PATHS : "user_id"
    PROFILES ||--o{ SUBMISSIONS : "user_id"
    PROFILES ||--o{ VERIFIED_BADGES : "user_id"
    PROFILES ||--o{ RESUME_VERSIONS : "user_id"
    PROFILES ||--o{ APPLICATIONS : "user_id"
    PROFILES ||--o{ AI_COACH_CONVERSATIONS : "user_id"
    PROFILES ||--o| EMPLOYER_MEMBERS : "user_id"

    CAREER_ROLES ||--o{ CAREER_ROLE_SKILLS : "role_id"
    SKILLS ||--o{ CAREER_ROLE_SKILLS : "skill_id"
    SKILLS ||--o{ USER_SKILLS : "skill_id"

    CANONICAL_ROLES ||--o{ CHALLENGES : "role_id"
    CANONICAL_ROLES ||--o{ ROLE_CHALLENGE_MAP : "role_id"
    CHALLENGES ||--o{ ROLE_CHALLENGE_MAP : "challenge_id"
    CHALLENGES ||--o{ SUBMISSIONS : "challenge_id"
    SUBMISSIONS ||--o{ VERIFIED_BADGES : "submission_id"
    CANONICAL_SKILLS ||--o{ CANONICAL_SKILL_ALIASES : "canonical_skill_id"

    RESUME_VERSIONS ||--o{ RESUME_ANALYSES : "resume_version_id"
    COMPANIES ||--o{ EMPLOYER_MEMBERS : "company_id"
    OPPORTUNITIES ||--o{ APPLICATIONS : "opportunity_id"
    APPLICATIONS ||--o{ APPLICATION_EVENTS : "application_id"
    AI_COACH_CONVERSATIONS ||--o{ AI_COACH_MESSAGES : "conversation_id"
```

---

## 12. API Documentation

### A. Next.js Route Handlers (`apps/web/src/app/`)

#### Authentication & Contact
- **`GET /auth/callback`** (`apps/web/src/app/auth/callback/route.ts`)
  - **Auth / Role:** Public OAuth PKCE callback (`?code=...&next=/app/dashboard`).
  - **Behavior:** Exchanges code for Supabase session, upserts `public.profiles`, validates internal redirect with `isSafeInternalPath()`.
  - **Errors:** Redirects to `/auth/login?error=...` on missing/invalid code or provider error.
- **`POST /api/contact`** (`apps/web/src/app/api/contact/route.ts`)
  - **Auth / Role:** Public (attaches `user_id` if signed in).
  - **Request:** `{ "name": "Asha", "email": "asha@example.com", "subject": "Feedback", "message": "Detailed feedback message" }`
  - **Response (`200`):** `{ "ok": true, "id": "MSG-...", "persistedTo": "supabase" | "validated_receipt", "receivedAt": "..." }`
  - **Errors:** `400` Zod validation error, `500` unexpected error.

#### AI Career Coach
- **`GET /api/coach/chat`** (`apps/web/src/app/api/coach/chat/route.ts`)
  - **Auth / Role:** Public status probe (exposes no secrets).
  - **Response (`200`):** `{ "configured": false, "activeProvider": "none", "availableProviders": [] }`
- **`POST /api/coach/chat`**
  - **Auth / Role:** Public/authenticated (uses Zod schema `CoachRequestSchema`).
  - **Request:** `{ "message": "How should I learn SQL?", "history": [], "context": { "targetRoleTitle": "Backend Developer", "readinessScore": 65, "weakSkills": ["SQL"] } }`
  - **Response (`200`):** `{ "ok": true, "configured": true, "aiPowered": true, "provider": "GEMINI", "reply": "...", "suggestedPrompts": [...], "disclaimer": "..." }` (when unconfigured: `ok: false, configured: false, aiPowered: false, provider: "UNCONFIGURED"`).
  - **Errors:** `400` invalid payload, `500` server error.

#### Learning & Coding Execution
- **`GET /api/curriculum/personalized?career=full-stack-developer`** (`apps/web/src/app/api/curriculum/personalized/route.ts`)
  - **Auth / Role:** Optional Supabase cookie session (personalizes from `assessment_attempts`, `user_skills`, `learning_paths` when signed in).
  - **Response (`200`):** `{ "career_role_slug": "full-stack-developer", "readiness": 0, "phases": [...], "weekly_plan": [...], "dependency_graph": {...} }`
  - **Errors:** `500` generation failure.
- **`POST /api/practice/execute`** (`apps/web/src/app/api/practice/execute/route.ts`)
  - **Auth / Role:** No server auth guard on route; runs static check (`inspectCodeSafety`) and either proxies to `CODE_EXECUTION_SANDBOX_URL` or instructs client Web Worker.
  - **Request:** `{ "code": "const x = 1;", "language": "javascript", "testCases": [] }`
  - **Response (`200`):** `{ "status": "CLIENT_SANDBOX_REQUIRED" | "SECURITY_VIOLATION" | "ACCEPTED", "engine": "browser-web-worker", ... }`
  - **Errors:** `400` missing `code`, `500` gateway failure.

---

### B. Python FastAPI Endpoints (`apps/api/app/`)

Interactive OpenAPI docs: `GET /docs`, `GET /api/v1/openapi.json`.

#### System
- **`GET /health`** (`main.py`) — Auth: None. Response (`200`): `{ "status": "healthy", "service": "learn-2-hire-api", "environment": "development", "version": "2.0.0" }`.

#### Career
- **`GET /api/v1/careers?track=TECHNICAL&q=machine&limit=20`** (`domains/careers.py`)
  - **Auth / Role:** None (catalog).
  - **Response (`200`):** Array of `CareerRoleRead` objects filtered by `track`, `category_id`, or `q`.

#### Skills & Matching
- **`POST /api/v1/skills/analysis`** (`domains/skills.py`)
  - **Auth / Role:** None enforced on FastAPI router yet.
  - **Request:** `{ "user_id": "00000000-0000-0000-0000-000000000002", "target_role_id": "50000000-0000-0000-0000-000000000001", "target_role_name": "Full Stack Developer", "user_skills": [{"name": "JavaScript", "current_level": "L4"}], "required_skills": [{"name": "JavaScript", "required_level": "L4"}] }`
  - **Response (`200`):** `ReadinessAnalysisRead` (`overall_readiness_score`, `total_required_skills`, `satisfied_skills_count`, `gaps`).
  - **Errors:** `422` Pydantic validation error.
- **`GET /api/v1/skills/analysis/{user_id}`** (`domains/skills.py`)
  - **Response (`200`):** Baseline uncalibrated `ReadinessAnalysisRead` (`overall_readiness_score: 0.0`, 4 default gaps).

#### Assessment & Evidence
- **`GET /api/v1/assessments/questions/next?role_id=<uuid>&entry_level=BEGINNER&difficulty=L2&count=5`** (`domains/assessments.py`)
  - **Response (`200`):** List of `QuestionRead` items without `correct_answer`.
- **`POST /api/v1/assessments/submit`** (`domains/assessments.py`)
  - **Request:** `{ "attempt_id": "10000000-0000-0000-0000-000000000001", "answers": [{ "question_id": "70000000-0000-0000-0000-000000000001", "user_answer": "201 Created", "time_spent_seconds": 12 }] }`
  - **Response (`200`):** `{ "status": "success", "attempt_id": "...", "total_questions": 1, "correct_count": 1, "score": 100.0, "passed": true, "evaluated_at": "..." }`
- **`POST /api/v1/assessments/execute-code`** (`domains/assessments.py`)
  - **Request:** `{ "code": "const x = 1 + 1;" }`
  - **Response (`200`):** `SECURITY_VIOLATION` on forbidden tokens (`import os`, `subprocess`, `exec(`, `eval(`, `open(`, `fs.unlink`) or `CLIENT_SANDBOX_REQUIRED`.

#### Jobs, Opportunities & Eligibility
- **`GET /api/v1/opportunities?live=false&is_remote=true&q=react&location=Chennai`** (`domains/opportunities.py`)
  - **Response (`200`):** Deduplicated list of `OpportunityRead` records (pulls Remotive/Adzuna when `live=true`).
- **`POST /api/v1/opportunities/reports`** (`domains/opportunities.py`)
  - **Request:** `{ "opportunity_id": "opp-1", "reason": "EXPIRED", "details": "Link returns 404" }`
  - **Response (`200`):** `{ "status": "RECEIVED", "opportunity_id": "opp-1", "reason": "EXPIRED", "received_at": "..." }`
- **`GET /api/v1/opportunities/eligibility/{opportunity_id}/{user_id}?skills=JavaScript,React`** (`domains/opportunities.py`)
  - **Response (`200`):** `EligibilityReport` (`status`, `match_score`, `matched_skills`, `missing_skills`, `explainable_factors`).

#### AI Coach (FastAPI)
- **`GET /api/v1/coach/status`** (`domains/coach.py`) — Response (`200`): `{ "configured": bool, "provider": "GEMINI" | "UNCONFIGURED" }`.
- **`POST /api/v1/coach/chat`** (`domains/coach.py`) — Request: `{ "message": "...", "target_role": "...", "readiness_score": 70, "weak_skills": ["SQL"] }`. Response (`200`): `{ "configured": bool, "ai_powered": bool, "provider": "...", "reply": "..." }`.

#### Unified Learner Profile & Preferences (`domains/profile.py`)
- **`GET /api/v1/profile/unified`** — Consolidates R2 resume/extracted/confirmed skills, R1 challenge-verified skills/badges/progress, Learning Hub counts, Interview Simulator score/history, Application Tracker counts/upcoming interviews, and dynamic `next_action` guidance.
- **`PUT /api/v1/profile/preferences`** — Updates `target_role_slug`, `preferred_locations`, `preferred_work_modes`, `experience_level`, `employment_preference`, and `profile_visibility`.

#### R1 Sequential Coding Challenges & Sandbox (`domains/r1.py`)
- **`GET /api/v1/r1/roles`** — Lists the 3 pathways (`python-developer`, `data-analyst`, `ai-ml-engineer`) with learner completion progress.
- **`GET /api/v1/r1/roles/{role_slug}/challenges`** — Lists ordered challenges (`1..10`) for a role with `is_unlocked` / `is_completed` flags (never exposing `hidden_tests`).
- **`GET /api/v1/r1/challenges/{challenge_id}`** — Returns sanitized problem description, sample I/O, starter code, and lock status.
- **`POST /api/v1/r1/run`** — Runs learner code against custom stdin or public sample in the isolated sandbox (`r1_sandbox.py`); never creates badge or completion records.
- **`POST /api/v1/r1/submit`** — Enforces sequential unlock prerequisite (`403` if locked), grades public + hidden tests, saves an immutable `r1_challenge_attempts` record, unlocks next challenge if passed, and issues a non-duplicate `r1_skill_badges` record.
- **`GET /api/v1/r1/badges`** & **`GET /api/v1/r1/attempts`** & **`GET /api/v1/r1/portfolio`** — Retrieves earned/in-progress badges, attempt history, and complete R1 evidence portfolio.

#### Connected Learning Hub, Interview Simulator, 5-Factor Matching & Tracker (`domains/platform.py`)
- **`GET /api/v1/learning/hub`** & **`POST /api/v1/learning/progress`** — Returns R1 weak-challenge + R2 missing-skill curriculum queue and persists `OPENED` / `IN_PROGRESS` / `COMPLETED` progress (`awards_r1_badge: false`).
- **`POST /api/v1/interview/start`**, **`POST /api/v1/interview/submit`**, & **`GET /api/v1/interview/history`** — Generates role-calibrated questions using R2 skills, R1 verified skills, and Learning Hub progress; evaluates and persists structured session scores (`technical_score`, `communication_score`, `overall_score`).
- **`POST /api/v1/jobs/unified-match`** — Scores listings with the 5-factor model (`40% Required + 20% R1 Verified + 15% Exp/Edu + 15% Role + 10% Location/Work`) and preserves `R1_VERIFIED` / `CONFIRMED` / `RESUME_EXTRACTED` skill origins.
- **`GET /api/v1/applications`** & **`POST /api/v1/applications`** — Persists full application lifecycle (`SAVED` → `APPLIED` → `ASSESSMENT` → `INTERVIEW` → `OFFER` → `HIRED` / `REJECTED` / `WITHDRAWN`), interview dates, reminders, and notes.

### C. Auth & Rate-Limiting Scope Notes
- Next.js middleware (`apps/web/src/middleware.ts`) enforces Supabase authentication on `/app/*` and `/onboarding`, and Next.js proxy routes pass authenticated context via `X-L2H-User-Id` and bearer JWT tokens decoded in `apps/api/app/core/auth.py`; full cryptographic JWKS verification and per-IP rate limiting middleware remain configurable hardening items.

---

## 13. Security

### Verified Controls
- **Authentication & Route Protection:** `apps/web/src/middleware.ts` refreshes Supabase sessions and redirects unauthenticated visitors from `/app/*` and `/onboarding` to `/auth/login`.
- **PKCE OAuth & Open-Redirect Prevention:** `apps/web/src/app/auth/callback/route.ts` uses `@supabase/ssr` PKCE code exchange and validates redirect targets via `isSafeInternalPath()` (rejecting `//`, `\`, and `://`).
- **Role-Based Access Control (RBAC):** Migrations `008` and `009` constrain `profiles.role` to `'student' | 'employer' | 'admin'`. `/app/admin` verifies `profiles.role === 'admin'` before displaying governance metrics.
- **Supabase Row-Level Security (RLS):** Enabled across personal tables (`profiles`, `user_skills`, `assessment_attempts`, `applications`, `saved_careers`, `learning_bookmarks`, `ai_coach_conversations`, `ai_coach_messages`, `employer_members`, `opportunity_reports`, `submissions`, `user_skill_gaps`), while `questions` requires `auth.role() = 'authenticated' AND is_active = true` and `audit_logs` `SELECT` is admin-only.
- **Input Validation:** Zod schemas (`@learn2hire/validation` and Next.js API handlers) and Pydantic v2 models (`apps/api/app/schemas/domain_schemas.py`).
- **Secret Management & AI Data Minimization:** Server keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `GROQ_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) never carry `NEXT_PUBLIC_`; `apps/web/src/lib/ai/provider.ts` excludes emails, phone numbers, and user IDs from LLM prompts.
- **Secure Sandbox Execution:** Neither `apps/web` nor `apps/api` executes untrusted code on the server. `inspectCodeSafety()` rejects dangerous APIs statically, JavaScript runs in a browser Web Worker (`browser-sandbox.ts`) with shadowed globals and timeout termination, and SQL runs in `sql-evaluator.ts` against in-memory sample tables.

### Known Security Gaps (Honest Scope)
- FastAPI (`apps/api/app/core/auth.py`) decodes Supabase bearer JWT claims and `X-L2H-User-Id` headers via Next.js proxies, while full asymmetric JWKS signature verification on FastAPI is planned for multi-tenant public API deployment.
- R1 code execution runs locally inside an isolated Python `-I` / restricted Node subprocess sandbox (`r1_sandbox.py`) with static AST/regex inspection, empty env, `2.5s` timeout, and `16 KB` output cap; container-level cgroups (`Docker` / `Judge0`) are recommended before opening public unauthenticated traffic.
- `RATE_LIMIT_MAX_REQUESTS_PER_MINUTE` is defined in `.env.example`, but API rate-limiting middleware is not yet enforced in code.

---

## 14. Testing and Quality

### Available Test & Quality Suites (Verified Local Runs)
- **TypeScript & Lint:** `npm run typecheck` (PASS across all 4 TS workspaces), `npm run lint` (PASS, 0 errors / 12 warnings), `npm run build` (PASS, `99/99` static pages + dynamic routes compiled)
- **Route & Enhancement Checks:** `npx --yes tsx scripts/test-platform-enhancements.ts` (PASS — `113` `ROUTES` entries, SQL evaluator, sandbox guard, role-switch checks)
- **Database Schema & Seed DDL:** `npm run test` (`node packages/database/test-ddl.js` — PASS, `39` core tables + RLS + seed verified)
- **Master Engine Suite:** `npx --yes tsx scripts/test-master-l2h-engine.ts` (PASS, `87` passed / `0` failed)
- **FastAPI Backend Tests:** `python -m pytest -c apps/api/pyproject.toml apps/api/tests/ -v` (PASS, **`25 passed` in `15.44s`** covering API smoke/unittest checks, R1 3 pathways × 10 sequential challenges, sandbox AST/regex firewall + timeouts + output cap, sequential unlock enforcement + hidden-test privacy + badge issuance, Learning Hub → Interview Simulator → 5-Factor Job Matching → Application Tracker → Unified Profile integration, and R2 comprehensive workflows)
- **R2 Evaluation Benchmark:** `python apps/api/eval/evaluate_r2.py` — `50` pairs across 8 canonical roles (`100.0%` agreement, precision `1.0`, recall `1.0`, F1 `1.0`), 200-job matching benchmark **`30.98 ms`** (`< 2000ms` target)
- **Browser / E2E / Coverage:** No Playwright, Vitest, Jest, or automated code coverage threshold configuration is installed yet (`PLANNED`).

---

## 15. Deployment

- **Frontend (`apps/web` — Vercel):** Deployed at [https://l2-h-2-0.vercel.app/](https://l2-h-2-0.vercel.app/). Set `apps/web` as root (or build workspace `@learn2hire/web`) and configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_APP_URL`, optional `NEXT_PUBLIC_API_URL`, and server-only `GEMINI_API_KEY` / `OPENAI_API_KEY` / `GROQ_API_KEY`.
- **Backend (`apps/api` — Optional Render / Railway / Python Host):** Start with `uvicorn app.main:app --host 0.0.0.0 --port $PORT` inside `apps/api`, health check `/health`, and supply `GEMINI_API_KEY`, `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `ADZUNA_COUNTRY=in`, `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
- **Supabase Production Setup:** Apply migrations `001`–`010` + `seeds/001_initial_seed.sql`, configure Auth Site URL & Redirect URLs (`/auth/callback`, `/auth/reset-password`), enable Google OAuth, and grant admin access via `UPDATE public.profiles SET role = 'admin' WHERE id = '<uuid>';`.

---

## 16. Troubleshooting

1. **Dependency installation failure (`npm install`):** Ensure Node `>=20.0.0` (`node -v`) and run `npm install` from the repository root (`L2H-2.0/`), not only inside `apps/web`.
2. **Node.js version mismatch:** Upgrade Node.js to v20 LTS or newer; older versions fail `engines` checks and Next.js 14 requirements.
3. **Python dependency errors:** Use Python `>=3.11` in an activated virtual environment (`pip install -r apps/api/requirements.txt`).
4. **Supabase connection errors / Sign-in disabled:** Verify `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `apps/web/.env.local` are real URLs/keys (not placeholders in `apps/web/src/lib/supabase/config.ts`) and restart `npm run dev`.
5. **Authentication failure / Login loop:** Confirm `/auth/callback` sets cookies on the same origin (`NEXT_PUBLIC_APP_URL` matches `http://localhost:3000` locally or production domain) and migrations `001` + `008` (`INSERT` policy on `profiles`) are applied.
6. **OAuth configuration issues:** Add both `http://localhost:3000/auth/callback` and `https://<your-domain>/auth/callback` in Supabase **Authentication → URL Configuration**, and set Google Cloud redirect URI to `https://<project-ref>.supabase.co/auth/v1/callback`.
7. **API connection errors (`api-client.ts` / `/api/coach/chat`):** Ensure `npm run dev:api` is running on port `8000` for FastAPI calls, and verify `GEMINI_API_KEY` / `OPENAI_API_KEY` / `GROQ_API_KEY` is set without `NEXT_PUBLIC_` for AI Coach.
8. **Database migration failure:** Run `001` through `010` strictly in numeric order using `DIRECT_URL` (port `5432`, not PgBouncer `6543`). Notice `008` repairs `resume_versions`/`resume_analyses` columns skipped by `006`.
9. **Sandbox execution failure:** JS challenges run in browser Web Workers (requires modern browser with `Worker` support). Python/C++/Java remote execution requires configuring `CODE_EXECUTION_SANDBOX_URL`.
10. **Next.js build lock error:** Stop any running `npm run dev` instance before running `npm run build` so `.next/` is not locked.

---

## 17. Team Contributions

Six-member team ownership aligned with `docs/TEAM_ROLES.md` and Phase-2 deliverables (using role-based ownership):

| Member | Primary Area | Scope & Owned Modules |
|---|---|---|
| **Member 1** | Architecture, UI/UX & Integration | `apps/web/src/components/{ui,reactbits,layout}/*`, `/`, `/app/dashboard`, route & theme consistency |
| **Member 2** | R1 Skill Evidence & Coding Challenges | `apps/web/src/lib/execution/*`, `apps/web/src/app/app/practice/*`, `apps/api/app/domains/assessments.py`, migration `010` R1 |
| **Member 3** | R2 Skill Gap & Job Match Scoring | `apps/web/src/lib/{assessment,ai,resume}/*`, `apps/api/app/providers/ai.py`, `apps/api/app/domains/{skills,coach}.py`, `apps/api/eval/*` |
| **Member 4** | R3 Live Jobs, Internships & Employer Hub | `apps/api/app/providers/job.py`, `apps/api/app/domains/opportunities.py`, `apps/web/src/app/app/{opportunities,companies,employer,applications}/*`, migration `009` |
| **Member 5** | R4 Role-Based Access, Auth & Security | `apps/web/src/middleware.ts`, `apps/web/src/lib/supabase/*`, `apps/web/src/app/auth/*`, `/app/admin`, migrations `001`–`008` RLS |
| **Member 6** | R5 Accessibility, QA & NFR | `scripts/*`, `apps/api/tests/*`, `/app/{validation,analytics,leaderboard}`, `docs/*`, CI/build verification & localization planning |

---

## 18. Development Roadmap

- **Completed Core Foundation:** Editorial Next.js 14 UI, 20 career blueprints, 366-question anti-repetition assessment bank, personalized DAG roadmaps, browser Web Worker JS + in-memory SQL sandboxes, ATS/eligibility scorer, application Kanban/timeline tracker, Supabase Auth/OAuth PKCE, and FastAPI v1 scaffold.
- **Phase-2 Implemented Progress:** Migrations `008`–`012` (`012_shared_platform_r1_integration.sql`), R2 resume-first workflow & 50-pair matching evaluation (`100.0%`), R1 3 pathways × 10 sequential challenges + Programiz-inspired workspace + isolated sandbox, Connected Learning Hub (`/app/learning`), persisted Interview Simulator (`/app/interview/mock`), 5-Factor Unified Matching (`/app/resume/job-match`), Application Tracker (`/app/applications`), and Unified Career Dashboard (`/app/dashboard`).
- **Remaining Work:** Executing migration `012` on remote Supabase Postgres, cryptographic JWKS verification on FastAPI, container cgroups (`Docker` / `Judge0`) for public R1 traffic, English/Telugu/Hindi localization (`R5`), rate limiting, and Playwright E2E coverage.
- **Final Release Gate:** Pass all workspace typechecks, lint, build, JS/TS suites, `pytest`, and live Supabase + Vercel smoke verification.

---

## 19. Contributing

Aligned with [`CONTRIBUTING.md`](./CONTRIBUTING.md):
- **Branch Naming:** Create feature/fix branches from the active Phase-2 development branch (e.g., `feat/<module>`, `fix/<issue>`, `docs/<topic>`).
- **Commit Messages:** Use clear Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- **Design & Security Rules:** Preserve the Swiss Editorial tokens (`#E43D12`, `#D6536D`, `#FFA2B6`, `#EFB11D`, `#EBE9E1`, `#171714`, `#F7F5EF`), never commit secrets, and never fabricate AI/execution outputs.
- **Pull Requests & Pre-Merge Checks:** Run `npm run typecheck`, `npm run lint`, `npx tsx scripts/test-platform-enhancements.ts`, `npm run test`, `npm run test:master`, `python -m pytest -c apps/api/pyproject.toml apps/api/tests/ -q`, and `npm run build` before review.

---

## 20. License and Acknowledgements

- **License:** No `LICENSE` file currently exists in the repository; licensing terms have not yet been specified.
- **Acknowledgements:** Built with Next.js, React, TypeScript, Tailwind CSS, Framer Motion, GSAP, FastAPI, Pydantic, Supabase, PostgreSQL, Vercel, and open learning/taxonomy standards including ESCO, O*NET, MDN Web Docs, freeCodeCamp, W3Schools, Harvard CS50, MIT OpenCourseWare, SQLBolt, and SWAYAM/NPTEL.

---

## 21. Final Project Status

| Requirement | Target | Actual Status | Evidence |
|---|---|---|---|
| **R1 — Skill Evidence & Coding Challenges** | 10 points | **Implemented (FastAPI + SQLite + UI)** | 3 pathways × 10 sequential challenges (`r1_challenge_bank.py`), isolated sandbox (`r1_sandbox.py`), Programiz-inspired workspace (`r1-sequential-workspace.tsx`), `r1_skill_badges` / `/app/skill-proof`, migration `012`, verified via `pytest` (`25/25`) |
| **R2 — Skill Gap & Job Match Scoring** | 9 points | **Implemented (Benchmark Evaluated)** | `apps/api/app/r2/*`, `POST /api/v1/r2/jobs/match`, `POST /api/v1/jobs/unified-match`, `ats-engine.ts`, `evaluate_r2.py` (50 pairs `100.0%` agreement, 200-job benchmark `30.98 ms`) |
| **R3 — Live Jobs & Internships** | 7 points | **Partially Implemented** | `RemotiveJobAdapter`, `AdzunaJobAdapter`, `GET /api/v1/opportunities`, `POST /api/v1/opportunities/reports`, `/app/opportunities/*`, `/app/companies/*`, `/app/employer`, migration `009` |
| **R4 — Role-Based Access & Security** | 7 points | **Partially Implemented** | `middleware.ts`, PKCE `/auth/callback`, `isSafeInternalPath()`, `/app/admin` role gate, `apps/api/app/core/auth.py`, migrations `008`–`012` RLS, `r1_sandbox.py` firewall; FastAPI JWKS & rate limiter pending |
| **R5 — English, Telugu & Hindi Accessibility** | 5 points | **Planned (English Only)** | Responsive 360px+ layout & high-contrast editorial UI implemented; Telugu and Hindi i18n not yet implemented |
| **NFR — Performance, Testing & One-Command Setup** | 4 points | **Implemented (Local Checks Verified)** | `npm run dev:all`, `X-Process-Time` header, `npm run build` (`99/99` pages), `typecheck`, `lint`, `test-master-l2h-engine.ts` (`87/87`), `test-platform-enhancements.ts`, `test-ddl.js` (`39` tables), `pytest` (`25/25`) |

---

## 22. One-Command Local Setup & Automated Testing

### Prerequisites
- **Node.js** `>= 20.0.0`
- **Python** `>= 3.10` with dependencies from `apps/api/requirements.txt` (`pip install -r apps/api/requirements.txt`)

### Environment Configuration
1. Inspect `.env.example` for all supported variables.
2. Create `apps/web/.env.local` with your Supabase project URL and publishable/anon key (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). Never commit `.env.local` or backend service-role keys.
3. Optional backend keys (kept strictly server-side): `BRABBLE_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `L2H_RESUME_SIGNING_SECRET`.

### One-Command Startup
```bash
npm run setup      # Verify Node, Python, dependencies, and env files without overwriting anything
npm run start:dev  # Verify environment and launch frontend + FastAPI backend together (or: npm run dev:all)
# Or with Docker Compose (requires Docker Desktop / Engine):
docker compose up --build
```

### Running Tests & Benchmarks
```bash
npm run verify                                                           # Full Phase-2 verification gate
npm run test:unit                                                        # Frontend Vitest suite
npm run test:api                                                         # FastAPI pytest suite
npm run test:coverage                                                    # Backend pytest with >= 60% coverage gate
npm run benchmark                                                        # 200-job matching benchmark (< 2.00s target)
npm run evaluate                                                         # 50-pair R2 accuracy evaluation (>= 80% target)
node scripts/mobile_performance_test.mjs                                 # Mid-range mobile load benchmark (against port 3010)
node scripts/accessibility_audit.mjs                                     # WCAG 2.1 AA + 360px overflow audit
npm run test:e2e                                                         # Playwright end-to-end tests
npm run test:all                                                         # Full 14-stage CI pipeline
```

### Measured Verification Results
| Metric | Required | Actual Measured Result | Evidence |
|---|---|---|---|
| Coding challenges (R1) | ≥ 10 | 30 challenges (3 roles × 10) | [docs/evidence/R1/README.md](./docs/evidence/R1/README.md) |
| Labelled pairs & Accuracy (R2) | ≥ 50 / ≥ 80% | 50 pairs / 100.0% accuracy | [reports/accuracy-report.md](./reports/accuracy-report.md) |
| Live job & event sources (R3) | ≥ 1 | Remotive/Adzuna + 7 free event feeds | [docs/evidence/R3/README.md](./docs/evidence/R3/README.md) |
| Languages & 360px layout (R5) | 3 languages | en, te, hi (2,951 keys) + 0px overflow at 360px | [reports/accessibility-report.html](./reports/accessibility-report.html) |
| 200-job matching (NFR) | < 2.00s | 0.0117s avg / 0.0127s worst | [reports/performance-report.json](./reports/performance-report.json) |
| Backend coverage (NFR) | ≥ 60% | 83.97% (56/56 pytest passing) | [reports/coverage-summary.json](./reports/coverage-summary.json) |
| End-to-end tests (NFR) | ≥ 1 | 5/5 Playwright tests passing | [TESTING.md](./TESTING.md) |
| One-command setup (NFR) | 1 command | `npm run start:dev` / `docker compose up --build` | [scripts/dev-setup.mjs](./scripts/dev-setup.mjs) |

### Troubleshooting
- **Supabase sign-in error**: Ensure `apps/web/.env.local` has valid `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` values and restart the dev server.
- **Port conflicts**: Stop any running `next dev` or `uvicorn` process before running `npm run build` or `npm run test:all`.
