# Real Integration & Environment Distinction Report

- **Generated**: 2026-12-20
- **Rule**: Mocked tests are strictly separated from live/local real integration results.

| Workflow | Environment Used | Classification | Notes |
|---|---|---|---|
| **R1 Coding Sandbox & Grading** | Local FastAPI + Python `-I` AST Sandbox + Temp SQLite | `REAL INTEGRATION PASS` | Real subprocess execution (`ACCEPTED` / `WRONG_ANSWER`), 30 challenges across 3 roles |
| **R2 Skill Extraction & 200-Job Matching** | Local FastAPI `matching_engine.py` | `REAL INTEGRATION PASS` | Real deterministic 60/20/20 engine, `0.0117s` avg for 200 jobs, `100.0%` on 50-pair dataset |
| **R3 Live Public Job Sync (Greenhouse/Lever/Remotive)** | Live HTTP APIs + Local SQLite | `REAL INTEGRATION PASS` | Real HTTP fetch (`46` raw → `37` unique stored; 2nd sync `0` inserted / `37` updated) |
| **R3 Live Public Event Feeds (7 free sources)** | Live HTTP APIs (`Techsnap`, `OpenHackathons`, `Hackalendar`, `Codeforces`, `CodeChef`, `HackClub`, `Devpost`) | `REAL INTEGRATION PASS` | `943` deduped upcoming events fetched live |
| **Playwright Browser E2E Suite** | Local `mock-supabase` (`127.0.0.1:54321`) + Next.js + FastAPI | `MOCK ONLY` | Tests real UI/routing/auth flow deterministically without touching live Supabase |
| **Live Supabase Auth, Profile, Resume Storage & Admin Audit** | Remote Supabase Project (`NEXT_PUBLIC_SUPABASE_URL`) | `MANUAL CONFIRMATION REQUIRED` | `apps/web/.env.local` exists locally; live synthetic learner/recruiter/admin sign-in & `COMPLETE_SUPABASE_REPAIR.sql` verification must be confirmed by the project owner |

## Required Live Supabase Setup Variables (Placeholders Only)
- Frontend (`apps/web/.env.local`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`), `NEXT_PUBLIC_APP_URL`, `L2H_API_URL`
- Backend (`apps/api` / `.env`): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `L2H_RESUME_SIGNING_SECRET`, optional `BRABBLE_API_KEY`
