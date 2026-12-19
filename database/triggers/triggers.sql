-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) — SUPABASE SQL EDITOR SUITE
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

SELECT 'L2H 2.0 triggers created/updated.' AS status;
