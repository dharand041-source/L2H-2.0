# Database Guide — Supabase & PostgreSQL Schema

Learn2Hire 2.0 uses PostgreSQL managed by Supabase with Row-Level Security (RLS) so each signed-in user can only access or modify their own personal records.

## Migration Files (`packages/database/`)

Apply these SQL scripts in order inside the Supabase SQL Editor (or PostgreSQL CLI):

1. `migrations/001_initial_canonical_schema.sql` — Core tables (`profiles`, `career_roles`, `skills`, `role_skill_requirements`, `competencies`, `questions`, `assessment_sessions`, `user_skill_states`, `projects`, `project_milestones`, `project_submissions`, `project_evaluations`, `companies`, `company_patterns`, `opportunities`, `applications`, `improvement_plans`, `audit_logs`, etc.).
2. `migrations/002_phase0_foundation.sql` through `007_*.sql` — Progressive schema additions for roadmaps, practice challenges, resume analyses, and mock interviews.
3. `migrations/008_security_rls_and_new_modules.sql` — Security hardening and newer feature tables:
   - Adds `profiles.role` (`'student' | 'admin'`), `target_timeline`, `target_seniority`.
   - Adds missing `INSERT` RLS policy on `profiles` so first-time OAuth users can initialize their profile cleanly.
   - Backfills expected columns on `resume_versions` and `resume_analyses`.
   - Enables RLS policies on `project_evaluations`, `improvement_plans`, `audit_logs`, `questions`, `competencies`, `projects`, `project_milestones`, `companies`, and `company_patterns`.
   - Creates `saved_careers`, `learning_bookmarks`, `ai_coach_conversations`, `ai_coach_messages`, and `contact_messages`.
4. `seeds/001_initial_seed.sql` — Populates initial career roles, skills, competencies, projects, and sample catalog entries.

## How Privacy & Access Control Work

- **Public Catalog Data (`SELECT` allowed):** Tables like `career_roles`, `skills`, and `projects` are readable so users can browse career options.
- **Authenticated Question Bank:** `questions` requires `auth.role() = 'authenticated' AND is_active = true` so unauthenticated requests cannot dump test answer keys.
- **Strict User Ownership:** User tables (`profiles`, `saved_careers`, `learning_bookmarks`, `improvement_plans`, `ai_coach_conversations`, etc.) enforce `auth.uid() = user_id` (or `auth.uid() = id` on `profiles`).
- **Admin Audit Access:** Viewing `audit_logs` is restricted to users whose `profiles.role` equals `'admin'`.

## Checking Database Status

- If the database has not been seeded yet (`career_roles` count is `0`), client state syncing checks `career_roles` by `slug` before writing `profiles.target_role_id` so foreign-key constraint errors never crash the app.
