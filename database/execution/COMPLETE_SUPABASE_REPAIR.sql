-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) — COMPLETE_SUPABASE_REPAIR.sql
-- ==============================================================================
-- STATUS: PENDING LIVE-DATABASE VERIFICATION
--         This script has been statically validated against existing project
--         migrations (packages/database/migrations/001-009), seed data
--         (packages/database/seeds/001_initial_seed.sql), and application
--         code (apps/web/src/**). It has NOT been executed against your live
--         Supabase database (vhkpvfjtjrtfofytzrtr.supabase.co). Do NOT treat
--         as production-verified until Section 11 validation queries pass live.
--
-- SAFETY GUARANTEE:
--   - Does NOT drop tables (zero DROP TABLE statements).
--   - Does NOT truncate or delete existing production data.
--   - Does NOT disable Row Level Security.
--   - Does NOT assume tables are missing: every object uses IF NOT EXISTS,
--     ADD COLUMN IF NOT EXISTS, guarded DO  blocks, DROP POLICY IF EXISTS,
--     DROP TRIGGER IF EXISTS, and ON CONFLICT / WHERE NOT EXISTS.
--   - Preserves all existing migration 001-009 table and column names.
--
-- EXACT EXECUTION ORDER INSIDE THIS SCRIPT:
--   Section  1/11 : PostgreSQL Extensions (uuid-ossp, pgcrypto, vector)
--   Section  2/11 : Domain Taxonomy Strategy (TEXT + CHECK preserved)
--   Section  3/11 : Complete Definitions & Backfills for All 51 Public Tables
--   Section  4/11 : Guarded Foreign Keys, UNIQUE & CHECK Constraints
--   Section  5/11 : Complete Performance Indexes
--   Section  6/11 : Security & Helper Functions (SECURITY DEFINER + search_path)
--   Section  7/11 : Triggers (updated_at, on_auth_user_created, employer guard)
--   Section  8/11 : Hardened Row Level Security Policies (All 51 Tables)
--   Section  9/11 : Optional Private Storage Bucket (commented; unused today)
--   Section 10/11 : Idempotent Seed Data + Missing Blueprint & Skills 0010-0013
--   Section 11/11 : Read-Only Schema, Seed & Security Validation Queries
-- ==============================================================================

-- ==============================================================================
-- SECTION 1/11: EXTENSIONS
-- Source: database\schema\001_extensions.sql
-- ==============================================================================
-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) â€” SUPABASE SQL EDITOR SUITE
-- File: database/schema/001_extensions.sql
-- Purpose: Enable required PostgreSQL extensions safely (idempotent)
-- Execution Order: 1 of 10
-- Compatibility: Supabase PostgreSQL 15+
-- ==============================================================================

-- UUID generation helpers (uuid_generate_v4())
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Cryptographic helpers (gen_random_uuid(), digest(), SHA-256 hashing)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Vector similarity extension for future semantic skill/role matching
-- (used by public.skills.embedding vector(1536))
CREATE EXTENSION IF NOT EXISTS "vector";

-- Note:
-- In Supabase, extensions live in the `extensions` schema by default,
-- and `public` has access via default search_path.
-- If your project already installed any of these in `public`, Postgres will
-- report a notice and keep the existing installation intact.

-- ==============================================================================
-- SECTION 2/11: DOMAIN TAXONOMY STRATEGY (TEXT + CHECK)
-- Source: database\schema\002_enums.sql
-- ==============================================================================
-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) â€” SUPABASE SQL EDITOR SUITE
-- File: database/schema/002_enums.sql
-- Purpose: Domain taxonomy & constraint reference (preserves TEXT + CHECK pattern)
-- Execution Order: 2 of 10
-- Compatibility: Supabase PostgreSQL 15+
-- ==============================================================================

-- IMPORTANT ARCHITECTURE DECISION:
-- The existing L2H 2.0 migrations (001â€“009) store all domain statuses/categories
-- as `TEXT` columns validated by `CHECK (...)` constraints â€” NOT native PostgreSQL
-- `CREATE TYPE ... AS ENUM`.
--
-- Why we preserve `TEXT + CHECK` here:
--   1. Fully compatible with existing tables and Supabase projects already running
--      migrations 001â€“009 (avoids type-casting breaking changes).
--   2. Easier to evolve safely in production (drop/re-add CHECK constraint without
--      irreversible enum migrations).
--   3. Matches TypeScript union types in `packages/types/src/index.ts` and
--      `apps/web/src/lib/**`.
--
-- This script creates a tiny read-only helper reference comment + optional
-- immutable domain documentation check â€” NO conflicting native ENUM types are
-- created, and NO existing columns are altered.

-- Canonical domain values enforced in `003_tables.sql` & `004_relationships.sql`:
--
--   profiles.role:
--     'student' | 'employer' | 'admin'
--
--   career_track (profiles, career_categories, career_roles):
--     'TECHNICAL' | 'NON_TECHNICAL' | 'HYBRID'
--
--   difficulty / skill levels:
--     'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5'
--
--   entry_level / user_mode:
--     'BEGINNER' | 'AMATEUR' | 'PROFESSIONAL'
--
--   employment_type (experience):
--     'FULL_TIME' | 'PART_TIME' | 'INTERNSHIP' | 'CONTRACT' | 'FREELANCE'
--
--   employment_type (opportunities):
--     'FULL_TIME' | 'INTERNSHIP' | 'APPRENTICESHIP' | 'GRADUATE_TRAINEE'
--     | 'STARTUP' | 'REMOTE' | 'PART_TIME' | 'CONTRACT'
--
--   applications.status (Migration 007 lifecycle):
--     'SAVED' | 'DRAFT' | 'READY_TO_APPLY' | 'APPLICATION_STARTED' | 'APPLIED'
--     | 'SCREENING' | 'ASSESSMENT' | 'INTERVIEW' | 'OFFER' | 'OFFER_ACCEPTED'
--     | 'OFFER_DECLINED' | 'REJECTED' | 'WITHDRAWN' | 'CLOSED' | 'EXPIRED' | 'UNKNOWN'
--
--   interview_sessions.session_type (existing 001 + mock interview UI values):
--     'TECHNICAL' | 'HR' | 'BEHAVIORAL' | 'ROLE_SPECIFIC' | 'MOCK'
--     | 'WARM_UP' | 'ROLE_TECHNICAL' | 'BEHAVIORAL_STAR' | 'LIVE_CODING_CASE'
--
--   employer_members.verification_status:
--     'PENDING' | 'VERIFIED' | 'SUSPENDED'
--
--   opportunity_reports.reason:
--     'SCAM' | 'EXPIRED' | 'MISLEADING_PAY' | 'DUPLICATE' | 'SPAM'
--
--   opportunity_reports.status:
--     'OPEN' | 'RESOLVED' | 'DISMISSED'
--
--   resume_versions.file_type:
--     'PDF' | 'DOCX' | 'TXT'
--
--   resume_analyses.eligibility_status:
--     'ELIGIBLE' | 'POTENTIALLY_ELIGIBLE' | 'NOT_ELIGIBLE' | 'INSUFFICIENT_DATA'

-- No-op check so Supabase SQL Editor shows a clean success message:

-- ==============================================================================
-- SECTION 3/11: ALL 51 TABLES & ADDITIVE COMPATIBILITY BACKFILLS
-- Source: database\schema\003_tables.sql
-- ==============================================================================
-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) â€” SUPABASE SQL EDITOR SUITE
-- File: database/schema/003_tables.sql
-- Purpose: Complete, idempotent table creation & additive compatibility backfills
--          covering ALL 51 tables from migrations 001â€“009 + verified app fixes.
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

-- ==============================================================================
-- SECTION 4/11: GUARDED FOREIGN KEYS, UNIQUE & CHECK CONSTRAINTS
-- Source: database\schema\004_relationships.sql
-- ==============================================================================
-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) â€” SUPABASE SQL EDITOR SUITE
-- File: database/schema/004_relationships.sql
-- Purpose: Idempotent foreign keys, UNIQUE constraints, and CHECK constraints
--          (preserving 001â€“009 semantics + fixing interview_sessions check)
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

-- ==============================================================================
-- SECTION 5/11: PERFORMANCE INDEXES
-- Source: database\schema\005_indexes.sql
-- ==============================================================================
-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) â€” SUPABASE SQL EDITOR SUITE
-- File: database/schema/005_indexes.sql
-- Purpose: Complete idempotent performance indexes for all 51 tables
-- Execution Order: 5 of 10
-- Compatibility: Supabase PostgreSQL 15+
-- ==============================================================================

-- Identity, Education & Experience
CREATE INDEX IF NOT EXISTS idx_profiles_target_role ON public.profiles(target_role_id);
CREATE INDEX IF NOT EXISTS idx_profiles_career_track ON public.profiles(career_track);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_public_readiness ON public.profiles(readiness_score DESC) WHERE is_public_profile = true;
CREATE INDEX IF NOT EXISTS idx_education_user_id ON public.education(user_id);
CREATE INDEX IF NOT EXISTS idx_experience_user_id ON public.experience(user_id);

-- Careers & Skills Taxonomy
CREATE INDEX IF NOT EXISTS idx_career_roles_category ON public.career_roles(category_id);
CREATE INDEX IF NOT EXISTS idx_career_roles_track ON public.career_roles(track);
CREATE INDEX IF NOT EXISTS idx_skills_competency ON public.skills(competency_id);
CREATE INDEX IF NOT EXISTS idx_skills_category ON public.skills(category);
CREATE INDEX IF NOT EXISTS idx_career_role_skills_role ON public.career_role_skills(career_role_id);
CREATE INDEX IF NOT EXISTS idx_career_role_skills_skill ON public.career_role_skills(skill_id);

-- User Skills, Evidence & Gaps
CREATE INDEX IF NOT EXISTS idx_user_skills_user ON public.user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_skill_evidence_user_skill ON public.skill_evidence(user_skill_id);
CREATE INDEX IF NOT EXISTS idx_skill_gaps_user ON public.skill_gaps(user_id);

-- Questions, Assessments & Anti-Repetition
CREATE INDEX IF NOT EXISTS idx_questions_skill_diff ON public.questions(skill_id, difficulty);
CREATE INDEX IF NOT EXISTS idx_questions_type ON public.questions(question_type);
CREATE INDEX IF NOT EXISTS idx_questions_role ON public.questions(career_role_id);
CREATE INDEX IF NOT EXISTS idx_questions_family ON public.questions(question_family);
CREATE INDEX IF NOT EXISTS idx_questions_hash ON public.questions(normalized_hash);
CREATE INDEX IF NOT EXISTS idx_questions_status ON public.questions(status);

CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user ON public.assessment_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_role ON public.assessment_attempts(career_role_id);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_entry_level ON public.assessment_attempts(entry_level);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_user_role ON public.assessment_attempts(user_id, career_role_id);

CREATE INDEX IF NOT EXISTS idx_assessment_answers_attempt ON public.assessment_answers(attempt_id);
CREATE INDEX IF NOT EXISTS idx_assessment_answers_role ON public.assessment_answers(career_role_id);
CREATE INDEX IF NOT EXISTS idx_assessment_answers_skill ON public.assessment_answers(skill_id);

CREATE INDEX IF NOT EXISTS idx_uqh_user_hash ON public.user_question_history(user_id, normalized_hash);
CREATE INDEX IF NOT EXISTS idx_uqh_user_family ON public.user_question_history(user_id, question_family);
CREATE INDEX IF NOT EXISTS idx_uqh_user_role ON public.user_question_history(user_id, career_role_id);

-- Learning Hub & Roadmap Engine
CREATE INDEX IF NOT EXISTS idx_resources_skill ON public.resources(skill_id);
CREATE INDEX IF NOT EXISTS idx_learning_paths_user ON public.learning_paths(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_paths_target_role ON public.learning_paths(target_role_id);
CREATE INDEX IF NOT EXISTS idx_learning_path_items_path ON public.learning_path_items(learning_path_id);
CREATE INDEX IF NOT EXISTS idx_learning_path_items_node_status ON public.learning_path_items(learning_path_id, node_status);
CREATE INDEX IF NOT EXISTS idx_learning_path_items_phase ON public.learning_path_items(learning_path_id, phase_id);
CREATE INDEX IF NOT EXISTS idx_learning_path_items_node_id ON public.learning_path_items(node_id);

-- Practice Arena
CREATE INDEX IF NOT EXISTS idx_practice_categories_role ON public.practice_categories(career_role_id);
CREATE INDEX IF NOT EXISTS idx_practice_categories_order ON public.practice_categories(display_order);
CREATE INDEX IF NOT EXISTS idx_practice_challenges_skill_cat ON public.practice_challenges(skill_id, category);
CREATE INDEX IF NOT EXISTS idx_practice_challenges_role ON public.practice_challenges(career_role_id);
CREATE INDEX IF NOT EXISTS idx_practice_challenges_role_cat ON public.practice_challenges(career_role_id, category_id);
CREATE INDEX IF NOT EXISTS idx_practice_challenges_hash ON public.practice_challenges(normalized_hash);
CREATE INDEX IF NOT EXISTS idx_practice_challenges_family ON public.practice_challenges(question_family);
CREATE INDEX IF NOT EXISTS idx_practice_attempts_user ON public.practice_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_practice_attempts_user_role ON public.practice_attempts(user_id, career_role_id);
CREATE INDEX IF NOT EXISTS idx_practice_attempts_challenge ON public.practice_attempts(challenge_id);

-- Projects
CREATE INDEX IF NOT EXISTS idx_project_milestones_proj ON public.project_milestones(project_id);
CREATE INDEX IF NOT EXISTS idx_project_submissions_user ON public.project_submissions(user_id);

-- Companies & Interviews
CREATE INDEX IF NOT EXISTS idx_company_patterns_company ON public.company_patterns(company_id);
CREATE INDEX IF NOT EXISTS idx_interview_sessions_user ON public.interview_sessions(user_id);

-- Resumes & Analyses
CREATE INDEX IF NOT EXISTS idx_resume_versions_user ON public.resume_versions(user_id);
CREATE INDEX IF NOT EXISTS idx_resume_versions_checksum ON public.resume_versions(checksum);
CREATE INDEX IF NOT EXISTS idx_resume_analyses_version ON public.resume_analyses(resume_version_id);
CREATE INDEX IF NOT EXISTS idx_resume_analyses_score ON public.resume_analyses(compatibility_score DESC);

-- Opportunities, Snapshots, Employer & Reports
CREATE INDEX IF NOT EXISTS idx_opportunities_type ON public.opportunities(employment_type);
CREATE INDEX IF NOT EXISTS idx_opportunities_remote ON public.opportunities(is_remote);
CREATE INDEX IF NOT EXISTS idx_opportunities_posted ON public.opportunities(posted_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_snapshots_active ON public.job_snapshots(is_active, verification_status);
CREATE INDEX IF NOT EXISTS idx_job_snapshots_tamil_nadu ON public.job_snapshots(is_tamil_nadu);
CREATE INDEX IF NOT EXISTS idx_saved_opportunities_user ON public.saved_opportunities(user_id);
CREATE INDEX IF NOT EXISTS idx_employer_members_user ON public.employer_members(user_id);
CREATE INDEX IF NOT EXISTS idx_opportunity_reports_reporter ON public.opportunity_reports(reporter_user_id);
CREATE INDEX IF NOT EXISTS idx_opportunity_reports_status ON public.opportunity_reports(status);

-- Application Tracker & Events
CREATE INDEX IF NOT EXISTS idx_applications_user_status ON public.applications(user_id, status);
CREATE INDEX IF NOT EXISTS idx_applications_user_role ON public.applications(user_id, career_role_slug);
CREATE INDEX IF NOT EXISTS idx_applications_user_applied ON public.applications(user_id, applied_date);
CREATE INDEX IF NOT EXISTS idx_applications_updated ON public.applications(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_application_events_app ON public.application_events(application_id);
CREATE INDEX IF NOT EXISTS idx_application_events_app_time ON public.application_events(application_id, event_timestamp DESC);

-- Improvement, Notifications, Audit & Validation
CREATE INDEX IF NOT EXISTS idx_improvement_plans_user ON public.improvement_plans(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON public.audit_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_validation_test_runs_test_id ON public.validation_test_runs(test_id);
CREATE INDEX IF NOT EXISTS idx_validation_test_runs_status ON public.validation_test_runs(status);

-- Migration 008 Modules
CREATE INDEX IF NOT EXISTS idx_saved_careers_user ON public.saved_careers(user_id);
CREATE INDEX IF NOT EXISTS idx_learning_bookmarks_user ON public.learning_bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_coach_conversations_user ON public.ai_coach_conversations(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_coach_messages_conv ON public.ai_coach_messages(conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created ON public.contact_messages(created_at DESC);

-- ==============================================================================
-- SECTION 6/11: SECURITY & HELPER FUNCTIONS (PINNED search_path)
-- Source: database\functions\functions.sql
-- ==============================================================================
-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) â€” SUPABASE SQL EDITOR SUITE
-- File: database/functions/functions.sql
-- Purpose: Secure PostgreSQL helper functions (updated_at, RBAC, profile init)
-- Execution Order: 6 of 10
-- Compatibility: Supabase PostgreSQL 15+
-- Security: All SECURITY DEFINER functions pin `SET search_path = public`.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Automatic `updated_at` timestamp helper
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------------------
-- 2. Non-recursive RBAC helper: read the current user's stored role
--    Used inside RLS WITH CHECK clauses to block self-promotion to admin/employer.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.role
  FROM public.profiles p
  WHERE p.id = auth.uid()
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_my_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO authenticated;

-- ------------------------------------------------------------------------------
-- 3. Non-recursive RBAC helper: check whether the current user is an admin
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ------------------------------------------------------------------------------
-- 4. Automatic profile bootstrap on new Supabase Auth user signup
--    Idempotent (ON CONFLICT DO NOTHING) and strictly assigns role = 'student'.
--    Matches `apps/web/src/app/auth/callback/route.ts` defaults.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
  v_avatar_url TEXT;
BEGIN
  v_full_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    'Candidate'
  );

  v_avatar_url := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'avatar_url'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'picture'), '')
  );

  INSERT INTO public.profiles (
    id,
    full_name,
    avatar_url,
    role,
    career_track,
    readiness_score,
    is_public_profile,
    preferred_work_modes,
    onboarding_completed
  )
  VALUES (
    NEW.id,
    v_full_name,
    v_avatar_url,
    'student', -- NEVER grant admin or employer automatically
    'TECHNICAL',
    0.00,
    false,
    ARRAY['REMOTE', 'HYBRID'],
    false
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Only trigger execution should invoke handle_new_user()
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;

-- ------------------------------------------------------------------------------
-- 5. Keep `employer_members.verification_status` immutable for non-admins
--    Prevents any employer user from setting their own status to 'VERIFIED'.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_employer_verification_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.verification_status <> 'PENDING' AND NOT public.is_admin() THEN
      NEW.verification_status := 'PENDING';
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.verification_status IS DISTINCT FROM OLD.verification_status AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only administrators may modify employer verification_status.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- ==============================================================================
-- SECTION 7/11: TRIGGERS (updated_at, AUTH BOOTSTRAP, EMPLOYER GUARD)
-- Source: database\triggers\triggers.sql
-- ==============================================================================
-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) â€” SUPABASE SQL EDITOR SUITE
-- File: database/triggers/triggers.sql
-- Purpose: Automatic `updated_at`, auth profile bootstrap, and employer guard
-- Execution Order: 7 of 10
-- Compatibility: Supabase PostgreSQL 15+
-- Prerequisite: Run `database/functions/functions.sql` first.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Automatic `updated_at` triggers across all mutable tables with `updated_at`
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
  target_tables TEXT[] := ARRAY[
    'profiles',
    'career_roles',
    'user_skills',
    'skill_gaps',
    'questions',
    'learning_paths',
    'resume_versions',
    'employer_members',
    'applications',
    'ai_coach_conversations'
  ];
BEGIN
  FOREACH tbl IN ARRAY target_tables LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at
         BEFORE UPDATE ON public.%I
         FOR EACH ROW
         EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;

-- ------------------------------------------------------------------------------
-- 2. Auto-create `public.profiles` row when a user signs up in `auth.users`
--    Note: Safe alongside existing app-side upsert in `auth/callback/route.ts`
--    and `state-store.ts` because handle_new_user() uses ON CONFLICT DO NOTHING.
-- ------------------------------------------------------------------------------
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ------------------------------------------------------------------------------
-- 3. Protect `employer_members.verification_status` from self-verification
-- ------------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_protect_employer_verification ON public.employer_members;
CREATE TRIGGER trg_protect_employer_verification
  BEFORE INSERT OR UPDATE ON public.employer_members
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_employer_verification_status();

-- ==============================================================================
-- SECTION 8/11: HARDENED ROW LEVEL SECURITY POLICIES (ALL 51 TABLES)
-- Source: database\policies\rls_policies.sql
-- ==============================================================================
-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) â€” SUPABASE SQL EDITOR SUITE
-- File: database/policies/rls_policies.sql
-- Purpose: Hardened Row Level Security (RLS) covering ALL 51 public tables.
-- Execution Order: 8 of 10
-- Compatibility: Supabase PostgreSQL 15+
-- Prerequisite: Run `database/functions/functions.sql` first.
--
-- KEY SECURITY FIXES OVER EXISTING 001â€“009 MIGRATIONS:
--   1. Fixes Migration 008 crash: `questions` policy uses `status = 'ACTIVE'`
--      (NOT nonexistent `is_active = true`).
--   2. Locks `profiles.role` on INSERT (`role = 'student'`) and UPDATE
--      (`role = public.get_my_role()`) so users cannot self-promote to admin/employer.
--   3. Locks `employer_members.verification_status` (only admins can verify).
--   4. Enables RLS on 4 previously unprotected tables: `question_sources`,
--      `assessment_blueprints`, `resource_providers`, `job_providers`.
--   5. Adds `WITH CHECK` on all user-scoped `FOR ALL` / `UPDATE` policies.
--   6. Preserves intentional public read-only catalogs and public contact form
--      INSERT (documented below).
-- ==============================================================================

-- ==============================================================================
-- 1. ENABLE RLS ON ALL 51 TABLES
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experience ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_role_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_gaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_blueprints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_question_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_path_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employer_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.improvement_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.validation_test_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_careers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_coach_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_coach_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 2. PROFILES (HARDENED AGAINST ROLE ESCALATION)
-- ==============================================================================
DROP POLICY IF EXISTS "Users can read own profile or public profiles" ON public.profiles;
CREATE POLICY "Users can read own profile or public profiles"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR is_public_profile = true OR public.is_admin());

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id AND role = 'student');

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (auth.uid() = id AND role = public.get_my_role())
  );

-- Note: No DELETE policy for regular users (profile deletion follows auth.users cascade).

-- ==============================================================================
-- 3. DIRECT USER-OWNED TABLES (`user_id = auth.uid()`)
-- ==============================================================================
DROP POLICY IF EXISTS "Users can manage own education" ON public.education;
CREATE POLICY "Users can manage own education"
  ON public.education FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own experience" ON public.experience;
CREATE POLICY "Users can manage own experience"
  ON public.experience FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own user_skills" ON public.user_skills;
CREATE POLICY "Users can manage own user_skills"
  ON public.user_skills FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own skill_gaps" ON public.skill_gaps;
CREATE POLICY "Users can manage own skill_gaps"
  ON public.skill_gaps FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own assessment_attempts" ON public.assessment_attempts;
CREATE POLICY "Users can manage own assessment_attempts"
  ON public.assessment_attempts FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own question history" ON public.user_question_history;
CREATE POLICY "Users can manage own question history"
  ON public.user_question_history FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Learning paths (keep single clean set of policies matching Migration 001 + 005)
DROP POLICY IF EXISTS "Users can manage own learning_paths" ON public.learning_paths;
DROP POLICY IF EXISTS "Candidates can view their own learning paths" ON public.learning_paths;
DROP POLICY IF EXISTS "Candidates can insert their own learning paths" ON public.learning_paths;
DROP POLICY IF EXISTS "Candidates can update their own learning paths" ON public.learning_paths;
CREATE POLICY "Users can manage own learning_paths"
  ON public.learning_paths FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Practice attempts (keep clean CRUD matching Migration 004)
DROP POLICY IF EXISTS "Users can manage own practice_attempts" ON public.practice_attempts;
DROP POLICY IF EXISTS "Users can read own practice attempts" ON public.practice_attempts;
DROP POLICY IF EXISTS "Users can insert own practice attempts" ON public.practice_attempts;
DROP POLICY IF EXISTS "Users can update own practice attempts" ON public.practice_attempts;
CREATE POLICY "Users can read own practice attempts"
  ON public.practice_attempts FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own practice attempts"
  ON public.practice_attempts FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own practice attempts"
  ON public.practice_attempts FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own project_submissions" ON public.project_submissions;
CREATE POLICY "Users can manage own project_submissions"
  ON public.project_submissions FOR ALL
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own interview_sessions" ON public.interview_sessions;
CREATE POLICY "Users can manage own interview_sessions"
  ON public.interview_sessions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Resume versions (Migration 006)
DROP POLICY IF EXISTS "Users can manage own resume_versions" ON public.resume_versions;
DROP POLICY IF EXISTS "Users can view own resume versions" ON public.resume_versions;
DROP POLICY IF EXISTS "Users can create own resume versions" ON public.resume_versions;
DROP POLICY IF EXISTS "Users can update own resume versions" ON public.resume_versions;
DROP POLICY IF EXISTS "Users can delete own resume versions" ON public.resume_versions;
CREATE POLICY "Users can view own resume versions"
  ON public.resume_versions FOR SELECT
  USING (auth.uid() = user_id);
CREATE POLICY "Users can create own resume versions"
  ON public.resume_versions FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own resume versions"
  ON public.resume_versions FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own resume versions"
  ON public.resume_versions FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own saved_opportunities" ON public.saved_opportunities;
CREATE POLICY "Users can manage own saved_opportunities"
  ON public.saved_opportunities FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own applications" ON public.applications;
CREATE POLICY "Users can manage own applications"
  ON public.applications FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own improvement_plans" ON public.improvement_plans;
CREATE POLICY "Users can manage own improvement_plans"
  ON public.improvement_plans FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own notifications" ON public.notifications;
CREATE POLICY "Users can manage own notifications"
  ON public.notifications FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own saved_careers" ON public.saved_careers;
CREATE POLICY "Users can manage own saved_careers"
  ON public.saved_careers FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own learning_bookmarks" ON public.learning_bookmarks;
CREATE POLICY "Users can manage own learning_bookmarks"
  ON public.learning_bookmarks FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own coach conversations" ON public.ai_coach_conversations;
CREATE POLICY "Users can manage own coach conversations"
  ON public.ai_coach_conversations FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ==============================================================================
-- 4. CHILD / INDIRECT OWNERSHIP TABLES (Verified via parent FK)
-- ==============================================================================
DROP POLICY IF EXISTS "Users can manage own skill_evidence" ON public.skill_evidence;
CREATE POLICY "Users can manage own skill_evidence"
  ON public.skill_evidence FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_skills u
      WHERE u.id = skill_evidence.user_skill_id AND u.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_skills u
      WHERE u.id = skill_evidence.user_skill_id AND u.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can manage own assessment_answers" ON public.assessment_answers;
CREATE POLICY "Users can manage own assessment_answers"
  ON public.assessment_answers FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.assessment_attempts a
      WHERE a.id = assessment_answers.attempt_id AND a.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.assessment_attempts a
      WHERE a.id = assessment_answers.attempt_id AND a.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Candidates can view their own path items" ON public.learning_path_items;
DROP POLICY IF EXISTS "Candidates can update their own path items" ON public.learning_path_items;
DROP POLICY IF EXISTS "Candidates can insert their own path items" ON public.learning_path_items;
DROP POLICY IF EXISTS "Users can manage own learning_path_items" ON public.learning_path_items;
CREATE POLICY "Users can manage own learning_path_items"
  ON public.learning_path_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.learning_paths lp
      WHERE lp.id = learning_path_items.learning_path_id AND lp.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.learning_paths lp
      WHERE lp.id = learning_path_items.learning_path_id AND lp.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can view evaluations for own submissions" ON public.project_evaluations;
CREATE POLICY "Users can view evaluations for own submissions"
  ON public.project_evaluations FOR SELECT
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.project_submissions ps
      WHERE ps.id = project_evaluations.submission_id AND ps.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can manage own interview_feedback" ON public.interview_feedback;
CREATE POLICY "Users can manage own interview_feedback"
  ON public.interview_feedback FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.interview_sessions s
      WHERE s.id = interview_feedback.session_id AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.interview_sessions s
      WHERE s.id = interview_feedback.session_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can view own resume analyses" ON public.resume_analyses;
DROP POLICY IF EXISTS "Users can insert own resume analyses" ON public.resume_analyses;
CREATE POLICY "Users can view own resume analyses"
  ON public.resume_analyses FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.resume_versions rv
      WHERE rv.id = resume_analyses.resume_version_id AND rv.user_id = auth.uid()
    )
  );
CREATE POLICY "Users can insert own resume analyses"
  ON public.resume_analyses FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.resume_versions rv
      WHERE rv.id = resume_analyses.resume_version_id AND rv.user_id = auth.uid()
    )
  );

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

DROP POLICY IF EXISTS "Users can manage own coach messages" ON public.ai_coach_messages;
CREATE POLICY "Users can manage own coach messages"
  ON public.ai_coach_messages FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.ai_coach_conversations c
      WHERE c.id = ai_coach_messages.conversation_id AND c.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.ai_coach_conversations c
      WHERE c.id = ai_coach_messages.conversation_id AND c.user_id = auth.uid()
    )
  );

-- ==============================================================================
-- 5. EMPLOYER MEMBERS & OPPORTUNITY REPORTS (HARDENED)
-- ==============================================================================
DROP POLICY IF EXISTS "Employer members manage own membership" ON public.employer_members;
DROP POLICY IF EXISTS "Users can view own employer membership" ON public.employer_members;
DROP POLICY IF EXISTS "Users can request employer membership" ON public.employer_members;
DROP POLICY IF EXISTS "Users can update own employer membership" ON public.employer_members;
DROP POLICY IF EXISTS "Admins can manage employer memberships" ON public.employer_members;

CREATE POLICY "Users can view own employer membership"
  ON public.employer_members FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users can request employer membership"
  ON public.employer_members FOR INSERT
  WITH CHECK (auth.uid() = user_id AND verification_status = 'PENDING');

CREATE POLICY "Users can update own employer membership"
  ON public.employer_members FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (auth.uid() = user_id AND verification_status = 'PENDING')
  );

CREATE POLICY "Admins can manage employer memberships"
  ON public.employer_members FOR DELETE
  USING (public.is_admin());

-- Verified employers can insert opportunities linked to their own employer_member row
DROP POLICY IF EXISTS "Verified employers can insert opportunities" ON public.opportunities;
CREATE POLICY "Verified employers can insert opportunities"
  ON public.opportunities FOR INSERT
  WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.employer_members em
      WHERE em.id = opportunities.posted_by_employer_id
        AND em.user_id = auth.uid()
        AND em.verification_status = 'VERIFIED'
    )
  );

DROP POLICY IF EXISTS "Authenticated users can submit reports" ON public.opportunity_reports;
DROP POLICY IF EXISTS "Users can view their own reports" ON public.opportunity_reports;
DROP POLICY IF EXISTS "Admins can update reports" ON public.opportunity_reports;

CREATE POLICY "Authenticated users can submit reports"
  ON public.opportunity_reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_user_id AND status = 'OPEN');

CREATE POLICY "Users can view their own reports"
  ON public.opportunity_reports FOR SELECT
  USING (auth.uid() = reporter_user_id OR public.is_admin());

CREATE POLICY "Admins can update reports"
  ON public.opportunity_reports FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 6. QUESTIONS (FIXED: uses `status = 'ACTIVE'`, NOT nonexistent `is_active`)
--    NOTE: To fully protect `correct_answer` from curious authenticated users,
--    avoid selecting `correct_answer` in client code â€” serve grading server-side.
-- ==============================================================================
DROP POLICY IF EXISTS "Authenticated users can view active questions" ON public.questions;
CREATE POLICY "Authenticated users can view active questions"
  ON public.questions FOR SELECT
  USING (
    public.is_admin()
    OR (auth.role() = 'authenticated' AND COALESCE(status, 'ACTIVE') = 'ACTIVE')
  );

-- ==============================================================================
-- 7. AUDIT LOGS & CONTACT MESSAGES
-- ==============================================================================
DROP POLICY IF EXISTS "Admins can view audit_logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Users can insert own audit_logs" ON public.audit_logs;

CREATE POLICY "Admins can view audit_logs"
  ON public.audit_logs FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Users can insert own audit_logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Intentional public INSERT for the unauthenticated /contact form (API validates via Zod).
-- Only admins may read or delete submitted contact messages.
DROP POLICY IF EXISTS "Anyone can submit contact_messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can view contact_messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can delete contact_messages" ON public.contact_messages;

CREATE POLICY "Anyone can submit contact_messages"
  ON public.contact_messages FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can view contact_messages"
  ON public.contact_messages FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can delete contact_messages"
  ON public.contact_messages FOR DELETE
  USING (public.is_admin());

-- ==============================================================================
-- 8. PUBLIC READ-ONLY CATALOG TABLES (Admin-only writes via service_role/admin)
-- ==============================================================================
DROP POLICY IF EXISTS "Anyone can view career categories" ON public.career_categories;
CREATE POLICY "Anyone can view career categories" ON public.career_categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view career roles" ON public.career_roles;
CREATE POLICY "Anyone can view career roles" ON public.career_roles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view competencies" ON public.competencies;
CREATE POLICY "Anyone can view competencies" ON public.competencies FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view skills" ON public.skills;
CREATE POLICY "Anyone can view skills" ON public.skills FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view career role skills" ON public.career_role_skills;
CREATE POLICY "Anyone can view career role skills" ON public.career_role_skills FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view question_sources" ON public.question_sources;
CREATE POLICY "Anyone can view question_sources" ON public.question_sources FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view assessment_blueprints" ON public.assessment_blueprints;
CREATE POLICY "Anyone can view assessment_blueprints" ON public.assessment_blueprints FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view resource_providers" ON public.resource_providers;
CREATE POLICY "Anyone can view resource_providers" ON public.resource_providers FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view learning resources" ON public.resources;
CREATE POLICY "Anyone can view learning resources" ON public.resources FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view active practice categories" ON public.practice_categories;
CREATE POLICY "Anyone can view active practice categories" ON public.practice_categories FOR SELECT USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Anyone can view active practice challenges" ON public.practice_challenges;
CREATE POLICY "Anyone can view active practice challenges" ON public.practice_challenges FOR SELECT USING (COALESCE(status, 'ACTIVE') = 'ACTIVE' OR public.is_admin());

DROP POLICY IF EXISTS "Anyone can view projects" ON public.projects;
CREATE POLICY "Anyone can view projects" ON public.projects FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view project_milestones" ON public.project_milestones;
CREATE POLICY "Anyone can view project_milestones" ON public.project_milestones FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view companies" ON public.companies;
CREATE POLICY "Anyone can view companies" ON public.companies FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view company_patterns" ON public.company_patterns;
CREATE POLICY "Anyone can view company_patterns" ON public.company_patterns FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view job_providers" ON public.job_providers;
CREATE POLICY "Anyone can view job_providers" ON public.job_providers FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can view opportunities" ON public.opportunities;
CREATE POLICY "Anyone can view opportunities" ON public.opportunities FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can view verified job snapshots" ON public.job_snapshots;
CREATE POLICY "Public can view verified job snapshots" ON public.job_snapshots FOR SELECT USING (true);

DROP POLICY IF EXISTS "Anyone can read validation test runs" ON public.validation_test_runs;
CREATE POLICY "Anyone can read validation test runs" ON public.validation_test_runs FOR SELECT USING (true);

-- ==============================================================================
-- SECTION 9/11: OPTIONAL PRIVATE STORAGE BUCKET (COMMENTED — NOT CURRENTLY USED)
-- Source: database\storage\storage_setup.sql
-- ==============================================================================
-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) â€” SUPABASE SQL EDITOR SUITE
-- File: database/storage/storage_setup.sql
-- Purpose: OPTIONAL private `resumes` storage bucket setup
-- Execution Order: 9 of 10 (OPTIONAL â€” leave commented until upload is wired)
--
-- CURRENT REPOSITORY FINDING:
--   A full search of `apps/web/src/` and `apps/api/` found ZERO calls to
--   `supabase.storage` or `.storage.from(...)`. Today, resume parsing and
--   versioning run client-side via `ResumeStore` (localStorage).
--
--   Therefore, per project safety rules, the SQL below is commented out so
--   you do NOT create an unused bucket by accident.
--
-- WHEN YOU IMPLEMENT PERMANENT RESUME FILE UPLOADS:
--   1. Path convention expected by Migration 006 (`resume_versions.storage_path`):
--        resumes/{user_id}/{version_id}.pdf
--   2. Uncomment the statements below and run in Supabase Dashboard â†’ SQL Editor.
--   3. Keep `public = false` ALWAYS â€” serve downloads via short-lived signed URLs.
-- ==============================================================================

/*
-- 1. Create PRIVATE resumes bucket (5 MB max, PDF/DOCX/TXT only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'resumes',
  'resumes',
  false, -- STRICTLY PRIVATE
  5242880, -- 5 MB
  ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ]
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Private owner-only access policies (matches resumes/{user_id}/{version_id}.ext)
DROP POLICY IF EXISTS "Users can read own resume files" ON storage.objects;
CREATE POLICY "Users can read own resume files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can upload own resume files" ON storage.objects;
CREATE POLICY "Users can upload own resume files"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can update own resume files" ON storage.objects;
CREATE POLICY "Users can update own resume files"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can delete own resume files" ON storage.objects;
CREATE POLICY "Users can delete own resume files"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
*/

-- ==============================================================================
-- SECTION 10/11: IDEMPOTENT REFERENCE SEED DATA & MISSING CANONICAL ROWS
-- Source: database\seeds\seed_data.sql
-- ==============================================================================
-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) â€” SUPABASE SQL EDITOR SUITE
-- File: database/seeds/seed_data.sql
-- Purpose: Safe, idempotent reference seed data combining `seeds/001_initial_seed.sql`
--          plus missing canonical rows referenced directly by `apps/web`!
-- Execution Order: 10 of 10
-- Compatibility: Supabase PostgreSQL 15+
-- Safety: Every INSERT is guarded (`ON CONFLICT DO NOTHING` / `WHERE NOT EXISTS`).
-- ==============================================================================

-- 1. RESOURCE PROVIDERS (from seeds/001_initial_seed.sql)
INSERT INTO public.resource_providers (id, name, slug, base_url, license_type, allows_deep_linking) VALUES
  ('10000000-0000-0000-0000-000000000001', 'freeCodeCamp', 'freecodecamp', 'https://www.freecodecamp.org', 'OPEN_SOURCE_BSD', true),
  ('10000000-0000-0000-0000-000000000002', 'MDN Web Docs', 'mdn', 'https://developer.mozilla.org', 'CC_BY_SA', true),
  ('10000000-0000-0000-0000-000000000003', 'Harvard CS50', 'cs50', 'https://cs50.harvard.edu', 'CC_BY_NC_SA', true),
  ('10000000-0000-0000-0000-000000000004', 'MIT OpenCourseWare', 'mit-ocw', 'https://ocw.mit.edu', 'CC_BY_NC_SA', true),
  ('10000000-0000-0000-0000-000000000005', 'NPTEL / SWAYAM', 'swayam', 'https://swayam.gov.in', 'EDUCATIONAL_OPEN', true),
  ('10000000-0000-0000-0000-000000000006', 'SQLBolt', 'sqlbolt', 'https://sqlbolt.com', 'FREE_WEB_RESOURCE', true),
  ('10000000-0000-0000-0000-000000000007', 'Microsoft Learn', 'ms-learn', 'https://learn.microsoft.com', 'OPEN_DOCUMENTATION', true)
ON CONFLICT (name) DO NOTHING;

-- 2. QUESTION SOURCES (from seeds/001_initial_seed.sql)
INSERT INTO public.question_sources (id, name, url, license, is_redistributable) VALUES
  ('20000000-0000-0000-0000-000000000001', 'Learn-2-Hire Original', 'https://learn2hire.com', 'PROPRIETARY_PLATFORM', true),
  ('20000000-0000-0000-0000-000000000002', 'Open Educational CS Resources', 'https://github.com', 'MIT', true),
  ('20000000-0000-0000-0000-000000000003', 'Public Interview Archive', 'https://github.com', 'CC_BY_SA', true)
ON CONFLICT (name) DO NOTHING;

-- 3. CAREER CATEGORIES (from seeds/001_initial_seed.sql)
INSERT INTO public.career_categories (id, name, slug, description, track, icon, display_order) VALUES
  ('30000000-0000-0000-0000-000000000001', 'Software Engineering', 'software-engineering', 'Architecture, web, mobile, and distributed systems development.', 'TECHNICAL', 'Code', 1),
  ('30000000-0000-0000-0000-000000000002', 'Data & Artificial Intelligence', 'data-ai', 'Machine learning, data science, analytics, and business intelligence.', 'TECHNICAL', 'Database', 2),
  ('30000000-0000-0000-0000-000000000003', 'Product & Design', 'product-design', 'User experience, product management, wireframing, and user research.', 'HYBRID', 'Layout', 3),
  ('30000000-0000-0000-0000-000000000004', 'Marketing & Growth', 'marketing-growth', 'Digital marketing, SEO/SEM, copywriting, and customer acquisition.', 'NON_TECHNICAL', 'TrendingUp', 4),
  ('30000000-0000-0000-0000-000000000005', 'Operations & Human Resources', 'operations-hr', 'Talent acquisition, operations management, people ops, and recruiting.', 'NON_TECHNICAL', 'Users', 5)
ON CONFLICT (name) DO NOTHING;

-- 4. CANONICAL SKILLS (001 seeds 0001â€“0009; added 0010â€“0013 referenced by state-store.ts!)
INSERT INTO public.skills (id, name, slug, category, description, is_technical) VALUES
  ('40000000-0000-0000-0000-000000000001', 'JavaScript', 'javascript', 'Frontend & Full Stack', 'Core ECMAScript language, event loop, closures, and async patterns.', true),
  ('40000000-0000-0000-0000-000000000002', 'React', 'react', 'Frontend', 'Declarative UI library, component lifecycle, hooks, and virtual DOM.', true),
  ('40000000-0000-0000-0000-000000000003', 'Node.js', 'node-js', 'Backend', 'Event-driven JavaScript runtime for server-side services.', true),
  ('40000000-0000-0000-0000-000000000004', 'SQL & Relational DBs', 'sql', 'Database', 'Relational data modeling, indexing, joins, and ACID transactions.', true),
  ('40000000-0000-0000-0000-000000000005', 'Docker & Containerization', 'docker', 'DevOps', 'Image creation, container isolation, and multi-stage builds.', true),
  ('40000000-0000-0000-0000-000000000006', 'Product Roadmapping', 'product-roadmapping', 'Product Management', 'Prioritization frameworks (RICE), outcome tracking, and release management.', false),
  ('40000000-0000-0000-0000-000000000007', 'UI/UX Wireframing & Figma', 'wireframing-figma', 'Design', 'Design systems, low/high fidelity prototyping, and usability heuristics.', false),
  ('40000000-0000-0000-0000-000000000008', 'SEO & Organic Growth', 'seo-growth', 'Marketing', 'Search intent, on-page optimization, content strategy, and search console analytics.', false),
  ('40000000-0000-0000-0000-000000000009', 'Talent Acquisition & Sourcing', 'talent-acquisition', 'Human Resources', 'Candidate evaluation, structured interviewing, Boolean search, and ATS management.', false),
  -- Missing canonical skills referenced in `apps/web/src/lib/data/state-store.ts` (CANONICAL_SKILL_UUIDS):
  ('40000000-0000-0000-0000-000000000010', 'TypeScript', 'typescript', 'Frontend & Full Stack', 'Static type checking, generics, discriminated unions, and safe JS architecture.', true),
  ('40000000-0000-0000-0000-000000000011', 'Git & GitHub', 'git-github', 'Software Engineering', 'Distributed version control, branching strategies, pull requests, and CI workflows.', true),
  ('40000000-0000-0000-0000-000000000012', 'CSS & Tailwind', 'css-tailwind', 'Frontend', 'Responsive layout systems, Flexbox/Grid, accessibility states, and utility-first styling.', true),
  ('40000000-0000-0000-0000-000000000013', 'Web Accessibility', 'web-accessibility', 'Frontend', 'WCAG contrast, semantic HTML, keyboard navigation, and ARIA patterns.', true)
ON CONFLICT (name) DO NOTHING;

-- 5. CAREER ROLES (from seeds/001_initial_seed.sql)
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
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', 'L4', 0.95),
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002', 'L3', 0.90),
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000003', 'L3', 0.85),
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000004', 'L3', 0.80),
  ('50000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000006', 'L3', 0.95),
  ('50000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000007', 'L2', 0.70),
  ('50000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000008', 'L4', 0.95)
ON CONFLICT (career_role_id, skill_id) DO NOTHING;

-- 7. DEFAULT ASSESSMENT BLUEPRINT (FIXES FK violation in state-store.ts line 1054!)
INSERT INTO public.assessment_blueprints (id, name, role_id, assessment_type, total_questions, duration_minutes, passing_score, skill_distribution) VALUES
  (
    '60000000-0000-0000-0000-000000000001',
    'Adaptive Baseline Diagnostic Blueprint',
    '50000000-0000-0000-0000-000000000001',
    'BASELINE',
    10,
    30,
    60.00,
    '[]'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

-- 8. EDUCATIONAL RESOURCES (idempotent via WHERE NOT EXISTS)
INSERT INTO public.resources (provider_id, title, url, description, skill_id, topic, difficulty, content_type, duration_minutes, is_free)
SELECT v.provider_id, v.title, v.url, v.description, v.skill_id, v.topic, v.difficulty, v.content_type, v.duration_minutes, v.is_free
FROM (
  VALUES
    (
      '10000000-0000-0000-0000-000000000001'::uuid,
      'JavaScript Algorithms and Data Structures',
      'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/',
      'Comprehensive free interactive curriculum covering JS fundamentals, loops, ES6+, OOP, and functional programming.',
      '40000000-0000-0000-0000-000000000001'::uuid,
      'JavaScript Fundamentals & Algorithms',
      'L2',
      'COURSE',
      1800,
      true
    ),
    (
      '10000000-0000-0000-0000-000000000002'::uuid,
      'MDN Guide: Closures in Depth',
      'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures',
      'Definitive technical documentation on lexical scoping, closure memory lifecycle, and practical patterns.',
      '40000000-0000-0000-0000-000000000001'::uuid,
      'Closures & Scoping',
      'L3',
      'DOCUMENTATION',
      45,
      true
    ),
    (
      '10000000-0000-0000-0000-000000000006'::uuid,
      'Interactive SQL Lessons & Queries',
      'https://sqlbolt.com',
      'Self-paced interactive browser tutorials explaining SELECT queries, constraints, aggregation, and JOIN execution.',
      '40000000-0000-0000-0000-000000000004'::uuid,
      'SQL Joins & Aggregations',
      'L2',
      'INTERACTIVE',
      120,
      true
    )
) AS v(provider_id, title, url, description, skill_id, topic, difficulty, content_type, duration_minutes, is_free)
WHERE NOT EXISTS (
  SELECT 1 FROM public.resources r WHERE r.provider_id = v.provider_id AND r.title = v.title
);

-- 9. COMPANIES (from seeds/001_initial_seed.sql)
INSERT INTO public.companies (id, name, slug, website_url, industry) VALUES
  ('60000000-0000-0000-0000-000000000001', 'Tata Consultancy Services (TCS)', 'tcs', 'https://www.tcs.com', 'IT Services & Consulting'),
  ('60000000-0000-0000-0000-000000000002', 'Infosys', 'infosys', 'https://www.infosys.com', 'IT Services & Consulting'),
  ('60000000-0000-0000-0000-000000000003', 'Zoho Corporation', 'zoho', 'https://www.zoho.com', 'Enterprise Cloud Software'),
  ('60000000-0000-0000-0000-000000000004', 'Amazon', 'amazon', 'https://www.amazon.jobs', 'Cloud, E-Commerce & Tech')
ON CONFLICT (name) DO NOTHING;

-- 10. COMPANY INTERVIEW PATTERNS (idempotent via WHERE NOT EXISTS)
INSERT INTO public.company_patterns (company_id, target_role, assessment_sections, technical_topics, aptitude_topics, interview_rounds, difficulty, source)
SELECT v.company_id, v.target_role, v.assessment_sections, v.technical_topics, v.aptitude_topics, v.interview_rounds, v.difficulty, v.source
FROM (
  VALUES
    (
      '60000000-0000-0000-0000-000000000001'::uuid,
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
      '60000000-0000-0000-0000-000000000003'::uuid,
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
    )
) AS v(company_id, target_role, assessment_sections, technical_topics, aptitude_topics, interview_rounds, difficulty, source)
WHERE NOT EXISTS (
  SELECT 1 FROM public.company_patterns cp
  WHERE cp.company_id = v.company_id AND cp.target_role = v.target_role
);

-- NOTE ON ADDITIONAL ROLES & OPPORTUNITIES:
-- `apps/web/src/lib/data/careers-data.ts` and `opportunities-data.ts` define more
-- catalog entries in TypeScript than `seeds/001_initial_seed.sql` seeds.
-- `state-store.ts` gracefully falls back when unseeded hash UUIDs hit FK checks;
-- seed additional roles/opportunities later if you want full DB-backed persistence
-- for every role slug and job card.

-- ==============================================================================
-- SECTION 11/11 (A): READ-ONLY SCHEMA & SEED VALIDATION
-- Source: database\validation\database_validation.sql
-- ==============================================================================
-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) â€” SUPABASE SQL EDITOR SUITE
-- File: database/validation/database_validation.sql
-- Purpose: READ-ONLY checks for tables, columns, FKs, indexes, triggers & seeds.
-- Safe to run anytime â€” modifies ZERO data or schema.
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

-- ==============================================================================
-- SECTION 11/11 (B): READ-ONLY SECURITY & RLS VALIDATION
-- Source: database\validation\security_validation.sql
-- ==============================================================================
-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) â€” SUPABASE SQL EDITOR SUITE
-- File: database/validation/security_validation.sql
-- Purpose: READ-ONLY Row Level Security & function security audit.
-- Safe to run anytime â€” modifies ZERO data or schema.
-- ==============================================================================

-- 1. Find ANY public table with RLS DISABLED (expected result: 0 rows!)
SELECT
  schemaname,
  tablename,
  rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND rowsecurity = false
ORDER BY tablename;

-- 2. Find public tables with RLS ENABLED but ZERO policies defined
SELECT
  t.tablename
FROM pg_tables t
LEFT JOIN pg_policies p
  ON p.schemaname = t.schemaname AND p.tablename = t.tablename
WHERE t.schemaname = 'public'
  AND t.rowsecurity = true
  AND p.policyname IS NULL
ORDER BY t.tablename;

-- 3. Inspect any permissive policies using `true` (verify ONLY public catalogs & contact INSERT appear)
SELECT
  tablename,
  policyname,
  cmd,
  qual AS using_expr,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND (
    COALESCE(qual, '') = 'true'
    OR COALESCE(with_check, '') = 'true'
  )
ORDER BY tablename, policyname;

-- 4. Inspect policies on sensitive user/admin tables
SELECT
  tablename,
  policyname,
  cmd,
  qual AS using_expr,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN (
    'profiles',
    'employer_members',
    'questions',
    'audit_logs',
    'contact_messages',
    'opportunity_reports',
    'resume_versions',
    'resume_analyses',
    'applications'
  )
ORDER BY tablename, policyname;

-- 5. Verify SECURITY DEFINER functions pin search_path
SELECT
  n.nspname AS schema_name,
  p.proname AS function_name,
  p.prosecdef AS is_security_definer,
  p.proconfig AS function_config
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'set_updated_at',
    'get_my_role',
    'is_admin',
    'handle_new_user',
    'protect_employer_verification_status'
  )
ORDER BY p.proname;

-- ==============================================================================
-- FINAL ONE-ROW HEALTH SUMMARY (Read-Only)
-- Expected after clean run: public_tables >= 51, rls_disabled_tables = 0,
--   seeded_skills >= 13, seeded_roles >= 3, seeded_blueprints >= 1, seeded_companies >= 4
-- ==============================================================================
SELECT
  'PENDING_MANUAL_REVIEW_OF_SECTION_11' AS verification_status,
  (SELECT COUNT(*) FROM pg_tables WHERE schemaname = 'public') AS public_tables,
  (SELECT COUNT(*) FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = true) AS rls_enabled_tables,
  (SELECT COUNT(*) FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = false) AS rls_disabled_tables,
  (SELECT COUNT(*) FROM pg_constraint WHERE contype = 'f' AND connamespace = 'public'::regnamespace) AS total_foreign_keys,
  (SELECT COUNT(*) FROM public.skills) AS seeded_skills,
  (SELECT COUNT(*) FROM public.career_roles) AS seeded_roles,
  (SELECT COUNT(*) FROM public.assessment_blueprints) AS seeded_blueprints,
  (SELECT COUNT(*) FROM public.companies) AS seeded_companies;
