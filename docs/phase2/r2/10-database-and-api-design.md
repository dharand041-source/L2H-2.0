# Database Schema and R2 API Design

## 1. Additive Database Migration (`packages/database/migrations/011_r2_skill_intelligence_matching.sql`)

Migration 011 extends existing schema cleanly with RLS policies (`auth.uid() = user_id`) while leaving R1 (`001–009`) and R3 (`010`) tables untouched:
- `canonical_skills` (extended with `esco_uri`, `related_skills`)
- `r2_career_roles`
- `r2_learner_skills`
- `r2_resume_extractions`
- `r2_job_skill_requirements`
- `r2_job_match_results`
- `r2_evaluation_runs`

For local fast development, `apps/api/app/r2/store.py` also persists `r2_learner_skills`, `r2_resume_extractions`, and `r2_learning_progress` in SQLite (`apps/api/data/l2h_phase2.db`, overrideable via `L2H_R2_DB_PATH` in tests).

## 2. Mermaid Database ER Diagram

```mermaid
erDiagram
    AUTH_USERS ||--o{ R2_RESUME_EXTRACTIONS : uploads
    AUTH_USERS ||--o{ R2_LEARNER_SKILLS : confirms
    AUTH_USERS ||--o{ R2_JOB_MATCH_RESULTS : evaluates
    R2_RESUME_EXTRACTIONS ||--o{ R2_JOB_MATCH_RESULTS : informs
    R2_CAREER_ROLES ||--o{ R2_LEARNER_SKILLS : contextualizes
    R2_JOB_SKILL_REQUIREMENTS ||--o{ R2_JOB_MATCH_RESULTS : scored_against

    R2_RESUME_EXTRACTIONS {
        uuid id PK
        uuid user_id FK
        text file_name
        text file_type
        text checksum
        text status
        boolean needs_ocr
    }
    R2_LEARNER_SKILLS {
        uuid id PK
        uuid user_id FK
        text skill_id
        text canonical_name
        text source_type
        numeric confidence
        boolean is_confirmed
    }
    R2_JOB_SKILL_REQUIREMENTS {
        text job_id PK
        text source_name
        text[] required_skills
        text[] preferred_skills
        boolean has_sufficient_data
    }
    R2_JOB_MATCH_RESULTS {
        uuid id PK
        uuid user_id FK
        uuid resume_id FK
        text job_id FK
        numeric match_score
        numeric required_score
        numeric preferred_score
        numeric related_score
        jsonb top_gaps_json
    }
```

## 3. API Endpoints (`/api/v1/r2/*` in FastAPI & `/api/r2/*` in Next.js)

| Method | FastAPI Path | Next.js Proxy Path | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/r2/skills/catalog` | — | Return all 58 canonical skills & aliases |
| `POST` | `/api/v1/r2/resume/parse` | `/api/r2/resume/parse` | Parse multipart PDF/DOCX/TXT upload |
| `POST` | `/api/v1/r2/resume/parse-text` | `/api/r2/resume/parse` | Parse plain resume text JSON |
| `GET` | `/api/v1/r2/learner/skills` | `/api/r2/learner/skills` | Retrieve persisted learner skills |
| `PUT` | `/api/v1/r2/learner/skills` | `/api/r2/learner/skills` | Confirm, replace, or merge learner skills |
| `GET` | `/api/v1/r2/career-roles` | `/api/r2/career-roles` | Search/list 10 career roles |
| `GET` | `/api/v1/r2/career-roles/{role_slug}` | `/api/r2/career-roles?slug=...` | Role detail view |
| `GET` | `/api/v1/r2/career-roles/compare` | `/api/r2/career-roles?role_a=...&role_b=...` | Side-by-side role comparison |
| `GET` | `/api/v1/r2/jobs` | — | List R3 standardized jobs + R2 requirements |
| `POST` | `/api/v1/r2/jobs/extract-requirements` | — | Extract Req/Pref/Rel from custom JD |
| `POST` | `/api/v1/r2/jobs/match` | `/api/r2/jobs/match` | Run 60/20/20 matching & Top-3 gaps |
| `GET` | `/api/v1/r2/jobs/{job_id}/skill-gaps` | — | Detailed 5-part gap breakdown per job |
| `POST` | `/api/v1/r2/learning-path/update` | `/api/r2/learning-path/update` | Generate prerequisite learning steps |
| `GET` | `/api/v1/r2/evaluation/report` | `/api/r2/evaluation/report` | Fetch 50-pair evaluation & benchmark report |
