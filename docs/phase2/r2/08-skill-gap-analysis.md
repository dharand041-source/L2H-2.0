# Skill-Gap Analysis Engine

## 1. 5-Part Explainable Missing-Skill Output

For every job evaluation (`match_learner_to_job` and `GET /api/v1/r2/jobs/{job_id}/skill-gaps`), R2 ranks missing **Required** skills first (`priority = "CRITICAL"`) followed by missing **Preferred** skills (`priority = "RECOMMENDED"`), selecting the **Top 3 Missing Skills**.

Each missing-skill item answers five concrete questions:
1. **What is missing:** Canonical `skill_name` and `priority` (`CRITICAL` or `RECOMMENDED`).
2. **Why does the job require it:** Role/production rationale (`why_required`).
3. **Which job requirement it satisfies:** Whether it satisfies a `required` or `preferred` qualification for that specific listing (`requirement_satisfied`).
4. **What should the learner learn:** Actionable next study task (`what_to_learn`).
5. **Which resource can help:** Verified free/official learning resource (`title`, `provider`, real `url`), or explicit `status = "RESOURCE_NEEDED"` without fabricated URLs.

Missing skills are explicitly framed as learning priorities rather than proof of inability. Learners can inspect Top-3 gaps across any 3 jobs side-by-side on `/app/resume/job-match`.

## 2. Mermaid Skill-Gap Workflow

```mermaid
flowchart TD
    L["Confirmed Learner Skills"] --> CMP["Compare Against Job Req & Pref Skills"]
    J["Job Required & Preferred Skills"] --> CMP
    CMP --> M["Matched Skills List"]
    CMP --> MR["Missing Required Skills (CRITICAL)"]
    CMP --> MP["Missing Preferred Skills (RECOMMENDED)"]
    MR --> TOP["Prioritize Top 3 Missing Skills"]
    MP --> TOP
    TOP --> EXP["Generate 5-Part Explanation\n(What / Why / Requirement / Action / Resource)"]
    EXP --> RL{"Curated Resource Available?"}
    RL -- Yes --> URL["Attach Official Tutorial / Docs URL"]
    RL -- No --> RN["Emit RESOURCE_NEEDED Notice (Never Invent URL)"]
```
