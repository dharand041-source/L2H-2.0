# Learn2Hire 2.0

**Learn2Hire 2.0** is an end-to-end career readiness, adaptive skill assessment, personalized learning, practice, resume analysis, interview preparation, and opportunity-tracking platform built for students, freshers, and early-career job seekers.

- **Live Application:** [https://l2-h-2-0.vercel.app/](https://l2-h-2-0.vercel.app/)
- **Source Repository:** [https://github.com/dharand041-source/L2H-2.0](https://github.com/dharand041-source/L2H-2.0)
- **Version:** `2.0.0`

---

## 1. Project Introduction

Learn2Hire 2.0 (`learn-2-hire`) brings together career exploration, diagnostic skill evaluation, curated open-access learning roadmaps, sandboxed coding practice, project milestone tracking, resume ATS compatibility analysis, mock interview simulation, curated job matching, and application lifecycle management in a single monorepo web application.

Rather than treating learning, testing, resume building, and job hunting as disconnected tools, Learn2Hire 2.0 maintains a unified candidate skill and readiness state across 12 canonical technical, hybrid, and non-technical career tracks—allowing each assessment, practice run, interview session, and application outcome to inform the user's next step.

---

## 2. Problem Statement

Students and early-career job seekers commonly face fragmented preparation workflows and recurring structural barriers:

1. **Unclear Career Direction:** Learners struggle to map broad academic subjects to concrete industry roles, competency benchmarks, and realistic day-to-day responsibilities across technical and non-technical careers.
2. **Skill Gaps & Uncalibrated Assessments:** Many platforms immediately present advanced gatekeeping tests without calibrating for a candidate's starting level, causing discouragement instead of actionable diagnostics.
3. **Lack of Practical Experience:** Theoretical familiarity rarely translates into applied debugging, system thinking, SQL querying, or role-specific case problem-solving.
4. **Difficulty Proving Skills:** Self-reported skill tags on resumes lack auditable evidence of demonstrated competence.
5. **Resume & Eligibility Misalignment:** Candidates often confuse keyword matching with hard eligibility criteria such as years of experience, degree requirements, or location constraints.
6. **Interview Readiness:** Freshers and students frequently lack structured practice across technical depth, system design, behavioral STAR responses, and spoken articulation.
7. **Fragmented Opportunity Discovery & Tracking:** Finding verified entry-level or regional opportunities and tracking application stages, rejections, and follow-ups across spreadsheets makes it difficult to learn from application outcomes.

---

## 3. Our Proposed Solution

Learn2Hire 2.0 addresses these challenges with a unified, evidence-oriented candidate portal:

- **Role-Centric Blueprints:** Defines competency requirements (`L0`–`L5`) across 12 career roles spanning Software Engineering, Data/AI, DevOps, Cybersecurity, Product Management, UI/UX Design, Digital Marketing, and Talent Acquisition.
- **Calibrated Entry & Non-Repetitive Diagnostics:** Uses self-reported background signals only to set the initial assessment starting point (`BEGINNER`, `AMATEUR`, `PROFESSIONAL`), then adapts difficulty by streak and scores answers using difficulty weights (`L0` = `1.0x` up to `L5` = `3.5x`).
- **Open-Resource Remediation:** Connects identified skill gaps directly to curated, predominantly free educational resources (such as MDN Web Docs, freeCodeCamp, W3Schools, CS50, MIT OpenCourseWare, SQLBolt, and SWAYAM/NPTEL), while transparently labeling paid subscriptions.
- **Applied Practice & Portfolio Milestones:** Combines a sandboxed JavaScript/TypeScript runner (`POST /api/practice/execute`), role-tailored practice tracks, and milestone-based projects to build a candidate skill evidence ledger.
- **Transparent Resume & Opportunity Evaluation:** Separates 9-dimension ATS keyword/structure scoring from deterministic eligibility checks, pairs listings with weighted match breakdowns, and links application outcomes back into retraining.

---

## 4. Our Team's Innovation

Our core design centers on connecting every module into a single continuous career loop:

```text
DISCOVER → ASSESS → ANALYZE → LEARN → PRACTICE → ENHANCE CV & INTERVIEW → PREPARE & MATCH
   ▲                                                                                 │
   └───────────────────────── CLOSED-LOOP RETRAINING & REASSESSMENT ─────────────────┘
```

### How the Modules Connect in Code

1. **DISCOVER (`/careers`, `/app/career/discover`, `/onboarding`):** Candidates select a target role from `CAREER_ROLES_CATALOG` (`apps/web/src/lib/data/careers-data.ts`). Changing or selecting a role initializes role-scoped skill benchmarks in `useCandidateState` (`apps/web/src/lib/data/state-store.ts`) and tracks per-role history to prevent cross-role contamination.
2. **ASSESS (`/app/assessments/baseline`, `/app/assessments/[id]`):** `calculateInitialEntryLevel()` and `generateAdaptiveBlueprint()` (`apps/web/src/lib/assessment/`) synthesize a role-specific test plan from the 66-item `UNIVERSAL_QUESTION_BANK`, while `filterEligibleQuestions()` enforces SHA-256 prompt/option deduplication (`computeNormalizedHash()`), a 3-question `questionFamily`/`variantGroupId` cooldown, and a max-2 consecutive subtopic cap.
3. **ANALYZE (`/app/skill-analysis`, `/app/assessments/[id]/results`):** `evaluateAssessmentSession()` computes difficulty-weighted accuracy, assigns `L0`–`L5` levels per required skill, calculates numeric gaps (`requiredLevel - currentLevel`), and feeds `calculateReadinessScore()` (60% skill progress + 40% assessment score).
4. **LEARN (`/app/learning`, `/app/learning/roadmap`, `/api/curriculum/personalized`):** `generateCareerRoadmap()` (`apps/web/src/lib/roadmap/roadmap-engine.ts`) and `curriculum-engine.ts` generate prerequisite-enforced DAG roadmaps and weekly study plans tailored to the user's missing skills and mode (`BEGINNER`, `AMATEUR`, `PROFESSIONAL`).
5. **PRACTICE (`/app/practice/*`, `/app/projects/*`, `/app/skill-proof/*`):** Coding practice executes assertions inside an isolated Node `vm` context (`apps/web/src/lib/execution/sandbox-service.ts`) with static safety pattern checks and timeout guards, recording verified evidence back into `state-store.ts` and Supabase `user_skills`.
6. **ENHANCE CV & INTERVIEW (`/app/resume/*`, `/app/interview/*`):** `ResumeStore` deduplicates uploaded/pasted revisions by normalized SHA-256 hash; `calculateATSAnalysis()` scores resumes across 9 weighted dimensions (`ATS-L2H-2026.1`), while `evaluateEligibility()` checks hard thresholds separately. `interview-intelligence.ts` and `SpeechRecognitionService` drive technical, system design, and STAR behavioral rounds with rule-based follow-ups and rubric scorecards.
7. **PREPARE & MATCH (`/app/opportunities/*`, `/app/applications/*`, `/app/improve/*`):** `OpportunityMatcher` ranks curated listings with explainable match percentages (`35%` role alignment, `40%` required skills, `15%` experience, `10%` location), `ApplicationStore` tracks applications across Kanban and timeline states with explicit outcome provenance, and `/app/improve` routes gaps back to retraining and reassessment.

---

## 5. Core Features

### Implemented & Working Features

| Module | Key Routes | Implementation Status & Details |
|---|---|---|
| **Career Atlas & Role Details** | `/careers`, `/careers/[slug]`, `/app/career/discover`, `/app/career/goals`, `/app/career/[slug]` | **Working.** Search and filter 12 career roles across `TECHNICAL`, `NON_TECHNICAL`, and `HYBRID` tracks with `L1`–`L5` competency specs, responsibilities, interview topics, and active goal selection. |
| **Skill Assessments & Skill Analysis** | `/app/assessments`, `/app/assessments/baseline`, `/app/assessments/[id]`, `/app/assessments/[id]/results`, `/app/skill-analysis` | **Working.** Entry calibration questionnaire, adaptive difficulty stepping (`adaptDifficulty()`), anti-repetition question selection, difficulty-weighted scoring, and skill gap dashboard. |
| **Aptitude, Logical & Verbal Practice** | `/app/practice/aptitude`, `/app/practice/logical`, `/app/practice/verbal` | **Working (Catalog-backed).** Interactive cognitive reasoning and aptitude drills sourced from the question bank. |
| **Practice Arena (Coding & Role Tracks)** | `/app/practice`, `/app/practice/coding`, `/app/practice/dsa`, `/app/practice/debugging`, `/app/practice/role`, `/app/practice/company`, `/app/practice/history` | **Working (JS/TS Sandbox + Rubric).** Coding lab calls `POST /api/practice/execute` to run JavaScript assertions inside a Node `vm` sandbox (`sandbox-service.ts`) and updates skill evidence. Role challenges evaluate scenario rubrics via `practice-engine.ts`. |
| **Personalized Learning & DAG Roadmaps** | `/resources`, `/app/learning`, `/app/learning/roadmap`, `/app/learning/courses`, `/app/learning/lessons`, `/app/learning/resources`, `/app/learning/practice`, `/app/learning/progress`, `/app/learning/bookmarks`, `/app/learning/weak-topics` | **Working.** Dynamic roadmap generation via `GET /api/curriculum/personalized`, DAG prerequisite ordering, weekly plans, and curated external resource links. |
| **Projects & Skill Proof** | `/app/projects`, `/app/projects/recommended`, `/app/projects/my-projects`, `/app/projects/[id]`, `/app/projects/[id]/workspace`, `/app/projects/[id]/submit`, `/app/skill-proof/*` | **Working (Client/Catalog-backed).** Role-aligned project briefs, milestone workspaces, deliverable submission forms, and verified skills/evidence/certificates views. |
| **Resume Studio & ATS Analyzer** | `/app/resume`, `/app/resume/builder`, `/app/resume/versions`, `/app/resume/analyzer`, `/app/resume/job-match`, `/app/resume/history` | **Working (Text-based parsing).** Resume builder, checksum-deduplicated version history, 9-dimension ATS scoring (`30/10/15/10/10/10/5/5/5`), and separate hard-constraint eligibility evaluation. |
| **Interview Preparation** | `/app/interview`, `/app/interview/mock`, `/app/interview/technical`, `/app/interview/behavioral`, `/app/interview/hr`, `/app/interview/communication`, `/app/interview/role`, `/app/interview/company`, `/app/interview/history`, `/app/interview/[id]` | **Working (Deterministic + Web Speech API).** Role/difficulty-calibrated questions, browser microphone speech-to-text (`InterviewVoiceInput`) with editable text fallback, contextual follow-ups, and 4-factor rubric scoring. |
| **Opportunities & Application Tracker** | `/app/opportunities/*`, `/app/applications`, `/app/applications/kanban`, `/app/applications/timeline`, `/app/applications/[id]` | **Working (Curated Catalog + Persistence).** 11 curated listings (including Tamil Nadu IT hubs, remote, and fresher roles), `OpportunityMatcher` scoring, eligibility breakdown, Kanban board, chronological timeline, and Supabase `applications` sync. |
| **Closed-Loop Improvement & Analytics** | `/app/improve/*`, `/app/analytics`, `/validation`, `/app/validation` | **Working.** Retraining and reassessment routing, longitudinal readiness KPIs, and an interactive Validation Lab running 12 deterministic subsystem checks. |

### Partially Implemented / Scaffolded Features

- **SQL Practice (`/app/practice/sql`):** Provides an interactive SQL query editor UI, but currently returns a static sample result table on execution rather than running queries against a live SQL engine.
- **FastAPI Backend Service (`apps/api`):** Implements FastAPI routing, Pydantic contracts, static code safety checks, and provider interfaces (`AIProvider`, `CareerDataProvider`, `JobProvider`), but endpoints currently return sample/mock responses rather than live database queries or external API calls.
- **Registered Route Constants Without Dedicated Pages:** `apps/web/src/lib/routes.ts` declares helper route entries such as `/app/career/compare`, `/app/career/atlas`, `/app/career/recommended`, `/app/career/saved`, `/app/assessments/history`, `/app/projects/[id]/evaluation`, and `/app/analytics/skills` that do not yet have corresponding `page.tsx` files implemented.

---

## 6. AI Integration

Learn2Hire 2.0 takes a transparent approach to intelligence features, distinguishing between currently active deterministic/browser-native engines and scaffolded LLM provider adapters:

### Active Today
- **Adaptive Assessment & Blueprint Synthesis (`apps/web/src/lib/assessment/`):** Uses heuristic calibration (`calculateInitialEntryLevel`), streak-based difficulty stepping (`adaptDifficulty`), SHA-256 anti-repetition hashing (`computeNormalizedHash`), and difficulty-weighted diagnostic scoring (`evaluateAssessmentSession`).
- **Next Best Action & Roadmap Sequencing (`state-store.ts`, `roadmap-engine.ts`):** Rule-based recommendation engine (`getNextBestAction()`) that inspects stage progression, readiness score, and skill gaps to direct the user to the next relevant module.
- **Contextual Interview Evaluation (`interview-intelligence.ts`):** Analyzes candidate responses for keyword/concept coverage, word-count depth, and structural markers (`because`, `first`, `trade-off`, `however`), injecting targeted follow-up questions (e.g., caching/Redis, SQL locking/isolation, message queues/DLQ, or observability SLIs/SLOs) and computing 4-dimension scores (Technical Correctness, Communication, Problem Solving, Structural Clarity).
- **Browser Voice Transcription (`apps/web/src/lib/speech/`):** Uses the browser-native Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) with `getUserMedia` permission probing, interim/final transcript callbacks, and automatic fallback to text input when unavailable.
- **Deterministic ATS & Eligibility Engines (`apps/web/src/lib/resume/`):** Keyword/structure parsing (`resume-parser.ts`), 9-dimension weighted compatibility scoring (`ats-engine.ts`), and threshold eligibility verification (`eligibility-engine.ts`).

### Scaffolded for External LLM & Voice Providers
- `apps/api/app/providers/ai.py` defines an abstract `AIProvider` interface (`analyze_skill_gaps`, `generate_question_variation`, `evaluate_interview_response`, `match_job_eligibility`) alongside `MockAIAdapter` for deterministic local/CI execution.
- `.env.example` includes configuration slots for `AI_PROVIDER_DEFAULT=gemini`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY`, `OLLAMA_BASE_URL`, `ELEVENLABS_API_KEY`, and `DEEPGRAM_API_KEY`, which are not yet connected to live external model calls in the current deployment.

---

## 7. Technology Stack

| Layer | Technologies Used |
|---|---|
| **Frontend Framework** | Next.js `14.2.24` (App Router), React `18.3.1`, TypeScript `5.7.3` |
| **Styling & Motion** | Tailwind CSS `3.4.17`, PostCSS, Autoprefixer, Framer Motion `11.18.2`, GSAP `3.15.0`, Lucide React `0.475.0`, `clsx`, `tailwind-merge` |
| **Validation & Contracts** | Zod `3.24.2` (`@learn2hire/validation`), TypeScript DTOs (`@learn2hire/types`), Pydantic `>=2.6.0` |
| **Backend API (Scaffold)** | Python `>=3.11`, FastAPI `>=0.110.0`, Uvicorn `>=0.28.0`, `pydantic-settings`, `httpx`, `asyncpg`, `redis` |
| **Database & Auth** | Supabase (`@supabase/supabase-js ^2.117.1`, `@supabase/ssr ^0.12.7`), PostgreSQL with `pgvector` and Row-Level Security (RLS) |
| **Monorepo & Tooling** | npm Workspaces (`apps/*`, `packages/*`), `concurrently`, ESLint (`eslint-config-next`), `tsx` (via `npx`) |
| **Testing** | Node.js / `tsx` verification scripts, `pytest` + `pytest-asyncio`, Python `unittest` |
| **Hosting** | Vercel (Frontend & Next.js Route Handlers) |

---

## 8. System Architecture

Learn2Hire 2.0 is structured as an npm-workspaces monorepo combining a Next.js web application, shared TypeScript packages, SQL database migrations, and a FastAPI service scaffold:

```text
┌───────────────────────────────────────────────────────────────────────────┐
│                         Browser / Client Layer                            │
│  Next.js App Router UI  •  Web Speech API  •  localStorage Cache          │
└───────────────────────────────┬──────────────────────────┬────────────────┘
                                │                          │
                                ▼                          ▼
┌───────────────────────────────────────────┐   ┌───────────────────────────┐
│        Next.js Server & Route Handlers    │   │      Supabase Platform    │
│  • Middleware (src/middleware.ts)         │◄──┼──► • Auth (Email/Google)  │
│  • GET /api/curriculum/personalized       │   │    • PostgreSQL + pgvector│
│  • POST /api/practice/execute (Node vm)   │   │    • Row-Level Security   │
│  • /auth/callback (PKCE code exchange)    │   └───────────────────────────┘
└───────────────────────────────┬───────────┘
                                │ (Optional / Scaffold via NEXT_PUBLIC_API_URL)
                                ▼
┌───────────────────────────────────────────┐
│       FastAPI Backend Service (apps/api)  │
│  • /health & /api/v1/{careers,assessments,│
│    skills,opportunities}                  │
│  • Abstract Providers: AI, Career, Job    │
└───────────────────────────────────────────┘
                                ▲
                                │ Shared Contracts & Tokens
┌───────────────────────────────┴───────────────────────────────────────────┐
│  packages/types  •  packages/validation  •  packages/design-system        │
│  packages/database (001–007 SQL migrations & 001 seed)                    │
└───────────────────────────────────────────────────────────────────────────┘
```

### Architectural Notes
- **Authentication & Route Protection:** `apps/web/src/middleware.ts` delegates to `updateSession()` in `apps/web/src/lib/supabase/middleware.ts`, redirecting unauthenticated requests on `/app/*` and `/onboarding` to `/auth/login`. OAuth PKCE exchanges happen in `apps/web/src/app/auth/callback/route.ts` and initialize `public.profiles`.
- **State Persistence:** `apps/web/src/lib/data/state-store.ts` persists candidate progress in `localStorage` for immediate responsiveness and synchronizes target role selection, assessment attempts, user skills, practice evidence, and job applications to Supabase tables when authenticated.
- **API Client:** `apps/web/src/lib/api-client.ts` provides a typed fetch wrapper targeting `NEXT_PUBLIC_API_URL` (default `http://localhost:8000/api/v1`) for FastAPI integration. Currently, the live Next.js application serves its interactive workflows directly via Next.js route handlers and client-side TypeScript domain engines.

---

## 9. Project Folder Structure

```text
L2H-2.0/
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
├── apps/
│   ├── api/
│   │   ├── app/
│   │   │   ├── __init__.py
│   │   │   ├── main.py
│   │   │   ├── core/
│   │   │   │   └── config.py
│   │   │   ├── domains/
│   │   │   │   ├── __init__.py
│   │   │   │   ├── assessments.py
│   │   │   │   ├── careers.py
│   │   │   │   ├── opportunities.py
│   │   │   │   └── skills.py
│   │   │   ├── providers/
│   │   │   │   ├── ai.py
│   │   │   │   ├── base.py
│   │   │   │   ├── career.py
│   │   │   │   └── job.py
│   │   │   └── schemas/
│   │   │       └── domain_schemas.py
│   │   ├── tests/
│   │   │   ├── test_api_smoke.py
│   │   │   └── test_api_unittest.py
│   │   ├── pyproject.toml
│   │   └── requirements.txt
│   └── web/
│       ├── .env.example
│       ├── .eslintrc.json
│       ├── next.config.js
│       ├── next-env.d.ts
│       ├── package.json
│       ├── postcss.config.js
│       ├── tailwind.config.ts
│       ├── tsconfig.json
│       ├── public/
│       │   ├── favicon.ico
│       │   ├── favicon.svg
│       │   └── site.webmanifest
│       └── src/
│           ├── middleware.ts
│           ├── styles/
│           │   └── globals.css
│           ├── components/
│           │   ├── interview/
│           │   ├── judge/
│           │   ├── layout/
│           │   └── ui/
│           ├── lib/
│           │   ├── api-client.ts
│           │   ├── routes.ts
│           │   ├── supabase.ts
│           │   ├── utils.ts
│           │   ├── applications/
│           │   ├── assessment/
│           │   ├── curriculum/
│           │   ├── data/
│           │   ├── execution/
│           │   ├── notifications/
│           │   ├── opportunities/
│           │   ├── practice/
│           │   ├── resume/
│           │   ├── roadmap/
│           │   ├── settings/
│           │   ├── speech/
│           │   ├── supabase/
│           │   └── validation/
│           └── app/
│               ├── layout.tsx
│               ├── page.tsx
│               ├── favicon.ico
│               ├── about/
│               ├── contact/
│               ├── ethics/
│               ├── how-it-works/
│               ├── resources/
│               ├── validation/
│               ├── careers/
│               ├── onboarding/
│               ├── auth/
│               │   ├── callback/
│               │   ├── forgot-password/
│               │   ├── login/
│               │   └── signup/
│               ├── api/
│               │   ├── curriculum/personalized/
│               │   └── practice/execute/
│               └── app/
│                   ├── layout.tsx
│                   ├── analytics/
│                   ├── applications/
│                   ├── assessments/
│                   ├── career/
│                   ├── dashboard/
│                   ├── improve/
│                   ├── interview/
│                   ├── learning/
│                   ├── notifications/
│                   ├── opportunities/
│                   ├── practice/
│                   ├── profile/
│                   ├── projects/
│                   ├── resume/
│                   ├── settings/
│                   ├── skill-analysis/
│                   ├── skill-proof/
│                   └── validation/
├── docs/
│   ├── adaptive-assessment.md
│   ├── question-engine.md
│   ├── trl4-evidence.md
│   ├── validation.md
│   └── architecture/
│       └── ARCHITECTURE_SPECIFICATION.md
├── packages/
│   ├── database/
│   │   ├── migrations/
│   │   │   ├── 001_initial_canonical_schema.sql
│   │   │   ├── 002_universal_question_engine.sql
│   │   │   ├── 003_adaptive_career_entry.sql
│   │   │   ├── 004_career_aware_practice_arena.sql
│   │   │   ├── 005_career_aware_roadmap_engine.sql
│   │   │   ├── 006_resume_ats_opportunity_engine.sql
│   │   │   └── 007_application_tracker_lifecycle.sql
│   │   ├── seeds/
│   │   │   └── 001_initial_seed.sql
│   │   ├── package.json
│   │   └── test-ddl.js
│   ├── design-system/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── index.ts
│   │       └── tokens.ts
│   ├── types/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       └── index.ts
│   └── validation/
│       ├── package.json
│       ├── tsconfig.json
│       └── src/
│           └── index.ts
└── scripts/
    ├── build-complete-question-bank.ts
    ├── generate-favicons.ts
    ├── generate-universal-bank.ts
    ├── test-adaptive-career-engine.ts
    ├── test-curriculum-engine.ts
    ├── test-master-l2h-engine.ts
    ├── test-phase0.js
    ├── test-roadmap-engine.ts
    ├── test-role-practice-arena.ts
    ├── test-role-switch-matrix.ts
    ├── test-speech-recognition.ts
    └── test-universal-question-engine.ts
```

---

## 10. Installation Requirements

- **Node.js:** `>= 20.0.0` (enforced in root `package.json`) and **npm**
- **Python:** `>= 3.11` with `pip` (required for `apps/api` and `scripts/test-phase0.js`)
- **Supabase Project:** Required for authentication and PostgreSQL persistence
- **PostgreSQL Client (`psql`) or Supabase SQL Editor:** For running SQL migrations and seeds
- **Optional:** Redis (if configuring `REDIS_URL` for `apps/api`)

---

## 11. Local Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/dharand041-source/L2H-2.0.git
   cd L2H-2.0
   ```

2. **Install Node.js workspace dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment files:**
   ```bash
   cp .env.example .env.local
   cp apps/web/.env.example apps/web/.env.local
   ```
   Fill in your Supabase project credentials (never commit `.env` or `.env.local`).

4. **Set up Python dependencies (optional, for the FastAPI service & Python tests):**
   ```bash
   python -m venv .venv
   # Windows PowerShell: .venv\Scripts\Activate.ps1
   # macOS/Linux: source .venv/bin/activate
   pip install -r apps/api/requirements.txt
   ```

---

## 12. Environment Configuration

The repository provides templates in [`.env.example`](./.env.example) and [`apps/web/.env.example`](./apps/web/.env.example). Never expose private keys or commit actual secrets.

| Category | Variable(s) | Purpose |
|---|---|---|
| **Core App** | `NODE_ENV`, `PORT`, `NEXT_PUBLIC_APP_URL`, `API_URL`, `NEXT_PUBLIC_API_URL` | Frontend (`:3000`) and FastAPI (`:8000/api/v1`) routing |
| **Supabase Public** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser and SSR authentication client |
| **Supabase Private** | `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET` | Server-only administrative credentials (never bundle in browser) |
| **PostgreSQL** | `DATABASE_URL`, `DIRECT_URL` | Pooled runtime connection and direct DDL migration connection |
| **Redis** | `REDIS_URL`, `REDIS_TOKEN` | Redis connection settings for backend/queue extensions |
| **AI Providers** | `AI_PROVIDER_DEFAULT`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY`, `OLLAMA_BASE_URL` | Optional LLM provider selection (`gemini` default) for backend adapter extensions |
| **Career Taxonomies** | `ESCO_API_BASE_URL`, `ONET_API_USERNAME`, `ONET_API_PASSWORD`, `ONET_API_BASE_URL` | ESCO and O*NET occupational API configuration |
| **Job Feeds** | `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `ADZUNA_COUNTRY`, `JOOBLE_API_KEY`, `THE_MUSE_API_KEY`, `REMOTIVE_API_BASE_URL` | External opportunity provider keys |
| **Voice** | `VOICE_PROVIDER_DEFAULT`, `ELEVENLABS_API_KEY`, `DEEPGRAM_API_KEY` | Voice mode configuration (`webspeech` default) |
| **Security & Telemetry** | `SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `LOG_LEVEL`, `ADMIN_SECRET_KEY`, `RATE_LIMIT_MAX_REQUESTS_PER_MINUTE` | Logging, admin key, and rate-limit configuration |

For running only the Next.js web app locally with Supabase Auth, `apps/web/.env.example` requires:
```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```
(`NEXT_PUBLIC_SUPABASE_ANON_KEY` is also supported as a fallback in `apps/web/src/lib/supabase/client.ts` and `server.ts`.)

---

## 13. Database Setup

### Migrations & Seeds
Versioned PostgreSQL DDL scripts live in `packages/database/migrations/` and should be applied in numerical order (`001` through `007`), followed by the baseline seed file:

1. `packages/database/migrations/001_initial_canonical_schema.sql` — Core tables (`profiles`, `education`, `experience`, `career_categories`, `career_roles`, `skills`, `user_skills`, `skill_evidence`, `skill_gaps`, `questions`, `assessment_attempts`, `learning_paths`, `practice_challenges`, `projects`, `companies`, `interview_sessions`, `resume_versions`, `opportunities`, `applications`, `notifications`, `audit_logs`, etc.) and Row-Level Security (RLS) policies.
2. `packages/database/migrations/002_universal_question_engine.sql` — Universal question bank metadata and non-repetition fields.
3. `packages/database/migrations/003_adaptive_career_entry.sql` — Candidate entry calibration fields.
4. `packages/database/migrations/004_career_aware_practice_arena.sql` — Career-scoped practice categories and telemetry.
5. `packages/database/migrations/005_career_aware_roadmap_engine.sql` — Roadmap DAG nodes, phases, and completion tracking.
6. `packages/database/migrations/006_resume_ats_opportunity_engine.sql` — Resume version checksums, ATS analyses, and opportunity matching tables.
7. `packages/database/migrations/007_application_tracker_lifecycle.sql` — Application lifecycle status states and event audit trails.
8. `packages/database/seeds/001_initial_seed.sql` — Baseline career categories, roles, skills, resource providers, and company patterns.

You can apply these scripts via the Supabase SQL Editor or `psql "$DIRECT_URL" -f <file.sql>`.

### Authentication Setup (Supabase)
- Enable **Email/Password** and **Google OAuth** in your Supabase Authentication providers.
- Configure the OAuth redirect URL to `<your-app-origin>/auth/callback` (e.g., `http://localhost:3000/auth/callback` for local development and `https://l2-h-2-0.vercel.app/auth/callback` for production).
- On callback (`apps/web/src/app/auth/callback/route.ts`), the server exchanges the PKCE code for a session and upserts the initial row in `public.profiles`.

---

## 14. Running the Application

Run from the repository root (`L2H-2.0/`):

```bash
# Start Next.js web frontend only (http://localhost:3000)
npm run dev

# Start FastAPI backend only (http://localhost:8000)
npm run dev:api

# Start both frontend and backend concurrently
npm run dev:all

# Production build across workspaces
npm run build

# Lint and typecheck across workspaces
npm run lint
npm run typecheck
```

---

## 15. Testing

The repository includes CLI test suites in `scripts/`, DDL verification in `packages/database/`, Python API tests in `apps/api/tests/`, and an interactive in-app Validation Lab.

### Workspace & Engine Verification Scripts
```bash
# Phase 0 architecture, color tokens, DDL, and Python unittest checks
npm run test:phase0

# Universal question bank & blueprint verification
npm run test:universal

# Role-scoped practice arena verification
npm run test:practice

# Personalized roadmap DAG verification
npm run test:roadmap

# Master cross-engine verification suite
npm run test:master
```

### Additional Standalone Scripts (`npx tsx` / `node` / `python`)
```bash
npx tsx scripts/test-adaptive-career-engine.ts
npx tsx scripts/test-curriculum-engine.ts
npx tsx scripts/test-role-switch-matrix.ts
npx tsx scripts/test-speech-recognition.ts
node packages/database/test-ddl.js
python apps/api/tests/test_api_unittest.py
```

### Python API Tests (`apps/api`)
```bash
cd apps/api
pytest
```

### In-App Validation Lab
Visit `/validation` (public) or `/app/validation` (authenticated) in the running web app to execute the 12 interactive subsystem verification checks (`TEST-001` through `TEST-012`) directly in the browser.

---

## 16. Security

### Implemented Practices
- **Session & Route Protection:** Next.js middleware (`apps/web/src/middleware.ts`) checks Supabase auth cookies and validates sessions server-side before allowing access to `/app/*` and `/onboarding`.
- **Safe Redirect Handling:** `auth/callback/route.ts` and `supabase/middleware.ts` sanitize `next` redirect paths to prevent open-redirect vulnerabilities.
- **Database Row-Level Security (RLS):** Migration `001_initial_canonical_schema.sql` enables RLS across user-owned tables (`profiles`, `user_skills`, `assessment_attempts`, `applications`, `learning_paths`, etc.).
- **Sandboxed Code Execution:** `apps/web/src/lib/execution/sandbox-service.ts` inspects submitted code for disallowed Node/OS patterns (`child_process`, `fs`, `net`, `http`, `process.exit/kill/env`, `__dirname`, `__filename`) before executing inside a stripped `vm.createContext()` sandbox with a 2000–3000ms wall-time timeout guard. `apps/api/app/domains/assessments.py` also checks `/execute-code` payloads for forbidden imports/calls (`import os`, `import sys`, `subprocess`, `exec(`, `eval(`, `open(`, `fs.unlink`).
- **Secret Isolation:** Server-only variables (`SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, provider API keys) are kept out of `NEXT_PUBLIC_*` variables.

### Security Limitations
- The JavaScript/TypeScript coding sandbox runs in-process via Node `vm` with regex-based static inspection; it is suitable for controlled evaluation/demo usage, whereas high-scale untrusted multi-tenant execution would require OS/container isolation (e.g., Docker or microVMs).
- `apps/api` currently exposes scaffold endpoints without JWT authentication middleware enforced on its FastAPI routers and configures CORS regex `^https:\/\/.*\.vercel\.app$`.

---

## 17. Live Deployment

The Next.js frontend and its API route handlers (`/api/curriculum/personalized`, `/api/practice/execute`, `/auth/callback`) are deployed on Vercel:

**Live URL:** [https://l2-h-2-0.vercel.app/](https://l2-h-2-0.vercel.app/)

---

## 18. Current Limitations

1. **FastAPI Service Is a Scaffold:** Endpoints in `apps/api/app/domains/*.py` currently return structured sample responses and `MockAIAdapter` outputs; the live web application executes its core engines directly in TypeScript/Next.js and persists state to Supabase + `localStorage`.
2. **External Provider Adapters Are Stubs:** `ESCOCareerAdapter`, `ONetCareerAdapter`, `AdzunaJobAdapter`, `RemotiveJobAdapter`, and LLM integrations are defined behind abstract interfaces/env configuration rather than pulling live third-party feeds at runtime.
3. **Static SQL Practice Output:** `/app/practice/sql` renders a fixed sample output table instead of executing user SQL against a real database sandbox.
4. **Client-Side Resume Parsing Constraints:** Resume file upload in the browser reads text content directly; scanned PDFs or complex binary DOCX layouts have limited extraction fidelity compared to pasting plain text.
5. **Browser Support for Voice Input:** Live microphone speech-to-text in the interview simulator relies on the browser Web Speech API (Chrome, Edge, Safari); unsupported browsers automatically fall back to text input.
6. **Declared vs. Implemented Route Stubs:** A subset of helper paths in `apps/web/src/lib/routes.ts` (e.g., `/app/career/compare`, `/app/assessments/history`, `/app/analytics/skills`) do not yet have dedicated `page.tsx` views.

---

## 19. Future Scope

Planned engineering enhancements beyond the current hackathon milestone include:

- Wiring `AIProvider` in `apps/api` to live Gemini / OpenAI / Anthropic / Ollama adapters for dynamic question variant generation and deeper qualitative interview/resume feedback.
- Connecting `CareerDataProvider` and `JobProvider` adapters to live ESCO, O*NET, Adzuna, and Remotive APIs with scheduled deduplication syncs.
- Upgrading `/api/practice/execute` and `/app/practice/sql` to containerized multi-language code and relational SQL sandboxes.
- Completing end-to-end Supabase table persistence across all remaining workspace modules (projects, interviews, resume versions) and building out remaining route pages such as side-by-side career comparison (`/app/career/compare`).
- Adding server-side PDF/DOCX text extraction and multi-cohort institutional pilot analytics.

---

## 20. Team Contributions

Developed collaboratively by our six-member team for **HackWith Aditya Level 2**:

| Member | Role / Focus Area | Key Contributions |
|---|---|---|
| **[Team Member 1 Name]** | **[Role / Module Ownership]** | *[Add verified contributions — e.g., System architecture, monorepo setup, database schema]* |
| **[Team Member 2 Name]** | **[Role / Module Ownership]** | *[Add verified contributions — e.g., Adaptive assessment engine, question bank, anti-repetition]* |
| **[Team Member 3 Name]** | **[Role / Module Ownership]** | *[Add verified contributions — e.g., Frontend UI/UX, design tokens, responsive navigation]* |
| **[Team Member 4 Name]** | **[Role / Module Ownership]** | *[Add verified contributions — e.g., Learning roadmaps, practice arena, code execution sandbox]* |
| **[Team Member 5 Name]** | **[Role / Module Ownership]** | *[Add verified contributions — e.g., Resume ATS & eligibility engines, opportunity matcher, application tracker]* |
| **[Team Member 6 Name]** | **[Role / Module Ownership]** | *[Add verified contributions — e.g., Interview simulator, speech recognition, validation suite & deployment]* |

---

## 21. Acknowledgements

- **Frameworks & Infrastructure:** Next.js, React, TypeScript, Tailwind CSS, Framer Motion, GSAP, FastAPI, Pydantic, Supabase (PostgreSQL & Auth), and Vercel.
- **Occupational & Educational Standards:** ESCO, O*NET, MDN Web Docs, freeCodeCamp, W3Schools, Harvard CS50, MIT OpenCourseWare, SQLBolt, and SWAYAM / NPTEL.
- **Event:** HackWith Aditya Level 2 organizers, mentors, and evaluators.
