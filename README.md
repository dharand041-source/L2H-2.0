# Learn2Hire 2.0

An AI-assisted, skill-verified career development platform built with **Next.js 14**, **Supabase**, **FastAPI**, and a clean **Editorial Light UI**.

Learn2Hire 2.0 helps students and job seekers turn a career goal into measurable readiness through structured assessments, browser-sandboxed coding & SQL practice, project portfolios, resume reviews, and honest opportunity tracking.

## Core Modules

- **Career Atlas & Comparisons (`/app/career/*`):** Browse career roles, required competencies (`L0`–`L5`), salary/demand signals, and side-by-side comparisons.
- **Assessments Engine (`/app/assessments/*`):** Technical, aptitude, logical reasoning, role-aligned, and company-pattern checks with session history.
- **Sandboxed Practice Arena (`/app/practice/*`):** Isolated browser Web Worker execution for JavaScript challenges plus a read-only in-memory SQL evaluator.
- **Projects & Skill Proof (`/app/projects/*`, `/app/skill-proof/*`):** Guided build milestones and verifiable skill portfolios.
- **Resume Studio & AI Career Coach (`/app/resume`, `/app/coach`):** Multi-version resume tracking and an AI coach powered by server-side Gemini/OpenAI/Groq keys.
- **Applications & Closed-Loop Improvement (`/app/opportunities`, `/app/improve/*`):** Application tracker that converts interview feedback into focused practice plans.

## Tech Stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
- **Backend API:** Python FastAPI + Pydantic + HTTPX (`apps/api`)
- **Database & Auth:** Supabase (PostgreSQL, Row-Level Security, Email & Google OAuth PKCE)

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
   For the Python API (`apps/api`), install FastAPI/Uvicorn/Pytest in your Python environment if needed (`pip install -e apps/api[dev]` or requirements).

2. **Configure environment variables:**
   Copy `.env.example` or `apps/web/.env.example` to `apps/web/.env.local` and provide your own values:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - Optional server-only keys for AI Coach (`GEMINI_API_KEY` / `OPENAI_API_KEY` / `GROQ_API_KEY`) and live jobs (`ADZUNA_APP_ID`, `ADZUNA_APP_KEY`).
   Never commit `.env.local` or secret keys.

3. **Apply Supabase database setup:**
   Run `packages/database/migrations/001` through `008` in order and `packages/database/seeds/001_initial_seed.sql` in your Supabase SQL Editor. Also configure your Google OAuth provider and redirect URLs (`/auth/callback`, `/auth/reset-password`).

4. **Start local development:**
   ```bash
   npm run dev:all
   ```
   - Web app: `http://localhost:3000`
   - FastAPI docs: `http://127.0.0.1:8000/docs`

## Documentation Index

- [Project Overview](docs/PROJECT_OVERVIEW.md)
- [Folder Structure](docs/FOLDER_STRUCTURE.md)
- [Code Explanation](docs/CODE_EXPLANATION.md)
- [Application Flow](docs/APPLICATION_FLOW.md)
- [Database Guide](docs/DATABASE_GUIDE.md)
- [API Guide](docs/API_GUIDE.md)
- [Security Guide](docs/SECURITY_GUIDE.md)
- [Testing Guide](docs/TESTING_GUIDE.md)
- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md)
- [User Guide](docs/USER_GUIDE.md)
- [Known Limitations](docs/KNOWN_LIMITATIONS.md)
- [Future Improvements](docs/FUTURE_IMPROVEMENTS.md)
