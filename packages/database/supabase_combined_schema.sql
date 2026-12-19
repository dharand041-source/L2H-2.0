-- ==============================================================================
-- LEARN-2-HIRE 2.0: COMBINED SUPABASE SQL EDITOR SCRIPT (001 - 013 + INITIAL SEED)
-- Idempotent & safe for fresh Supabase projects or upgrading existing tables.
-- Paste and run this single script in Supabase Dashboard -> SQL Editor.
-- ==============================================================================


-- >>> START MIGRATION: 001_initial_canonical_schema.sql <<<
-- ==============================================================================
-- LEARN-2-HIRE 2.0 CANONICAL DATABASE MASTER MIGRATION (001)
-- Engine: PostgreSQL 15+ with pgvector, pgcrypto, uuid-ossp
-- Philosophy: Single concept canonical models, strict FKs, check constraints, RLS
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- 2. DOMAIN: AUTH & USERS EXTENSION (profiles)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  headline TEXT,
  bio TEXT,
  avatar_url TEXT,
  location TEXT,
  phone TEXT,
  target_role_id UUID,
  career_track TEXT NOT NULL DEFAULT 'TECHNICAL' CHECK (career_track IN ('TECHNICAL', 'NON_TECHNICAL', 'HYBRID')),
  readiness_score NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (readiness_score >= 0 AND readiness_score <= 100),
  is_public_profile BOOLEAN NOT NULL DEFAULT false,
  preferred_work_modes TEXT[] DEFAULT ARRAY['REMOTE', 'HYBRID'],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_target_role ON public.profiles(target_role_id);
CREATE INDEX IF NOT EXISTS idx_profiles_career_track ON public.profiles(career_track);

-- 3. DOMAIN: EDUCATION & EXPERIENCE
CREATE TABLE IF NOT EXISTS public.education (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  institution TEXT NOT NULL,
  degree TEXT NOT NULL,
  field_of_study TEXT NOT NULL,
  start_year INTEGER NOT NULL CHECK (start_year >= 1950 AND start_year <= 2040),
  end_year INTEGER CHECK (end_year >= start_year),
  grade TEXT,
  is_current BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_education_user_id ON public.education(user_id);

CREATE TABLE IF NOT EXISTS public.experience (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company TEXT NOT NULL,
  title TEXT NOT NULL,
  location TEXT,
  employment_type TEXT NOT NULL DEFAULT 'FULL_TIME' CHECK (employment_type IN ('FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'CONTRACT', 'FREELANCE')),
  start_date DATE NOT NULL,
  end_date DATE,
  is_current BOOLEAN NOT NULL DEFAULT false,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_experience_user_id ON public.experience(user_id);

-- 4. DOMAIN: CAREERS & COMPETENCIES
CREATE TABLE IF NOT EXISTS public.career_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  track TEXT NOT NULL DEFAULT 'TECHNICAL' CHECK (track IN ('TECHNICAL', 'NON_TECHNICAL', 'HYBRID')),
  icon TEXT,
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.career_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.career_categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  track TEXT NOT NULL DEFAULT 'TECHNICAL' CHECK (track IN ('TECHNICAL', 'NON_TECHNICAL', 'HYBRID')),
  industry TEXT NOT NULL,
  average_salary_usd NUMERIC(10,2),
  market_demand TEXT NOT NULL DEFAULT 'HIGH' CHECK (market_demand IN ('VERY_HIGH', 'HIGH', 'MODERATE', 'SPECIALIZED')),
  tasks TEXT[] NOT NULL DEFAULT '{}',
  education_requirements TEXT[] NOT NULL DEFAULT '{}',
  source TEXT NOT NULL DEFAULT 'LEARN_2_HIRE_ORIGINAL' CHECK (source IN ('ESCO', 'ONET', 'BLS', 'LEARN_2_HIRE_ORIGINAL')),
  source_id TEXT,
  source_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_career_roles_category ON public.career_roles(category_id);
CREATE INDEX IF NOT EXISTS idx_career_roles_track ON public.career_roles(track);

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS fk_profiles_target_role;
ALTER TABLE public.profiles 
  ADD CONSTRAINT fk_profiles_target_role FOREIGN KEY (target_role_id) 
  REFERENCES public.career_roles(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.competencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  category TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  competency_id UUID REFERENCES public.competencies(id) ON DELETE SET NULL,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  description TEXT,
  is_technical BOOLEAN NOT NULL DEFAULT true,
  embedding vector(1536) -- For semantic matching and similarity search
);
CREATE INDEX IF NOT EXISTS idx_skills_competency ON public.skills(competency_id);
CREATE INDEX IF NOT EXISTS idx_skills_category ON public.skills(category);

CREATE TABLE IF NOT EXISTS public.career_role_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  career_role_id UUID NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  required_level TEXT NOT NULL CHECK (required_level IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5')),
  importance NUMERIC(3,2) NOT NULL DEFAULT 1.00 CHECK (importance >= 0.00 AND importance <= 1.00),
  source TEXT NOT NULL DEFAULT 'LEARN_2_HIRE_ORIGINAL',
  CONSTRAINT uq_career_role_skill UNIQUE (career_role_id, skill_id)
);
CREATE INDEX IF NOT EXISTS idx_career_role_skills_role ON public.career_role_skills(career_role_id);
CREATE INDEX IF NOT EXISTS idx_career_role_skills_skill ON public.career_role_skills(skill_id);

-- 5. DOMAIN: USER SKILLS & EVIDENCE GRAPH
CREATE TABLE IF NOT EXISTS public.user_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  current_level TEXT NOT NULL DEFAULT 'L1' CHECK (current_level IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5')),
  confidence_score NUMERIC(3,2) NOT NULL DEFAULT 0.50 CHECK (confidence_score >= 0.00 AND confidence_score <= 1.00),
  is_verified BOOLEAN NOT NULL DEFAULT false,
  evidence_count INTEGER NOT NULL DEFAULT 0,
  last_assessed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_skill UNIQUE (user_id, skill_id)
);
CREATE INDEX IF NOT EXISTS idx_user_skills_user ON public.user_skills(user_id);

CREATE TABLE IF NOT EXISTS public.skill_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_skill_id UUID NOT NULL REFERENCES public.user_skills(id) ON DELETE CASCADE,
  evidence_type TEXT NOT NULL CHECK (evidence_type IN ('ASSESSMENT', 'PRACTICE', 'PROJECT', 'INTERVIEW', 'RESUME_VERIFIED')),
  reference_id UUID NOT NULL,
  score_achieved NUMERIC(5,2) NOT NULL CHECK (score_achieved >= 0 AND score_achieved <= 100),
  weight NUMERIC(3,2) NOT NULL DEFAULT 1.00 CHECK (weight >= 0.00 AND weight <= 1.00),
  verified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT
);
CREATE INDEX IF NOT EXISTS idx_skill_evidence_user_skill ON public.skill_evidence(user_skill_id);

CREATE TABLE IF NOT EXISTS public.skill_gaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  required_level TEXT NOT NULL CHECK (required_level IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5')),
  current_level TEXT NOT NULL CHECK (current_level IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5')),
  gap_steps INTEGER NOT NULL DEFAULT 1,
  priority TEXT NOT NULL DEFAULT 'HIGH' CHECK (priority IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
  recommended_action TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_skill_gap UNIQUE (user_id, skill_id)
);
CREATE INDEX IF NOT EXISTS idx_skill_gaps_user ON public.skill_gaps(user_id);

-- 6. DOMAIN: ASSESSMENTS & QUESTIONS
CREATE TABLE IF NOT EXISTS public.question_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  url TEXT,
  license TEXT NOT NULL,
  is_redistributable BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5')),
  question_type TEXT NOT NULL CHECK (question_type IN ('MCQ', 'MULTI_SELECT', 'CODING', 'SQL', 'DEBUGGING', 'SCENARIO', 'CASE_STUDY', 'SHORT_ANSWER')),
  prompt TEXT NOT NULL,
  options JSONB, -- Array of strings for MCQ
  correct_answer JSONB NOT NULL,
  explanation TEXT NOT NULL,
  distractor_explanations JSONB,
  concept_tested TEXT NOT NULL,
  source_id UUID REFERENCES public.question_sources(id) ON DELETE SET NULL,
  source_type TEXT NOT NULL DEFAULT 'LEARN_2_HIRE_ORIGINAL' CHECK (source_type IN ('OFFICIAL', 'OPEN_SOURCE', 'THIRD_PARTY', 'REPORTED_EXPERIENCE', 'LEARN_2_HIRE_ORIGINAL', 'AI_GENERATED')),
  source_url TEXT,
  quality_score NUMERIC(3,2) NOT NULL DEFAULT 4.50 CHECK (quality_score >= 1.00 AND quality_score <= 5.00),
  usage_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_questions_skill_diff ON public.questions(skill_id, difficulty);
CREATE INDEX IF NOT EXISTS idx_questions_type ON public.questions(question_type);

CREATE TABLE IF NOT EXISTS public.assessment_blueprints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  role_id UUID REFERENCES public.career_roles(id) ON DELETE SET NULL,
  assessment_type TEXT NOT NULL CHECK (assessment_type IN ('BASELINE', 'TECHNICAL', 'APTITUDE', 'LOGICAL', 'ROLE', 'COMPANY_PATTERN')),
  total_questions INTEGER NOT NULL DEFAULT 10,
  duration_minutes INTEGER NOT NULL DEFAULT 30,
  passing_score NUMERIC(5,2) NOT NULL DEFAULT 70.00,
  skill_distribution JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS public.assessment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  blueprint_id UUID NOT NULL REFERENCES public.assessment_blueprints(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'COMPLETED', 'ABANDONED')),
  score NUMERIC(5,2) DEFAULT 0.00,
  passed BOOLEAN DEFAULT false,
  total_time_seconds INTEGER DEFAULT 0,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user ON public.assessment_attempts(user_id);

CREATE TABLE IF NOT EXISTS public.assessment_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.assessment_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  user_answer JSONB NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT false,
  time_spent_seconds INTEGER NOT NULL DEFAULT 0,
  feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_attempt_question UNIQUE (attempt_id, question_id)
);
CREATE INDEX IF NOT EXISTS idx_assessment_answers_attempt ON public.assessment_answers(attempt_id);

-- 7. DOMAIN: LEARNING HUB & RESOURCES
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
  provider_id UUID NOT NULL REFERENCES public.resource_providers(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT NOT NULL,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5')),
  content_type TEXT NOT NULL CHECK (content_type IN ('COURSE', 'DOCUMENTATION', 'TUTORIAL', 'VIDEO', 'INTERACTIVE', 'BOOK')),
  duration_minutes INTEGER,
  is_free BOOLEAN NOT NULL DEFAULT true,
  has_certificate BOOLEAN NOT NULL DEFAULT false,
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_resources_skill ON public.resources(skill_id);

CREATE TABLE IF NOT EXISTS public.learning_paths (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_role_id UUID NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  progress_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (progress_percent >= 0 AND progress_percent <= 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_target_role_path UNIQUE (user_id, target_role_id)
);
CREATE INDEX IF NOT EXISTS idx_learning_paths_user ON public.learning_paths(user_id);

CREATE TABLE IF NOT EXISTS public.learning_path_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learning_path_id UUID NOT NULL REFERENCES public.learning_paths(id) ON DELETE CASCADE,
  sequence_order INTEGER NOT NULL,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  resource_id UUID REFERENCES public.resources(id) ON DELETE SET NULL,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  CONSTRAINT uq_path_sequence UNIQUE (learning_path_id, sequence_order)
);
CREATE INDEX IF NOT EXISTS idx_learning_path_items_path ON public.learning_path_items(learning_path_id);

-- 8. DOMAIN: PRACTICE ENGINE
CREATE TABLE IF NOT EXISTS public.practice_challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('CODING', 'DSA', 'SQL', 'DEBUGGING', 'APTITUDE', 'LOGICAL', 'VERBAL', 'ROLE_CHALLENGE')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5')),
  starter_code JSONB DEFAULT '{}'::jsonb,
  solution_code TEXT,
  test_cases JSONB DEFAULT '[]'::jsonb,
  hints TEXT[] DEFAULT '{}',
  source_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_practice_challenges_skill_cat ON public.practice_challenges(skill_id, category);

CREATE TABLE IF NOT EXISTS public.practice_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  challenge_id UUID NOT NULL REFERENCES public.practice_challenges(id) ON DELETE CASCADE,
  code_submitted TEXT,
  passed BOOLEAN NOT NULL DEFAULT false,
  test_cases_passed INTEGER NOT NULL DEFAULT 0,
  total_test_cases INTEGER NOT NULL DEFAULT 0,
  execution_time_ms INTEGER,
  score NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_practice_attempts_user ON public.practice_attempts(user_id);

-- 9. DOMAIN: REAL-WORLD PROJECTS & MILESTONES
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_role_id UUID NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5')),
  estimated_hours INTEGER NOT NULL DEFAULT 20,
  technologies TEXT[] NOT NULL DEFAULT '{}',
  competencies_tested TEXT[] NOT NULL DEFAULT '{}',
  starter_repository_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.project_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  required_deliverable TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_project_milestones_proj ON public.project_milestones(project_id);

CREATE TABLE IF NOT EXISTS public.project_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  github_url TEXT NOT NULL,
  live_deployment_url TEXT,
  documentation_url TEXT,
  explanation_notes TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'EVALUATED', 'REVISION_REQUESTED')),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_project_submission UNIQUE (user_id, project_id)
);
CREATE INDEX IF NOT EXISTS idx_project_submissions_user ON public.project_submissions(user_id);

CREATE TABLE IF NOT EXISTS public.project_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.project_submissions(id) ON DELETE CASCADE,
  overall_score NUMERIC(5,2) NOT NULL CHECK (overall_score >= 0 AND overall_score <= 100),
  passed BOOLEAN NOT NULL DEFAULT false,
  rubric_scores JSONB NOT NULL DEFAULT '[]'::jsonb,
  feedback_summary TEXT NOT NULL,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_submission_eval UNIQUE (submission_id)
);

-- 10. DOMAIN: INTERVIEWS & COMPANY PATTERNS
CREATE TABLE IF NOT EXISTS public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  logo_url TEXT,
  website_url TEXT,
  industry TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.company_patterns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  target_role TEXT NOT NULL,
  assessment_sections TEXT[] NOT NULL DEFAULT '{}',
  technical_topics TEXT[] NOT NULL DEFAULT '{}',
  aptitude_topics TEXT[] NOT NULL DEFAULT '{}',
  interview_rounds JSONB NOT NULL DEFAULT '[]'::jsonb,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5')),
  source TEXT NOT NULL DEFAULT 'REPORTED_EXPERIENCE',
  source_url TEXT,
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_company_patterns_company ON public.company_patterns(company_id);

CREATE TABLE IF NOT EXISTS public.interview_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_role_id UUID NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
  company_pattern_id UUID REFERENCES public.company_patterns(id) ON DELETE SET NULL,
  session_type TEXT NOT NULL CHECK (session_type IN ('TECHNICAL', 'HR', 'BEHAVIORAL', 'ROLE_SPECIFIC', 'MOCK')),
  level TEXT NOT NULL CHECK (level IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5')),
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'COMPLETED', 'TERMINATED')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_interview_sessions_user ON public.interview_sessions(user_id);

CREATE TABLE IF NOT EXISTS public.interview_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.interview_sessions(id) ON DELETE CASCADE,
  technical_correctness_score NUMERIC(5,2) NOT NULL,
  communication_score NUMERIC(5,2) NOT NULL,
  problem_solving_score NUMERIC(5,2) NOT NULL,
  structural_clarity_score NUMERIC(5,2) NOT NULL,
  overall_score NUMERIC(5,2) NOT NULL,
  strengths TEXT[] DEFAULT '{}',
  areas_for_improvement TEXT[] DEFAULT '{}',
  detailed_report TEXT NOT NULL,
  disclaimer TEXT NOT NULL DEFAULT 'AI interview evaluation is an educational preparatory tool and does not guarantee employment outcomes.',
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_session_feedback UNIQUE (session_id)
);

-- 11. DOMAIN: RESUMES & ANALYZER
CREATE TABLE IF NOT EXISTS public.resume_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  target_role TEXT NOT NULL,
  summary TEXT NOT NULL,
  skills_included TEXT[] NOT NULL DEFAULT '{}',
  experience_ids UUID[] DEFAULT '{}',
  education_ids UUID[] DEFAULT '{}',
  project_ids UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_resume_versions_user ON public.resume_versions(user_id);

CREATE TABLE IF NOT EXISTS public.resume_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resume_version_id UUID NOT NULL REFERENCES public.resume_versions(id) ON DELETE CASCADE,
  target_job_description TEXT,
  compatibility_score NUMERIC(5,2) NOT NULL,
  keyword_coverage_percent NUMERIC(5,2) NOT NULL,
  matched_keywords TEXT[] DEFAULT '{}',
  missing_keywords TEXT[] DEFAULT '{}',
  structural_issues TEXT[] DEFAULT '{}',
  actionable_recommendations TEXT[] DEFAULT '{}',
  analyzed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_resume_analyses_version ON public.resume_analyses(resume_version_id);

-- 12. DOMAIN: OPPORTUNITIES & JOB MATCHING
CREATE TABLE IF NOT EXISTS public.job_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  base_url TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  rate_limit_per_minute INTEGER NOT NULL DEFAULT 60
);

CREATE TABLE IF NOT EXISTS public.opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id TEXT NOT NULL,
  provider_id UUID REFERENCES public.job_providers(id) ON DELETE SET NULL,
  source TEXT NOT NULL CHECK (source IN ('ADZUNA', 'JOOBLE', 'THE_MUSE', 'REMOTIVE', 'EMPLOYER_CAREER_PORTAL', 'DIRECT')),
  source_url TEXT NOT NULL,
  apply_url TEXT NOT NULL,
  company_name TEXT NOT NULL,
  company_logo_url TEXT,
  title TEXT NOT NULL,
  normalized_title TEXT NOT NULL,
  description TEXT NOT NULL,
  location TEXT NOT NULL,
  is_remote BOOLEAN NOT NULL DEFAULT false,
  employment_type TEXT NOT NULL CHECK (employment_type IN ('FULL_TIME', 'INTERNSHIP', 'APPRENTICESHIP', 'GRADUATE_TRAINEE', 'STARTUP', 'REMOTE', 'PART_TIME', 'CONTRACT')),
  experience_level_required TEXT,
  min_salary NUMERIC(10,2),
  max_salary NUMERIC(10,2),
  currency TEXT DEFAULT 'USD',
  required_skills TEXT[] DEFAULT '{}',
  posted_at TIMESTAMPTZ NOT NULL,
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  dedup_hash TEXT NOT NULL UNIQUE
);
CREATE INDEX IF NOT EXISTS idx_opportunities_type ON public.opportunities(employment_type);
CREATE INDEX IF NOT EXISTS idx_opportunities_remote ON public.opportunities(is_remote);
CREATE INDEX IF NOT EXISTS idx_opportunities_posted ON public.opportunities(posted_at DESC);

CREATE TABLE IF NOT EXISTS public.saved_opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  saved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_saved_opp UNIQUE (user_id, opportunity_id)
);

-- 13. DOMAIN: APPLICATION TRACKER
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  resume_version_id UUID REFERENCES public.resume_versions(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'SAVED' CHECK (status IN ('SAVED', 'READY_TO_APPLY', 'APPLIED', 'SCREENING', 'ASSESSMENT', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN', 'CLOSED')),
  applied_date TIMESTAMPTZ,
  interview_date TIMESTAMPTZ,
  notes TEXT,
  outcome_reason TEXT DEFAULT 'Reason not provided',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_application UNIQUE (user_id, opportunity_id)
);
CREATE INDEX IF NOT EXISTS idx_applications_user_status ON public.applications(user_id, status);

CREATE TABLE IF NOT EXISTS public.application_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  description TEXT NOT NULL,
  event_timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_application_events_app ON public.application_events(application_id);

-- 14. DOMAIN: IMPROVEMENT ENGINE & RETRAINING
CREATE TABLE IF NOT EXISTS public.improvement_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  trigger_type TEXT NOT NULL CHECK (trigger_type IN ('ASSESSMENT_WEAKNESS', 'PRACTICE_WEAKNESS', 'PROJECT_WEAKNESS', 'INTERVIEW_WEAKNESS', 'APPLICATION_REJECTION')),
  trigger_reference_id UUID,
  identified_gaps TEXT[] NOT NULL DEFAULT '{}',
  remedial_resource_ids UUID[] DEFAULT '{}',
  remedial_challenge_ids UUID[] DEFAULT '{}',
  reassessment_target_date TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'COMPLETED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_improvement_plans_user ON public.improvement_plans(user_id);

-- 15. DOMAIN: NOTIFICATIONS & AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('ASSESSMENT', 'LEARNING', 'PRACTICE', 'PROJECT', 'INTERVIEW', 'JOB', 'INTERNSHIP', 'APPLICATION', 'IMPROVEMENT', 'SYSTEM')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  action_url TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  action TEXT NOT NULL,
  domain TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  ip_address TEXT,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON public.audit_logs(timestamp DESC);

-- 16. ROW-LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_gaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Profile Access Policy
DROP POLICY IF EXISTS "Users can read own profile or public profiles" ON public.profiles;
CREATE POLICY "Users can read own profile or public profiles"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR is_public_profile = true);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Standard User-Scoped Ownership Policies
DROP POLICY IF EXISTS "Users can manage own education" ON public.education;
CREATE POLICY "Users can manage own education" ON public.education FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can manage own experience" ON public.experience;
CREATE POLICY "Users can manage own experience" ON public.experience FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can manage own user_skills" ON public.user_skills;
CREATE POLICY "Users can manage own user_skills" ON public.user_skills FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can manage own skill_gaps" ON public.skill_gaps;
CREATE POLICY "Users can manage own skill_gaps" ON public.skill_gaps FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can manage own assessment_attempts" ON public.assessment_attempts;
CREATE POLICY "Users can manage own assessment_attempts" ON public.assessment_attempts FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can manage own learning_paths" ON public.learning_paths;
CREATE POLICY "Users can manage own learning_paths" ON public.learning_paths FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can manage own practice_attempts" ON public.practice_attempts;
CREATE POLICY "Users can manage own practice_attempts" ON public.practice_attempts FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can manage own project_submissions" ON public.project_submissions;
CREATE POLICY "Users can manage own project_submissions" ON public.project_submissions FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can manage own interview_sessions" ON public.interview_sessions;
CREATE POLICY "Users can manage own interview_sessions" ON public.interview_sessions FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can manage own resume_versions" ON public.resume_versions;
CREATE POLICY "Users can manage own resume_versions" ON public.resume_versions FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can manage own saved_opportunities" ON public.saved_opportunities;
CREATE POLICY "Users can manage own saved_opportunities" ON public.saved_opportunities FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can manage own applications" ON public.applications;
CREATE POLICY "Users can manage own applications" ON public.applications FOR ALL USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can manage own notifications" ON public.notifications;
CREATE POLICY "Users can manage own notifications" ON public.notifications FOR ALL USING (auth.uid() = user_id);

-- Read-only Public Catalogs
ALTER TABLE public.career_categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view career categories" ON public.career_categories;
CREATE POLICY "Anyone can view career categories" ON public.career_categories FOR SELECT USING (true);

ALTER TABLE public.career_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view career roles" ON public.career_roles;
CREATE POLICY "Anyone can view career roles" ON public.career_roles FOR SELECT USING (true);

ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view skills" ON public.skills;
CREATE POLICY "Anyone can view skills" ON public.skills FOR SELECT USING (true);

ALTER TABLE public.career_role_skills ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view career role skills" ON public.career_role_skills;
CREATE POLICY "Anyone can view career role skills" ON public.career_role_skills FOR SELECT USING (true);

ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view learning resources" ON public.resources;
CREATE POLICY "Anyone can view learning resources" ON public.resources FOR SELECT USING (true);

ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view opportunities" ON public.opportunities;
CREATE POLICY "Anyone can view opportunities" ON public.opportunities FOR SELECT USING (true);
-- >>> END MIGRATION: 001_initial_canonical_schema.sql <<<


-- >>> START MIGRATION: 002_universal_question_engine.sql <<<
-- ==============================================================================
-- LEARN-2-HIRE 2.0 CANONICAL DATABASE MIGRATION (002)
-- Universal Question Engine, Anti-Repetition History, & Assessment Architecture
-- ==============================================================================

-- 1. EXTEND QUESTIONS TABLE WITH METADATA, TAXONOMY, & HASHING
ALTER TABLE public.questions 
  ADD COLUMN IF NOT EXISTS career_role_id UUID REFERENCES public.career_roles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS competency_id UUID REFERENCES public.competencies(id) ON DELETE SET NULL,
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

-- Relax/update question_type check constraint to support universal assessment types
ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS questions_question_type_check;
ALTER TABLE public.questions ADD CONSTRAINT questions_question_type_check 
  CHECK (question_type IN (
    'MCQ', 'MULTI_SELECT', 'TRUE_FALSE', 'CODE_OUTPUT', 'CODE_COMPLETION',
    'CODING', 'DEBUGGING', 'SQL', 'DATABASE_DESIGN', 'API_DESIGN',
    'SYSTEM_DESIGN', 'ARCHITECTURE', 'SCENARIO', 'CASE_STUDY',
    'PROJECT_TASK', 'PRACTICAL_TASK', 'APTITUDE', 'LOGICAL_REASONING',
    'NUMERICAL_REASONING', 'DATA_INTERPRETATION', 'VERBAL_REASONING',
    'COMMUNICATION', 'BEHAVIORAL', 'ROLE_PLAY', 'PROJECT_DEFENSE',
    'TECHNICAL_INTERVIEW', 'HR_INTERVIEW', 'FOLLOW_UP', 'SHORT_ANSWER'
  ));

CREATE INDEX IF NOT EXISTS idx_questions_role ON public.questions(career_role_id);
CREATE INDEX IF NOT EXISTS idx_questions_family ON public.questions(question_family);
CREATE INDEX IF NOT EXISTS idx_questions_hash ON public.questions(normalized_hash);
CREATE INDEX IF NOT EXISTS idx_questions_status ON public.questions(status);

-- 2. USER QUESTION HISTORY TABLE (DETERMINISTIC ANTI-REPETITION)
CREATE TABLE IF NOT EXISTS public.user_question_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id UUID REFERENCES public.questions(id) ON DELETE SET NULL,
  normalized_hash TEXT NOT NULL,
  question_family TEXT,
  variant_group_id TEXT,
  attempt_id UUID REFERENCES public.assessment_attempts(id) ON DELETE SET NULL,
  career_role_id UUID REFERENCES public.career_roles(id) ON DELETE SET NULL,
  seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  answered_correctly BOOLEAN DEFAULT false,
  score NUMERIC(5,2) DEFAULT 0.00,
  time_taken INTEGER DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_uqh_user_hash ON public.user_question_history(user_id, normalized_hash);
CREATE INDEX IF NOT EXISTS idx_uqh_user_family ON public.user_question_history(user_id, question_family);
CREATE INDEX IF NOT EXISTS idx_uqh_user_role ON public.user_question_history(user_id, career_role_id);

-- 3. RLS POLICIES FOR USER QUESTION HISTORY & RELATED TABLES
ALTER TABLE public.user_question_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own question history" ON public.user_question_history;
CREATE POLICY "Users can manage own question history"
  ON public.user_question_history FOR ALL
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own assessment_answers" ON public.assessment_answers;
CREATE POLICY "Users can manage own assessment_answers"
  ON public.assessment_answers FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.assessment_attempts a
    WHERE a.id = assessment_answers.attempt_id AND a.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Users can manage own interview_feedback" ON public.interview_feedback;
CREATE POLICY "Users can manage own interview_feedback"
  ON public.interview_feedback FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.interview_sessions s
    WHERE s.id = interview_feedback.session_id AND s.user_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Users can manage own skill_evidence" ON public.skill_evidence;
CREATE POLICY "Users can manage own skill_evidence"
  ON public.skill_evidence FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.user_skills u
    WHERE u.id = skill_evidence.user_skill_id AND u.user_id = auth.uid()
  ));
-- >>> END MIGRATION: 002_universal_question_engine.sql <<<


-- >>> START MIGRATION: 003_adaptive_career_entry.sql <<<
-- ==============================================================================
-- LEARN-2-HIRE 2.0 CANONICAL DATABASE MIGRATION (003)
-- Adaptive Career Entry, Calibration Levels, & Multi-Factor Assessment Model
-- ==============================================================================

-- 1. EXTEND ASSESSMENT ATTEMPTS FOR ADAPTIVE CALIBRATION
ALTER TABLE public.assessment_attempts
  ADD COLUMN IF NOT EXISTS career_role_id UUID REFERENCES public.career_roles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS entry_level TEXT DEFAULT 'BEGINNER' CHECK (entry_level IN ('BEGINNER', 'AMATEUR', 'PROFESSIONAL')),
  ADD COLUMN IF NOT EXISTS calibrated_level TEXT DEFAULT 'L1' CHECK (calibrated_level IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5')),
  ADD COLUMN IF NOT EXISTS weighted_score NUMERIC(5,2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS readiness_score NUMERIC(5,2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS skill_scores JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS question_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS correct_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_assessment_attempts_role ON public.assessment_attempts(career_role_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_entry_level ON public.assessment_attempts(entry_level);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user_role ON public.assessment_attempts(user_id, career_role_id);

-- 2. EXTEND ASSESSMENT ANSWERS FOR SECTION & DIFFICULTY TRACKING
ALTER TABLE public.assessment_answers
  ADD COLUMN IF NOT EXISTS career_role_id UUID REFERENCES public.career_roles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS difficulty TEXT DEFAULT 'L2',
  ADD COLUMN IF NOT EXISTS skill_id UUID REFERENCES public.skills(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS question_family TEXT,
  ADD COLUMN IF NOT EXISTS response_time_ms INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS score NUMERIC(5,2) DEFAULT 0.00;

CREATE INDEX IF NOT EXISTS idx_assessment_answers_role ON public.assessment_answers(career_role_id);
CREATE INDEX IF NOT EXISTS idx_assessment_answers_skill ON public.assessment_answers(skill_id);

-- 3. VALIDATION TEST RUNS TABLE (FOR TRL 4 LABORATORY AUDIT TRAILS)
CREATE TABLE IF NOT EXISTS public.validation_test_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id TEXT NOT NULL,
  component TEXT NOT NULL,
  input_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  expected_output JSONB NOT NULL DEFAULT '{}'::jsonb,
  actual_output JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('PASS', 'FAIL', 'SKIPPED')),
  duration_ms INTEGER DEFAULT 0,
  environment TEXT NOT NULL DEFAULT 'LABORATORY_TRL4',
  version TEXT NOT NULL DEFAULT '2.0.0',
  executed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_validation_test_runs_test_id ON public.validation_test_runs(test_id);
CREATE INDEX IF NOT EXISTS idx_validation_test_runs_status ON public.validation_test_runs(status);

-- Enable RLS for validation_test_runs (read-only for all authenticated users)
ALTER TABLE public.validation_test_runs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read validation test runs" ON public.validation_test_runs;
CREATE POLICY "Anyone can read validation test runs"
  ON public.validation_test_runs FOR SELECT
  USING (true);
-- >>> END MIGRATION: 003_adaptive_career_entry.sql <<<


-- >>> START MIGRATION: 004_career_aware_practice_arena.sql <<<
-- ==============================================================================
-- LEARN-2-HIRE 2.0 CANONICAL DATABASE MIGRATION (004)
-- Career-Aware Practice Arena: Role Blueprints, Scoped Challenges & Attempts
-- ==============================================================================

-- 1. PRACTICE CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS public.practice_categories (
  id TEXT PRIMARY KEY,
  career_role_id UUID NOT NULL REFERENCES public.career_roles(id) ON DELETE CASCADE,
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

CREATE INDEX IF NOT EXISTS idx_practice_categories_role ON public.practice_categories(career_role_id);
CREATE INDEX IF NOT EXISTS idx_practice_categories_order ON public.practice_categories(display_order);

-- 2. EXTEND PRACTICE CHALLENGES TABLE FOR ROLE SCOPING & ANTI-REPETITION
ALTER TABLE public.practice_challenges
  ADD COLUMN IF NOT EXISTS career_role_id UUID REFERENCES public.career_roles(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS category_id TEXT,
  ADD COLUMN IF NOT EXISTS competency_id UUID REFERENCES public.competencies(id) ON DELETE SET NULL,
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

-- Drop obsolete category check constraint to allow role-specific categories
ALTER TABLE public.practice_challenges DROP CONSTRAINT IF EXISTS practice_challenges_category_check;

CREATE INDEX IF NOT EXISTS idx_practice_challenges_role ON public.practice_challenges(career_role_id);
CREATE INDEX IF NOT EXISTS idx_practice_challenges_role_cat ON public.practice_challenges(career_role_id, category_id);
CREATE INDEX IF NOT EXISTS idx_practice_challenges_hash ON public.practice_challenges(normalized_hash);
CREATE INDEX IF NOT EXISTS idx_practice_challenges_family ON public.practice_challenges(question_family);

-- 3. EXTEND PRACTICE ATTEMPTS TABLE FOR ROLE SCOPING & SKILL EVIDENCE
ALTER TABLE public.practice_attempts
  ADD COLUMN IF NOT EXISTS career_role_id UUID REFERENCES public.career_roles(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS category_id TEXT,
  ADD COLUMN IF NOT EXISTS skill_id UUID REFERENCES public.skills(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS execution_result JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS skill_evidence JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_practice_attempts_user_role ON public.practice_attempts(user_id, career_role_id);
CREATE INDEX IF NOT EXISTS idx_practice_attempts_challenge ON public.practice_attempts(challenge_id);

-- 4. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.practice_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_attempts ENABLE ROW LEVEL SECURITY;

-- Practice Categories: Public read for all authenticated users
DROP POLICY IF EXISTS "Anyone can view active practice categories" ON public.practice_categories;
CREATE POLICY "Anyone can view active practice categories"
  ON public.practice_categories FOR SELECT
  USING (is_active = true);

-- Practice Challenges: Public read for active challenges (hidden test expressions stay server-side)
DROP POLICY IF EXISTS "Anyone can view active practice challenges" ON public.practice_challenges;
CREATE POLICY "Anyone can view active practice challenges"
  ON public.practice_challenges FOR SELECT
  USING (status = 'ACTIVE');

-- Practice Attempts: Scoped strictly to the authenticated user
DROP POLICY IF EXISTS "Users can read own practice attempts" ON public.practice_attempts;
CREATE POLICY "Users can read own practice attempts"
  ON public.practice_attempts FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own practice attempts" ON public.practice_attempts;
CREATE POLICY "Users can insert own practice attempts"
  ON public.practice_attempts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own practice attempts" ON public.practice_attempts;
CREATE POLICY "Users can update own practice attempts"
  ON public.practice_attempts FOR UPDATE
  USING (auth.uid() = user_id);
-- >>> END MIGRATION: 004_career_aware_practice_arena.sql <<<


-- >>> START MIGRATION: 005_career_aware_roadmap_engine.sql <<<
-- =============================================================================
-- LEARN-2-HIRE 2.0: MIGRATION 005 - CAREER-AWARE DYNAMIC ROADMAP ENGINE
-- =============================================================================
-- Enhances learning_paths and learning_path_items to support:
-- 1. Career-specific role blueprints across all 12 supported platform roles
-- 2. Roadmap node types (LEARN, PRACTICE, CODE, PROJECT, INTERVIEW, REASSESSMENT)
-- 3. Dynamic node statuses (LOCKED, AVAILABLE, IN_PROGRESS, COMPLETED, RECOMMENDED)
-- 4. Prerequisite DAG tracking and estimated effort
-- 5. RLS security ensuring candidates only access their own private roadmaps

-- 1. Extend learning_paths table
ALTER TABLE public.learning_paths
  ADD COLUMN IF NOT EXISTS roadmap_version TEXT NOT NULL DEFAULT '2026.1',
  ADD COLUMN IF NOT EXISTS source_version TEXT NOT NULL DEFAULT 'Industry Standards 2026',
  ADD COLUMN IF NOT EXISTS user_mode TEXT NOT NULL DEFAULT 'BEGINNER' CHECK (user_mode IN ('BEGINNER', 'AMATEUR', 'PROFESSIONAL')),
  ADD COLUMN IF NOT EXISTS total_nodes INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS completed_nodes INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS estimated_total_hours NUMERIC(6,1) NOT NULL DEFAULT 0.0;

-- 2. Extend learning_path_items table
ALTER TABLE public.learning_path_items
  ADD COLUMN IF NOT EXISTS node_id TEXT,
  ADD COLUMN IF NOT EXISTS node_type TEXT NOT NULL DEFAULT 'LEARN' 
    CHECK (node_type IN ('LEARN', 'READ', 'WATCH', 'PRACTICE', 'CODE', 'CASE_STUDY', 'PROJECT', 'QUIZ', 'ASSESSMENT', 'INTERVIEW', 'RESOURCE', 'REASSESSMENT', 'PROOF')),
  ADD COLUMN IF NOT EXISTS node_status TEXT NOT NULL DEFAULT 'LOCKED'
    CHECK (node_status IN ('LOCKED', 'AVAILABLE', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED', 'RECOMMENDED', 'REASSESSMENT_REQUIRED')),
  ADD COLUMN IF NOT EXISTS phase_id TEXT NOT NULL DEFAULT 'PHASE_01_FOUNDATIONS'
    CHECK (phase_id IN ('PHASE_01_FOUNDATIONS', 'PHASE_02_CORE_SKILLS', 'PHASE_03_APPLIED_PRACTICE', 'PHASE_04_ADVANCED_SKILLS', 'PHASE_05_PROJECT_PROOF', 'PHASE_06_INTERVIEW_READINESS', 'PHASE_07_JOB_READINESS', 'PHASE_08_CONTINUOUS_IMPROVEMENT')),
  ADD COLUMN IF NOT EXISTS phase_title TEXT,
  ADD COLUMN IF NOT EXISTS prerequisites TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS estimated_hours NUMERIC(4,1) NOT NULL DEFAULT 4.0,
  ADD COLUMN IF NOT EXISTS why_reason TEXT,
  ADD COLUMN IF NOT EXISTS current_level TEXT NOT NULL DEFAULT 'L0' CHECK (current_level IN ('L0', 'L1', 'L2', 'L3', 'L4', 'L5')),
  ADD COLUMN IF NOT EXISTS target_level TEXT NOT NULL DEFAULT 'L4' CHECK (target_level IN ('L1', 'L2', 'L3', 'L4', 'L5')),
  ADD COLUMN IF NOT EXISTS gap INTEGER NOT NULL DEFAULT 0;

-- Make skill_id optional in learning_path_items if referencing composite blueprint nodes
ALTER TABLE public.learning_path_items
  ALTER COLUMN skill_id DROP NOT NULL;

-- 3. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_learning_paths_target_role 
  ON public.learning_paths(target_role_id);

CREATE INDEX IF NOT EXISTS idx_learning_path_items_node_status 
  ON public.learning_path_items(learning_path_id, node_status);

CREATE INDEX IF NOT EXISTS idx_learning_path_items_phase 
  ON public.learning_path_items(learning_path_id, phase_id);

CREATE INDEX IF NOT EXISTS idx_learning_path_items_node_id 
  ON public.learning_path_items(node_id);

-- 4. Row Level Security Policies
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_path_items ENABLE ROW LEVEL SECURITY;

-- Candidates can view their own learning paths
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'learning_paths' AND policyname = 'Candidates can view their own learning paths'
  ) THEN
DROP POLICY IF EXISTS "Candidates can view their own learning paths" ON public.learning_paths;
    CREATE POLICY "Candidates can view their own learning paths"
      ON public.learning_paths
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- Candidates can insert their own learning paths
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'learning_paths' AND policyname = 'Candidates can insert their own learning paths'
  ) THEN
DROP POLICY IF EXISTS "Candidates can insert their own learning paths" ON public.learning_paths;
    CREATE POLICY "Candidates can insert their own learning paths"
      ON public.learning_paths
      FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- Candidates can update their own learning paths
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'learning_paths' AND policyname = 'Candidates can update their own learning paths'
  ) THEN
DROP POLICY IF EXISTS "Candidates can update their own learning paths" ON public.learning_paths;
    CREATE POLICY "Candidates can update their own learning paths"
      ON public.learning_paths
      FOR UPDATE
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- Candidates can view their own path items
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'learning_path_items' AND policyname = 'Candidates can view their own path items'
  ) THEN
DROP POLICY IF EXISTS "Candidates can view their own path items" ON public.learning_path_items;
    CREATE POLICY "Candidates can view their own path items"
      ON public.learning_path_items
      FOR SELECT
      USING (
        EXISTS (
          SELECT 1 FROM public.learning_paths lp
          WHERE lp.id = learning_path_items.learning_path_id
            AND lp.user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- Candidates can update their own path items
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'learning_path_items' AND policyname = 'Candidates can update their own path items'
  ) THEN
DROP POLICY IF EXISTS "Candidates can update their own path items" ON public.learning_path_items;
    CREATE POLICY "Candidates can update their own path items"
      ON public.learning_path_items
      FOR UPDATE
      USING (
        EXISTS (
          SELECT 1 FROM public.learning_paths lp
          WHERE lp.id = learning_path_items.learning_path_id
            AND lp.user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- Candidates can insert their own path items
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'learning_path_items' AND policyname = 'Candidates can insert their own path items'
  ) THEN
DROP POLICY IF EXISTS "Candidates can insert their own path items" ON public.learning_path_items;
    CREATE POLICY "Candidates can insert their own path items"
      ON public.learning_path_items
      FOR INSERT
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM public.learning_paths lp
          WHERE lp.id = learning_path_items.learning_path_id
            AND lp.user_id = auth.uid()
        )
      );
  END IF;
END $$;
-- >>> END MIGRATION: 005_career_aware_roadmap_engine.sql <<<


-- >>> START MIGRATION: 006_resume_ats_opportunity_engine.sql <<<
-- ==============================================================================
-- LEARN-2-HIRE 2.0: MASTER RESUME, ATS & OPPORTUNITY ENGINE MIGRATION (006)
-- Engine: PostgreSQL 15+ (Supabase)
-- Philosophy: Private storage, non-destructive versioning, transparent scoring models,
--             zero fabricated vacancies, Row Level Security (RLS) enforcement.
-- ==============================================================================

-- 1. RESUME VERSIONS TABLE (Phase 21, 22: Private Storage & Multi-Version Vault)
-- Preserves every document uploaded or modified (V1, V2, V3...) without destructive overwrites.
CREATE TABLE IF NOT EXISTS public.resume_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  target_role TEXT NOT NULL DEFAULT 'full-stack-developer',
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('PDF', 'DOCX', 'TXT')),
  file_size INTEGER NOT NULL DEFAULT 0,
  storage_path TEXT, -- Private bucket path: resumes/{user_id}/{version_id}.pdf
  checksum TEXT NOT NULL, -- SHA-256 normalized hash for exact duplicate detection
  raw_text TEXT NOT NULL,
  parsed_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_resume_version UNIQUE (user_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_resume_versions_user ON public.resume_versions(user_id);
CREATE INDEX IF NOT EXISTS idx_resume_versions_checksum ON public.resume_versions(checksum);

-- 2. RESUME ANALYSES TABLE (Phase 26, 27, 28, 76, 78: Transparent ATS Compatibility & Model Versioning)
-- Stores calculated compatibility scores against specific job descriptions using configurable weights.
CREATE TABLE IF NOT EXISTS public.resume_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resume_version_id UUID NOT NULL REFERENCES public.resume_versions(id) ON DELETE CASCADE,
  target_job_description TEXT NOT NULL,
  target_job_title TEXT NOT NULL,
  target_company TEXT NOT NULL,
  scoring_model_version TEXT NOT NULL DEFAULT 'ATS-L2H-2026.1',
  compatibility_score NUMERIC(5,2) NOT NULL CHECK (compatibility_score >= 0 AND compatibility_score <= 100),
  eligibility_status TEXT NOT NULL DEFAULT 'POTENTIALLY_ELIGIBLE' CHECK (eligibility_status IN ('ELIGIBLE', 'POTENTIALLY_ELIGIBLE', 'NOT_ELIGIBLE', 'INSUFFICIENT_DATA')),
  eligibility_reason TEXT NOT NULL,
  matched_required_skills TEXT[] NOT NULL DEFAULT '{}',
  missing_required_skills TEXT[] NOT NULL DEFAULT '{}',
  matched_preferred_skills TEXT[] NOT NULL DEFAULT '{}',
  missing_preferred_skills TEXT[] NOT NULL DEFAULT '{}',
  dimensions_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
  analyzed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_resume_analyses_version ON public.resume_analyses(resume_version_id);
CREATE INDEX IF NOT EXISTS idx_resume_analyses_score ON public.resume_analyses(compatibility_score DESC);

-- 3. HISTORICAL JOB SNAPSHOTS TABLE (Phase 37, 38, 77: Live vs Historical Vacancy Auditing)
-- Allows historical market demand tracking while cleanly segregating inactive from live listings.
CREATE TABLE IF NOT EXISTS public.job_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id TEXT NOT NULL,
  source TEXT NOT NULL,
  title TEXT NOT NULL,
  company_name TEXT NOT NULL,
  location TEXT NOT NULL,
  is_tamil_nadu BOOLEAN NOT NULL DEFAULT false,
  is_remote BOOLEAN NOT NULL DEFAULT false,
  category TEXT NOT NULL CHECK (category IN ('JOB', 'INTERNSHIP', 'STARTUP')),
  verification_status TEXT NOT NULL DEFAULT 'LIVE' CHECK (verification_status IN ('LIVE', 'RECENTLY_VERIFIED', 'UNCONFIRMED', 'HISTORICAL')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  preferred_skills TEXT[] NOT NULL DEFAULT '{}',
  raw_snapshot_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  observed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_job_snapshots_active ON public.job_snapshots(is_active, verification_status);
CREATE INDEX IF NOT EXISTS idx_job_snapshots_tamil_nadu ON public.job_snapshots(is_tamil_nadu);

-- 4. APPLICATION TRACKER EXTENSION (Phase 49, 50: Associate Submissions with Specific Resume Versions)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'applications' AND column_name = 'resume_version_id'
  ) THEN
    ALTER TABLE public.applications
    ADD COLUMN resume_version_id UUID REFERENCES public.resume_versions(id) ON DELETE SET NULL;
  END IF;
END $$;

-- 5. ROW LEVEL SECURITY (RLS) POLICIES (Phase 21, 58: Data Privacy Enforcement)
ALTER TABLE public.resume_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_snapshots ENABLE ROW LEVEL SECURITY;

-- Resume Versions Policies: Users can only view, insert, update, or delete their own documents
DROP POLICY IF EXISTS "Users can view own resume versions" ON public.resume_versions;
CREATE POLICY "Users can view own resume versions"
  ON public.resume_versions FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own resume versions" ON public.resume_versions;
CREATE POLICY "Users can create own resume versions"
  ON public.resume_versions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own resume versions" ON public.resume_versions;
CREATE POLICY "Users can update own resume versions"
  ON public.resume_versions FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own resume versions" ON public.resume_versions;
CREATE POLICY "Users can delete own resume versions"
  ON public.resume_versions FOR DELETE
  USING (auth.uid() = user_id);

-- Resume Analyses Policies: Inherits security from resume_versions
DROP POLICY IF EXISTS "Users can view own resume analyses" ON public.resume_analyses;
CREATE POLICY "Users can view own resume analyses"
  ON public.resume_analyses FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.resume_versions rv
      WHERE rv.id = resume_analyses.resume_version_id AND rv.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can insert own resume analyses" ON public.resume_analyses;
CREATE POLICY "Users can insert own resume analyses"
  ON public.resume_analyses FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.resume_versions rv
      WHERE rv.id = resume_analyses.resume_version_id AND rv.user_id = auth.uid()
    )
  );

-- Job Snapshots Policies: Public read access for verified vacancies, restricted write access
DROP POLICY IF EXISTS "Public can view verified job snapshots" ON public.job_snapshots;
CREATE POLICY "Public can view verified job snapshots"
  ON public.job_snapshots FOR SELECT
  USING (true);
-- >>> END MIGRATION: 006_resume_ats_opportunity_engine.sql <<<


-- >>> START MIGRATION: 007_application_tracker_lifecycle.sql <<<
-- ====================================================================
-- LEARN-2-HIRE 2.0: DATABASE MIGRATION 007
-- APPLICATION TRACKER PRODUCTION LIFECYCLE UPGRADE
-- Multi-status lifecycle, immutable events, outcome source attribution,
-- withdrawal flow, and RLS data isolation.
-- ====================================================================

-- 1. EXTEND STATUS CHECK CONSTRAINT ON APPLICATIONS
DO $$
BEGIN
  -- Drop existing status constraint if exists to update status domain
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'applications_status_check'
  ) THEN
    ALTER TABLE public.applications DROP CONSTRAINT applications_status_check;
  END IF;

  ALTER TABLE public.applications
  ADD CONSTRAINT applications_status_check CHECK (
    status IN (
      'SAVED',
      'DRAFT',
      'READY_TO_APPLY',
      'APPLICATION_STARTED',
      'APPLIED',
      'SCREENING',
      'ASSESSMENT',
      'INTERVIEW',
      'OFFER',
      'OFFER_ACCEPTED',
      'OFFER_DECLINED',
      'REJECTED',
      'WITHDRAWN',
      'CLOSED',
      'EXPIRED',
      'UNKNOWN'
    )
  );
END $$;

-- 2. ADD LIFECYCLE & OUTCOME COLUMNS TO APPLICATIONS
DO $$
BEGIN
  -- career_role_slug
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'career_role_slug') THEN
    ALTER TABLE public.applications ADD COLUMN career_role_slug TEXT;
  END IF;

  -- compatibility_score
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'compatibility_score') THEN
    ALTER TABLE public.applications ADD COLUMN compatibility_score INTEGER DEFAULT NULL;
  END IF;

  -- eligibility_status
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'eligibility_status') THEN
    ALTER TABLE public.applications ADD COLUMN eligibility_status TEXT DEFAULT 'INSUFFICIENT_DATA';
  END IF;

  -- application_started_at
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'application_started_at') THEN
    ALTER TABLE public.applications ADD COLUMN application_started_at TIMESTAMPTZ;
  END IF;

  -- last_status_change_at
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'last_status_change_at') THEN
    ALTER TABLE public.applications ADD COLUMN last_status_change_at TIMESTAMPTZ DEFAULT now();
  END IF;

  -- outcome_reason_category
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'outcome_reason_category') THEN
    ALTER TABLE public.applications ADD COLUMN outcome_reason_category TEXT;
  END IF;

  -- outcome_source_type
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'outcome_source_type') THEN
    ALTER TABLE public.applications ADD COLUMN outcome_source_type TEXT DEFAULT 'UNKNOWN';
  END IF;

  -- outcome_source_confidence
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'outcome_source_confidence') THEN
    ALTER TABLE public.applications ADD COLUMN outcome_source_confidence TEXT DEFAULT 'UNKNOWN';
  END IF;

  -- withdrawal columns
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'withdrawn_at') THEN
    ALTER TABLE public.applications ADD COLUMN withdrawn_at TIMESTAMPTZ;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'withdrawal_reason_category') THEN
    ALTER TABLE public.applications ADD COLUMN withdrawal_reason_category TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'withdrawal_reason_text') THEN
    ALTER TABLE public.applications ADD COLUMN withdrawal_reason_text TEXT;
  END IF;

  -- offer columns
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'offer_date') THEN
    ALTER TABLE public.applications ADD COLUMN offer_date TIMESTAMPTZ;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'offer_details') THEN
    ALTER TABLE public.applications ADD COLUMN offer_details TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'offer_accepted_at') THEN
    ALTER TABLE public.applications ADD COLUMN offer_accepted_at TIMESTAMPTZ;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'offer_declined_reason') THEN
    ALTER TABLE public.applications ADD COLUMN offer_declined_reason TEXT;
  END IF;

  -- follow up columns
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'follow_up_date') THEN
    ALTER TABLE public.applications ADD COLUMN follow_up_date TIMESTAMPTZ;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'follow_up_notes') THEN
    ALTER TABLE public.applications ADD COLUMN follow_up_notes TEXT;
  END IF;

  -- apply url & job url
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'apply_url') THEN
    ALTER TABLE public.applications ADD COLUMN apply_url TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'applications' AND column_name = 'job_url') THEN
    ALTER TABLE public.applications ADD COLUMN job_url TEXT;
  END IF;
END $$;

-- 3. EXTEND APPLICATION_EVENTS COLUMNS
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'application_events' AND column_name = 'old_status') THEN
    ALTER TABLE public.application_events ADD COLUMN old_status TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'application_events' AND column_name = 'new_status') THEN
    ALTER TABLE public.application_events ADD COLUMN new_status TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'application_events' AND column_name = 'reason_category') THEN
    ALTER TABLE public.application_events ADD COLUMN reason_category TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'application_events' AND column_name = 'reason_text') THEN
    ALTER TABLE public.application_events ADD COLUMN reason_text TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'application_events' AND column_name = 'source_type') THEN
    ALTER TABLE public.application_events ADD COLUMN source_type TEXT DEFAULT 'UNKNOWN';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'application_events' AND column_name = 'metadata') THEN
    ALTER TABLE public.application_events ADD COLUMN metadata JSONB DEFAULT '{}'::jsonb;
  END IF;
END $$;

-- 4. PERFORMANCE & SCOPING INDEXES
CREATE INDEX IF NOT EXISTS idx_applications_user_role ON public.applications(user_id, career_role_slug);
CREATE INDEX IF NOT EXISTS idx_applications_user_applied ON public.applications(user_id, applied_date);
CREATE INDEX IF NOT EXISTS idx_applications_updated ON public.applications(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_application_events_app_time ON public.application_events(application_id, event_timestamp DESC);

-- 5. ROW LEVEL SECURITY RE-VERIFICATION
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own applications" ON public.applications;
CREATE POLICY "Users can manage own applications"
  ON public.applications FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own application events" ON public.application_events;
CREATE POLICY "Users can manage own application events"
  ON public.application_events FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_events.application_id AND a.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_events.application_id AND a.user_id = auth.uid()
    )
  );
-- >>> END MIGRATION: 007_application_tracker_lifecycle.sql <<<


-- >>> START MIGRATION: 008_security_rls_and_new_modules.sql <<<
-- ==============================================================================
-- LEARN-2-HIRE 2.0: SECURITY RLS HARDENING, MIGRATION 006 FIXES & NEW MODULES (008)
-- What this migration does:
-- 1. Adds `profiles.role` ('student' | 'admin') and allows users to INSERT their own profile row.
-- 2. Backfills missing columns on `resume_versions` and `resume_analyses` expected by the API.
-- 3. Enables Row-Level Security (RLS) on evaluations, improvement plans, audit logs, questions,
--    and read-only catalog tables so private data stays restricted to its owner.
-- 4. Adds tables for saved careers, learning bookmarks, AI coach chats, and contact messages.
-- ==============================================================================

-- 1. PROFILES: Add role column (student | admin) and missing INSERT RLS policy
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'student'
  CHECK (role IN ('student', 'admin'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS target_timeline TEXT,
  ADD COLUMN IF NOT EXISTS target_seniority TEXT;

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- 2. FIX MIGRATION 006 SKIPPED COLUMNS ON resume_versions & resume_analyses
ALTER TABLE public.resume_versions
  ADD COLUMN IF NOT EXISTS version_number INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS file_name TEXT,
  ADD COLUMN IF NOT EXISTS file_type TEXT,
  ADD COLUMN IF NOT EXISTS file_size_bytes INTEGER,
  ADD COLUMN IF NOT EXISTS checksum TEXT,
  ADD COLUMN IF NOT EXISTS raw_text TEXT,
  ADD COLUMN IF NOT EXISTS parsed_data JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

ALTER TABLE public.resume_analyses
  ADD COLUMN IF NOT EXISTS scoring_model_version TEXT DEFAULT 'ATS-L2H-2026.1',
  ADD COLUMN IF NOT EXISTS eligibility_status TEXT DEFAULT 'ELIGIBLE',
  ADD COLUMN IF NOT EXISTS dimensions_breakdown JSONB DEFAULT '{}'::jsonb;

-- 3. ENABLE MISSING RLS ON USER-SCOPED & SENSITIVE TABLES
ALTER TABLE public.project_evaluations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view evaluations for own submissions" ON public.project_evaluations;
CREATE POLICY "Users can view evaluations for own submissions"
  ON public.project_evaluations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.project_submissions ps
      WHERE ps.id = submission_id AND ps.user_id = auth.uid()
    )
  );

ALTER TABLE public.improvement_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own improvement_plans" ON public.improvement_plans;
CREATE POLICY "Users can manage own improvement_plans"
  ON public.improvement_plans FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can view audit_logs" ON public.audit_logs;
CREATE POLICY "Admins can view audit_logs"
  ON public.audit_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Users can insert own audit_logs" ON public.audit_logs;
CREATE POLICY "Users can insert own audit_logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- [008] questions RLS deferred cleanly to section 013 (fixes missing is_active column & hides answer keys)

-- Public read-only catalog RLS for remaining catalog tables
ALTER TABLE public.competencies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view competencies" ON public.competencies;
CREATE POLICY "Anyone can view competencies" ON public.competencies FOR SELECT USING (true);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view projects" ON public.projects;
CREATE POLICY "Anyone can view projects" ON public.projects FOR SELECT USING (true);

ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view project_milestones" ON public.project_milestones;
CREATE POLICY "Anyone can view project_milestones" ON public.project_milestones FOR SELECT USING (true);

ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view companies" ON public.companies;
CREATE POLICY "Anyone can view companies" ON public.companies FOR SELECT USING (true);

ALTER TABLE public.company_patterns ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view company_patterns" ON public.company_patterns;
CREATE POLICY "Anyone can view company_patterns" ON public.company_patterns FOR SELECT USING (true);

-- 4. SAVED CAREERS & LEARNING BOOKMARKS
CREATE TABLE IF NOT EXISTS public.saved_careers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  career_slug TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, career_slug)
);
ALTER TABLE public.saved_careers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own saved_careers" ON public.saved_careers;
CREATE POLICY "Users can manage own saved_careers"
  ON public.saved_careers FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.learning_bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, resource_id)
);
ALTER TABLE public.learning_bookmarks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own learning_bookmarks" ON public.learning_bookmarks;
CREATE POLICY "Users can manage own learning_bookmarks"
  ON public.learning_bookmarks FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 5. AI CAREER COACH CONVERSATIONS & MESSAGES
CREATE TABLE IF NOT EXISTS public.ai_coach_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Career Coaching Session',
  target_role_slug TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_coach_conversations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own coach conversations" ON public.ai_coach_conversations;
CREATE POLICY "Users can manage own coach conversations"
  ON public.ai_coach_conversations FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.ai_coach_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.ai_coach_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  provider TEXT,
  ai_powered BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.ai_coach_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own coach messages" ON public.ai_coach_messages;
CREATE POLICY "Users can manage own coach messages"
  ON public.ai_coach_messages FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.ai_coach_conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  );

-- 6. CONTACT & SUPPORT MESSAGES
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can submit contact_messages" ON public.contact_messages;
CREATE POLICY "Anyone can submit contact_messages"
  ON public.contact_messages FOR INSERT
  WITH CHECK (true);
DROP POLICY IF EXISTS "Admins can view contact_messages" ON public.contact_messages;
CREATE POLICY "Admins can view contact_messages"
  ON public.contact_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );
-- >>> END MIGRATION: 008_security_rls_and_new_modules.sql <<<


-- >>> START MIGRATION: 009_opportunities_employer_and_reports.sql <<<
-- Migration 009: Verified Employer Accounts, Company Hubs, Screening Questions & Scam/Expiry Reporting
-- Preserves all existing student/admin canonical schema tables cleanly.

-- 1. Allow 'employer' role alongside 'student' and 'admin'
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check CHECK (role IN ('student', 'employer', 'admin'));

-- 2. Enhance companies table for L2H Company Hubs
ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS slug TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS company_size TEXT,
  ADD COLUMN IF NOT EXISTS industry TEXT,
  ADD COLUMN IF NOT EXISTS tech_stack TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS verification_tier TEXT DEFAULT 'VERIFIED_FEED';

-- 3. Employer team membership & corporate domain verification
CREATE TABLE IF NOT EXISTS public.employer_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES public.companies(id) ON DELETE SET NULL,
  company_name TEXT NOT NULL,
  work_email_domain TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (verification_status IN ('PENDING', 'VERIFIED', 'SUSPENDED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, work_email_domain)
);

-- 4. Enhance opportunities table for student/fresher transparency & direct screening Qs
ALTER TABLE public.opportunities
  ADD COLUMN IF NOT EXISTS work_mode TEXT DEFAULT 'ONSITE',
  ADD COLUMN IF NOT EXISTS verification_tier TEXT DEFAULT 'VERIFIED_FEED',
  ADD COLUMN IF NOT EXISTS is_fresher_eligible BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS min_experience_years INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS stipend_min NUMERIC,
  ADD COLUMN IF NOT EXISTS stipend_max NUMERIC,
  ADD COLUMN IF NOT EXISTS duration_months INT,
  ADD COLUMN IF NOT EXISTS ppo_available BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS screening_questions JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS posted_by_employer_id UUID REFERENCES public.employer_members(id) ON DELETE SET NULL;

-- 5. Student scam / expired / misleading pay reporting
CREATE TABLE IF NOT EXISTS public.opportunity_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id TEXT NOT NULL,
  reporter_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (reason IN ('SCAM', 'EXPIRED', 'MISLEADING_PAY', 'DUPLICATE', 'SPAM')),
  details TEXT,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'RESOLVED', 'DISMISSED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.employer_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Employer members manage own membership" ON public.employer_members;
CREATE POLICY "Employer members manage own membership"
  ON public.employer_members
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Authenticated users can submit reports" ON public.opportunity_reports;
CREATE POLICY "Authenticated users can submit reports"
  ON public.opportunity_reports
  FOR INSERT
  WITH CHECK (auth.uid() = reporter_user_id);

DROP POLICY IF EXISTS "Users can view their own reports" ON public.opportunity_reports;
CREATE POLICY "Users can view their own reports"
  ON public.opportunity_reports
  FOR SELECT
  USING (auth.uid() = reporter_user_id);
-- >>> END MIGRATION: 009_opportunities_employer_and_reports.sql <<<


-- >>> START MIGRATION: 010_r1_r2_8role_taxonomy.sql <<<
-- ============================================================================
-- LEARN-2-HIRE 2.0: DATABASE MIGRATION 008
-- PHASE-2 R1 (SKILL-EVIDENCE AUTO-GRADED CHALLENGES),
-- R2 (SKILL-GAP TO JOB-MATCH SCORING), AND 8-ROLE CANONICAL TAXONOMY
-- ============================================================================

-- 1. SHARED CANONICAL LOWERCASE SKILL TAXONOMY + ALIASES
CREATE TABLE IF NOT EXISTS public.canonical_skills (
  id TEXT PRIMARY KEY, -- lowercase canonical tag e.g. 'javascript', 'rest-api'
  display_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'technical',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.canonical_skill_aliases (
  alias TEXT PRIMARY KEY, -- lowercase alias e.g. 'js', 'postgres', 'sklearn'
  canonical_skill_id TEXT NOT NULL REFERENCES public.canonical_skills(id) ON DELETE CASCADE
);

-- 2. 8-ROLE CANONICAL TAXONOMY (SINGLE SOURCE OF TRUTH: role_id)
CREATE TABLE IF NOT EXISTS public.canonical_roles (
  role_id TEXT PRIMARY KEY CHECK (
    role_id IN (
      'frontend',
      'backend',
      'data_ml',
      'fullstack',
      'data_analyst',
      'ai_llm',
      'qa_automation',
      'devops'
    )
  ),
  role_name TEXT NOT NULL,
  r1_tier TEXT NOT NULL,
  reuses_from TEXT[] NOT NULL DEFAULT '{}',
  core_skills TEXT[] NOT NULL DEFAULT '{}',
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add role_id column to profiles and learning_paths non-destructively if present
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'profiles') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'role_id') THEN
      ALTER TABLE public.profiles ADD COLUMN role_id TEXT;
    END IF;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'learning_paths') THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'learning_paths' AND column_name = 'role_id') THEN
      ALTER TABLE public.learning_paths ADD COLUMN role_id TEXT;
    END IF;
  END IF;
END $$;

-- 3. R1 CHALLENGES, SUBMISSIONS, AND VERIFIED BADGES TABLES
CREATE TABLE IF NOT EXISTS public.challenges (
  id TEXT PRIMARY KEY,
  role_id TEXT NOT NULL REFERENCES public.canonical_roles(role_id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  prompt TEXT NOT NULL,
  starter_code TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('javascript', 'python', 'sql')),
  sample_tests JSONB NOT NULL DEFAULT '[]'::jsonb,
  hidden_tests JSONB NOT NULL DEFAULT '[]'::jsonb,
  skill_tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Mapping table so roles 4-8 reuse subsets of the 12 core challenges cleanly
CREATE TABLE IF NOT EXISTS public.role_challenge_map (
  role_id TEXT NOT NULL REFERENCES public.canonical_roles(role_id) ON DELETE CASCADE,
  challenge_id TEXT NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  display_order INT NOT NULL DEFAULT 0,
  PRIMARY KEY (role_id, challenge_id)
);

CREATE TABLE IF NOT EXISTS public.submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  challenge_id TEXT NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  language TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('passed', 'failed', 'error', 'timeout')),
  score INT NOT NULL CHECK (score >= 0 AND score <= 100),
  test_results JSONB NOT NULL DEFAULT '[]'::jsonb,
  runtime_ms INT NOT NULL DEFAULT 0,
  attempt_number INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.verified_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  role_id TEXT NOT NULL REFERENCES public.canonical_roles(role_id) ON DELETE CASCADE,
  skill_tag TEXT NOT NULL REFERENCES public.canonical_skills(id) ON DELETE CASCADE,
  challenge_id TEXT NOT NULL REFERENCES public.challenges(id) ON DELETE CASCADE,
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, challenge_id, skill_tag)
);

-- 4. R2 USER SKILL GAPS & LEARNING PATH AUTO-UPDATE TABLE
CREATE TABLE IF NOT EXISTS public.user_skill_gaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  role_id TEXT NOT NULL,
  job_id TEXT NOT NULL,
  job_title TEXT NOT NULL,
  match_score INT NOT NULL CHECK (match_score >= 0 AND match_score <= 100),
  matched_skills TEXT[] NOT NULL DEFAULT '{}',
  missing_skills TEXT[] NOT NULL DEFAULT '{}',
  explanations JSONB NOT NULL DEFAULT '[]'::jsonb,
  recommended_learning_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, job_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_challenges_role_id ON public.challenges(role_id);
CREATE INDEX IF NOT EXISTS idx_submissions_user_challenge ON public.submissions(user_id, challenge_id, attempt_number DESC);
CREATE INDEX IF NOT EXISTS idx_verified_badges_role_skill ON public.verified_badges(role_id, skill_tag);
CREATE INDEX IF NOT EXISTS idx_verified_badges_user ON public.verified_badges(user_id);
CREATE INDEX IF NOT EXISTS idx_user_skill_gaps_user_role ON public.user_skill_gaps(user_id, role_id);

-- RLS Policies (preserving existing user isolation pattern)
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verified_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skill_gaps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own submissions" ON public.submissions;
CREATE POLICY "Users can view own submissions"
  ON public.submissions FOR SELECT
  USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users can insert own submissions" ON public.submissions;
CREATE POLICY "Users can insert own submissions"
  ON public.submissions FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Public readable verified badges" ON public.verified_badges;
CREATE POLICY "Public readable verified badges"
  ON public.verified_badges FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can manage own skill gaps" ON public.user_skill_gaps;
CREATE POLICY "Users can manage own skill gaps"
  ON public.user_skill_gaps FOR ALL
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

-- ============================================================================
-- SEED DATA: CANONICAL SKILLS, ALIASES, 8 ROLES, AND 12 CORE CHALLENGES
-- ============================================================================

INSERT INTO public.canonical_skills (id, display_name, category) VALUES
  ('javascript', 'JavaScript', 'frontend'),
  ('typescript', 'TypeScript', 'frontend'),
  ('react', 'React', 'frontend'),
  ('html', 'HTML', 'frontend'),
  ('css', 'CSS', 'frontend'),
  ('rest-api', 'REST API', 'backend'),
  ('git', 'Git', 'tooling'),
  ('responsive-design', 'Responsive Design', 'frontend'),
  ('python', 'Python', 'backend'),
  ('fastapi', 'FastAPI', 'backend'),
  ('sql', 'SQL', 'data'),
  ('postgresql', 'PostgreSQL', 'data'),
  ('docker', 'Docker', 'devops'),
  ('authentication', 'Authentication', 'security'),
  ('pytest', 'Pytest', 'testing'),
  ('pandas', 'Pandas', 'data'),
  ('scikit-learn', 'Scikit-Learn', 'ml'),
  ('machine-learning', 'Machine Learning', 'ml'),
  ('data-cleaning', 'Data Cleaning', 'data'),
  ('statistics', 'Statistics', 'data'),
  ('nlp', 'NLP', 'ai'),
  ('data-visualization', 'Data Visualization', 'data'),
  ('prompt-engineering', 'Prompt Engineering', 'ai'),
  ('embeddings', 'Embeddings', 'ai'),
  ('test-automation', 'Test Automation', 'testing'),
  ('linux', 'Linux', 'devops'),
  ('ci-cd', 'CI/CD', 'devops')
ON CONFLICT (id) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  category = EXCLUDED.category;

INSERT INTO public.canonical_skill_aliases (alias, canonical_skill_id) VALUES
  ('js', 'javascript'),
  ('ecmascript', 'javascript'),
  ('es6', 'javascript'),
  ('ts', 'typescript'),
  ('reactjs', 'react'),
  ('react.js', 'react'),
  ('nextjs', 'react'),
  ('next.js', 'react'),
  ('html5', 'html'),
  ('css3', 'css'),
  ('tailwind', 'css'),
  ('tailwind css', 'css'),
  ('restful api', 'rest-api'),
  ('rest apis', 'rest-api'),
  ('rest', 'rest-api'),
  ('github', 'git'),
  ('git & github', 'git'),
  ('mobile-first', 'responsive-design'),
  ('py', 'python'),
  ('python3', 'python'),
  ('fast-api', 'fastapi'),
  ('postgres', 'postgresql'),
  ('psql', 'postgresql'),
  ('sql & relational dbs', 'sql'),
  ('mysql', 'sql'),
  ('sqlite', 'sql'),
  ('containers', 'docker'),
  ('docker & deployment', 'docker'),
  ('oauth', 'authentication'),
  ('jwt', 'authentication'),
  ('auth', 'authentication'),
  ('unit testing', 'pytest'),
  ('pd', 'pandas'),
  ('sklearn', 'scikit-learn'),
  ('scikit learn', 'scikit-learn'),
  ('ml', 'machine-learning'),
  ('supervised learning', 'machine-learning'),
  ('eda', 'data-cleaning'),
  ('feature engineering', 'data-cleaning'),
  ('stats', 'statistics'),
  ('natural language processing', 'nlp'),
  ('matplotlib', 'data-visualization'),
  ('power bi', 'data-visualization'),
  ('tableau', 'data-visualization'),
  ('llm', 'prompt-engineering'),
  ('llms', 'prompt-engineering'),
  ('rag', 'embeddings'),
  ('vector search', 'embeddings'),
  ('playwright', 'test-automation'),
  ('selenium', 'test-automation'),
  ('cypress', 'test-automation'),
  ('bash', 'linux'),
  ('shell', 'linux'),
  ('github actions', 'ci-cd'),
  ('cicd', 'ci-cd')
ON CONFLICT (alias) DO UPDATE SET
  canonical_skill_id = EXCLUDED.canonical_skill_id;

INSERT INTO public.canonical_roles (role_id, role_name, r1_tier, reuses_from, core_skills, display_order) VALUES
  ('frontend', 'Frontend Developer', 'Primary (4 challenges)', '{}', ARRAY['javascript','typescript','react','html','css','rest-api','git','responsive-design'], 1),
  ('backend', 'Backend Developer', 'Primary (4 challenges)', '{}', ARRAY['python','fastapi','rest-api','sql','postgresql','docker','authentication','pytest'], 2),
  ('data_ml', 'Data / ML Engineer', 'Primary (4 challenges)', '{}', ARRAY['python','sql','pandas','scikit-learn','machine-learning','data-cleaning','statistics','nlp'], 3),
  ('fullstack', 'Full-Stack Developer', 'Reuses frontend + backend', ARRAY['frontend','backend'], ARRAY['react','typescript','python','fastapi','sql','rest-api','git','docker'], 4),
  ('data_analyst', 'Data Analyst', 'Reuses data_ml', ARRAY['data_ml'], ARRAY['sql','python','pandas','statistics','data-cleaning','data-visualization'], 5),
  ('ai_llm', 'AI / LLM Engineer', 'Reuses data_ml + backend', ARRAY['data_ml','backend'], ARRAY['python','nlp','machine-learning','fastapi','rest-api','prompt-engineering','embeddings'], 6),
  ('qa_automation', 'QA / Automation Engineer', 'Reuses backend + frontend', ARRAY['backend','frontend'], ARRAY['python','pytest','javascript','rest-api','git','sql','test-automation'], 7),
  ('devops', 'DevOps / Cloud Engineer', 'Reuses backend', ARRAY['backend'], ARRAY['docker','git','python','sql','linux','ci-cd','authentication'], 8)
ON CONFLICT (role_id) DO UPDATE SET
  role_name = EXCLUDED.role_name,
  r1_tier = EXCLUDED.r1_tier,
  reuses_from = EXCLUDED.reuses_from,
  core_skills = EXCLUDED.core_skills,
  display_order = EXCLUDED.display_order;

-- Seed 12 Core Challenges (4 per Primary Role)
INSERT INTO public.challenges (id, role_id, title, difficulty, prompt, starter_code, language, sample_tests, hidden_tests, skill_tags) VALUES
  (
    'fe-debounce',
    'frontend',
    'Debounce Utility',
    'medium',
    'Implement `debounce(fn, delayMs)` in JavaScript that delays invoking `fn` until after `delayMs` milliseconds have elapsed since the last call, forwarding the latest arguments.',
    'function debounce(fn, delayMs) {\n  // TODO: Return a debounced function\n  let timer = null;\n  return function (...args) {\n    clearTimeout(timer);\n    timer = setTimeout(() => fn.apply(this, args), delayMs);\n  };\n}',
    'javascript',
    '[{"id":"s1","name":"Coalesces rapid calls into one"},{"id":"s2","name":"Forwards latest arguments"}]'::jsonb,
    '[{"id":"h1","name":"Fires again after cooldown"},{"id":"h2","name":"Preserves multiple arguments"},{"id":"h3","name":"Zero delay handles async tick"}]'::jsonb,
    ARRAY['javascript','typescript','react']
  ),
  (
    'fe-state-filter-sort',
    'frontend',
    'State Filter & Sort Logic',
    'easy',
    'Implement `filterAndSortItems(items, query, sortBy)` in JavaScript. Filter items whose `title` or `tag` matches `query` (case-insensitive) and sort by `score` descending or `title` ascending.',
    'function filterAndSortItems(items, query, sortBy = "score") {\n  // TODO: Filter and return a new sorted array without mutating input\n  const q = (query || "").trim().toLowerCase();\n  const filtered = items.filter((item) => {\n    if (!q) return true;\n    return (\n      String(item.title || "").toLowerCase().includes(q) ||\n      String(item.tag || "").toLowerCase().includes(q)\n    );\n  });\n  return [...filtered].sort((a, b) => {\n    if (sortBy === "title") return String(a.title).localeCompare(String(b.title));\n    return (b.score || 0) - (a.score || 0);\n  });\n}',
    'javascript',
    '[{"id":"s1","name":"Case-insensitive query filter"},{"id":"s2","name":"Sort by score descending"}]'::jsonb,
    '[{"id":"h1","name":"Sort by title ascending"},{"id":"h2","name":"Does not mutate input array"},{"id":"h3","name":"Empty query returns all items"}]'::jsonb,
    ARRAY['javascript','react','responsive-design']
  ),
  (
    'fe-form-validation',
    'frontend',
    'Form Validation Parser',
    'easy',
    'Implement `validateSignupForm(payload)` returning `{ valid: boolean, errors: Record<string, string> }` checking email format, password length >= 8, and non-empty `fullName`.',
    'function validateSignupForm(payload) {\n  const errors = {};\n  const email = String(payload?.email || "").trim();\n  const password = String(payload?.password || "");\n  const fullName = String(payload?.fullName || "").trim();\n  if (!fullName) errors.fullName = "Name is required";\n  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) errors.email = "Invalid email";\n  if (password.length < 8) errors.password = "Password must be at least 8 characters";\n  return { valid: Object.keys(errors).length === 0, errors };\n}',
    'javascript',
    '[{"id":"s1","name":"Valid payload passes"},{"id":"s2","name":"Invalid email and short password fail"}]'::jsonb,
    '[{"id":"h1","name":"Whitespace-only name fails"},{"id":"h2","name":"Nullish payload handled safely"},{"id":"h3","name":"Boundary 8-char password passes"}]'::jsonb,
    ARRAY['javascript','typescript','html','css']
  ),
  (
    'fe-array-tree-flatten',
    'frontend',
    'Array & Tree Flattening for UI',
    'medium',
    'Implement `flattenNavigationTree(nodes)` in JavaScript to convert nested `{ id, label, children?: Node[] }` trees into a flat ordered list of `{ id, label, depth }` items.',
    'function flattenNavigationTree(nodes, depth = 0) {\n  const out = [];\n  for (const node of nodes || []) {\n    out.push({ id: node.id, label: node.label, depth });\n    if (Array.isArray(node.children) && node.children.length > 0) {\n      out.push(...flattenNavigationTree(node.children, depth + 1));\n    }\n  }\n  return out;\n}',
    'javascript',
    '[{"id":"s1","name":"Flattens 2-level menu tree"},{"id":"s2","name":"Preserves depth metadata"}]'::jsonb,
    '[{"id":"h1","name":"Deep 4-level nesting"},{"id":"h2","name":"Empty and missing children"},{"id":"h3","name":"Preserves pre-order traversal"}]'::jsonb,
    ARRAY['javascript','typescript','react']
  ),
  (
    'be-jwt-validator',
    'backend',
    'JWT Payload Validator',
    'medium',
    'Implement `validate_jwt_claims(claims: dict, now_ts: int, required_role: str | None = None) -> dict` in Python. Verify `sub`, `exp > now_ts`, and optional `role == required_role`. Return `{"valid": bool, "reason": str}`.',
    'def validate_jwt_claims(claims: dict, now_ts: int, required_role: str | None = None) -> dict:\n    if not isinstance(claims, dict) or not claims.get("sub"):\n        return {"valid": False, "reason": "missing_sub"}\n    exp = claims.get("exp")\n    if not isinstance(exp, (int, float)) or exp <= now_ts:\n        return {"valid": False, "reason": "token_expired"}\n    if required_role and claims.get("role") != required_role:\n        return {"valid": False, "reason": "insufficient_role"}\n    return {"valid": True, "reason": "ok"}',
    'python',
    '[{"id":"s1","name":"Valid non-expired token"},{"id":"s2","name":"Expired token rejected"}]'::jsonb,
    '[{"id":"h1","name":"Missing sub rejected"},{"id":"h2","name":"Role mismatch rejected"},{"id":"h3","name":"Boundary exp == now_ts rejected"}]'::jsonb,
    ARRAY['python','authentication','fastapi']
  ),
  (
    'be-rate-limiter',
    'backend',
    'Rate-Limiter Bucket Logic',
    'medium',
    'Implement a `TokenBucketLimiter` or `check_rate_limit(timestamps: list[int], now_ts: int, limit: int, window_sec: int) -> tuple[bool, list[int]]` sliding window rate limiter in Python.',
    'def check_rate_limit(timestamps: list, now_ts: int, limit: int, window_sec: int):\n    active = [t for t in timestamps if now_ts - t < window_sec]\n    if len(active) >= limit:\n        return False, active\n    active.append(now_ts)\n    return True, active',
    'python',
    '[{"id":"s1","name":"Allows requests within limit"},{"id":"s2","name":"Blocks request exceeding window limit"}]'::jsonb,
    '[{"id":"h1","name":"Prunes expired timestamps"},{"id":"h2","name":"Exact window boundary expires"},{"id":"h3","name":"Empty history starts at count 1"}]'::jsonb,
    ARRAY['python','fastapi','rest-api','docker']
  ),
  (
    'be-json-normalizer',
    'backend',
    'JSON Schema Normalizer',
    'easy',
    'Implement `normalize_job_payload(raw: dict) -> dict` in Python to normalize `title` (stripped), `skills` (lowercase deduplicated list preserving order), and `is_remote` (boolean).',
    'def normalize_job_payload(raw: dict) -> dict:\n    title = str(raw.get("title", "")).strip()\n    raw_skills = raw.get("skills") or []\n    seen = set()\n    skills = []\n    for s in raw_skills:\n        clean = str(s).strip().lower()\n        if clean and clean not in seen:\n            seen.add(clean)\n            skills.append(clean)\n    remote_val = raw.get("is_remote", False)\n    if isinstance(remote_val, str):\n        is_remote = remote_val.strip().lower() in ("true", "1", "yes")\n    else:\n        is_remote = bool(remote_val)\n    return {"title": title, "skills": skills, "is_remote": is_remote}',
    'python',
    '[{"id":"s1","name":"Lowercases and deduplicates skills"},{"id":"s2","name":"Coerces string remote flag"}]'::jsonb,
    '[{"id":"h1","name":"Preserves first-seen skill order"},{"id":"h2","name":"Handles missing optional fields"},{"id":"h3","name":"Strips whitespace around title and skills"}]'::jsonb,
    ARRAY['python','rest-api','pytest']
  ),
  (
    'be-pagination-filter',
    'backend',
    'Pagination & Filter Query Builder',
    'medium',
    'Implement `paginate_and_filter(rows: list[dict], role_id: str | None = None, page: int = 1, page_size: int = 10) -> dict` returning `items`, `total`, `page`, `total_pages`.',
    'import math\n\ndef paginate_and_filter(rows: list, role_id: str | None = None, page: int = 1, page_size: int = 10) -> dict:\n    filtered = [r for r in rows if not role_id or r.get("role_id") == role_id]\n    total = len(filtered)\n    safe_size = max(1, int(page_size))\n    total_pages = max(1, math.ceil(total / safe_size)) if total > 0 else 0\n    safe_page = max(1, int(page))\n    start = (safe_page - 1) * safe_size\n    return {\n        "items": filtered[start:start + safe_size],\n        "total": total,\n        "page": safe_page,\n        "total_pages": total_pages,\n    }',
    'python',
    '[{"id":"s1","name":"Filters by role_id and paginates"},{"id":"s2","name":"Computes total_pages accurately"}]'::jsonb,
    '[{"id":"h1","name":"Out-of-range page returns empty items"},{"id":"h2","name":"Empty result gives total_pages 0"},{"id":"h3","name":"None role_id returns all rows"}]'::jsonb,
    ARRAY['python','sql','postgresql','fastapi']
  ),
  (
    'ml-missing-imputer',
    'data_ml',
    'Missing-Value Imputer',
    'easy',
    'Implement `impute_numeric_mean(values: list[float | None]) -> list[float]` in Python replacing `None` entries with the rounded mean (2 decimals) of non-null entries, or `0.0` if all values are `None`.',
    'def impute_numeric_mean(values: list) -> list:\n    valid = [float(v) for v in values if v is not None]\n    fill = round(sum(valid) / len(valid), 2) if valid else 0.0\n    return [round(float(v), 2) if v is not None else fill for v in values]',
    'python',
    '[{"id":"s1","name":"Replaces None with column mean"},{"id":"s2","name":"All-None list falls back to 0.0"}]'::jsonb,
    '[{"id":"h1","name":"Handles negative numbers"},{"id":"h2","name":"Preserves original order"},{"id":"h3","name":"Handles empty list"}]'::jsonb,
    ARRAY['python','pandas','data-cleaning']
  ),
  (
    'ml-precision-recall',
    'data_ml',
    'Precision & Recall Calculator',
    'easy',
    'Implement `classification_metrics(y_true: list[int], y_pred: list[int]) -> dict` in Python returning `{"precision": float, "recall": float, "f1": float}` rounded to 4 decimals.',
    'def classification_metrics(y_true: list, y_pred: list) -> dict:\n    tp = sum(1 for yt, yp in zip(y_true, y_pred) if yt == 1 and yp == 1)\n    fp = sum(1 for yt, yp in zip(y_true, y_pred) if yt == 0 and yp == 1)\n    fn = sum(1 for yt, yp in zip(y_true, y_pred) if yt == 1 and yp == 0)\n    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0\n    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0\n    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0\n    return {\n        "precision": round(precision, 4),\n        "recall": round(recall, 4),\n        "f1": round(f1, 4),\n    }',
    'python',
    '[{"id":"s1","name":"Computes precision, recall, f1"},{"id":"s2","name":"Handles zero true positives"}]'::jsonb,
    '[{"id":"h1","name":"Perfect prediction returns 1.0"},{"id":"h2","name":"All negative predictions safe"},{"id":"h3","name":"Imbalanced class rounding"}]'::jsonb,
    ARRAY['python','scikit-learn','machine-learning','statistics']
  ),
  (
    'ml-feature-scaling',
    'data_ml',
    'Feature Scaling & Normalization',
    'medium',
    'Implement `min_max_scale(values: list[float]) -> list[float]` in Python scaling values into `[0.0, 1.0]` rounded to 4 decimals. Constant arrays return `0.0` for all elements.',
    'def min_max_scale(values: list) -> list:\n    if not values:\n        return []\n    lo = min(values)\n    hi = max(values)\n    span = hi - lo\n    if span == 0:\n        return [0.0 for _ in values]\n    return [round((v - lo) / span, 4) for v in values]',
    'python',
    '[{"id":"s1","name":"Scales ascending vector"},{"id":"s2","name":"Constant vector returns zeros"}]'::jsonb,
    '[{"id":"h1","name":"Handles negative numbers"},{"id":"h2","name":"Handles empty vector"},{"id":"h3","name":"Handles single element"}]'::jsonb,
    ARRAY['python','scikit-learn','machine-learning','data-cleaning']
  ),
  (
    'ml-top-n-sql',
    'data_ml',
    'Top-N SQL Aggregation Query',
    'medium',
    'Write a SQL SELECT query against `candidate_scores(role_id, candidate_name, score)` returning `role_id`, `avg_score` (ROUND(AVG(score), 2)), and `total_attempts` (COUNT(*)) grouped by `role_id`, ordered by `avg_score` DESC, `role_id` ASC, limited to top 3.',
    'SELECT\n  role_id,\n  ROUND(AVG(score), 2) AS avg_score,\n  COUNT(*) AS total_attempts\nFROM candidate_scores\nGROUP BY role_id\nORDER BY avg_score DESC, role_id ASC\nLIMIT 3;',
    'sql',
    '[{"id":"s1","name":"Returns top 3 roles ordered by avg_score"},{"id":"s2","name":"Includes avg_score and total_attempts"}]'::jsonb,
    '[{"id":"h1","name":"Handles tie-breaking by role_id ASC"},{"id":"h2","name":"Rounds avg_score to 2 decimals"},{"id":"h3","name":"Read-only SELECT validation"}]'::jsonb,
    ARRAY['sql','statistics','data-visualization']
  )
ON CONFLICT (id) DO UPDATE SET
  role_id = EXCLUDED.role_id,
  title = EXCLUDED.title,
  difficulty = EXCLUDED.difficulty,
  prompt = EXCLUDED.prompt,
  starter_code = EXCLUDED.starter_code,
  language = EXCLUDED.language,
  sample_tests = EXCLUDED.sample_tests,
  hidden_tests = EXCLUDED.hidden_tests,
  skill_tags = EXCLUDED.skill_tags;

-- Role-Challenge Mapping across all 8 roles
INSERT INTO public.role_challenge_map (role_id, challenge_id, display_order) VALUES
  -- Primary 1: frontend
  ('frontend', 'fe-debounce', 1),
  ('frontend', 'fe-state-filter-sort', 2),
  ('frontend', 'fe-form-validation', 3),
  ('frontend', 'fe-array-tree-flatten', 4),
  -- Primary 2: backend
  ('backend', 'be-jwt-validator', 1),
  ('backend', 'be-rate-limiter', 2),
  ('backend', 'be-json-normalizer', 3),
  ('backend', 'be-pagination-filter', 4),
  -- Primary 3: data_ml
  ('data_ml', 'ml-missing-imputer', 1),
  ('data_ml', 'ml-precision-recall', 2),
  ('data_ml', 'ml-feature-scaling', 3),
  ('data_ml', 'ml-top-n-sql', 4),
  -- Role 4: fullstack (reuses frontend + backend)
  ('fullstack', 'fe-debounce', 1),
  ('fullstack', 'fe-form-validation', 2),
  ('fullstack', 'be-rate-limiter', 3),
  ('fullstack', 'be-pagination-filter', 4),
  -- Role 5: data_analyst (reuses data_ml)
  ('data_analyst', 'ml-missing-imputer', 1),
  ('data_analyst', 'ml-feature-scaling', 2),
  ('data_analyst', 'ml-top-n-sql', 3),
  -- Role 6: ai_llm (reuses data_ml + backend)
  ('ai_llm', 'ml-precision-recall', 1),
  ('ai_llm', 'ml-feature-scaling', 2),
  ('ai_llm', 'be-rate-limiter', 3),
  ('ai_llm', 'be-json-normalizer', 4),
  -- Role 7: qa_automation (reuses backend + frontend)
  ('qa_automation', 'fe-form-validation', 1),
  ('qa_automation', 'fe-state-filter-sort', 2),
  ('qa_automation', 'be-jwt-validator', 3),
  ('qa_automation', 'be-json-normalizer', 4),
  -- Role 8: devops (reuses backend)
  ('devops', 'be-jwt-validator', 1),
  ('devops', 'be-rate-limiter', 2),
  ('devops', 'be-pagination-filter', 3)
ON CONFLICT (role_id, challenge_id) DO UPDATE SET
  display_order = EXCLUDED.display_order;
-- >>> END MIGRATION: 010_r1_r2_8role_taxonomy.sql <<<


-- >>> START MIGRATION: 011_r2_skill_intelligence_matching.sql <<<
-- ==============================================================================
-- LEARN-2-HIRE 2.0: R2 SKILL INTELLIGENCE, RESUME PARSING, JOB MATCHING & EVALUATION (011)
-- Additive migration extending migrations 001–010 without modifying R1 or R3 schemas.
-- ==============================================================================

-- 1. Extend canonical_skills with category, ESCO reference, and related skill links
ALTER TABLE IF EXISTS public.canonical_skills
  ADD COLUMN IF NOT EXISTS esco_uri TEXT,
  ADD COLUMN IF NOT EXISTS related_skills TEXT[] NOT NULL DEFAULT '{}';

-- 2. R2 Career Role Intelligence Catalog (10 Core Roles + Dynamic Extensions)
CREATE TABLE IF NOT EXISTS public.r2_career_roles (
  role_slug TEXT PRIMARY KEY,
  role_title TEXT NOT NULL,
  description TEXT NOT NULL,
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  preferred_skills TEXT[] NOT NULL DEFAULT '{}',
  related_skills TEXT[] NOT NULL DEFAULT '{}',
  skill_importance JSONB NOT NULL DEFAULT '{}'::jsonb,
  job_categories TEXT[] NOT NULL DEFAULT '{}',
  suggested_resources JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Persistent Learner Skill Profile with Provenance & Confirmation State
CREATE TABLE IF NOT EXISTS public.r2_learner_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL,
  canonical_name TEXT NOT NULL,
  original_text TEXT NOT NULL,
  category TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('RESUME', 'MANUAL', 'ASSESSMENT', 'PRACTICE')),
  extraction_method TEXT NOT NULL,
  confidence NUMERIC(4,3) CHECK (confidence >= 0 AND confidence <= 1),
  supporting_text TEXT,
  evidence_location TEXT,
  is_confirmed BOOLEAN NOT NULL DEFAULT false,
  experience_level TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, skill_id)
);

-- 4. Resume Extraction Records (PDF / DOCX / TXT)
CREATE TABLE IF NOT EXISTS public.r2_resume_extractions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('PDF', 'DOCX', 'TXT')),
  file_size_bytes INTEGER NOT NULL,
  checksum TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PARSED', 'EMPTY', 'CORRUPTED', 'UNSUPPORTED', 'NEEDS_OCR')),
  is_scanned_pdf BOOLEAN NOT NULL DEFAULT false,
  needs_ocr BOOLEAN NOT NULL DEFAULT false,
  extracted_text_length INTEGER NOT NULL DEFAULT 0,
  education_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  experience_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  projects_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  skills_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Structured Job Description Skill Requirements (Consumes R3 Jobs without Duplicating Ingestion)
CREATE TABLE IF NOT EXISTS public.r2_job_skill_requirements (
  job_id TEXT PRIMARY KEY,
  source_name TEXT NOT NULL,
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  preferred_skills TEXT[] NOT NULL DEFAULT '{}',
  related_skills TEXT[] NOT NULL DEFAULT '{}',
  ambiguous_notes TEXT,
  has_sufficient_data BOOLEAN NOT NULL DEFAULT true,
  extracted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Explainable R2 Match Results (60/20/20 Model) & Top-3 Skill Gaps
CREATE TABLE IF NOT EXISTS public.r2_job_match_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resume_id UUID REFERENCES public.r2_resume_extractions(id) ON DELETE SET NULL,
  job_id TEXT NOT NULL,
  match_score NUMERIC(5,2) CHECK (match_score >= 0 AND match_score <= 100),
  required_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  preferred_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  related_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  matched_skills TEXT[] NOT NULL DEFAULT '{}',
  missing_required_skills TEXT[] NOT NULL DEFAULT '{}',
  missing_preferred_skills TEXT[] NOT NULL DEFAULT '{}',
  top_gaps_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  explanation TEXT NOT NULL,
  insufficient_data BOOLEAN NOT NULL DEFAULT false,
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, job_id)
);

-- 7. R2 50-Pair Synthetic Evaluation Benchmark Runs
CREATE TABLE IF NOT EXISTS public.r2_evaluation_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dataset_name TEXT NOT NULL,
  total_pairs INTEGER NOT NULL,
  agreement_pct NUMERIC(5,2) NOT NULL,
  accuracy NUMERIC(5,4) NOT NULL,
  precision_score NUMERIC(5,4) NOT NULL,
  recall_score NUMERIC(5,4) NOT NULL,
  f1_score NUMERIC(5,4) NOT NULL,
  confusion_matrix_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for fast matching & filtering
CREATE INDEX IF NOT EXISTS idx_r2_learner_skills_user ON public.r2_learner_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_r2_resume_extractions_user_checksum ON public.r2_resume_extractions(user_id, checksum);
CREATE INDEX IF NOT EXISTS idx_r2_job_match_results_user_score ON public.r2_job_match_results(user_id, match_score DESC);

-- Row-Level Security (Preserves R4 Ownership Controls)
ALTER TABLE public.r2_career_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.r2_learner_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.r2_resume_extractions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.r2_job_skill_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.r2_job_match_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.r2_evaluation_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public readable r2_career_roles" ON public.r2_career_roles;
CREATE POLICY "Public readable r2_career_roles"
  ON public.r2_career_roles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public readable r2_job_skill_requirements" ON public.r2_job_skill_requirements;
CREATE POLICY "Public readable r2_job_skill_requirements"
  ON public.r2_job_skill_requirements FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public readable r2_evaluation_runs" ON public.r2_evaluation_runs;
CREATE POLICY "Public readable r2_evaluation_runs"
  ON public.r2_evaluation_runs FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users manage own r2_learner_skills" ON public.r2_learner_skills;
CREATE POLICY "Users manage own r2_learner_skills"
  ON public.r2_learner_skills FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own r2_resume_extractions" ON public.r2_resume_extractions;
CREATE POLICY "Users manage own r2_resume_extractions"
  ON public.r2_resume_extractions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own r2_job_match_results" ON public.r2_job_match_results;
CREATE POLICY "Users manage own r2_job_match_results"
  ON public.r2_job_match_results FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
-- >>> END MIGRATION: 011_r2_skill_intelligence_matching.sql <<<


-- >>> START MIGRATION: 012_shared_platform_r1_integration.sql <<<
-- ==============================================================================
-- LEARN-2-HIRE 2.0: SHARED PLATFORM & R1 SEQUENTIAL EVIDENCE INTEGRATION (012)
-- Additive migration extending 001–011 without breaking existing R2 tables or R3 feeds.
-- ==============================================================================

-- 1. Extend profiles with shared career & job preferences (idempotent)
ALTER TABLE IF EXISTS public.profiles
  ADD COLUMN IF NOT EXISTS preferred_locations TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS target_career_slug TEXT;

-- 2. R1 Role Pathways (Python Developer, Data Analyst, AI/ML Engineer)
CREATE TABLE IF NOT EXISTS public.r1_role_pathways (
  role_slug TEXT PRIMARY KEY,
  role_title TEXT NOT NULL,
  description TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. R1 Sequential Challenges (Level 1 Beginner -> Level 4 Advanced, 10+ per role)
CREATE TABLE IF NOT EXISTS public.r1_sequential_challenges (
  challenge_id TEXT PRIMARY KEY,
  role_slug TEXT NOT NULL REFERENCES public.r1_role_pathways(role_slug) ON DELETE CASCADE,
  sequence_number INTEGER NOT NULL CHECK (sequence_number >= 1),
  prerequisite_id TEXT REFERENCES public.r1_sequential_challenges(challenge_id),
  level_code TEXT NOT NULL CHECK (level_code IN ('LEVEL_1_BEGINNER', 'LEVEL_2_BASIC', 'LEVEL_3_INTERMEDIATE', 'LEVEL_4_ADVANCED')),
  title TEXT NOT NULL,
  skill_tested TEXT NOT NULL,
  description TEXT NOT NULL,
  instructions TEXT NOT NULL,
  io_format TEXT NOT NULL,
  constraints TEXT NOT NULL,
  starter_code TEXT NOT NULL,
  supported_languages TEXT[] NOT NULL DEFAULT ARRAY['python'],
  examples_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  public_tests_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  hidden_tests_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  max_score INTEGER NOT NULL DEFAULT 100,
  pass_threshold INTEGER NOT NULL DEFAULT 70,
  badge_title TEXT NOT NULL,
  UNIQUE (role_slug, sequence_number)
);

-- 4. R1 Immutable Submission Attempts (never overwritten)
CREATE TABLE IF NOT EXISTS public.r1_challenge_attempts (
  submission_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  challenge_id TEXT NOT NULL REFERENCES public.r1_sequential_challenges(challenge_id) ON DELETE CASCADE,
  role_slug TEXT NOT NULL,
  language TEXT NOT NULL,
  code TEXT NOT NULL,
  attempt_number INTEGER NOT NULL CHECK (attempt_number >= 1),
  status TEXT NOT NULL CHECK (status IN (
    'QUEUED', 'RUNNING', 'ACCEPTED', 'PARTIALLY_ACCEPTED', 'WRONG_ANSWER',
    'COMPILATION_ERROR', 'RUNTIME_ERROR', 'TIME_LIMIT_EXCEEDED',
    'MEMORY_LIMIT_EXCEEDED', 'OUTPUT_LIMIT_EXCEEDED', 'INTERNAL_FAILURE'
  )),
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
  passed_tests INTEGER NOT NULL DEFAULT 0,
  total_tests INTEGER NOT NULL DEFAULT 0,
  public_results_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  hidden_summary_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  execution_time_ms INTEGER NOT NULL DEFAULT 0,
  memory_kb INTEGER,
  error_category TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. R1 Per-Role Independent Progress
CREATE TABLE IF NOT EXISTS public.r1_role_progress (
  user_id TEXT NOT NULL,
  role_slug TEXT NOT NULL REFERENCES public.r1_role_pathways(role_slug) ON DELETE CASCADE,
  highest_passed_seq INTEGER NOT NULL DEFAULT 0,
  completed_challenge_ids TEXT[] NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role_slug)
);

-- 6. R1 Verified Badges (Strictly separate from R2 resume skills; no duplicates)
CREATE TABLE IF NOT EXISTS public.r1_skill_badges (
  badge_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  verified_skill TEXT NOT NULL,
  role_slug TEXT NOT NULL,
  challenge_id TEXT NOT NULL REFERENCES public.r1_sequential_challenges(challenge_id) ON DELETE CASCADE,
  badge_title TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('NOT_EARNED', 'IN_PROGRESS', 'EARNED', 'REVOKED')),
  evidence_reference TEXT NOT NULL,
  award_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role_slug, challenge_id)
);

-- 7. Learning Hub Progress (Studying never auto-awards R1 badges)
CREATE TABLE IF NOT EXISTS public.learning_hub_progress (
  user_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  topic_title TEXT NOT NULL,
  related_skill TEXT NOT NULL,
  role_slug TEXT NOT NULL,
  level_band TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('OPENED', 'IN_PROGRESS', 'COMPLETED')),
  last_activity TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, topic_id)
);

-- 8. Unified Interview Sessions
CREATE TABLE IF NOT EXISTS public.r1_interview_sessions (
  session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  role_slug TEXT NOT NULL,
  interview_type TEXT NOT NULL,
  stage_level TEXT NOT NULL,
  questions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  answers_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  overall_score INTEGER NOT NULL CHECK (overall_score >= 0 AND overall_score <= 100),
  strengths TEXT[] NOT NULL DEFAULT '{}',
  weak_areas TEXT[] NOT NULL DEFAULT '{}',
  recommendations TEXT[] NOT NULL DEFAULT '{}',
  feedback_summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Unified Learner Job Applications (Full lifecycle + interview dates + reminders)
CREATE TABLE IF NOT EXISTS public.r1_learner_applications (
  application_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  job_id TEXT NOT NULL,
  company_name TEXT NOT NULL,
  job_title TEXT NOT NULL,
  role_slug TEXT,
  location TEXT,
  work_mode TEXT,
  original_job_link TEXT,
  status TEXT NOT NULL CHECK (status IN ('SAVED', 'APPLIED', 'ASSESSMENT', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED', 'WITHDRAWN')),
  applied_date TEXT,
  interview_date TEXT,
  reminder_at TEXT,
  notes TEXT NOT NULL DEFAULT '',
  history_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, job_id)
);

-- 10. Server Audit Log
CREATE TABLE IF NOT EXISTS public.platform_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  module TEXT NOT NULL,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS Policies (Protected learner ownership; hidden_tests_json denied to client queries)
ALTER TABLE public.r1_role_pathways ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.r1_sequential_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.r1_challenge_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.r1_role_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.r1_skill_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_hub_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.r1_interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.r1_learner_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "R1 pathways readable" ON public.r1_role_pathways;
CREATE POLICY "R1 pathways readable" ON public.r1_role_pathways FOR SELECT USING (true);

DROP POLICY IF EXISTS "Own R1 attempts" ON public.r1_challenge_attempts;
CREATE POLICY "Own R1 attempts" ON public.r1_challenge_attempts
  FOR SELECT USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Own R1 progress" ON public.r1_role_progress;
CREATE POLICY "Own R1 progress" ON public.r1_role_progress
  FOR SELECT USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Own R1 badges" ON public.r1_skill_badges;
CREATE POLICY "Own R1 badges" ON public.r1_skill_badges
  FOR SELECT USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Own learning hub progress" ON public.learning_hub_progress;
CREATE POLICY "Own learning hub progress" ON public.learning_hub_progress
  FOR ALL USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Own interview sessions" ON public.r1_interview_sessions;
CREATE POLICY "Own interview sessions" ON public.r1_interview_sessions
  FOR ALL USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Own learner applications" ON public.r1_learner_applications;
CREATE POLICY "Own learner applications" ON public.r1_learner_applications
  FOR ALL USING (auth.uid()::text = user_id);
-- >>> END MIGRATION: 012_shared_platform_r1_integration.sql <<<


-- >>> START MIGRATION: 013_r4_security_storage_portfolio_audit.sql <<<
-- ==============================================================================
-- LEARN-2-HIRE 2.0: R4 ROLE-BASED ACCESS, RLS HARDENING, PRIVATE RESUME STORAGE,
-- EXPLICIT PORTFOLIO SHARING & AUDIT LOGGING (013)
-- Additive migration preserving R1, R2, Learning Hub, and existing migrations 001-012.
-- ==============================================================================

-- 1. ROLE TAXONOMY HARMONIZATION ('student'/'learner', 'employer'/'recruiter', 'admin')
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('student', 'learner', 'employer', 'recruiter', 'admin'));

-- Helper function (SECURITY DEFINER avoids infinite recursion inside profiles RLS)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- Trigger: block non-service-role / non-admin callers from self-assigning privileged roles
CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', true), '');
BEGIN
  -- Allow migrations, Postgres admin SQL, and Supabase service_role backend
  IF auth.uid() IS NULL OR jwt_role = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.role NOT IN ('student', 'learner') THEN
      RAISE EXCEPTION 'Forbidden: self-assignment of privileged role (%) is not allowed.', NEW.role
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND (NEW.role IS DISTINCT FROM OLD.role) THEN
    IF COALESCE(public.current_user_role(), 'student') <> 'admin' THEN
      RAISE EXCEPTION 'Forbidden: changing account role requires administrator authorization.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_role_escalation
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_role_escalation();

-- Lock down profiles SELECT so private phone/location/readiness are NOT exposed via is_public_profile
DROP POLICY IF EXISTS "Users can read own profile or public profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can read own profile or admin" ON public.profiles;
CREATE POLICY "Users can read own profile or admin"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id AND role IN ('student', 'learner'));

-- 2. PREVENT EMPLOYER SELF-VERIFICATION IN employer_members
CREATE OR REPLACE FUNCTION public.prevent_employer_self_verification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', true), '');
BEGIN
  IF auth.uid() IS NULL OR jwt_role = 'service_role' OR COALESCE(public.current_user_role(), '') = 'admin' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.verification_status := 'PENDING';
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND (NEW.verification_status IS DISTINCT FROM OLD.verification_status) THEN
    RAISE EXCEPTION 'Forbidden: employer verification_status can only be changed by administrators.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_employer_self_verification ON public.employer_members;
CREATE TRIGGER trg_prevent_employer_self_verification
  BEFORE INSERT OR UPDATE ON public.employer_members
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_employer_self_verification();

DROP POLICY IF EXISTS "Employer members manage own membership" ON public.employer_members;
DROP POLICY IF EXISTS "Employer members view own membership" ON public.employer_members;
CREATE POLICY "Employer members view own membership"
  ON public.employer_members FOR SELECT
  USING (auth.uid() = user_id OR public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Employer members create pending membership" ON public.employer_members;
CREATE POLICY "Employer members create pending membership"
  ON public.employer_members FOR INSERT
  WITH CHECK (auth.uid() = user_id AND verification_status = 'PENDING');

DROP POLICY IF EXISTS "Employer members update own membership details" ON public.employer_members;
CREATE POLICY "Employer members update own membership details"
  ON public.employer_members FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3. RESUME VERSIONS SCHEMA SYNC & PRIVATE RESUME STORAGE BUCKET
ALTER TABLE public.resume_versions
  ADD COLUMN IF NOT EXISTS storage_path TEXT,
  ADD COLUMN IF NOT EXISTS file_size INTEGER,
  ADD COLUMN IF NOT EXISTS file_size_bytes INTEGER,
  ADD COLUMN IF NOT EXISTS checksum TEXT,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

ALTER TABLE public.r2_resume_extractions
  ADD COLUMN IF NOT EXISTS storage_path TEXT,
  ADD COLUMN IF NOT EXISTS mime_type TEXT;

-- Ensure private bucket `resumes` exists & enforce ownership paths: resumes/{user_id}/{resume_id}/{filename}
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'buckets'
  ) THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'resumes',
      'resumes',
      false,
      5242880,
      ARRAY[
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain'
      ]
    )
    ON CONFLICT (id) DO UPDATE SET
      public = false,
      file_size_limit = 5242880,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

    DROP POLICY IF EXISTS "Resumes owner select" ON storage.objects;
    CREATE POLICY "Resumes owner select"
      ON storage.objects FOR SELECT
      USING (
        bucket_id = 'resumes'
        AND auth.role() = 'authenticated'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );

    DROP POLICY IF EXISTS "Resumes owner insert" ON storage.objects;
    CREATE POLICY "Resumes owner insert"
      ON storage.objects FOR INSERT
      WITH CHECK (
        bucket_id = 'resumes'
        AND auth.role() = 'authenticated'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );

    DROP POLICY IF EXISTS "Resumes owner update" ON storage.objects;
    CREATE POLICY "Resumes owner update"
      ON storage.objects FOR UPDATE
      USING (
        bucket_id = 'resumes'
        AND auth.role() = 'authenticated'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );

    DROP POLICY IF EXISTS "Resumes owner delete" ON storage.objects;
    CREATE POLICY "Resumes owner delete"
      ON storage.objects FOR DELETE
      USING (
        bucket_id = 'resumes'
        AND auth.role() = 'authenticated'
        AND (storage.foldername(name))[1] = auth.uid()::text
      );
  END IF;
END $$;

-- 4. EXPLICIT PORTFOLIO SHARING & REVOCATION TABLE
CREATE TABLE IF NOT EXISTS public.portfolio_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  share_slug TEXT UNIQUE NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'PRIVATE'
    CHECK (visibility IN ('PRIVATE', 'RECRUITER_SHARED', 'PUBLIC_LINK')),
  share_verified_skills BOOLEAN NOT NULL DEFAULT true,
  share_projects_achievements BOOLEAN NOT NULL DEFAULT true,
  share_contact_info BOOLEAN NOT NULL DEFAULT false,
  is_revoked BOOLEAN NOT NULL DEFAULT false,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_user_id)
);

ALTER TABLE public.portfolio_shares ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Portfolio owner manages sharing" ON public.portfolio_shares;
CREATE POLICY "Portfolio owner manages sharing"
  ON public.portfolio_shares FOR ALL
  USING (auth.uid() = owner_user_id)
  WITH CHECK (auth.uid() = owner_user_id);

DROP POLICY IF EXISTS "Recruiters and admins view non-revoked shared portfolios" ON public.portfolio_shares;
CREATE POLICY "Recruiters and admins view non-revoked shared portfolios"
  ON public.portfolio_shares FOR SELECT
  USING (
    is_revoked = false
    AND visibility IN ('RECRUITER_SHARED', 'PUBLIC_LINK')
    AND public.current_user_role() IN ('employer', 'recruiter', 'admin')
  );

-- 5. ENABLE MISSING RLS & FIX BROKEN POLICIES ACROSS 001-012
ALTER TABLE public.question_sources ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated read question_sources" ON public.question_sources;
CREATE POLICY "Authenticated read question_sources" ON public.question_sources FOR SELECT USING (auth.role() = 'authenticated');

ALTER TABLE public.assessment_blueprints ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone read assessment_blueprints" ON public.assessment_blueprints;
CREATE POLICY "Anyone read assessment_blueprints" ON public.assessment_blueprints FOR SELECT USING (true);

ALTER TABLE public.resource_providers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone read resource_providers" ON public.resource_providers;
CREATE POLICY "Anyone read resource_providers" ON public.resource_providers FOR SELECT USING (true);

ALTER TABLE public.job_providers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone read job_providers" ON public.job_providers;
CREATE POLICY "Anyone read job_providers" ON public.job_providers FOR SELECT USING (true);

ALTER TABLE public.canonical_skills ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone read canonical_skills" ON public.canonical_skills;
CREATE POLICY "Anyone read canonical_skills" ON public.canonical_skills FOR SELECT USING (true);

ALTER TABLE public.canonical_skill_aliases ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone read canonical_skill_aliases" ON public.canonical_skill_aliases;
CREATE POLICY "Anyone read canonical_skill_aliases" ON public.canonical_skill_aliases FOR SELECT USING (true);

ALTER TABLE public.canonical_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone read canonical_roles" ON public.canonical_roles;
CREATE POLICY "Anyone read canonical_roles" ON public.canonical_roles FOR SELECT USING (true);

ALTER TABLE public.role_challenge_map ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone read role_challenge_map" ON public.role_challenge_map;
CREATE POLICY "Anyone read role_challenge_map" ON public.role_challenge_map FOR SELECT USING (true);

-- Protect hidden tests and answer keys from direct anon/learner client queries
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins read challenges with hidden tests" ON public.challenges;
CREATE POLICY "Admins read challenges with hidden tests"
  ON public.challenges FOR SELECT
  USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Admins read r1_sequential_challenges" ON public.r1_sequential_challenges;
CREATE POLICY "Admins read r1_sequential_challenges"
  ON public.r1_sequential_challenges FOR SELECT
  USING (public.current_user_role() = 'admin');

CREATE OR REPLACE VIEW public.challenges_public AS
  SELECT id, role_id, title, difficulty, prompt, starter_code, language, sample_tests, skill_tags, created_at
  FROM public.challenges;

CREATE OR REPLACE VIEW public.r1_sequential_challenges_public AS
  SELECT
    challenge_id, role_slug, sequence_number, prerequisite_id, level_code, title,
    skill_tested, description, instructions, io_format, constraints, starter_code,
    supported_languages, examples_json, public_tests_json, max_score, pass_threshold, badge_title
  FROM public.r1_sequential_challenges;

-- Fix broken questions policy (questions uses `status`, not `is_active`) & hide answer keys from direct SELECT
DROP POLICY IF EXISTS "Authenticated users can view active questions" ON public.questions;
DROP POLICY IF EXISTS "Admins read full questions" ON public.questions;
CREATE POLICY "Admins read full questions"
  ON public.questions FOR SELECT
  USING (public.current_user_role() = 'admin');

CREATE OR REPLACE VIEW public.questions_public AS
  SELECT id, competency_id, source_id, role_id, skill_tag, question_type, difficulty, prompt, options, rubric, metadata, status, created_at
  FROM public.questions
  WHERE status = 'ACTIVE';

-- Prevent global public exposure of verified_badges containing user identifiers
DROP POLICY IF EXISTS "Public readable verified badges" ON public.verified_badges;
DROP POLICY IF EXISTS "Owner or admin read verified badges" ON public.verified_badges;
CREATE POLICY "Owner or admin read verified badges"
  ON public.verified_badges FOR SELECT
  USING (
    auth.uid()::text = user_id
    OR public.current_user_role() = 'admin'
    OR EXISTS (
      SELECT 1 FROM public.portfolio_shares ps
      WHERE ps.owner_user_id::text = verified_badges.user_id
        AND ps.is_revoked = false
        AND ps.visibility IN ('RECRUITER_SHARED', 'PUBLIC_LINK')
        AND ps.share_verified_skills = true
        AND public.current_user_role() IN ('employer', 'recruiter', 'admin')
    )
  );

-- 6. SECURITY AUDIT LOGS HARDENING
ALTER TABLE public.platform_audit_logs
  ADD COLUMN IF NOT EXISTS actor_role TEXT NOT NULL DEFAULT 'learner',
  ADD COLUMN IF NOT EXISTS target_resource_type TEXT,
  ADD COLUMN IF NOT EXISTS target_resource_id TEXT,
  ADD COLUMN IF NOT EXISTS result TEXT NOT NULL DEFAULT 'ALLOWED',
  ADD COLUMN IF NOT EXISTS request_id TEXT;

DROP POLICY IF EXISTS "Admins read platform_audit_logs" ON public.platform_audit_logs;
CREATE POLICY "Admins read platform_audit_logs"
  ON public.platform_audit_logs FOR SELECT
  USING (public.current_user_role() = 'admin');

-- 7. AUTO-CREATE LEARNER PROFILE ON AUTH SIGNUP (defaults strictly to 'learner')
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
      split_part(COALESCE(NEW.email, 'Learner'), '@', 1)
    ),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'avatar_url'), ''),
    'learner'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'auth' AND table_name = 'users'
  ) THEN
    DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
    CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW
      EXECUTE FUNCTION public.handle_new_auth_user();
  END IF;
END $$;
-- >>> END MIGRATION: 013_r4_security_storage_portfolio_audit.sql <<<


-- >>> START MIGRATION: 014_r3_live_opportunities_sync.sql <<<
-- ==============================================================================
-- LEARN-2-HIRE 2.0: R3 LIVE OPPORTUNITY SYNCHRONIZATION & MATCH METADATA (014)
-- Additive migration extending public.opportunities and adding r3_sync_runs.
-- Preserves existing saved_opportunities and applications relationships.
-- ==============================================================================

-- 1. Extend opportunities with normalized R3 feed & requirement columns
ALTER TABLE IF EXISTS public.opportunities
  ADD COLUMN IF NOT EXISTS source_job_id TEXT,
  ADD COLUMN IF NOT EXISTS normalized_company TEXT,
  ADD COLUMN IF NOT EXISTS normalized_title TEXT,
  ADD COLUMN IF NOT EXISTS preferred_skills TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS education_requirements TEXT,
  ADD COLUMN IF NOT EXISTS experience_requirements TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'ACTIVE'
    CHECK (status IN ('ACTIVE', 'EXPIRED', 'REMOVED', 'UNAVAILABLE')),
  ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS synced_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_opportunities_status_emp
  ON public.opportunities(status, employment_type);

CREATE INDEX IF NOT EXISTS idx_opportunities_norm_company_title
  ON public.opportunities(normalized_company, normalized_title);

-- 2. Extend r2_resume_extractions with editable contact & certifications JSON
ALTER TABLE IF EXISTS public.r2_resume_extractions
  ADD COLUMN IF NOT EXISTS contact_json JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS certifications_json JSONB DEFAULT '[]'::jsonb;

-- 3. Synchronization Audit / Run Tracking Table
CREATE TABLE IF NOT EXISTS public.r3_sync_runs (
  run_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_type TEXT NOT NULL DEFAULT 'manual',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  status TEXT NOT NULL CHECK (status IN ('RUNNING', 'SUCCESS', 'PARTIAL', 'FAILED')),
  sources_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  fetched_count INTEGER NOT NULL DEFAULT 0,
  inserted_count INTEGER NOT NULL DEFAULT 0,
  updated_count INTEGER NOT NULL DEFAULT 0,
  expired_count INTEGER NOT NULL DEFAULT 0,
  error_summary TEXT
);

ALTER TABLE public.r3_sync_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users read sync status" ON public.r3_sync_runs;
CREATE POLICY "Authenticated users read sync status"
  ON public.r3_sync_runs FOR SELECT
  USING (auth.role() = 'authenticated');
-- >>> END MIGRATION: 014_r3_live_opportunities_sync.sql <<<


-- >>> START SEED: 001_initial_seed.sql <<<
-- ==============================================================================
-- LEARN-2-HIRE 2.0 CANONICAL SEED DATA (001)
-- Real, legal, verified occupational taxonomy, open resource providers & questions
-- ==============================================================================

-- 1. RESOURCE PROVIDERS
INSERT INTO public.resource_providers (id, name, slug, base_url, license_type, allows_deep_linking) VALUES
  ('10000000-0000-0000-0000-000000000001', 'freeCodeCamp', 'freecodecamp', 'https://www.freecodecamp.org', 'OPEN_SOURCE_BSD', true),
  ('10000000-0000-0000-0000-000000000002', 'MDN Web Docs', 'mdn', 'https://developer.mozilla.org', 'CC_BY_SA', true),
  ('10000000-0000-0000-0000-000000000003', 'Harvard CS50', 'cs50', 'https://cs50.harvard.edu', 'CC_BY_NC_SA', true),
  ('10000000-0000-0000-0000-000000000004', 'MIT OpenCourseWare', 'mit-ocw', 'https://ocw.mit.edu', 'CC_BY_NC_SA', true),
  ('10000000-0000-0000-0000-000000000005', 'NPTEL / SWAYAM', 'swayam', 'https://swayam.gov.in', 'EDUCATIONAL_OPEN', true),
  ('10000000-0000-0000-0000-000000000006', 'SQLBolt', 'sqlbolt', 'https://sqlbolt.com', 'FREE_WEB_RESOURCE', true),
  ('10000000-0000-0000-0000-000000000007', 'Microsoft Learn', 'ms-learn', 'https://learn.microsoft.com', 'OPEN_DOCUMENTATION', true)
ON CONFLICT (name) DO NOTHING;

-- 2. QUESTION SOURCES
INSERT INTO public.question_sources (id, name, url, license, is_redistributable) VALUES
  ('20000000-0000-0000-0000-000000000001', 'Learn-2-Hire Original', 'https://learn2hire.com', 'PROPRIETARY_PLATFORM', true),
  ('20000000-0000-0000-0000-000000000002', 'Open Educational CS Resources', 'https://github.com', 'MIT', true),
  ('20000000-0000-0000-0000-000000000003', 'Public Interview Archive', 'https://github.com', 'CC_BY_SA', true)
ON CONFLICT (name) DO NOTHING;

-- 3. CAREER CATEGORIES
INSERT INTO public.career_categories (id, name, slug, description, track, icon, display_order) VALUES
  ('30000000-0000-0000-0000-000000000001', 'Software Engineering', 'software-engineering', 'Architecture, web, mobile, and distributed systems development.', 'TECHNICAL', 'Code', 1),
  ('30000000-0000-0000-0000-000000000002', 'Data & Artificial Intelligence', 'data-ai', 'Machine learning, data science, analytics, and business intelligence.', 'TECHNICAL', 'Database', 2),
  ('30000000-0000-0000-0000-000000000003', 'Product & Design', 'product-design', 'User experience, product management, wireframing, and user research.', 'HYBRID', 'Layout', 3),
  ('30000000-0000-0000-0000-000000000004', 'Marketing & Growth', 'marketing-growth', 'Digital marketing, SEO/SEM, copywriting, and customer acquisition.', 'NON_TECHNICAL', 'TrendingUp', 4),
  ('30000000-0000-0000-0000-000000000005', 'Operations & Human Resources', 'operations-hr', 'Talent acquisition, operations management, people ops, and recruiting.', 'NON_TECHNICAL', 'Users', 5)
ON CONFLICT (name) DO NOTHING;

-- 4. CANONICAL SKILLS
INSERT INTO public.skills (id, name, slug, category, description, is_technical) VALUES
  ('40000000-0000-0000-0000-000000000001', 'JavaScript', 'javascript', 'Frontend & Full Stack', 'Core ECMAScript language, event loop, closures, and async patterns.', true),
  ('40000000-0000-0000-0000-000000000002', 'React', 'react', 'Frontend', 'Declarative UI library, component lifecycle, hooks, and virtual DOM.', true),
  ('40000000-0000-0000-0000-000000000003', 'Node.js', 'node-js', 'Backend', 'Event-driven JavaScript runtime for server-side services.', true),
  ('40000000-0000-0000-0000-000000000004', 'SQL & Relational DBs', 'sql', 'Database', 'Relational data modeling, indexing, joins, and ACID transactions.', true),
  ('40000000-0000-0000-0000-000000000005', 'Docker & Containerization', 'docker', 'DevOps', 'Image creation, container isolation, and multi-stage builds.', true),
  ('40000000-0000-0000-0000-000000000006', 'Product Roadmapping', 'product-roadmapping', 'Product Management', 'Prioritization frameworks (RICE), outcome tracking, and release management.', false),
  ('40000000-0000-0000-0000-000000000007', 'UI/UX Wireframing & Figma', 'wireframing-figma', 'Design', 'Design systems, low/high fidelity prototyping, and usability heuristics.', false),
  ('40000000-0000-0000-0000-000000000008', 'SEO & Organic Growth', 'seo-growth', 'Marketing', 'Search intent, on-page optimization, content strategy, and search console analytics.', false),
  ('40000000-0000-0000-0000-000000000009', 'Talent Acquisition & Sourcing', 'talent-acquisition', 'Human Resources', 'Candidate evaluation, structured interviewing, Boolean search, and ATS management.', false)
ON CONFLICT (name) DO NOTHING;

-- 5. CAREER ROLES (Both Technical & Non-Technical)
INSERT INTO public.career_roles (id, category_id, name, slug, description, track, industry, average_salary_usd, market_demand, tasks, education_requirements, source) VALUES
  (
    '50000000-0000-0000-0000-000000000001',
    '30000000-0000-0000-0000-000000000001',
    'Full Stack Developer',
    'full-stack-developer',
    'Builds end-to-end web applications combining dynamic reactive frontends, resilient backend APIs, and performant relational databases.',
    'TECHNICAL',
    'Information Technology / Software',
    105000,
    'VERY_HIGH',
    ARRAY['Design RESTful APIs', 'Build responsive React/Next.js interfaces', 'Write SQL queries and schemas', 'Deploy cloud containers'],
    ARRAY['Bachelor in Computer Science or equivalent proven portfolio'],
    'ESCO'
  ),
  (
    '50000000-0000-0000-0000-000000000002',
    '30000000-0000-0000-0000-000000000003',
    'Associate Product Manager',
    'associate-product-manager',
    'Guides product feature lifecycle from problem definition to user research, requirements gathering, roadmap prioritization, and KPI tracking.',
    'HYBRID',
    'Technology & Product Studios',
    92000,
    'HIGH',
    ARRAY['Conduct user interviews', 'Author Product Requirement Documents (PRDs)', 'Prioritize sprint backlog', 'Analyze funnel retention'],
    ARRAY['Bachelor degree in Business, Engineering, or relevant experience'],
    'ONET'
  ),
  (
    '50000000-0000-0000-0000-000000000003',
    '30000000-0000-0000-0000-000000000004',
    'Digital Marketing Specialist',
    'digital-marketing-specialist',
    'Develops and executes multi-channel organic and paid growth strategies across SEO, content, email marketing, and social channels.',
    'NON_TECHNICAL',
    'Digital Agency / E-Commerce',
    68000,
    'HIGH',
    ARRAY['Execute SEO keyword research', 'Optimize landing page conversion rates', 'Manage organic editorial calendars', 'Report on ROI metrics'],
    ARRAY['Bachelor degree in Marketing, Communications, or proven campaign results'],
    'ESCO'
  )
ON CONFLICT (name) DO NOTHING;

-- 6. CAREER ROLE SKILL REQUIREMENTS
INSERT INTO public.career_role_skills (career_role_id, skill_id, required_level, importance) VALUES
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', 'L4', 0.95), -- Full Stack -> JavaScript L4
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002', 'L3', 0.90), -- Full Stack -> React L3
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000003', 'L3', 0.85), -- Full Stack -> Node.js L3
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000004', 'L3', 0.80), -- Full Stack -> SQL L3
  ('50000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000006', 'L3', 0.95), -- APM -> Product Roadmapping L3
  ('50000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000007', 'L2', 0.70), -- APM -> Figma L2
  ('50000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000008', 'L4', 0.95)  -- Marketer -> SEO L4
ON CONFLICT (career_role_id, skill_id) DO NOTHING;

-- 7. EDUCATIONAL RESOURCES (idempotent guard)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.resources LIMIT 1) THEN
-- 7. EDUCATIONAL RESOURCES
INSERT INTO public.resources (provider_id, title, url, description, skill_id, topic, difficulty, content_type, duration_minutes, is_free) VALUES
  (
    '10000000-0000-0000-0000-000000000001',
    'JavaScript Algorithms and Data Structures',
    'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/',
    'Comprehensive free interactive curriculum covering JS fundamentals, loops, ES6+, OOP, and functional programming.',
    '40000000-0000-0000-0000-000000000001',
    'JavaScript Fundamentals & Algorithms',
    'L2',
    'COURSE',
    1800,
    true
  ),
  (
    '10000000-0000-0000-0000-000000000002',
    'MDN Guide: Closures in Depth',
    'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures',
    'Definitive technical documentation on lexical scoping, closure memory lifecycle, and practical patterns.',
    '40000000-0000-0000-0000-000000000001',
    'Closures & Scoping',
    'L3',
    'DOCUMENTATION',
    45,
    true
  ),
  (
    '10000000-0000-0000-0000-000000000006',
    'Interactive SQL Lessons & Queries',
    'https://sqlbolt.com',
    'Self-paced interactive browser tutorials explaining SELECT queries, constraints, aggregation, and JOIN execution.',
    '40000000-0000-0000-0000-000000000004',
    'SQL Joins & Aggregations',
    'L2',
    'INTERACTIVE',
    120,
    true
  );


  END IF;
END $$;
-- 8. ENTERPRISE REPUTED COMPANY INTERVIEW PATTERNS
INSERT INTO public.companies (id, name, slug, website_url, industry) VALUES
  ('60000000-0000-0000-0000-000000000001', 'Tata Consultancy Services (TCS)', 'tcs', 'https://www.tcs.com', 'IT Services & Consulting'),
  ('60000000-0000-0000-0000-000000000002', 'Infosys', 'infosys', 'https://www.infosys.com', 'IT Services & Consulting'),
  ('60000000-0000-0000-0000-000000000003', 'Zoho Corporation', 'zoho', 'https://www.zoho.com', 'Enterprise Cloud Software'),
  ('60000000-0000-0000-0000-000000000004', 'Amazon', 'amazon', 'https://www.amazon.jobs', 'Cloud, E-Commerce & Tech')
ON CONFLICT (name) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.company_patterns LIMIT 1) THEN
INSERT INTO public.company_patterns (company_id, target_role, assessment_sections, technical_topics, aptitude_topics, interview_rounds, difficulty, source) VALUES
  (
    '60000000-0000-0000-0000-000000000001',
    'Software Engineer / Associate',
    ARRAY['Numerical Ability', 'Verbal Reasoning', 'Reasoning Ability', 'Advanced Coding'],
    ARRAY['Data Structures', 'C/Java/Python Syntax', 'Pointers', 'OOP Principles'],
    ARRAY['Percentages & Profit-Loss', 'Permutations & Probability', 'Syllogisms', 'Data Sufficiency'],
    '[
      {"roundNumber": 1, "roundName": "National Qualifier Test (NQT)", "description": "Online cognitive, verbal and coding assessment", "typicalDurationMinutes": 180},
      {"roundNumber": 2, "roundName": "Technical Interview", "description": "Discussion on academic projects, core languages, and basic algorithms", "typicalDurationMinutes": 35},
      {"roundNumber": 3, "roundName": "HR / Managerial Round", "description": "Behavioral alignment, location preferences, and communication", "typicalDurationMinutes": 20}
    ]'::jsonb,
    'L2',
    'REPORTED_EXPERIENCE'
  ),
  (
    '60000000-0000-0000-0000-000000000003',
    'Software Developer',
    ARRAY['General Aptitude & C Output', 'Advanced Programming', 'Design & System Basics', 'HR Interview'],
    ARRAY['Basic C/Java Flow', 'Recursion', 'Pattern Printing', 'String Manipulation', 'Basic System Architecture'],
    ARRAY['Series Completion', 'Logical Puzzles', 'Time and Work', 'Distance and Speed'],
    '[
      {"roundNumber": 1, "roundName": "Written Aptitude & Basic C Programming", "description": "Multiple choice aptitude + C code output prediction", "typicalDurationMinutes": 90},
      {"roundNumber": 2, "roundName": "Basic Programming Round", "description": "Hands-on machine test with 5 algorithmic problems", "typicalDurationMinutes": 120},
      {"roundNumber": 3, "roundName": "Advanced Programming Round", "description": "Application development problem (e.g. Railway Reservation, Snake Game)", "typicalDurationMinutes": 180},
      {"roundNumber": 4, "roundName": "Technical HR & General HR", "description": "In-depth code walkthrough and culture fit", "typicalDurationMinutes": 45}
    ]'::jsonb,
    'L3',
    'REPORTED_EXPERIENCE'
  );

  END IF;
END $$;

-- >>> END SEED: 001_initial_seed.sql <<<
