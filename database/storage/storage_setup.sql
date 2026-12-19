-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) — SUPABASE SQL EDITOR SUITE
-- File: database/storage/storage_setup.sql
-- Purpose: OPTIONAL private `resumes` storage bucket setup
-- Execution Order: 9 of 10 (OPTIONAL — leave commented until upload is wired)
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
--   2. Uncomment the statements below and run in Supabase Dashboard → SQL Editor.
--   3. Keep `public = false` ALWAYS — serve downloads via short-lived signed URLs.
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

SELECT 'Storage setup skipped (optional): L2H 2.0 does not currently upload files to Supabase Storage. Uncomment statements in database/storage/storage_setup.sql when enabling cloud resume PDF uploads.' AS status;
