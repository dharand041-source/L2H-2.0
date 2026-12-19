# L2H 2.0 — Migration Plan & Compatibility Audit

This plan preserves all existing migrations in `packages/database/migrations/` without modifying or duplicating them, and explains how the organized SQL Editor suite under `database/` safely reconciles every gap.

---

## 1. Existing Migrations Inventory (`packages/database/migrations/`)

| # | Existing File | Status | Findings |
| --- | --- | --- | --- |
| `001` | `001_initial_canonical_schema.sql` | Valid (not idempotent) | Creates 40 core tables. Missing `DROP POLICY IF EXISTS` & guarded `fk_profiles_target_role`. Left RLS disabled on `question_sources`, `assessment_blueprints`, `resource_providers`, `job_providers`. |
| `002` | `002_universal_question_engine.sql` | Valid (not idempotent) | Extends `questions` (adds `status`, **not** `is_active`). Creates `user_question_history`. `CREATE POLICY` lacks `DROP POLICY IF EXISTS`. |
| `003` | `003_adaptive_career_entry.sql` | Valid (not idempotent) | Extends `assessment_attempts` & `assessment_answers`. Creates `validation_test_runs`. Policy lacks `DROP POLICY IF EXISTS`. |
| `004` | `004_career_aware_practice_arena.sql` | Valid (idempotent) | Creates `practice_categories`; extends `practice_challenges` & `practice_attempts`. Safe `DROP POLICY IF EXISTS`. |
| `005` | `005_career_aware_roadmap_engine.sql` | Valid (idempotent) | Extends `learning_paths` & `learning_path_items`; drops NOT NULL on `skill_id`. Guarded policy blocks. |
| `006` | `006_resume_ats_opportunity_engine.sql` | **Collision Bug** | Uses `CREATE TABLE IF NOT EXISTS` for `resume_versions` & `resume_analyses`, which already existed from `001`, silently skipping new columns. Creates `job_snapshots` cleanly. |
| `007` | `007_application_tracker_lifecycle.sql` | Valid (idempotent) | Expands `applications` status lifecycle and `application_events` columns; adds `WITH CHECK` RLS. |
| `008` | `008_security_rls_and_new_modules.sql` | **Crash Bug** | Line 77 checks `questions.is_active = true`, which does **not exist** (causes SQL error). Backfills `file_size_bytes` (vs `file_size` in `006`) and misses several `006` columns. Adds `saved_careers`, `learning_bookmarks`, `ai_coach_conversations`, `ai_coach_messages`, `contact_messages`. |
| `009` | `009_opportunities_employer_and_reports.sql` | **Security Bug** | Allows `'employer'` role, adds `employer_members` & `opportunity_reports`. `FOR ALL` policy on `employer_members` lets users self-set `verification_status = 'VERIFIED'`. |
| `010–012` | *(Do not exist)* | N/A | Verified repository contains migrations `001`–`009` only. |

---

## 2. How to Apply Safely on Your Supabase Project

Because `docs/DATABASE_AUDIT.md` notes your project already has `profiles` (RLS enabled) and empty catalog tables, **do NOT re-run raw `001`–`009` directly** (since `001`–`003` fail on duplicate policies and `008` crashes on `questions.is_active`).

Instead, run the idempotent `database/` SQL Editor suite in this **exact order**:

1. `database/schema/001_extensions.sql`
2. `database/schema/002_enums.sql`
3. `database/schema/003_tables.sql`
4. `database/schema/004_relationships.sql`
5. `database/schema/005_indexes.sql`
6. `database/functions/functions.sql`
7. `database/triggers/triggers.sql`
8. `database/policies/rls_policies.sql`
9. `database/storage/storage_setup.sql` *(optional — currently commented out)*
10. `database/seeds/seed_data.sql`
11. `database/validation/database_validation.sql` *(read-only verification)*
12. `database/validation/security_validation.sql` *(read-only RLS verification)*

---

## 3. Execution Checklist

- [ ] Back up or confirm no conflicting manual tables exist in Supabase Table Editor.
- [ ] Run Step 1 (`001_extensions.sql`) — verify `uuid-ossp`, `pgcrypto`, `vector`.
- [ ] Run Step 2 (`002_enums.sql`) — confirm status message.
- [ ] Run Step 3 (`003_tables.sql`) — verify 51 tables created/updated cleanly.
- [ ] Run Step 4 (`004_relationships.sql`) — check Notices tab for any duplicate `resume_versions` notice.
- [ ] Run Step 5 (`005_indexes.sql`) — confirm success.
- [ ] Run Step 6 (`functions.sql`) — confirm 5 functions created.
- [ ] Run Step 7 (`triggers.sql`) — confirm triggers created.
- [ ] Run Step 8 (`rls_policies.sql`) — confirm RLS enabled on all 51 tables.
- [ ] Skip Step 9 (`storage_setup.sql`) unless enabling cloud PDF uploads.
- [ ] Run Step 10 (`seed_data.sql`) — confirm seed rows inserted.
- [ ] Run Step 11 (`database_validation.sql`) — verify zero `MISSING` rows.
- [ ] Run Step 12 (`security_validation.sql`) — verify **0 tables** with `rls_enabled = false`.
- [ ] Restart frontend (`apps/web`) and test Sign Up, Onboarding, Profile Save, Assessments, and Roadmap sync.
