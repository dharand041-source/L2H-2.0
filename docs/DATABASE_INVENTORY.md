# Database Inventory — Learn2Hire 2.0

Source: `packages/database/migrations/001` through `007` and `packages/database/seeds/001_initial_seed.sql`.

## 1. Tables by Domain (44 Tables Total)

- **Identity & Career Profile:** `profiles`, `education`, `experience`
- **Taxonomy & Skills:** `career_categories`, `career_roles`, `competencies`, `skills`, `career_role_skills`, `user_skills`, `skill_evidence`, `skill_gaps`
- **Assessments & Non-Repetition:** `question_sources`, `questions`, `assessment_blueprints`, `assessment_attempts`, `assessment_answers`, `user_question_history`, `validation_test_runs`
- **Learning & Practice:** `resource_providers`, `resources`, `learning_paths`, `learning_path_items`, `practice_categories`, `practice_challenges`, `practice_attempts`
- **Projects & Interviews:** `projects`, `project_milestones`, `project_submissions`, `project_evaluations`, `companies`, `company_patterns`, `interview_sessions`, `interview_feedback`
- **Resumes, Opportunities & Lifecycle:** `resume_versions`, `resume_analyses`, `job_providers`, `opportunities`, `job_snapshots`, `saved_opportunities`, `applications`, `application_events`, `improvement_plans`, `notifications`, `audit_logs`

## 2. Critical Database Issues Identified

1. **Missing `INSERT` RLS Policy on `profiles`:** `001` only creates `SELECT` and `UPDATE` policies (`001:L596-604`), which blocks client-side `upsert` if a user signs in before a profile row exists.
2. **User-Scoped Tables Missing RLS:** `project_evaluations`, `improvement_plans`, and `audit_logs` have no `ENABLE ROW LEVEL SECURITY` or user policies.
3. **Sensitive Column Exposure on `questions`:** `questions` has no RLS, so `correct_answer` could be read via PostgREST anon key if queried directly.
4. **Migration `006` Schema Collision:** `006_resume_ats_opportunity_engine.sql` uses `CREATE TABLE IF NOT EXISTS public.resume_versions` and `public.resume_analyses`, which already exist from `001`, so new columns (`version_number`, `file_name`, `checksum`, `raw_text`, `parsed_data`, `scoring_model_version`, etc.) are not added when migrations run sequentially.
5. **Missing Tables for New Modules:** `saved_careers`, `learning_bookmarks`, `ai_coach_conversations`, `ai_coach_messages`, `contact_messages`, and `role`/admin flag on `profiles` (`role TEXT DEFAULT 'student'`).
