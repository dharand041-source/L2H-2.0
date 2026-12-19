# R2 System Architecture

## 1. Logical Modules

| Module | Backend (`apps/api`) | Frontend / Next.js (`apps/web`) | Responsibility |
|---|---|---|---|
| **A. Resume Processing Engine** | `app/r2/resume_processor.py` | `app/api/r2/resume/parse/route.ts`, `app/app/resume/page.tsx` | PDF (`pymupdf`), DOCX (`python-docx`), TXT validation, SHA-256 checksums, section extraction |
| **B & C. Skill Extraction & Normalisation** | `app/r2/skill_catalog.py` | `src/lib/r2/r2-engine.ts` | 58 canonical skills, alias normalization, false-positive boundaries, provenance snippets |
| **D. Learner Skill Profile** | `app/r2/store.py` | `app/api/r2/learner/skills/route.ts`, `app/app/resume/page.tsx` | Persistent SQLite + `localStorage` + additive Supabase RLS schema |
| **E. Career Role Intelligence** | `app/r2/career_roles.py` | `app/api/r2/career-roles/route.ts` | 10 core technical roles with required/preferred/related skills & comparison |
| **F & G. Job Integration & JD Extraction** | `app/r2/job_integration.py` | `components/opportunities/*`, `lib/opportunities/opportunity-utils.ts` | R3 record consumption, India/International & stipend/duration filters, JD skill parsing |
| **H & I. Matching & Skill Gap Engine** | `app/r2/matching_engine.py` | `app/api/r2/jobs/match/route.ts`, `app/app/resume/job-match/page.tsx` | 60/20/20 score breakdown, 1-resume-vs-3-jobs comparison, 5-part Top 3 gap explanations |
| **J. Learning Recommendation Engine** | `app/r2/learning_engine.py` | `app/api/r2/learning-path/update/route.ts`, `app/app/learning/roadmap/page.tsx` | Prerequisite-ordered steps, curated resource URLs, `RESOURCE_NEEDED` fallback |
| **K. Evaluation & Benchmarking Engine** | `eval/evaluate_r2.py`, `eval/resume_job_pairs_50.csv` | `app/api/r2/evaluation/report/route.ts`, `app/app/validation/page.tsx` | Reproducible 50-pair agreement/F1 evaluation & 200-job latency benchmark |

## 2. Mermaid System Architecture Diagram

```mermaid
flowchart TD
    U["Learner (Browser UI)"] --> FE_R["Next.js /app/resume\nUpload & Skill Review"]
    U --> FE_M["Next.js /app/resume/job-match\n1-vs-3 Job Compare & Gaps"]
    U --> FE_O["Next.js /app/opportunities & /internships\nDiscovery Filters + R2 Badge"]
    U --> FE_L["Next.js /app/learning/roadmap\nMissing-Skill Queue"]
    U --> FE_V["Next.js /app/validation\nEvaluation & Benchmark Panel"]

    FE_R --> BFF["Next.js Route Handlers\n/api/r2/*"]
    FE_M --> BFF
    FE_L --> BFF
    FE_V --> BFF

    BFF -->|"Primary when :8000 is online"| API["FastAPI R2 Router\n/api/v1/r2/*"]
    BFF -->|"Deterministic TS Fallback"| TS["src/lib/r2/r2-engine.ts"]

    API --> RP["resume_processor.py\nPyMuPDF / python-docx"]
    API --> SC["skill_catalog.py\n58 Canonical Skills"]
    API --> CR["career_roles.py\n10 Roles"]
    API --> JI["job_integration.py\nConsumes R3 Records"]
    API --> ME["matching_engine.py\n60/20/20 Scoring & Top-3 Gaps"]
    API --> LE["learning_engine.py\nResources & Prerequisites"]

    API --> DB["SQLite (apps/api/data/l2h_phase2.db)\n& Supabase PostgreSQL (011 Migration)"]
    JI --> R3["Existing R3 Job Feeds & Adapters"]
```
