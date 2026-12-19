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
