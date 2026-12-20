# Learn-2-Hire 2.0 — System Architecture

## High-Level Architecture

```mermaid
flowchart TB
    A[Learner]
    B[Recruiter]
    C[Administrator]

    A --> D
    B --> D
    C --> D

    D["Next.js 14 App Router (en / te / hi)"]
    D --> E["Supabase SSR Auth & Middleware"]
    D --> F["FastAPI Backend (/api/v1/*)"]

    F --> G["Resume Processor (PDF/DOCX/TXT)"]
    F --> H["Skill Gap & Roadmap Engine"]
    F --> I["R2 Job Matching Engine (60/20/20)"]
    F --> J["R1 Sequential Coding Sandbox"]
    F --> K["R3 Jobs & Multi-Source Events"]
    F --> L["R4 RBAC & Audit Logging"]

    G --> M["Canonical Skill Catalog (ESCO)"]
    M --> I

    J --> N["Python -I / JS AST Firewall"]
    N --> O["Hidden Test Grading"]
    O --> P["Verified Skill Badges"]
    P --> I

    K --> Q["Remotive / Adzuna / Techsnap / Devpost / Codeforces"]
    I --> H

    F --> S[("Supabase PostgreSQL + SQLite R1/R2 Store")]
    G --> T["Private Resume Storage (60s Signed URLs)"]
    L --> S

    D --> U["next-intl (English, Telugu, Hindi)"]
    D --> V["Web Speech API TTS (en-IN, te-IN, hi-IN)"]
```

## Repository Topology

- `apps/web/`: Next.js 14 frontend, `next-intl` locale routing (`/[locale]/...`), Supabase SSR middleware, Vitest & Playwright suites.
- `apps/api/`: FastAPI backend (`app/main.py`, `app/domains/*`, `app/r2/*`, `app/services/*`, `eval/evaluate_r2.py`, `tests/*`).
- `packages/`: Shared `@learn2hire/design-system`, `@learn2hire/types`, `@learn2hire/validation`, and `@learn2hire/database` (39-table canonical DDL + RLS).
- `scripts/`: Setup, benchmark, mobile perf, accessibility audit, and test orchestration scripts.
- `docs/` & `reports/`: Architecture specs, Phase-2 evidence, screenshots, and generated JSON/HTML/Markdown evaluation reports.
