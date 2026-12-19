-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) — SUPABASE SQL EDITOR SUITE
-- File: database/schema/003_tables.sql
-- Purpose: Complete, idempotent table creation & additive compatibility backfills
--          covering ALL 51 tables from migrations 001–009 + verified app fixes.
-- Execution Order: 3 of 10
-- Compatibility: Supabase PostgreSQL 15+
-- Safety: NEVER drops tables, NEVER truncates data, safe to re-run.
-- ==============================================================================

-- ==============================================================================
-- 1. IDENTITY, AUTH PROFILE EXTENSION, EDUCATION & EXPERIENCE
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT 'Candidate',
  headline TEXT,
  bio TEXT,
  avatar_url TEXT,
  location TEXT,
  phone TEXT,
  target_role_id UUID,
  target_career_slug TEXT,
  target_timeline TEXT,
  target_seniority TEXT,
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  role TEXT NOT NULL DEFAULT 'student',
  career_track TEXT NOT NULL DEFAULT 'TECHNICAL',
  readiness_score NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  is_public_profile BOOLEAN NOT NULL DEFAULT false,
  preferred_work_modes TEXT[] DEFAULT ARRAY['REMOTE', 'HYBRID'],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Additive compatibility columns for existing projects created from Migration 001
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'student',
  ADD COLUMN IF NOT EXISTS target_timeline TEXT,
  ADD COLUMN IF NOT EXISTS target_seniority TEXT,
  ADD COLUMN IF NOT EXISTS target_career_slug TEXT,
  ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.education (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  institution TEXT NOT NULL,
  degree TEXT NOT NULL,
  field_of_study TEXT NOT NULL,
  start_year INTEGER NOT NULL,
  end_year INTEGER,
  grade TEXT,
  is_current BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.experience (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company TEXT NOT NULL,
  title TEXT NOT NULL,
  location TEXT,
  employment_type TEXT NOT NULL DEFAULT 'FULL_TIME',
  start_date DATE NOT NULL,
  end_date DATE,
  is_current BOOLEAN NOT NULL DEFAULT false,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==============================================================================
-- 2. CAREERS, COMPETENCIES & SKILLS TAXONOMY
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.career_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  track TEXT NOT NULL DEFAULT 'TECHNICAL',
  icon TEXT,
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.career_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  track TEXT NOT NULL DEFAULT 'TECHNICAL',
  industry TEXT NOT NULL,
  average_salary_usd NUMERIC(10,2),
  market_demand TEXT NOT NULL DEFAULT 'HIGH',
  tasks TEXT[] NOT NULL DEFAULT '{}',
  education_requirements TEXT[] NOT NULL DEFAULT '{}',
  source TEXT NOT NULL DEFAULT 'LEARN_2_HIRE_ORIGINAL',
  source_id TEXT,
  source_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.competencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  category TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  competency_id UUID,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  description TEXT,
  is_technical BOOLEAN NOT NULL DEFAULT true,
  embedding vector(1536)
);

CREATE TABLE IF NOT EXISTS public.career_role_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  career_role_id UUID NOT NULL,
  skill_id UUID NOT NULL,
  required_level TEXT NOT NULL,
  importance NUMERIC(3,2) NOT NULL DEFAULT 1.00,
  source TEXT NOT NULL DEFAULT 'LEARN_2_HIRE_ORIGINAL'
);

-- ==============================================================================
-- 3. USER SKILLS, EVIDENCE GRAPH & SKILL GAPS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.user_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL,
  current_level TEXT NOT NULL DEFAULT 'L1',
  confidence_score NUMERIC(3,2) NOT NULL DEFAULT 0.50,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  evidence_count INTEGER NOT NULL DEFAULT 0,
  last_assessed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.skill_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_skill_id UUID NOT NULL,
  evidence_type TEXT NOT NULL,
  reference_id UUID NOT NULL,
  score_achieved NUMERIC(5,2) NOT NULL,
  weight NUMERIC(3,2) NOT NULL DEFAULT 1.00,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT
);

CREATE TABLE IF NOT EXISTS public.skill_gaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL,
  required_level TEXT NOT NULL,
  current_level TEXT NOT NULL,
  gap_steps INTEGER NOT NULL DEFAULT 1,
  priority TEXT NOT NULL DEFAULT 'HIGH',
  recommended_action TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==============================================================================
-- 4. ASSESSMENTS, UNIVERSAL QUESTION ENGINE & ANTI-REPETITION
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.question_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  url TEXT,
  license TEXT NOT NULL,
  is_redistributable BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  skill_id UUID NOT NULL,
  topic TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  question_type TEXT NOT NULL,
  prompt TEXT NOT NULL,
  options JSONB,
  correct_answer JSONB NOT NULL,
  explanation TEXT NOT NULL,
  distractor_explanations JSONB,
  concept_tested TEXT NOT NULL,
  source_id UUID,
  source_type TEXT NOT NULL DEFAULT 'LEARN_2_HIRE_ORIGINAL',
  source_url TEXT,
  quality_score NUMERIC(3,2) NOT NULL DEFAULT 4.50,
  usage_count INTEGER NOT NULL DEFAULT 0,
  -- Migration 002 universal taxonomy columns:
  career_role_id UUID,
  competency_id UUID,
  subtopic TEXT,
  target_level TEXT DEFAULT 'L2',
  question_family TEXT,
  question_variant TEXT,
  solution TEXT,
  evaluation_data JSONB DEFAULT '{}'::jsonb,
  expected_time_seconds INTEGER DEFAULT 60,
  points INTEGER DEFAULT 10,
  source_name TEXT,
  source_year INTEGER,
  source_company TEXT,
  source_confidence TEXT DEFAULT 'HIGH',
  originality_status TEXT DEFAULT 'ORIGINAL_L2H',
  fingerprint TEXT,
  normalized_hash TEXT,
  variant_group_id TEXT,
  status TEXT DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS career_role_id UUID,
  ADD COLUMN IF NOT EXISTS competency_id UUID,
  ADD COLUMN IF NOT EXISTS subtopic TEXT,
  ADD COLUMN IF NOT EXISTS target_level TEXT DEFAULT 'L2',
  ADD COLUMN IF NOT EXISTS question_family TEXT,
  ADD COLUMN IF NOT EXISTS question_variant TEXT,
  ADD COLUMN IF NOT EXISTS solution TEXT,
  ADD COLUMN IF NOT EXISTS evaluation_data JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS expected_time_seconds INTEGER DEFAULT 60,
  ADD COLUMN IF NOT EXISTS points INTEGER DEFAULT 10,
  ADD COLUMN IF NOT EXISTS source_name TEXT,
  ADD COLUMN IF NOT EXISTS source_year INTEGER,
  ADD COLUMN IF NOT EXISTS source_company TEXT,
  ADD COLUMN IF NOT EXISTS source_confidence TEXT DEFAULT 'HIGH',
  ADD COLUMN IF NOT EXISTS originality_status TEXT DEFAULT 'ORIGINAL_L2H',
  ADD COLUMN IF NOT EXISTS fingerprint TEXT,
  ADD COLUMN IF NOT EXISTS normalized_hash TEXT,
  ADD COLUMN IF NOT EXISTS variant_group_id TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'ACTIVE';

CREATE TABLE IF NOT EXISTS public.assessment_blueprints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  role_id UUID,
  assessment_type TEXT NOT NULL,
  total_questions INTEGER NOT NULL DEFAULT 10,
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  passing_score NUMERIC(5,2) NOT NULL DEFAULT 70.00,
  skill_distribution JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS public.assessment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  blueprint_id UUID NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS',
  score NUMERIC(5,2) DEFAULT 0.00,
  passed BOOLEAN DEFAULT false,
  total_time_seconds INTEGER DEFAULT 0,
  -- Migration 003 adaptive calibration columns:
  career_role_id UUID,
  entry_level TEXT DEFAULT 'BEGINNER',
  calibrated_level TEXT DEFAULT 'L1',
  weighted_score NUMERIC(5,2) DEFAULT 0.00,
  readiness_score NUMERIC(5,2) DEFAULT 0.00,
  skill_scores JSONB DEFAULT '{}'::jsonb,
  question_count INTEGER DEFAULT 0,
  correct_count INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

ALTER TABLE public.assessment_attempts
  ADD COLUMN IF NOT EXISTS career_role_id UUID,
  ADD COLUMN IF NOT EXISTS entry_level TEXT DEFAULT 'BEGINNER',
  ADD COLUMN IF NOT EXISTS calibrated_level TEXT DEFAULT 'L1',
  ADD COLUMN IF NOT EXISTS weighted_score NUMERIC(5,2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS readiness_score NUMERIC(5,2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS skill_scores JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS question_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS correct_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS public.assessment_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL,
  question_id UUID NOT NULL,
  user_answer JSONB NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT false,
  time_spent_seconds INTEGER NOT NULL DEFAULT 0,
  feedback TEXT,
  -- Migration 003 columns:
  career_role_id UUID,
  difficulty TEXT DEFAULT 'L2',
  skill_id UUID,
  question_family TEXT,
  response_time_ms INTEGER DEFAULT 0,
  score NUMERIC(5,2) DEFAULT 0.00,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.assessment_answers
  ADD COLUMN IF NOT EXISTS career_role_id UUID,
  ADD COLUMN IF NOT EXISTS difficulty TEXT DEFAULT 'L2',
  ADD COLUMN IF NOT EXISTS skill_id UUID,
  ADD COLUMN IF NOT EXISTS question_family TEXT,
  ADD COLUMN IF NOT EXISTS response_time_ms INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS score NUMERIC(5,2) DEFAULT 0.00;

CREATE TABLE IF NOT EXISTS public.user_question_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id UUID,
  normalized_hash TEXT NOT NULL,
  question_family TEXT,
  variant_group_id TEXT,
  attempt_id UUID,
  career_role_id UUID,
  seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  answered_correctly BOOLEAN DEFAULT false,
  score NUMERIC(5,2) DEFAULT 0.00,
  time_taken INTEGER DEFAULT 0,
  -- App compatibility fix (`apps/web/src/lib/data/state-store.ts` sends `time_taken_seconds`):
  time_taken_seconds INTEGER DEFAULT 0
);

ALTER TABLE public.user_question_history
  ADD COLUMN IF NOT EXISTS time_taken_seconds INTEGER DEFAULT 0;

-- ==============================================================================
-- 5. LEARNING HUB, RESOURCES & DYNAMIC ROADMAP ENGINE
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.resource_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  base_url TEXT NOT NULL,
  license_type TEXT NOT NULL DEFAULT 'OPEN_ACCESS',
  allows_deep_linking BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id UUID NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT NOT NULL,
  skill_id UUID NOT NULL,
  topic TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  content_type TEXT NOT NULL,
  duration_minutes INTEGER,
  is_free BOOLEAN NOT NULL DEFAULT true,
  has_certificate BOOLEAN NOT NULL DEFAULT false,
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.learning_paths (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_role_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  progress_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  -- Migration 005 roadmap engine columns:
  roadmap_version TEXT NOT NULL DEFAULT '2026.1',
  source_version TEXT NOT NULL DEFAULT 'Industry Standards 2026',
  user_mode TEXT NOT NULL DEFAULT 'BEGINNER',
  total_nodes INTEGER NOT NULL DEFAULT 0,
  completed_nodes INTEGER NOT NULL DEFAULT 0,
  estimated_total_hours NUMERIC(6,1) NOT NULL DEFAULT 0.0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.learning_paths
  ADD COLUMN IF NOT EXISTS roadmap_version TEXT NOT NULL DEFAULT '2026.1',
  ADD COLUMN IF NOT EXISTS source_version TEXT NOT NULL DEFAULT 'Industry Standards 2026',
  ADD COLUMN IF NOT EXISTS user_mode TEXT NOT NULL DEFAULT 'BEGINNER',
  ADD COLUMN IF NOT EXISTS total_nodes INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS completed_nodes INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS estimated_total_hours NUMERIC(6,1) NOT NULL DEFAULT 0.0;

CREATE TABLE IF NOT EXISTS public.learning_path_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learning_path_id UUID NOT NULL,
  sequence_order INTEGER NOT NULL,
  skill_id UUID,
  topic TEXT NOT NULL,
  resource_id UUID,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  -- Migration 005 roadmap node columns:
  node_id TEXT,
  node_type TEXT NOT NULL DEFAULT 'LEARN',
  node_status TEXT NOT NULL DEFAULT 'LOCKED',
  phase_id TEXT NOT NULL DEFAULT 'PHASE_01_FOUNDATIONS',
  phase_title TEXT,
  prerequisites TEXT[] NOT NULL DEFAULT '{}',
  estimated_hours NUMERIC(4,1) NOT NULL DEFAULT 4.0,
  why_reason TEXT,
  current_level TEXT NOT NULL DEFAULT 'L0',
  target_level TEXT NOT NULL DEFAULT 'L4',
  gap INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE public.learning_path_items
  ADD COLUMN IF NOT EXISTS node_id TEXT,
  ADD COLUMN IF NOT EXISTS node_type TEXT NOT NULL DEFAULT 'LEARN',
  ADD COLUMN IF NOT EXISTS node_status TEXT NOT NULL DEFAULT 'LOCKED',
  ADD COLUMN IF NOT EXISTS phase_id TEXT NOT NULL DEFAULT 'PHASE_01_FOUNDATIONS',
  ADD COLUMN IF NOT EXISTS phase_title TEXT,
  ADD COLUMN IF NOT EXISTS prerequisites TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS estimated_hours NUMERIC(4,1) NOT NULL DEFAULT 4.0,
  ADD COLUMN IF NOT EXISTS why_reason TEXT,
  ADD COLUMN IF NOT EXISTS current_level TEXT NOT NULL DEFAULT 'L0',
  ADD COLUMN IF NOT EXISTS target_level TEXT NOT NULL DEFAULT 'L4',
  ADD COLUMN IF NOT EXISTS gap INTEGER NOT NULL DEFAULT 0;

-- Ensure skill_id is nullable for composite blueprint nodes (Migration 005)
ALTER TABLE public.learning_path_items
  ALTER COLUMN skill_id DROP NOT NULL;

-- ==============================================================================
-- 6. CAREER-AWARE PRACTICE ARENA
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.practice_categories (
  id TEXT PRIMARY KEY,
  career_role_id UUID NOT NULL,
  title TEXT NOT NULL,
  short_title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'Code2',
  environment TEXT NOT NULL DEFAULT 'CodeExecutionEnvironment',
  evaluation_type TEXT NOT NULL DEFAULT 'AUTOMATED_TESTS',
  skill_ids TEXT[] NOT NULL DEFAULT '{}',
  difficulty_range TEXT[] NOT NULL DEFAULT ARRAY['BEGINNER', 'EXPERT'],
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  free_learning_url TEXT,
  free_learning_provider TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.practice_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  skill_id UUID NOT NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  starter_code JSONB DEFAULT '{}'::jsonb,
  solution_code TEXT,
  test_cases JSONB DEFAULT '[]'::jsonb,
  hints TEXT[] DEFAULT '{}',
  source_url TEXT,
  -- Migration 004 role-scoping columns:
  career_role_id UUID,
  category_id TEXT,
  competency_id UUID,
  challenge_type TEXT DEFAULT 'CODING',
  target_level TEXT DEFAULT 'L2',
  environment TEXT DEFAULT 'CodeExecutionEnvironment',
  evaluation_type TEXT DEFAULT 'AUTOMATED_TESTS',
  question_family TEXT,
  variant_group_id TEXT,
  expected_time_minutes INTEGER DEFAULT 15,
  source_type TEXT DEFAULT 'LEARN_2_HIRE_ORIGINAL',
  source_name TEXT DEFAULT 'Learn-2-Hire Original',
  normalized_hash TEXT,
  status TEXT DEFAULT 'ACTIVE',
  scenario_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.practice_challenges
  ADD COLUMN IF NOT EXISTS career_role_id UUID,
  ADD COLUMN IF NOT EXISTS category_id TEXT,
  ADD COLUMN IF NOT EXISTS competency_id UUID,
  ADD COLUMN IF NOT EXISTS challenge_type TEXT DEFAULT 'CODING',
  ADD COLUMN IF NOT EXISTS target_level TEXT DEFAULT 'L2',
  ADD COLUMN IF NOT EXISTS environment TEXT DEFAULT 'CodeExecutionEnvironment',
  ADD COLUMN IF NOT EXISTS evaluation_type TEXT DEFAULT 'AUTOMATED_TESTS',
  ADD COLUMN IF NOT EXISTS question_family TEXT,
  ADD COLUMN IF NOT EXISTS variant_group_id TEXT,
  ADD COLUMN IF NOT EXISTS expected_time_minutes INTEGER DEFAULT 15,
  ADD COLUMN IF NOT EXISTS source_type TEXT DEFAULT 'LEARN_2_HIRE_ORIGINAL',
  ADD COLUMN IF NOT EXISTS source_name TEXT DEFAULT 'Learn-2-Hire Original',
  ADD COLUMN IF NOT EXISTS normalized_hash TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'ACTIVE',
  ADD COLUMN IF NOT EXISTS scenario_data JSONB DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS public.practice_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  challenge_id UUID NOT NULL,
  code_submitted TEXT,
  passed BOOLEAN NOT NULL DEFAULT false,
  test_cases_passed INTEGER NOT NULL DEFAULT 0,
  total_test_cases INTEGER NOT NULL DEFAULT 0,
  execution_time_ms INTEGER,
  score NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  -- Migration 004 role-scoping columns:
  career_role_id UUID,
  category_id TEXT,
  skill_id UUID,
  execution_result JSONB DEFAULT '{}'::jsonb,
  skill_evidence JSONB DEFAULT '{}'::jsonb,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

ALTER TABLE public.practice_attempts
  ADD COLUMN IF NOT EXISTS career_role_id UUID,
  ADD COLUMN IF NOT EXISTS category_id TEXT,
  ADD COLUMN IF NOT EXISTS skill_id UUID,
  ADD COLUMN IF NOT EXISTS execution_result JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS skill_evidence JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- ==============================================================================
-- 7. REAL-WORLD PROJECTS & MILESTONES
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_role_id UUID NOT NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  estimated_hours INTEGER NOT NULL DEFAULT 20,
  technologies TEXT[] NOT NULL DEFAULT '{}',
  competencies_tested TEXT[] NOT NULL DEFAULT '{}',
  starter_repository_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.project_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  required_deliverable TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS public.project_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL,
  github_url TEXT NOT NULL,
  live_deployment_url TEXT,
  documentation_url TEXT,
  explanation_notes TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.project_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL,
  overall_score NUMERIC(5,2) NOT NULL,
  passed BOOLEAN NOT NULL DEFAULT false,
  rubric_scores JSONB NOT NULL DEFAULT '[]'::jsonb,
  feedback_summary TEXT NOT NULL,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==============================================================================
-- 8. COMPANIES, INTERVIEW PATTERNS & MOCK INTERVIEWS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  logo_url TEXT,
  website_url TEXT,
  industry TEXT NOT NULL,
  -- Migration 009 Company Hub columns:
  company_size TEXT,
  tech_stack TEXT[] DEFAULT '{}',
  verification_tier TEXT DEFAULT 'VERIFIED_FEED'
);

ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS company_size TEXT,
  ADD COLUMN IF NOT EXISTS tech_stack TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS verification_tier TEXT DEFAULT 'VERIFIED_FEED';

CREATE TABLE IF NOT EXISTS public.company_patterns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  target_role TEXT NOT NULL,
  assessment_sections TEXT[] NOT NULL DEFAULT '{}',
  technical_topics TEXT[] NOT NULL DEFAULT '{}',
  aptitude_topics TEXT[] NOT NULL DEFAULT '{}',
  interview_rounds JSONB NOT NULL DEFAULT '[]'::jsonb,
  difficulty TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'REPORTED_EXPERIENCE',
  source_url TEXT,
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.interview_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_role_id UUID NOT NULL,
  company_pattern_id UUID,
  session_type TEXT NOT NULL,
  level TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.interview_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL,
  technical_correctness_score NUMERIC(5,2) NOT NULL,
  communication_score NUMERIC(5,2) NOT NULL,
  problem_solving_score NUMERIC(5,2) NOT NULL,
  structural_clarity_score NUMERIC(5,2) NOT NULL,
  overall_score NUMERIC(5,2) NOT NULL,
  strengths TEXT[] DEFAULT '{}',
  areas_for_improvement TEXT[] DEFAULT '{}',
  detailed_report TEXT NOT NULL,
  disclaimer TEXT NOT NULL DEFAULT 'AI interview evaluation is an educational preparatory tool and does not guarantee employment outcomes.',
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==============================================================================
-- 9. RESUMES & ATS ANALYZER (Unified 001 + 006 + 008 schema)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.resume_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  version_number INTEGER DEFAULT 1,
  title TEXT NOT NULL,
  target_role TEXT NOT NULL DEFAULT 'full-stack-developer',
  summary TEXT NOT NULL DEFAULT '',
  skills_included TEXT[] NOT NULL DEFAULT '{}',
  experience_ids UUID[] DEFAULT '{}',
  education_ids UUID[] DEFAULT '{}',
  project_ids UUID[] DEFAULT '{}',
  -- Unified Migration 006 & 008 columns:
  file_name TEXT,
  file_type TEXT,
  file_size INTEGER DEFAULT 0,
  file_size_bytes INTEGER DEFAULT 0,
  storage_path TEXT, -- Optional future private bucket path: resumes/{user_id}/{version_id}.pdf
  checksum TEXT,
  raw_text TEXT,
  parsed_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Safe additive backfill reconciling Migration 001 vs 006 vs 008 collision
ALTER TABLE public.resume_versions
  ADD COLUMN IF NOT EXISTS version_number INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS file_name TEXT,
  ADD COLUMN IF NOT EXISTS file_type TEXT,
  ADD COLUMN IF NOT EXISTS file_size INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS file_size_bytes INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS storage_path TEXT,
  ADD COLUMN IF NOT EXISTS checksum TEXT,
  ADD COLUMN IF NOT EXISTS raw_text TEXT,
  ADD COLUMN IF NOT EXISTS parsed_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS public.resume_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resume_version_id UUID NOT NULL,
  target_job_description TEXT,
  target_job_title TEXT,
  target_company TEXT,
  scoring_model_version TEXT NOT NULL DEFAULT 'ATS-L2H-2026.1',
  compatibility_score NUMERIC(5,2) NOT NULL,
  keyword_coverage_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  eligibility_status TEXT NOT NULL DEFAULT 'POTENTIALLY_ELIGIBLE',
  eligibility_reason TEXT,
  matched_keywords TEXT[] DEFAULT '{}',
  missing_keywords TEXT[] DEFAULT '{}',
  matched_required_skills TEXT[] NOT NULL DEFAULT '{}',
  missing_required_skills TEXT[] NOT NULL DEFAULT '{}',
  matched_preferred_skills TEXT[] NOT NULL DEFAULT '{}',
  missing_preferred_skills TEXT[] NOT NULL DEFAULT '{}',
  structural_issues TEXT[] DEFAULT '{}',
  actionable_recommendations TEXT[] DEFAULT '{}',
  dimensions_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
  analyzed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.resume_analyses
  ADD COLUMN IF NOT EXISTS target_job_title TEXT,
  ADD COLUMN IF NOT EXISTS target_company TEXT,
  ADD COLUMN IF NOT EXISTS scoring_model_version TEXT NOT NULL DEFAULT 'ATS-L2H-2026.1',
  ADD COLUMN IF NOT EXISTS eligibility_status TEXT NOT NULL DEFAULT 'POTENTIALLY_ELIGIBLE',
  ADD COLUMN IF NOT EXISTS eligibility_reason TEXT,
  ADD COLUMN IF NOT EXISTS matched_required_skills TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS missing_required_skills TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS matched_preferred_skills TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS missing_preferred_skills TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS dimensions_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS recommendations JSONB NOT NULL DEFAULT '[]'::jsonb;

-- ==============================================================================
-- 10. OPPORTUNITIES, EMPLOYER PORTAL, JOB SNAPSHOTS & REPORTS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.job_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  base_url TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  rate_limit_per_minute INTEGER NOT NULL DEFAULT 60
);

CREATE TABLE IF NOT EXISTS public.employer_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID,
  company_name TEXT NOT NULL,
  work_email_domain TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id TEXT NOT NULL,
  provider_id UUID,
  source TEXT NOT NULL,
  source_url TEXT NOT NULL,
  apply_url TEXT NOT NULL,
  company_name TEXT NOT NULL,
  company_logo_url TEXT,
  title TEXT NOT NULL,
  normalized_title TEXT NOT NULL,
  description TEXT NOT NULL,
  location TEXT NOT NULL,
  is_remote BOOLEAN NOT NULL DEFAULT false,
  employment_type TEXT NOT NULL,
  experience_level_required TEXT,
  min_salary NUMERIC(10,2),
  max_salary NUMERIC(10,2),
  currency TEXT DEFAULT 'USD',
  required_skills TEXT[] DEFAULT '{}',
  -- Migration 009 transparency & screening columns:
  work_mode TEXT DEFAULT 'ONSITE',
  verification_tier TEXT DEFAULT 'VERIFIED_FEED',
  is_fresher_eligible BOOLEAN DEFAULT true,
  min_experience_years INTEGER DEFAULT 0,
  stipend_min NUMERIC,
  stipend_max NUMERIC,
  duration_months INTEGER,
  ppo_available BOOLEAN DEFAULT false,
  screening_questions JSONB DEFAULT '[]'::jsonb,
  posted_by_employer_id UUID,
  posted_at TIMESTAMPTZ NOT NULL,
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  dedup_hash TEXT NOT NULL UNIQUE
);

ALTER TABLE public.opportunities
  ADD COLUMN IF NOT EXISTS work_mode TEXT DEFAULT 'ONSITE',
  ADD COLUMN IF NOT EXISTS verification_tier TEXT DEFAULT 'VERIFIED_FEED',
  ADD COLUMN IF NOT EXISTS is_fresher_eligible BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS min_experience_years INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS stipend_min NUMERIC,
  ADD COLUMN IF NOT EXISTS stipend_max NUMERIC,
  ADD COLUMN IF NOT EXISTS duration_months INTEGER,
  ADD COLUMN IF NOT EXISTS ppo_available BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS screening_questions JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS posted_by_employer_id UUID;

CREATE TABLE IF NOT EXISTS public.job_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id TEXT NOT NULL,
  source TEXT NOT NULL,
  title TEXT NOT NULL,
  company_name TEXT NOT NULL,
  location TEXT NOT NULL,
  is_tamil_nadu BOOLEAN NOT NULL DEFAULT false,
  is_remote BOOLEAN NOT NULL DEFAULT false,
  category TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'LIVE',
  is_active BOOLEAN NOT NULL DEFAULT true,
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  preferred_skills TEXT[] NOT NULL DEFAULT '{}',
  raw_snapshot_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  observed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.saved_opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  opportunity_id UUID NOT NULL,
  -- App compatibility fix (`apps/web/src/lib/opportunities/opportunity-utils.ts` upserts `notes`):
  notes TEXT,
  saved_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.saved_opportunities
  ADD COLUMN IF NOT EXISTS notes TEXT;

CREATE TABLE IF NOT EXISTS public.opportunity_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id TEXT NOT NULL,
  reporter_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT,
  status TEXT NOT NULL DEFAULT 'OPEN',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==============================================================================
-- 11. APPLICATION TRACKER & LIFECYCLE EVENTS (Migration 007)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  opportunity_id UUID NOT NULL,
  resume_version_id UUID,
  status TEXT NOT NULL DEFAULT 'SAVED',
  applied_date TIMESTAMPTZ,
  interview_date TIMESTAMPTZ,
  notes TEXT,
  outcome_reason TEXT DEFAULT 'Reason not provided',
  -- Migration 007 lifecycle columns:
  career_role_slug TEXT,
  compatibility_score INTEGER DEFAULT NULL,
  eligibility_status TEXT DEFAULT 'INSUFFICIENT_DATA',
  application_started_at TIMESTAMPTZ,
  last_status_change_at TIMESTAMPTZ DEFAULT now(),
  outcome_reason_category TEXT,
  outcome_source_type TEXT DEFAULT 'UNKNOWN',
  outcome_source_confidence TEXT DEFAULT 'UNKNOWN',
  withdrawn_at TIMESTAMPTZ,
  withdrawal_reason_category TEXT,
  withdrawal_reason_text TEXT,
  offer_date TIMESTAMPTZ,
  offer_details TEXT,
  offer_accepted_at TIMESTAMPTZ,
  offer_declined_reason TEXT,
  follow_up_date TIMESTAMPTZ,
  follow_up_notes TEXT,
  apply_url TEXT,
  job_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS resume_version_id UUID,
  ADD COLUMN IF NOT EXISTS career_role_slug TEXT,
  ADD COLUMN IF NOT EXISTS compatibility_score INTEGER DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS eligibility_status TEXT DEFAULT 'INSUFFICIENT_DATA',
  ADD COLUMN IF NOT EXISTS application_started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_status_change_at TIMESTAMPTZ DEFAULT now(),
  ADD COLUMN IF NOT EXISTS outcome_reason_category TEXT,
  ADD COLUMN IF NOT EXISTS outcome_source_type TEXT DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS outcome_source_confidence TEXT DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS withdrawn_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS withdrawal_reason_category TEXT,
  ADD COLUMN IF NOT EXISTS withdrawal_reason_text TEXT,
  ADD COLUMN IF NOT EXISTS offer_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS offer_details TEXT,
  ADD COLUMN IF NOT EXISTS offer_accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS offer_declined_reason TEXT,
  ADD COLUMN IF NOT EXISTS follow_up_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS follow_up_notes TEXT,
  ADD COLUMN IF NOT EXISTS apply_url TEXT,
  ADD COLUMN IF NOT EXISTS job_url TEXT;

CREATE TABLE IF NOT EXISTS public.application_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL,
  event_type TEXT NOT NULL,
  description TEXT NOT NULL,
  -- Migration 007 columns:
  old_status TEXT,
  new_status TEXT,
  reason_category TEXT,
  reason_text TEXT,
  source_type TEXT DEFAULT 'UNKNOWN',
  metadata JSONB DEFAULT '{}'::jsonb,
  event_timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.application_events
  ADD COLUMN IF NOT EXISTS old_status TEXT,
  ADD COLUMN IF NOT EXISTS new_status TEXT,
  ADD COLUMN IF NOT EXISTS reason_category TEXT,
  ADD COLUMN IF NOT EXISTS reason_text TEXT,
  ADD COLUMN IF NOT EXISTS source_type TEXT DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

-- ==============================================================================
-- 12. IMPROVEMENT ENGINE, NOTIFICATIONS, AUDIT & VALIDATION LAB
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.improvement_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  trigger_type TEXT NOT NULL,
  trigger_reference_id UUID,
  identified_gaps TEXT[] NOT NULL DEFAULT '{}',
  remedial_resource_ids UUID[] DEFAULT '{}',
  remedial_challenge_ids UUID[] DEFAULT '{}',
  reassessment_target_date TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  action_url TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  action TEXT NOT NULL,
  domain TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  ip_address TEXT,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.validation_test_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id TEXT NOT NULL,
  component TEXT NOT NULL,
  input_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  expected_output JSONB NOT NULL DEFAULT '{}'::jsonb,
  actual_output JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL,
  duration_ms INTEGER DEFAULT 0,
  environment TEXT NOT NULL DEFAULT 'LABORATORY_TRL4',
  version TEXT NOT NULL DEFAULT '2.0.0',
  executed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==============================================================================
-- 13. NEW MODULES FROM MIGRATION 008 (BOOKMARKS, AI COACH, CONTACT)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.saved_careers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  career_slug TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.learning_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_coach_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Career Coaching Session',
  target_role_slug TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_coach_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  provider TEXT,
  ai_powered BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

SELECT 'L2H 2.0 tables verified/created (51 tables, idempotent).' AS status;
