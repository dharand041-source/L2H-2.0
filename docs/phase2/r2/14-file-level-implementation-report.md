# File-Level Implementation Report (R2)

## 1. Files Created for R2

| File Path | Layer | Role |
|---|---|---|
| `packages/database/migrations/011_r2_skill_intelligence_matching.sql` | Database | Additive R2 schema & Supabase RLS policies |
| `apps/api/app/r2/__init__.py` | Backend | R2 package marker |
| `apps/api/app/r2/skill_catalog.py` | Backend | 58 canonical ESCO-aligned skills, aliases, guards, provenance extractor |
| `apps/api/app/r2/resume_processor.py` | Backend | PyMuPDF PDF, python-docx DOCX, TXT validation, scanned PDF & SHA-256 detection |
| `apps/api/app/r2/career_roles.py` | Backend | 10 career roles with required/preferred/related skills & comparison |
| `apps/api/app/r2/job_integration.py` | Backend | R3 job consumption, JD skill extractor, internship/compensation/region filtering |
| `apps/api/app/r2/matching_engine.py` | Backend | 60/20/20 scoring engine, 1-vs-3 comparison, 5-part Top-3 skill-gap explanations |
| `apps/api/app/r2/learning_engine.py` | Backend | Curated tutorials, prerequisite ordering, deduplication, `RESOURCE_NEEDED` fallback |
| `apps/api/app/r2/store.py` | Backend | SQLite store for learner skills, resume checksums, and learning evidence |
| `apps/api/app/domains/r2.py` | Backend | FastAPI `/api/v1/r2/*` endpoints |
| `apps/api/eval/resume_job_pairs_50.csv` | Evaluation | 50 synthetic labeled resume-job evaluation pairs |
| `apps/api/eval/evaluate_r2.py` | Evaluation | Reproducible `scikit-learn` evaluator & 200-job benchmark |
| `apps/api/eval/evaluation_report.json` | Evaluation | Generated evaluation metrics & confusion matrix artifact |
| `apps/api/tests/test_r2_comprehensive.py` | Tests | 21 unit, integration, and latency tests |
| `apps/web/src/lib/r2/r2-engine.ts` | Frontend Lib | Deterministic TS mirror for R2 skills & 60/20/20 matching fallback |
| `apps/web/src/lib/r2/api-proxy.ts` | Frontend Lib | FastAPI proxy helper with timeout & offline graceful fallback |
| `apps/web/src/app/api/r2/resume/parse/route.ts` | Next.js API | Proxy + fallback for multipart resume upload |
| `apps/web/src/app/api/r2/learner/skills/route.ts` | Next.js API | Proxy + fallback for confirmed learner skill profile |
| `apps/web/src/app/api/r2/career-roles/route.ts` | Next.js API | Proxy + fallback for 10 career roles |
| `apps/web/src/app/api/r2/jobs/match/route.ts` | Next.js API | Proxy + fallback for 60/20/20 matching & 1-vs-3 comparison |
| `apps/web/src/app/api/r2/learning-path/update/route.ts` | Next.js API | Proxy + fallback for personalized learning steps |
| `apps/web/src/app/api/r2/evaluation/report/route.ts` | Next.js API | Proxy + disk fallback for 50-pair evaluation report |
| `docs/phase2/r2/01-r2-overview.md` .. `15-r2-demo-script.md` | Docs | 15 R2 technical & demo documentation artifacts with 8 Mermaid diagrams |

## 2. Existing Files Extended (Preserving R1 / R3 / Theme)

| File Path | Extension Summary |
|---|---|
| `apps/api/requirements.txt` & `apps/api/pyproject.toml` | Added `pymupdf`, `python-docx`, `pytest`, pytest config |
| `apps/api/app/main.py` | Mounted `r2.router` under `/api/v1` |
| `apps/web/src/app/app/resume/page.tsx` | Connected PDF/DOCX/TXT upload to `/api/r2/resume/parse` + interactive Skill Review & Profile Confirmation UI |
| `apps/web/src/app/app/resume/job-match/page.tsx` | Upgraded to Compare 1 Resume Against 3 Jobs, 60/20/20 breakdown, Top-3 5-part gaps, & Learning Path push |
| `apps/web/src/lib/opportunities/opportunity-utils.ts` | Added India/International region filter, Paid/Unpaid/Not Disclosed compensation filter, duration filter |
| `apps/web/src/components/opportunities/opportunity-filter-bar.tsx` | Added R2 filter selects (region, compensation disclosure, duration, role track) |
| `apps/web/src/components/opportunities/wellfound-job-card.tsx` | Surfaced source attribution, last-verified label, undisclosed compensation fallback, and R2 60/20/20 badge |
| `apps/web/src/app/app/learning/roadmap/page.tsx` | Added Missing-Skill Learning Queue with evidence completion & match recalculation CTA |
| `apps/web/src/app/app/validation/page.tsx` | Added R2 50-Pair Evaluation & 200-Job Benchmark panel |
