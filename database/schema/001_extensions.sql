-- ==============================================================================
-- LEARN-2-HIRE 2.0 (L2H 2.0) — SUPABASE SQL EDITOR SUITE
-- File: database/schema/001_extensions.sql
-- Purpose: Enable required PostgreSQL extensions safely (idempotent)
-- Execution Order: 1 of 10
-- Compatibility: Supabase PostgreSQL 15+
-- ==============================================================================

-- UUID generation helpers (uuid_generate_v4())
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Cryptographic helpers (gen_random_uuid(), digest(), SHA-256 hashing)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Vector similarity extension for future semantic skill/role matching
-- (used by public.skills.embedding vector(1536))
CREATE EXTENSION IF NOT EXISTS "vector";

-- Note:
-- In Supabase, extensions live in the `extensions` schema by default,
-- and `public` has access via default search_path.
-- If your project already installed any of these in `public`, Postgres will
-- report a notice and keep the existing installation intact.

-- Quick verification query (read-only):
SELECT extname, extversion
FROM pg_extension
WHERE extname IN ('uuid-ossp', 'pgcrypto', 'vector')
ORDER BY extname;
