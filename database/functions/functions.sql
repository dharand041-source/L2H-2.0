-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) — SUPABASE SQL EDITOR SUITE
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

SELECT 'L2H 2.0 helper functions created/updated.' AS status;
