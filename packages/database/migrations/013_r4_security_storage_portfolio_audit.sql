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
CREATE POLICY "Employer members view own membership"
  ON public.employer_members FOR SELECT
  USING (auth.uid() = user_id OR public.current_user_role() = 'admin');

CREATE POLICY "Employer members create pending membership"
  ON public.employer_members FOR INSERT
  WITH CHECK (auth.uid() = user_id AND verification_status = 'PENDING');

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
CREATE POLICY "Admins read full questions"
  ON public.questions FOR SELECT
  USING (public.current_user_role() = 'admin');

CREATE OR REPLACE VIEW public.questions_public AS
  SELECT id, competency_id, source_id, role_id, skill_tag, question_type, difficulty, prompt, options, rubric, metadata, status, created_at
  FROM public.questions
  WHERE status = 'ACTIVE';

-- Prevent global public exposure of verified_badges containing user identifiers
DROP POLICY IF EXISTS "Public readable verified badges" ON public.verified_badges;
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
