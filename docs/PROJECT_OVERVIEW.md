# Learn2Hire 2.0 — Project Overview

Learn2Hire 2.0 is a full-stack web platform designed to help students, graduates, and career switchers move step by step from choosing a career goal to proving their skills and preparing for real jobs.

## What Problem It Solves

Many job seekers study random tutorials without knowing which skills a role actually expects or how ready they truly are. Learn2Hire 2.0 organizes preparation into one connected cycle:

1. **Choose a Target Role:** Explore realistic career tracks, required skills, and expected proficiency levels (`L0` to `L5`).
2. **Baseline Skill Check:** Take structured assessments (technical, aptitude, logical reasoning, coding, and role-specific checks) to measure current strengths and gaps.
3. **Guided Learning & Practice:** Study topic roadmaps, run JavaScript safely in a browser sandbox, practice read-only SQL queries, and submit real projects.
4. **Resume & Interview Prep:** Organize resume versions and practice structured interviews with clear feedback.
5. **Opportunities & Improvement Loop:** Track applications, review readiness analytics, and turn weak areas into focused follow-up practice.

## Main Building Blocks

| Area | Folder | Technology | Purpose |
| :--- | :--- | :--- | :--- |
| Web Frontend & Next API | `apps/web` | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS | Public pages, authenticated student portal (`/app/*`), Supabase auth routes, and AI coach/contact API routes |
| Backend Service | `apps/api` | FastAPI, Pydantic, HTTPX (Python) | Domain endpoints (`/api/v1/*`) for career catalog, assessments, skill gaps, AI evaluation, and job feeds |
| Database Schema | `packages/database` | PostgreSQL + Supabase Auth + Row-Level Security | SQL migrations (`001`–`008`) and starter seed data |
| Design Tokens & Shared | `packages/design-system`, `packages/shared`, `packages/types` | TypeScript | Shared editorial palette, typography rules, and TypeScript contracts |
| Verification Scripts | `scripts` | Node.js / `tsx` | Automated test runners checking routes, databases, practice banks, and roadmap logic |

## Design & Honesty Principles

- **Editorial Light Theme:** Built around crisp ink borders (`#171714`), warm paper/cream surfaces (`#F7F5EF`, `#EBE9E1`), and distinct orange/rose/yellow accents (`#E43D12`, `#D6536D`, `#EFB11D`).
- **Transparent Data:** Readiness scores and practice feedback are computed from real inputs. When optional external keys (such as an AI provider key or Adzuna job feed key) are not set on the server, the interface tells the user honestly instead of inventing fake results.
