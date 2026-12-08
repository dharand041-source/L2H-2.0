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
