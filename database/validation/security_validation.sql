-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) — SUPABASE SQL EDITOR SUITE
-- File: database/validation/security_validation.sql
-- Purpose: READ-ONLY Row Level Security & function security audit.
-- Safe to run anytime — modifies ZERO data or schema.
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
