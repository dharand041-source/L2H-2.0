# L2H 2.0 — Supabase SQL Editor Suite (`database/`)

This folder contains a **safe, idempotent, production-ready Supabase SQL Editor bundle** built directly from an audit of the existing L2H 2.0 codebase (`apps/web/`, `apps/api/`, and `packages/database/migrations/001`–`009`).

> **Non-destructive guarantee:** None of the original files in `packages/database/migrations/` or application code were modified, dropped, or duplicated. Every SQL file here uses `IF NOT EXISTS`, guarded constraint blocks, and `ON CONFLICT` clauses.
>
> **Execution disclaimer:** These scripts were **statically verified** against the repository codebase and existing SQL migrations — they have **not** been executed against your live Supabase project (`vhkpvfjtjrtfofytzrtr.supabase.co`). Run them manually via **Supabase Dashboard → SQL Editor** following [SUPABASE_EXECUTION_GUIDE.md](./execution/SUPABASE_EXECUTION_GUIDE.md).

---

## Folder Structure

```text
database/
├── README.md                          ← You are here
├── schema/
│   ├── 001_extensions.sql             ← Step 1: uuid-ossp, pgcrypto, vector
│   ├── 002_enums.sql                  ← Step 2: Domain taxonomy reference (preserves TEXT + CHECK)
│   ├── 003_tables.sql                 ← Step 3: All 51 tables + additive app-compatibility columns
│   ├── 004_relationships.sql          ← Step 4: Guarded FKs, UNIQUEs & updated CHECK constraints
│   └── 005_indexes.sql                ← Step 5: Complete performance indexes
├── functions/
│   └── functions.sql                  ← Step 6: set_updated_at(), get_my_role(), is_admin(), handle_new_user(), employer guard
├── triggers/
│   └── triggers.sql                   ← Step 7: updated_at triggers, auth signup trigger, employer verification guard
├── policies/
│   └── rls_policies.sql               ← Step 8: Hardened RLS on all 51 public tables
├── storage/
│   └── storage_setup.sql              ← Step 9 (OPTIONAL): Private `resumes` bucket (commented until wired)
├── seeds/
│   └── seed_data.sql                  ← Step 10: Idempotent seeds + missing blueprint & 4 canonical skills
├── migrations/
│   └── migration_plan.md              ← Mapping of existing 001–009 migrations & conflicts
├── validation/
│   ├── database_validation.sql        ← Read-only schema/FK/trigger/seed checks
│   └── security_validation.sql        ← Read-only RLS & SECURITY DEFINER audit
└── execution/
    └── SUPABASE_EXECUTION_GUIDE.md    ← Beginner step-by-step Supabase SQL Editor guide
```

---

## Module → Table Architecture Map (51 Tables)

| Domain Module | Tables | Used By App Code Today? |
| --- | --- | --- |
| Identity & Auth | `profiles`, `education`, `experience` | `profiles` actively used (`auth/callback`, `onboarding`, `profile`, `admin`, `leaderboard`, `state-store`). |
| Careers & Taxonomy | `career_categories`, `career_roles`, `competencies`, `skills`, `career_role_skills` | `career_roles` actively queried (`state-store`). |
| User Skills & Gaps | `user_skills`, `skill_evidence`, `skill_gaps` | `user_skills` actively used (`state-store`, `/api/curriculum/personalized`). |
| Assessments & Anti-Repetition | `question_sources`, `questions`, `assessment_blueprints`, `assessment_attempts`, `assessment_answers`, `user_question_history` | `assessment_attempts`, `user_question_history` actively used. |
| Learning & Roadmaps | `resource_providers`, `resources`, `learning_paths`, `learning_path_items` | `learning_paths`, `learning_path_items` actively used (`roadmap/page.tsx`, `/api/curriculum/personalized`). |
| Practice Arena | `practice_categories`, `practice_challenges`, `practice_attempts` | Schema ready (UI currently runs client-side via `PracticeHistoryStore`). |
| Projects & Proof | `projects`, `project_milestones`, `project_submissions`, `project_evaluations` | Schema ready (UI currently uses `ProjectSubmissionsStore`). |
| Companies & Interviews | `companies`, `company_patterns`, `interview_sessions`, `interview_feedback` | `interview_sessions` actively used (`interview/mock/page.tsx`). |
| Resumes & ATS | `resume_versions`, `resume_analyses` | Schema unified (UI currently runs client-side via `ResumeStore`). |
| Opportunities & Employer | `job_providers`, `employer_members`, `opportunities`, `job_snapshots`, `saved_opportunities`, `opportunity_reports` | `saved_opportunities`, `opportunity_reports` actively used (`opportunity-utils.ts`). |
| Application Tracker | `applications`, `application_events` | Both actively used (`state-store.ts`). |
| Improvement / System | `improvement_plans`, `notifications`, `audit_logs`, `validation_test_runs` | `improvement_plans` actively used (`state-store.ts`). |
| Migration 008 Modules | `saved_careers`, `learning_bookmarks`, `ai_coach_conversations`, `ai_coach_messages`, `contact_messages` | `saved_careers`, `contact_messages` actively used. |

---

## Verified Fixes Included in `database/`

1. **Migration `008` crash fix:** `questions` RLS checks `status = 'ACTIVE'` instead of nonexistent `is_active = true`.
2. **Migration `001` vs `006` vs `008` collision fix:** `resume_versions` & `resume_analyses` now contain all columns from all three migrations (nullable safely for old rows).
3. **`profiles` onboarding fix:** Adds `target_career_slug` and `onboarding_completed` used by `apps/web/src/app/onboarding/page.tsx`.
4. **`saved_opportunities.notes` fix:** Adds `notes TEXT` used by `opportunity-utils.ts`.
5. **`user_question_history.time_taken_seconds` fix:** Adds column alongside `time_taken` for `state-store.ts`.
6. **`interview_sessions.session_type` fix:** Expands CHECK to accept `'WARM_UP'`, `'ROLE_TECHNICAL'`, `'BEHAVIORAL_STAR'`, `'LIVE_CODING_CASE'` sent by `interview/mock/page.tsx`.
7. **Missing seed fixes:** Seeds default `assessment_blueprints` row `60000000-0000-0000-0000-000000000001` and missing 4 canonical skills (`40000000-...-0010` to `0013`).
8. **Privilege escalation fixes:**
   - `profiles` UPDATE `WITH CHECK` prevents users from changing their own `role`.
   - `employer_members` policies + trigger prevent users from setting `verification_status = 'VERIFIED'`.
9. **Missing RLS fixes:** Enables RLS on `question_sources`, `assessment_blueprints`, `resource_providers`, `job_providers` and `user_question_history`.
10. **Automation:** Adds `set_updated_at()` triggers + `on_auth_user_created` profile bootstrap trigger (`role = 'student'`).

---

## Unresolved Issues & Assumptions (Read Before Scaling)

- **`apps/api/` (Python FastAPI):** Lists `asyncpg` in dependencies, but does **not** currently connect to PostgreSQL.
- **Unseeded catalog roles/jobs:** `careers-data.ts` and `opportunities-data.ts` define more roles/jobs than `seeds/001_initial_seed.sql` inserts. `state-store.ts` hashes unseeded IDs into synthetic UUIDs (`40000000-...`, `50000000-...`, `80000000-...`), which will fail FK checks until those rows are seeded in DB or `state-store.ts` checks existence first. (Current code wraps writes in `try/catch` / non-blocking logs.)
- **`questions.correct_answer` exposure:** Authenticated users can currently `SELECT` rows from `questions` when active. For strict exam integrity in production, avoid querying `correct_answer` from browser clients (grade server-side using `service_role` or a dedicated RPC).
- **`contact_messages` INSERT `WITH CHECK (true)`:** Intentional because the public `/contact` page accepts unauthenticated submissions. Keep Zod validation and add rate-limiting on `/api/contact`.
- **`resume_versions` `file_size` vs `file_size_bytes`:** Both columns are preserved for compatibility with `006` and `008`. Standardize on one column when wiring Supabase upload code.
- **Supabase Storage:** No file uploads use `supabase.storage` yet; `database/storage/storage_setup.sql` stays commented out until needed.
