# Personalized Learning Path Engine

## 1. Integration with Existing Roadmap (`apps/api/app/r2/learning_engine.py`)

Rather than building a parallel learning platform, R2 integrates missing-skill recommendations directly into Learn-2-Hire's existing Learning Roadmap (`/app/learning/roadmap`):

- **Prerequisite Ordering:** Sorts missing skills with prerequisite ordering (for example, `docker` before `kubernetes` or `model-deployment`, `python` before `scikit-learn` or `fastapi`).
- **Deduplication:** Accepts `existing_step_ids` and skips duplicate steps (`r2-step-<skill_id>`).
- **Verified Resource Links:** Every mapped skill links to real documentation/courses (Docker Docs, AWS Skill Builder, Kaggle Learn, Scikit-Learn Docs, Hugging Face NLP, FastAPI Docs, Pytest Docs, SQLBolt, PostgreSQL Tutorial, etc.). Unmapped skills emit `RESOURCE_NEEDED` rather than inventing URLs.
- **No Auto-Completion:** Steps remain incomplete until the learner explicitly records completion with evidence (`Mark Completed with Evidence` in `/app/learning/roadmap` or `evidence_verified_skill_ids` in `POST /api/r2/learning-path/update`).
- **Closed-Loop Recalculation:** Promoting an evidence-verified skill updates `r2_learner_skills` / `l2h_r2_learner_skills_v1`, enabling immediate recalculation on `/app/resume/job-match`.

## 2. Mermaid Personalized Learning Path Flow

```mermaid
flowchart LR
    GAP["Top Missing Skills\n(e.g., Docker, AWS, Model Deployment)"] --> PR["Prerequisite & Priority Sorter"]
    PR --> DD["Deduplicate Against\nexisting_step_ids"]
    DD --> MAP["Attach Verified Tutorial Links\n(or RESOURCE_NEEDED)"]
    MAP --> UI["/app/learning/roadmap\nMissing-Skill Learning Queue"]
    UI --> EV{"Learner Completes Step\nWith Evidence?"}
    EV -- No --> UI
    EV -- Yes --> PRM["Promote Skill to Learner Profile\n(PUT /api/r2/learner/skills)"]
    PRM --> REC["Recalculate Match Score\n(POST /api/r2/jobs/match)"]
```
