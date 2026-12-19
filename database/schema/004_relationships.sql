-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) — SUPABASE SQL EDITOR SUITE
-- File: database/schema/004_relationships.sql
-- Purpose: Idempotent foreign keys, UNIQUE constraints, and CHECK constraints
--          (preserving 001–009 semantics + fixing interview_sessions check)
-- Execution Order: 4 of 10
-- Compatibility: Supabase PostgreSQL 15+
-- Safety: Uses guarded `DO $$ ... $$` blocks so re-running never crashes.
-- ==============================================================================

-- Helper note:
-- Each constraint is added ONLY if a constraint with that name does not already
-- exist on the target table. For updated CHECK constraints (e.g., profiles.role,
-- applications.status, interview_sessions.session_type, questions.question_type),
-- we replace ONLY the constraint definition without touching table rows.

-- ------------------------------------------------------------------------------
-- 1. FOREIGN KEY RELATIONSHIPS (Guarded)
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  fk_defs CONSTANT JSONB := '[
    {"table":"profiles","name":"fk_profiles_target_role","sql":"FOREIGN KEY (target_role_id) REFERENCES public.career_roles(id) ON DELETE SET NULL"},
    {"table":"career_roles","name":"career_roles_category_id_fkey","sql":"FOREIGN KEY (category_id) REFERENCES public.career_categories(id) ON DELETE RESTRICT"},
    {"table":"skills","name":"skills_competency_id_fkey","sql":"FOREIGN KEY (competency_id) REFERENCES public.competencies(id) ON DELETE SET NULL"},
    {"table":"career_role_skills","name":"career_role_skills_career_role_id_fkey","sql":"FOREIGN KEY (career_role_id) REFERENCES public.career_roles(id) ON DELETE CASCADE"},
    {"table":"career_role_skills","name":"career_role_skills_skill_id_fkey","sql":"FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE CASCADE"},
    {"table":"user_skills","name":"user_skills_skill_id_fkey","sql":"FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE CASCADE"},
    {"table":"skill_evidence","name":"skill_evidence_user_skill_id_fkey","sql":"FOREIGN KEY (user_skill_id) REFERENCES public.user_skills(id) ON DELETE CASCADE"},
    {"table":"skill_gaps","name":"skill_gaps_skill_id_fkey","sql":"FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE CASCADE"},
    {"table":"questions","name":"questions_skill_id_fkey","sql":"FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE CASCADE"},
    {"table":"questions","name":"questions_source_id_fkey","sql":"FOREIGN KEY (source_id) REFERENCES public.question_sources(id) ON DELETE SET NULL"},
    {"table":"questions","name":"questions_career_role_id_fkey","sql":"FOREIGN KEY (career_role_id) REFERENCES public.career_roles(id) ON DELETE SET NULL"},
    {"table":"questions","name":"questions_competency_id_fkey","sql":"FOREIGN KEY (competency_id) REFERENCES public.competencies(id) ON DELETE SET NULL"},
    {"table":"assessment_blueprints","name":"assessment_blueprints_role_id_fkey","sql":"FOREIGN KEY (role_id) REFERENCES public.career_roles(id) ON DELETE SET NULL"},
    {"table":"assessment_attempts","name":"assessment_attempts_blueprint_id_fkey","sql":"FOREIGN KEY (blueprint_id) REFERENCES public.assessment_blueprints(id) ON DELETE CASCADE"},
    {"table":"assessment_attempts","name":"assessment_attempts_career_role_id_fkey","sql":"FOREIGN KEY (career_role_id) REFERENCES public.career_roles(id) ON DELETE SET NULL"},
    {"table":"assessment_answers","name":"assessment_answers_attempt_id_fkey","sql":"FOREIGN KEY (attempt_id) REFERENCES public.assessment_attempts(id) ON DELETE CASCADE"},
    {"table":"assessment_answers","name":"assessment_answers_question_id_fkey","sql":"FOREIGN KEY (question_id) REFERENCES public.questions(id) ON DELETE CASCADE"},
    {"table":"assessment_answers","name":"assessment_answers_career_role_id_fkey","sql":"FOREIGN KEY (career_role_id) REFERENCES public.career_roles(id) ON DELETE SET NULL"},
    {"table":"assessment_answers","name":"assessment_answers_skill_id_fkey","sql":"FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE SET NULL"},
    {"table":"user_question_history","name":"user_question_history_question_id_fkey","sql":"FOREIGN KEY (question_id) REFERENCES public.questions(id) ON DELETE SET NULL"},
    {"table":"user_question_history","name":"user_question_history_attempt_id_fkey","sql":"FOREIGN KEY (attempt_id) REFERENCES public.assessment_attempts(id) ON DELETE SET NULL"},
    {"table":"user_question_history","name":"user_question_history_career_role_id_fkey","sql":"FOREIGN KEY (career_role_id) REFERENCES public.career_roles(id) ON DELETE SET NULL"},
    {"table":"resources","name":"resources_provider_id_fkey","sql":"FOREIGN KEY (provider_id) REFERENCES public.resource_providers(id) ON DELETE RESTRICT"},
    {"table":"resources","name":"resources_skill_id_fkey","sql":"FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE CASCADE"},
    {"table":"learning_paths","name":"learning_paths_target_role_id_fkey","sql":"FOREIGN KEY (target_role_id) REFERENCES public.career_roles(id) ON DELETE CASCADE"},
    {"table":"learning_path_items","name":"learning_path_items_learning_path_id_fkey","sql":"FOREIGN KEY (learning_path_id) REFERENCES public.learning_paths(id) ON DELETE CASCADE"},
    {"table":"learning_path_items","name":"learning_path_items_skill_id_fkey","sql":"FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE CASCADE"},
    {"table":"learning_path_items","name":"learning_path_items_resource_id_fkey","sql":"FOREIGN KEY (resource_id) REFERENCES public.resources(id) ON DELETE SET NULL"},
    {"table":"practice_categories","name":"practice_categories_career_role_id_fkey","sql":"FOREIGN KEY (career_role_id) REFERENCES public.career_roles(id) ON DELETE CASCADE"},
    {"table":"practice_challenges","name":"practice_challenges_skill_id_fkey","sql":"FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE CASCADE"},
    {"table":"practice_challenges","name":"practice_challenges_career_role_id_fkey","sql":"FOREIGN KEY (career_role_id) REFERENCES public.career_roles(id) ON DELETE CASCADE"},
    {"table":"practice_challenges","name":"practice_challenges_competency_id_fkey","sql":"FOREIGN KEY (competency_id) REFERENCES public.competencies(id) ON DELETE SET NULL"},
    {"table":"practice_attempts","name":"practice_attempts_challenge_id_fkey","sql":"FOREIGN KEY (challenge_id) REFERENCES public.practice_challenges(id) ON DELETE CASCADE"},
    {"table":"practice_attempts","name":"practice_attempts_career_role_id_fkey","sql":"FOREIGN KEY (career_role_id) REFERENCES public.career_roles(id) ON DELETE CASCADE"},
    {"table":"practice_attempts","name":"practice_attempts_skill_id_fkey","sql":"FOREIGN KEY (skill_id) REFERENCES public.skills(id) ON DELETE SET NULL"},
    {"table":"projects","name":"projects_target_role_id_fkey","sql":"FOREIGN KEY (target_role_id) REFERENCES public.career_roles(id) ON DELETE CASCADE"},
    {"table":"project_milestones","name":"project_milestones_project_id_fkey","sql":"FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE"},
    {"table":"project_submissions","name":"project_submissions_project_id_fkey","sql":"FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE"},
    {"table":"project_evaluations","name":"project_evaluations_submission_id_fkey","sql":"FOREIGN KEY (submission_id) REFERENCES public.project_submissions(id) ON DELETE CASCADE"},
    {"table":"company_patterns","name":"company_patterns_company_id_fkey","sql":"FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE"},
    {"table":"interview_sessions","name":"interview_sessions_target_role_id_fkey","sql":"FOREIGN KEY (target_role_id) REFERENCES public.career_roles(id) ON DELETE CASCADE"},
    {"table":"interview_sessions","name":"interview_sessions_company_pattern_id_fkey","sql":"FOREIGN KEY (company_pattern_id) REFERENCES public.company_patterns(id) ON DELETE SET NULL"},
    {"table":"interview_feedback","name":"interview_feedback_session_id_fkey","sql":"FOREIGN KEY (session_id) REFERENCES public.interview_sessions(id) ON DELETE CASCADE"},
    {"table":"resume_analyses","name":"resume_analyses_resume_version_id_fkey","sql":"FOREIGN KEY (resume_version_id) REFERENCES public.resume_versions(id) ON DELETE CASCADE"},
    {"table":"employer_members","name":"employer_members_company_id_fkey","sql":"FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE SET NULL"},
    {"table":"opportunities","name":"opportunities_provider_id_fkey","sql":"FOREIGN KEY (provider_id) REFERENCES public.job_providers(id) ON DELETE SET NULL"},
    {"table":"opportunities","name":"opportunities_posted_by_employer_id_fkey","sql":"FOREIGN KEY (posted_by_employer_id) REFERENCES public.employer_members(id) ON DELETE SET NULL"},
    {"table":"saved_opportunities","name":"saved_opportunities_opportunity_id_fkey","sql":"FOREIGN KEY (opportunity_id) REFERENCES public.opportunities(id) ON DELETE CASCADE"},
    {"table":"applications","name":"applications_opportunity_id_fkey","sql":"FOREIGN KEY (opportunity_id) REFERENCES public.opportunities(id) ON DELETE CASCADE"},
    {"table":"applications","name":"applications_resume_version_id_fkey","sql":"FOREIGN KEY (resume_version_id) REFERENCES public.resume_versions(id) ON DELETE SET NULL"},
    {"table":"application_events","name":"application_events_application_id_fkey","sql":"FOREIGN KEY (application_id) REFERENCES public.applications(id) ON DELETE CASCADE"},
    {"table":"ai_coach_messages","name":"ai_coach_messages_conversation_id_fkey","sql":"FOREIGN KEY (conversation_id) REFERENCES public.ai_coach_conversations(id) ON DELETE CASCADE"}
  ]'::jsonb;
  rec JSONB;
BEGIN
  FOR rec IN SELECT * FROM jsonb_array_elements(fk_defs) LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_constraint c
      JOIN pg_class t ON t.oid = c.conrelid
      JOIN pg_namespace n ON n.oid = t.relnamespace
      WHERE n.nspname = 'public'
        AND t.relname = rec->>'table'
        AND c.contype = 'f'
        AND c.conname = rec->>'name'
    ) THEN
      -- Also skip if the same table already has an auto-named FK on the exact column
      IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        JOIN pg_namespace n ON n.oid = t.relnamespace
        WHERE n.nspname = 'public'
          AND t.relname = rec->>'table'
          AND c.contype = 'f'
          AND pg_get_constraintdef(c.oid) ILIKE (split_part(rec->>'sql', 'REFERENCES', 1) || '%')
      ) THEN
        EXECUTE format(
          'ALTER TABLE public.%I ADD CONSTRAINT %I %s',
          rec->>'table',
          rec->>'name',
          rec->>'sql'
        );
      END IF;
    END IF;
  END LOOP;
END $$;

-- ------------------------------------------------------------------------------
-- 2. UNIQUE CONSTRAINTS (Guarded)
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  uq_defs CONSTANT JSONB := '[
    {"table":"career_role_skills","name":"uq_career_role_skill","cols":"(career_role_id, skill_id)"},
    {"table":"user_skills","name":"uq_user_skill","cols":"(user_id, skill_id)"},
    {"table":"skill_gaps","name":"uq_user_skill_gap","cols":"(user_id, skill_id)"},
    {"table":"assessment_answers","name":"uq_attempt_question","cols":"(attempt_id, question_id)"},
    {"table":"learning_paths","name":"uq_user_target_role_path","cols":"(user_id, target_role_id)"},
    {"table":"learning_path_items","name":"uq_path_sequence","cols":"(learning_path_id, sequence_order)"},
    {"table":"project_submissions","name":"uq_user_project_submission","cols":"(user_id, project_id)"},
    {"table":"project_evaluations","name":"uq_submission_eval","cols":"(submission_id)"},
    {"table":"interview_feedback","name":"uq_session_feedback","cols":"(session_id)"},
    {"table":"saved_opportunities","name":"uq_user_saved_opp","cols":"(user_id, opportunity_id)"},
    {"table":"applications","name":"uq_user_application","cols":"(user_id, opportunity_id)"},
    {"table":"saved_careers","name":"saved_careers_user_id_career_slug_key","cols":"(user_id, career_slug)"},
    {"table":"learning_bookmarks","name":"learning_bookmarks_user_id_resource_id_key","cols":"(user_id, resource_id)"},
    {"table":"employer_members","name":"employer_members_user_id_work_email_domain_key","cols":"(user_id, work_email_domain)"}
  ]'::jsonb;
  rec JSONB;
BEGIN
  FOR rec IN SELECT * FROM jsonb_array_elements(uq_defs) LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_constraint c
      JOIN pg_class t ON t.oid = c.conrelid
      JOIN pg_namespace n ON n.oid = t.relnamespace
      WHERE n.nspname = 'public'
        AND t.relname = rec->>'table'
        AND c.contype = 'u'
        AND (
          c.conname = rec->>'name'
          OR replace(pg_get_constraintdef(c.oid), ' ', '') = 'UNIQUE' || replace(rec->>'cols', ' ', '')
        )
    ) THEN
      EXECUTE format(
        'ALTER TABLE public.%I ADD CONSTRAINT %I UNIQUE %s',
        rec->>'table',
        rec->>'name',
        rec->>'cols'
      );
    END IF;
  END LOOP;
END $$;

-- Note on `resume_versions (user_id, version_number)`:
-- Only enforce UNIQUE if existing data has no duplicate (user_id, version_number) pairs
-- (e.g. from Migration 008 backfilling DEFAULT 1 on multiple old rows).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.resume_versions'::regclass
      AND conname = 'uq_user_resume_version'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.resume_versions
      WHERE version_number IS NOT NULL
      GROUP BY user_id, version_number
      HAVING COUNT(*) > 1
    ) THEN
      ALTER TABLE public.resume_versions
        ADD CONSTRAINT uq_user_resume_version UNIQUE (user_id, version_number);
    ELSE
      RAISE NOTICE 'Skipped uq_user_resume_version because duplicate (user_id, version_number) rows exist. Renumber existing rows manually before adding.';
    END IF;
  END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 3. CHECK CONSTRAINTS (Safe upsert for updated domain lists)
-- ------------------------------------------------------------------------------

-- profiles.role (Migration 009: student | employer | admin)
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('student', 'employer', 'admin'));

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_career_track_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_career_track_check
  CHECK (career_track IN ('TECHNICAL', 'NON_TECHNICAL', 'HYBRID'));

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_readiness_score_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_readiness_score_check
  CHECK (readiness_score >= 0 AND readiness_score <= 100);

-- education & experience
ALTER TABLE public.education DROP CONSTRAINT IF EXISTS education_start_year_check;
ALTER TABLE public.education
  ADD CONSTRAINT education_start_year_check
  CHECK (start_year >= 1950 AND start_year <= 2040);

ALTER TABLE public.education DROP CONSTRAINT IF EXISTS education_check;
ALTER TABLE public.education
  ADD CONSTRAINT education_check
  CHECK (end_year IS NULL OR end_year >= start_year);

ALTER TABLE public.experience DROP CONSTRAINT IF EXISTS experience_employment_type_check;
ALTER TABLE public.experience
  ADD CONSTRAINT experience_employment_type_check
  CHECK (employment_type IN ('FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'CONTRACT', 'FREELANCE'));

-- career_categories, career_roles, career_role_skills
ALTER TABLE public.career_categories DROP CONSTRAINT IF EXISTS career_categories_track_check;
ALTER TABLE public.career_categories
  ADD CONSTRAINT career_categories_track_check
  CHECK (track IN ('TECHNICAL', 'NON_TECHNICAL', 'HYBRID'));

ALTER TABLE public.career_roles DROP CONSTRAINT IF EXISTS career_roles_track_check;
ALTER TABLE public.career_roles
  ADD CONSTRAINT career_roles_track_check
  CHECK (track IN ('TECHNICAL', 'NON_TECHNICAL', 'HYBRID'));

ALTER TABLE public.career_roles DROP CONSTRAINT IF EXISTS career_roles_market_demand_check;
ALTER TABLE public.career_roles
  ADD CONSTRAINT career_roles_market_demand_check
  CHECK (market_demand IN ('VERY_HIGH', 'HIGH', 'MODERATE', 'SPECIALIZED'));

ALTER TABLE public.career_roles DROP CONSTRAINT IF EXISTS career_roles_source_check;
ALTER TABLE public.career_roles
  ADD CONSTRAINT career_roles_source_check
  CHECK (source IN ('ESCO', 'ONET', 'BLS', 'LEARN_2_HIRE_ORIGINAL'));

ALTER TABLE public.career_role_skills DROP CONSTRAINT IF EXISTS career_role_skills_required_level_check;
ALTER TABLE public.career_role_skills
  ADD CONSTRAINT career_role_skills_required_level_check
  CHECK (required_level IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5'));

ALTER TABLE public.career_role_skills DROP CONSTRAINT IF EXISTS career_role_skills_importance_check;
ALTER TABLE public.career_role_skills
  ADD CONSTRAINT career_role_skills_importance_check
  CHECK (importance >= 0.00 AND importance <= 1.00);

-- user_skills, skill_evidence, skill_gaps
ALTER TABLE public.user_skills DROP CONSTRAINT IF EXISTS user_skills_current_level_check;
ALTER TABLE public.user_skills
  ADD CONSTRAINT user_skills_current_level_check
  CHECK (current_level IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5'));

ALTER TABLE public.user_skills DROP CONSTRAINT IF EXISTS user_skills_confidence_score_check;
ALTER TABLE public.user_skills
  ADD CONSTRAINT user_skills_confidence_score_check
  CHECK (confidence_score >= 0.00 AND confidence_score <= 1.00);

ALTER TABLE public.skill_evidence DROP CONSTRAINT IF EXISTS skill_evidence_evidence_type_check;
ALTER TABLE public.skill_evidence
  ADD CONSTRAINT skill_evidence_evidence_type_check
  CHECK (evidence_type IN ('ASSESSMENT', 'PRACTICE', 'PROJECT', 'INTERVIEW', 'RESUME_VERIFIED'));

ALTER TABLE public.skill_evidence DROP CONSTRAINT IF EXISTS skill_evidence_score_achieved_check;
ALTER TABLE public.skill_evidence
  ADD CONSTRAINT skill_evidence_score_achieved_check
  CHECK (score_achieved >= 0 AND score_achieved <= 100);

ALTER TABLE public.skill_gaps DROP CONSTRAINT IF EXISTS skill_gaps_priority_check;
ALTER TABLE public.skill_gaps
  ADD CONSTRAINT skill_gaps_priority_check
  CHECK (priority IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW'));

-- questions (Migration 002 universal types)
ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS questions_difficulty_check;
ALTER TABLE public.questions
  ADD CONSTRAINT questions_difficulty_check
  CHECK (difficulty IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5'));

ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS questions_question_type_check;
ALTER TABLE public.questions
  ADD CONSTRAINT questions_question_type_check
  CHECK (question_type IN (
    'MCQ', 'MULTI_SELECT', 'TRUE_FALSE', 'CODE_OUTPUT', 'CODE_COMPLETION',
    'CODING', 'DEBUGGING', 'SQL', 'DATABASE_DESIGN', 'API_DESIGN',
    'SYSTEM_DESIGN', 'ARCHITECTURE', 'SCENARIO', 'CASE_STUDY',
    'PROJECT_TASK', 'PRACTICAL_TASK', 'APTITUDE', 'LOGICAL_REASONING',
    'NUMERICAL_REASONING', 'DATA_INTERPRETATION', 'VERBAL_REASONING',
    'COMMUNICATION', 'BEHAVIORAL', 'ROLE_PLAY', 'PROJECT_DEFENSE',
    'TECHNICAL_INTERVIEW', 'HR_INTERVIEW', 'FOLLOW_UP', 'SHORT_ANSWER'
  ));

ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS questions_source_type_check;
ALTER TABLE public.questions
  ADD CONSTRAINT questions_source_type_check
  CHECK (source_type IN ('OFFICIAL', 'OPEN_SOURCE', 'THIRD_PARTY', 'REPORTED_EXPERIENCE', 'LEARN_2_HIRE_ORIGINAL', 'AI_GENERATED'));

ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS questions_quality_score_check;
ALTER TABLE public.questions
  ADD CONSTRAINT questions_quality_score_check
  CHECK (quality_score >= 1.00 AND quality_score <= 5.00);

-- assessment_blueprints & assessment_attempts
ALTER TABLE public.assessment_blueprints DROP CONSTRAINT IF EXISTS assessment_blueprints_assessment_type_check;
ALTER TABLE public.assessment_blueprints
  ADD CONSTRAINT assessment_blueprints_assessment_type_check
  CHECK (assessment_type IN ('BASELINE', 'TECHNICAL', 'APTITUDE', 'LOGICAL', 'ROLE', 'COMPANY_PATTERN'));

ALTER TABLE public.assessment_attempts DROP CONSTRAINT IF EXISTS assessment_attempts_status_check;
ALTER TABLE public.assessment_attempts
  ADD CONSTRAINT assessment_attempts_status_check
  CHECK (status IN ('IN_PROGRESS', 'COMPLETED', 'ABANDONED'));

ALTER TABLE public.assessment_attempts DROP CONSTRAINT IF EXISTS assessment_attempts_entry_level_check;
ALTER TABLE public.assessment_attempts
  ADD CONSTRAINT assessment_attempts_entry_level_check
  CHECK (entry_level IN ('BEGINNER', 'AMATEUR', 'PROFESSIONAL'));

ALTER TABLE public.assessment_attempts DROP CONSTRAINT IF EXISTS assessment_attempts_calibrated_level_check;
ALTER TABLE public.assessment_attempts
  ADD CONSTRAINT assessment_attempts_calibrated_level_check
  CHECK (calibrated_level IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5'));

-- resources, learning_paths, learning_path_items
ALTER TABLE public.resources DROP CONSTRAINT IF EXISTS resources_difficulty_check;
ALTER TABLE public.resources
  ADD CONSTRAINT resources_difficulty_check
  CHECK (difficulty IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5'));

ALTER TABLE public.resources DROP CONSTRAINT IF EXISTS resources_content_type_check;
ALTER TABLE public.resources
  ADD CONSTRAINT resources_content_type_check
  CHECK (content_type IN ('COURSE', 'DOCUMENTATION', 'TUTORIAL', 'VIDEO', 'INTERACTIVE', 'BOOK'));

ALTER TABLE public.learning_paths DROP CONSTRAINT IF EXISTS learning_paths_progress_percent_check;
ALTER TABLE public.learning_paths
  ADD CONSTRAINT learning_paths_progress_percent_check
  CHECK (progress_percent >= 0 AND progress_percent <= 100);

ALTER TABLE public.learning_paths DROP CONSTRAINT IF EXISTS learning_paths_user_mode_check;
ALTER TABLE public.learning_paths
  ADD CONSTRAINT learning_paths_user_mode_check
  CHECK (user_mode IN ('BEGINNER', 'AMATEUR', 'PROFESSIONAL'));

ALTER TABLE public.learning_path_items DROP CONSTRAINT IF EXISTS learning_path_items_node_type_check;
ALTER TABLE public.learning_path_items
  ADD CONSTRAINT learning_path_items_node_type_check
  CHECK (node_type IN ('LEARN', 'READ', 'WATCH', 'PRACTICE', 'CODE', 'CASE_STUDY', 'PROJECT', 'QUIZ', 'ASSESSMENT', 'INTERVIEW', 'RESOURCE', 'REASSESSMENT', 'PROOF'));

ALTER TABLE public.learning_path_items DROP CONSTRAINT IF EXISTS learning_path_items_node_status_check;
ALTER TABLE public.learning_path_items
  ADD CONSTRAINT learning_path_items_node_status_check
  CHECK (node_status IN ('LOCKED', 'AVAILABLE', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED', 'RECOMMENDED', 'REASSESSMENT_REQUIRED'));

ALTER TABLE public.learning_path_items DROP CONSTRAINT IF EXISTS learning_path_items_phase_id_check;
ALTER TABLE public.learning_path_items
  ADD CONSTRAINT learning_path_items_phase_id_check
  CHECK (phase_id IN (
    'PHASE_01_FOUNDATIONS', 'PHASE_02_CORE_SKILLS', 'PHASE_03_APPLIED_PRACTICE',
    'PHASE_04_ADVANCED_SKILLS', 'PHASE_05_PROJECT_PROOF', 'PHASE_06_INTERVIEW_READINESS',
    'PHASE_07_JOB_READINESS', 'PHASE_08_CONTINUOUS_IMPROVEMENT'
  ));

-- Drop obsolete Migration 001 category check on practice_challenges (Migration 004)
ALTER TABLE public.practice_challenges DROP CONSTRAINT IF EXISTS practice_challenges_category_check;

-- projects & evaluations
ALTER TABLE public.project_submissions DROP CONSTRAINT IF EXISTS project_submissions_status_check;
ALTER TABLE public.project_submissions
  ADD CONSTRAINT project_submissions_status_check
  CHECK (status IN ('PENDING', 'EVALUATED', 'REVISION_REQUESTED'));

ALTER TABLE public.project_evaluations DROP CONSTRAINT IF EXISTS project_evaluations_overall_score_check;
ALTER TABLE public.project_evaluations
  ADD CONSTRAINT project_evaluations_overall_score_check
  CHECK (overall_score >= 0 AND overall_score <= 100);

-- interview_sessions (FIX: accepts both Migration 001 & Mock Interview Wizard roundType values!)
ALTER TABLE public.interview_sessions DROP CONSTRAINT IF EXISTS interview_sessions_session_type_check;
ALTER TABLE public.interview_sessions
  ADD CONSTRAINT interview_sessions_session_type_check
  CHECK (session_type IN (
    'TECHNICAL', 'HR', 'BEHAVIORAL', 'ROLE_SPECIFIC', 'MOCK',
    'WARM_UP', 'ROLE_TECHNICAL', 'BEHAVIORAL_STAR', 'LIVE_CODING_CASE'
  ));

ALTER TABLE public.interview_sessions DROP CONSTRAINT IF EXISTS interview_sessions_level_check;
ALTER TABLE public.interview_sessions
  ADD CONSTRAINT interview_sessions_level_check
  CHECK (level IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5'));

ALTER TABLE public.interview_sessions DROP CONSTRAINT IF EXISTS interview_sessions_status_check;
ALTER TABLE public.interview_sessions
  ADD CONSTRAINT interview_sessions_status_check
  CHECK (status IN ('IN_PROGRESS', 'COMPLETED', 'TERMINATED'));

-- resume_versions & resume_analyses
ALTER TABLE public.resume_versions DROP CONSTRAINT IF EXISTS resume_versions_file_type_check;
ALTER TABLE public.resume_versions
  ADD CONSTRAINT resume_versions_file_type_check
  CHECK (file_type IS NULL OR file_type IN ('PDF', 'DOCX', 'TXT'));

ALTER TABLE public.resume_analyses DROP CONSTRAINT IF EXISTS resume_analyses_compatibility_score_check;
ALTER TABLE public.resume_analyses
  ADD CONSTRAINT resume_analyses_compatibility_score_check
  CHECK (compatibility_score >= 0 AND compatibility_score <= 100);

ALTER TABLE public.resume_analyses DROP CONSTRAINT IF EXISTS resume_analyses_eligibility_status_check;
ALTER TABLE public.resume_analyses
  ADD CONSTRAINT resume_analyses_eligibility_status_check
  CHECK (eligibility_status IN ('ELIGIBLE', 'POTENTIALLY_ELIGIBLE', 'NOT_ELIGIBLE', 'INSUFFICIENT_DATA'));

-- opportunities, job_snapshots, employer_members, opportunity_reports
ALTER TABLE public.opportunities DROP CONSTRAINT IF EXISTS opportunities_source_check;
ALTER TABLE public.opportunities
  ADD CONSTRAINT opportunities_source_check
  CHECK (source IN ('ADZUNA', 'JOOBLE', 'THE_MUSE', 'REMOTIVE', 'EMPLOYER_CAREER_PORTAL', 'DIRECT'));

ALTER TABLE public.opportunities DROP CONSTRAINT IF EXISTS opportunities_employment_type_check;
ALTER TABLE public.opportunities
  ADD CONSTRAINT opportunities_employment_type_check
  CHECK (employment_type IN ('FULL_TIME', 'INTERNSHIP', 'APPRENTICESHIP', 'GRADUATE_TRAINEE', 'STARTUP', 'REMOTE', 'PART_TIME', 'CONTRACT'));

ALTER TABLE public.job_snapshots DROP CONSTRAINT IF EXISTS job_snapshots_category_check;
ALTER TABLE public.job_snapshots
  ADD CONSTRAINT job_snapshots_category_check
  CHECK (category IN ('JOB', 'INTERNSHIP', 'STARTUP'));

ALTER TABLE public.job_snapshots DROP CONSTRAINT IF EXISTS job_snapshots_verification_status_check;
ALTER TABLE public.job_snapshots
  ADD CONSTRAINT job_snapshots_verification_status_check
  CHECK (verification_status IN ('LIVE', 'RECENTLY_VERIFIED', 'UNCONFIRMED', 'HISTORICAL'));

ALTER TABLE public.employer_members DROP CONSTRAINT IF EXISTS employer_members_verification_status_check;
ALTER TABLE public.employer_members
  ADD CONSTRAINT employer_members_verification_status_check
  CHECK (verification_status IN ('PENDING', 'VERIFIED', 'SUSPENDED'));

ALTER TABLE public.opportunity_reports DROP CONSTRAINT IF EXISTS opportunity_reports_reason_check;
ALTER TABLE public.opportunity_reports
  ADD CONSTRAINT opportunity_reports_reason_check
  CHECK (reason IN ('SCAM', 'EXPIRED', 'MISLEADING_PAY', 'DUPLICATE', 'SPAM'));

ALTER TABLE public.opportunity_reports DROP CONSTRAINT IF EXISTS opportunity_reports_status_check;
ALTER TABLE public.opportunity_reports
  ADD CONSTRAINT opportunity_reports_status_check
  CHECK (status IN ('OPEN', 'RESOLVED', 'DISMISSED'));

-- applications lifecycle (Migration 007)
ALTER TABLE public.applications DROP CONSTRAINT IF EXISTS applications_status_check;
ALTER TABLE public.applications
  ADD CONSTRAINT applications_status_check
  CHECK (status IN (
    'SAVED', 'DRAFT', 'READY_TO_APPLY', 'APPLICATION_STARTED', 'APPLIED',
    'SCREENING', 'ASSESSMENT', 'INTERVIEW', 'OFFER', 'OFFER_ACCEPTED',
    'OFFER_DECLINED', 'REJECTED', 'WITHDRAWN', 'CLOSED', 'EXPIRED', 'UNKNOWN'
  ));

-- improvement_plans, notifications, validation_test_runs, ai_coach_messages
ALTER TABLE public.improvement_plans DROP CONSTRAINT IF EXISTS improvement_plans_trigger_type_check;
ALTER TABLE public.improvement_plans
  ADD CONSTRAINT improvement_plans_trigger_type_check
  CHECK (trigger_type IN ('ASSESSMENT_WEAKNESS', 'PRACTICE_WEAKNESS', 'PROJECT_WEAKNESS', 'INTERVIEW_WEAKNESS', 'APPLICATION_REJECTION'));

ALTER TABLE public.improvement_plans DROP CONSTRAINT IF EXISTS improvement_plans_status_check;
ALTER TABLE public.improvement_plans
  ADD CONSTRAINT improvement_plans_status_check
  CHECK (status IN ('ACTIVE', 'COMPLETED'));

ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_type_check
  CHECK (type IN ('ASSESSMENT', 'LEARNING', 'PRACTICE', 'PROJECT', 'INTERVIEW', 'JOB', 'INTERNSHIP', 'APPLICATION', 'IMPROVEMENT', 'SYSTEM'));

ALTER TABLE public.validation_test_runs DROP CONSTRAINT IF EXISTS validation_test_runs_status_check;
ALTER TABLE public.validation_test_runs
  ADD CONSTRAINT validation_test_runs_status_check
  CHECK (status IN ('PASS', 'FAIL', 'SKIPPED'));

ALTER TABLE public.ai_coach_messages DROP CONSTRAINT IF EXISTS ai_coach_messages_role_check;
ALTER TABLE public.ai_coach_messages
  ADD CONSTRAINT ai_coach_messages_role_check
  CHECK (role IN ('user', 'assistant'));

SELECT 'L2H 2.0 foreign keys, unique constraints, and check constraints verified.' AS status;
