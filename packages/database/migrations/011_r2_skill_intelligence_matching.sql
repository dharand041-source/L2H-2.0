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
