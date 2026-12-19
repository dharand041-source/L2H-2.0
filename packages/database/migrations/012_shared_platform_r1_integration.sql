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
