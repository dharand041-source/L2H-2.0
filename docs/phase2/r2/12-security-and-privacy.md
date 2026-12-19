# R2 Security and Privacy Controls

## 1. Implemented Security Controls

1. **Upload Validation & Safe Limits:**
   - Strictly accepts `.pdf`, `.docx`, and `.txt` extensions (`process_resume_bytes`).
   - Enforces a **5 MB (`5 * 1024 * 1024` bytes)** payload limit (`413` on overshoot).
   - Never executes uploaded files; reads PDF pages through `pymupdf` text extraction and DOCX OOXML through `python-docx` / `zipfile` XML parsing.
   - Rejects empty (`0`-byte), corrupt, and scanned image-only (`NEEDS_OCR`) uploads explicitly.
2. **User Ownership & Row-Level Security (RLS):**
   - `packages/database/migrations/011_r2_skill_intelligence_matching.sql` enables Supabase RLS on `r2_learner_skills`, `r2_resume_extractions`, and `r2_job_match_results` (`auth.uid() = user_id`), while keeping `r2_career_roles`, `r2_job_skill_requirements`, and `r2_evaluation_runs` read-only for learners.
   - Local SQLite persistence (`apps/api/app/r2/store.py`) scopes every query and mutation strictly by `user_id`.
3. **Privacy & Data Minimization:**
   - Sensitive resume contents are not printed to server stdout logs; only extracted lengths, status codes, and SHA-256 checksums are recorded.
   - All evaluation datasets (`resume_job_pairs_50.csv`) and demo flows use 100% synthetic resume data.
4. **Secret Hygiene:**
   - External job source keys (such as Adzuna `ADZUNA_APP_ID` / `ADZUNA_APP_KEY`) and database credentials are read exclusively from environment variables, never committed or exposed in Next.js `NEXT_PUBLIC_*` bundles.

## 2. Documented Security Boundaries

- In standalone Next.js mode without an active Supabase session cookie, `/api/r2/*` proxy endpoints operate with `user_id` supplied by the authenticated portal session or synthetic demo ID (`demo-learner`), meaning production deployment must keep Supabase Auth enforcement enabled on `/app/*` routes (preserving existing R4 portal guards).
- No automated OCR (Tesseract) binary is bundled on Windows/headless runtimes, so scanned image PDFs halt cleanly at `NEEDS_OCR` rather than invoking untrusted external OCR processes.
