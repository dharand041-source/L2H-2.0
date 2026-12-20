# Learn-2-Hire 2.0 — Security & Role-Based Access Control

## Authentication & Authorization Architecture

- **Frontend Auth**: Supabase SSR (`@supabase/ssr`) with PKCE OAuth (`/auth/callback`) and route protection in `apps/web/src/middleware.ts` + `apps/web/src/lib/supabase/middleware.ts`.
- **Backend Auth (`apps/api/app/core/auth.py`)**: Verifies Bearer JWTs locally (`HS256` via `SUPABASE_JWT_SECRET`) or via Supabase `/auth/v1/user`, resolves trusted server roles (`learner`, `recruiter`, `admin`), and enforces ownership via `assert_owner_or_forbidden()`.
- **HTTP Status Enforcement**: Missing/invalid token returns `401`; unauthorized role or cross-user IDOR attempt returns `403`; exceeded rate limit returns `429` with `Retry-After`.

## Role Permission Matrix (Implemented in `r4.py`, `r2.py`, `r1.py`)

| Action | Learner | Recruiter | Admin |
|---|---|---|---|
| Edit own learner profile (`PUT /api/v1/profile/*`) | ✅ | ❌ | Policy-based |
| Upload/parse own resume (`POST /api/v1/r2/resume/parse`) | ✅ | ❌ | ❌ |
| Download/preview own private resume (`GET /api/v1/r2/resumes/{id}/download-url`) | ✅ (Owner only) | ❌ | ❌ (`allow_admin=False`) |
| Submit R1 coding challenge (`POST /api/v1/r1/submit`) | ✅ | ❌ | ❌ |
| View explicitly shared candidate portfolios (`GET /api/v1/r4/recruiter/candidates`) | ❌ | ✅ | ✅ |
| Self-elevate or change user role (`PUT /api/v1/r4/profile/role`) | ❌ (`403` + Audit) | ❌ (`403` + Audit) | ✅ |
| Assign roles (`POST /api/v1/r4/admin/roles`) | ❌ | ❌ | ✅ |
| View audit logs (`GET /api/v1/r4/admin/audit-logs`) | ❌ | ❌ | ✅ |

## Rate Limiting & Audit Logging

- **Rate Limiter (`apps/api/app/core/rate_limit.py`)**: Sliding-window limiter wired globally (`120 req/min` in `main.py`) and tightly on sensitive routes (`resume_upload`: `20/min`, `resume_download`: `30/min`, `role_change`: `15/min`, `admin_role`: `30/min`).
- **Audit Logs (`platform_store.py` `audit_logs` table)**: Records `actor_user_id`, `actor_role`, `action`, `module`, `target_resource_type`, `target_resource_id`, `result`, and `created_at` without storing passwords, tokens, or raw resume binaries.
- **Secret Management**: All private keys (`SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `L2H_RESUME_SIGNING_SECRET`, `BRABBLE_API_KEY`) stay server-side and are excluded from Git via `.gitignore`.
