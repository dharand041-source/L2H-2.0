# Job Matching Algorithm (60 / 20 / 20 Model)

## 1. Transparent Formula (`apps/api/app/r2/matching_engine.py`)

Compatibility scores range strictly from **0 to 100** when sufficient structured job requirements exist; otherwise the engine returns `status = "INSUFFICIENT_DATA"` with `match_score = None`.

### Bucket Weights

- **Required Skills (`w_req = 60` points):** Exact canonical skill match counts `1.0`; related-skill coverage for a missing required skill contributes bounded partial credit (`0.35`).
- **Preferred Skills (`w_pref = 20` points):** Exact canonical skill match counts `1.0`; related-skill coverage counts `0.35`.
- **Related Skills (`w_rel = 20` points):** Direct coverage of taxonomy-related skills counts `1.0`.

If a job lists only required skills (no preferred skills), active weights normalize cleanly across populated buckets (`scale = 100 / (w_req + w_pref + w_rel)`) so strong required matches are never penalized for sparse job descriptions.

### Guardrails

- Standardizes all tokens to canonical `skill_id` before scoring (no duplicate counting).
- Never uses semantic similarity alone as a final score.
- Never awards points for unsupported or unverified learner claims.
- Explicitly attaches the disclaimer: *"Match score reflects skill coverage only and is not a hiring probability."*

## 2. Mermaid Job Matching Sequence Diagram

```mermaid
sequenceDiagram
    actor Learner
    participant UI as /app/resume/job-match
    participant API as POST /api/r2/jobs/match
    participant Cat as Canonical Skill Normaliser
    participant R3 as Standardized R3 Jobs
    participant Eng as matching_engine.py

    Learner->>UI: Select Target Role or All Roles (1 Resume vs 3 Jobs)
    UI->>API: Send confirmed learner_skills & jobs pool
    API->>Cat: Normalize learner_skills to skill_id set
    API->>R3: Read job records & extract Req/Pref/Rel skills
    R3-->>API: Structured job requirements (or INSUFFICIENT_DATA flag)
    API->>Eng: Score Required (60) + Preferred (20) + Related (20)
    Eng-->>API: Score 0-100, breakdown, matched/missing lists & Top 3 gaps
    API-->>UI: Ranked R2JobMatchResult[]
    UI-->>Learner: Display side-by-side 3-job comparison & score explanations
```
