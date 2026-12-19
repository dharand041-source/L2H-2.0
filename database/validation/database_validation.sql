-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) — SUPABASE SQL EDITOR SUITE
-- File: database/validation/database_validation.sql
-- Purpose: READ-ONLY checks for tables, columns, FKs, indexes, triggers & seeds.
-- Safe to run anytime — modifies ZERO data or schema.
-- ==============================================================================

-- 1. Verify all 51 expected public tables exist
WITH expected(table_name) AS (
  VALUES
    ('profiles'), ('education'), ('experience'),
    ('career_categories'), ('career_roles'), ('competencies'), ('skills'), ('career_role_skills'),
    ('user_skills'), ('skill_evidence'), ('skill_gaps'),
    ('question_sources'), ('questions'), ('assessment_blueprints'), ('assessment_attempts'), ('assessment_answers'), ('user_question_history'),
    ('resource_providers'), ('resources'), ('learning_paths'), ('learning_path_items'),
    ('practice_categories'), ('practice_challenges'), ('practice_attempts'),
    ('projects'), ('project_milestones'), ('project_submissions'), ('project_evaluations'),
    ('companies'), ('company_patterns'), ('interview_sessions'), ('interview_feedback'),
    ('resume_versions'), ('resume_analyses'),
    ('job_providers'), ('employer_members'), ('opportunities'), ('job_snapshots'), ('saved_opportunities'), ('opportunity_reports'),
    ('applications'), ('application_events'),
    ('improvement_plans'), ('notifications'), ('audit_logs'), ('validation_test_runs'),
    ('saved_careers'), ('learning_bookmarks'), ('ai_coach_conversations'), ('ai_coach_messages'), ('contact_messages')
)
SELECT
  e.table_name,
  CASE WHEN t.tablename IS NOT NULL THEN 'OK' ELSE 'MISSING' END AS table_status
FROM expected e
LEFT JOIN pg_tables t
  ON t.schemaname = 'public' AND t.tablename = e.table_name
ORDER BY table_status DESC, e.table_name;

-- 2. Verify critical app-compatibility columns exist
WITH expected_cols(table_name, column_name) AS (
  VALUES
    ('profiles', 'role'),
    ('profiles', 'target_career_slug'),
    ('profiles', 'onboarding_completed'),
    ('profiles', 'target_timeline'),
    ('profiles', 'target_seniority'),
    ('user_question_history', 'time_taken'),
    ('user_question_history', 'time_taken_seconds'),
    ('saved_opportunities', 'notes'),
    ('resume_versions', 'version_number'),
    ('resume_versions', 'storage_path'),
    ('resume_versions', 'file_size'),
    ('resume_versions', 'file_size_bytes'),
    ('resume_analyses', 'scoring_model_version'),
    ('resume_analyses', 'eligibility_status'),
    ('resume_analyses', 'dimensions_breakdown'),
    ('applications', 'career_role_slug'),
    ('applications', 'resume_version_id'),
    ('opportunities', 'posted_by_employer_id'),
    ('questions', 'status')
)
SELECT
  ec.table_name,
  ec.column_name,
  CASE WHEN c.column_name IS NOT NULL THEN 'OK' ELSE 'MISSING' END AS column_status
FROM expected_cols ec
LEFT JOIN information_schema.columns c
  ON c.table_schema = 'public'
  AND c.table_name = ec.table_name
  AND c.column_name = ec.column_name
ORDER BY column_status DESC, ec.table_name, ec.column_name;

-- 3. List foreign key count per table
SELECT
  conrelid::regclass AS table_name,
  COUNT(*) AS fk_count
FROM pg_constraint
WHERE contype = 'f'
  AND connamespace = 'public'::regnamespace
GROUP BY conrelid
ORDER BY conrelid::regclass::text;

-- 4. Verify installed extensions
SELECT extname, extversion
FROM pg_extension
WHERE extname IN ('uuid-ossp', 'pgcrypto', 'vector')
ORDER BY extname;

-- 5. Verify triggers exist
SELECT
  event_object_schema AS schema_name,
  event_object_table AS table_name,
  trigger_name,
  event_manipulation
FROM information_schema.triggers
WHERE event_object_schema IN ('public', 'auth')
  AND trigger_name IN (
    'on_auth_user_created',
    'trg_protect_employer_verification',
    'trg_profiles_updated_at',
    'trg_applications_updated_at',
    'trg_learning_paths_updated_at'
  )
ORDER BY event_object_schema, event_object_table, trigger_name;

-- 6. Seed row counts summary
SELECT 'resource_providers' AS table_name, COUNT(*) AS row_count FROM public.resource_providers
UNION ALL SELECT 'question_sources', COUNT(*) FROM public.question_sources
UNION ALL SELECT 'career_categories', COUNT(*) FROM public.career_categories
UNION ALL SELECT 'skills', COUNT(*) FROM public.skills
UNION ALL SELECT 'career_roles', COUNT(*) FROM public.career_roles
UNION ALL SELECT 'career_role_skills', COUNT(*) FROM public.career_role_skills
UNION ALL SELECT 'assessment_blueprints', COUNT(*) FROM public.assessment_blueprints
UNION ALL SELECT 'resources', COUNT(*) FROM public.resources
UNION ALL SELECT 'companies', COUNT(*) FROM public.companies
UNION ALL SELECT 'company_patterns', COUNT(*) FROM public.company_patterns
ORDER BY table_name;
