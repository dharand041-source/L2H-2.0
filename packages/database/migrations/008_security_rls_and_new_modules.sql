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

-- Protect questions table from unrestricted anonymous reads of answer keys
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can view active questions" ON public.questions;
CREATE POLICY "Authenticated users can view active questions"
  ON public.questions FOR SELECT
  USING (auth.role() = 'authenticated' AND is_active = true);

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
