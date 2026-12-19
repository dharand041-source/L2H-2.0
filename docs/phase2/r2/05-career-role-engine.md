# Career Role Intelligence Engine

## 1. Supported Core Career Roles (`apps/api/app/r2/career_roles.py`)

All 10 target roles are maintained cleanly in backend structured definitions (and seeded into `r2_career_roles` via Migration 011), rather than hardcoded in frontend views:

1. **AI / ML Engineer** (`ai-ml-engineer`)
2. **Data Analyst** (`data-analyst`)
3. **Python Developer** (`python-developer`)
4. **Data Scientist** (`data-scientist`)
5. **Full-Stack Developer** (`full-stack-developer`)
6. **Cloud Engineer** (`cloud-engineer`)
7. **Backend Developer** (`backend-developer`)
8. **Frontend Developer** (`frontend-developer`)
9. **Data Engineer** (`data-engineer`)
10. **Software Engineer** (`software-engineer`)

## 2. Role Schema & Endpoints

Each role definition contains:
- `slug`, `title`, `description`
- `required_skills` (canonical skill IDs)
- `preferred_skills` (canonical skill IDs)
- `related_skills` (canonical skill IDs)
- `skill_importance` weights
- `job_categories`
- `suggested_resources`

Backend endpoints:
- `GET /api/v1/r2/career-roles?q=<search>` — Role search and listing.
- `GET /api/v1/r2/career-roles/{role_slug}` — Detailed role skill blueprint.
- `GET /api/v1/r2/career-roles/compare?role_a=...&role_b=...` — Side-by-side shared and unique skill comparison across two roles.

Learners can select a target role on `/app/resume/job-match` or switch to `"All Roles (Cross-Role Discovery)"` so role selection never blocks discovering suitable jobs outside a single role track.
