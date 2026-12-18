# Database Audit — Learn2Hire 2.0

## 1. Schema Inventory
- `001_initial_canonical_schema.sql` through `007_application_tracker_lifecycle.sql` define 44 tables across identity, career taxonomy, assessments, roadmaps, practice, projects, interviews, resumes, opportunities, and lifecycle tracking.
- `008_security_rls_and_new_modules.sql` adds:
  - `profiles.role` (`student` | `admin`), `profiles.target_timeline`, `profiles.target_seniority`, and missing `INSERT` RLS policy on `profiles`.
  - Safe `ALTER TABLE` backfills for `resume_versions` and `resume_analyses` columns skipped by `006`'s `CREATE TABLE IF NOT EXISTS`.
  - RLS enforcement on `project_evaluations`, `improvement_plans`, `audit_logs`, `questions` (authenticated active read only), `competencies`, `projects`, `project_milestones`, `companies`, `company_patterns`.
  - New tables: `saved_careers`, `learning_bookmarks`, `ai_coach_conversations`, `ai_coach_messages`, `contact_messages`.

## 2. Live Supabase Inspection (`vhkpvfjtjrtfofytzrtr.supabase.co`)
- `profiles` table is reachable and protected by RLS (`0` rows returned anonymously).
- `career_roles` currently returns `0` rows anonymously — migrations `002`–`008` and `seeds/001_initial_seed.sql` should be executed in Supabase SQL Editor.
