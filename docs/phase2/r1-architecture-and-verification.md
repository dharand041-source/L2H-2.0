# Learn2Hire 2.0 — Phase-2 R1 & Connected Platform Architecture

This document summarizes the unified architecture connecting **R2 Resume Intelligence**, **R1 Sequential Skill Evidence Challenges**, the **Connected Learning Hub**, the **Interview Simulator**, **5-Factor Job Matching**, the **Application Tracker**, and the **Unified Career Dashboard**.

---

## 1. End-to-End Learner Journey

```text
LOGIN / SIGNUP (/auth/login, /auth/signup)
  │
  ▼
R2 — RESUME ANALYSIS & SKILL CONFIRMATION (/app/resume)
  │  Stores resume-extracted skills & learner-confirmed skills separately
  ▼
R1 — SEQUENTIAL CODING CHALLENGES (/app/practice -> /api/v1/r1/*)
  │  3 Career Pathways × 10 Challenges (Python Developer, Data Analyst, AI/ML Engineer)
  │  Server-enforced prerequisite unlocking (403 on locked) + isolated sandbox
  ▼
SKILL EVIDENCE PORTFOLIO (/app/skill-proof -> /api/v1/r1/portfolio)
  │  Server-issued badges (NOT_EARNED | IN_PROGRESS | EARNED | REVOKED)
  ▼
CONNECTED LEARNING HUB (/app/learning -> /api/v1/learning/hub)
  │  Targeted recommendations from R2 missing skills + R1 weak/failed challenges
  │  (Opening or completing learning topics never auto-awards an R1 badge)
  ▼
INTERVIEW SIMULATOR (/app/interview/mock -> /api/v1/interview/*)
  │  Calibrated by R2 target role/gaps, R1 verified vs claimed skills, & study progress
  ▼
JOB MATCHING (/app/resume/job-match -> /api/v1/r2/jobs/match & /api/v1/jobs/unified-match)
  │  60/20/20 R2 3-Job Compare + 5-Factor Unified Match (with skill origin tags)
  ▼
APPLICATION TRACKER (/app/applications -> /api/v1/applications)
  │  SAVED -> APPLIED -> ASSESSMENT -> INTERVIEW -> OFFER -> HIRED (+ REJECTED / WITHDRAWN)
  ▼
UNIFIED CAREER DASHBOARD (/app/dashboard -> /api/v1/profile/unified)
```

---

## 2. R1 Sequential Challenge Design & Sandbox Guarantees

### Three Career Pathways (30 Total Sequential Challenges)
1. **Python Developer (`python-developer`):** Hello World → Add Two Numbers → Check Even or Odd → Largest of Two Numbers → Calculate Factorial → Reverse a String → Check Palindrome → Remove Duplicates → Element Frequency → Student Record Processor.
2. **Data Analyst (`data-analyst`):** Display Dataset → Count Records → Calculate Total → Calculate Average → Min & Max → Filter Records → Category Frequencies → Handle Missing Values → Calculate Median → Student Performance Dataset Analysis.
3. **AI/ML Engineer (`ai-ml-engineer`):** Store Numerical Values → Sum & Average → Distance Between Two Numbers → Euclidean Distance → Min-Max Normalization → Prediction Error → Classification Accuracy → Precision → Recall → Classification Evaluation Summary.

### Security & Sandbox Controls (`apps/api/app/services/r1_sandbox.py`)
- **Static AST/Regex Guard:** Blocks Python imports/calls (`os`, `sys`, `subprocess`, `socket`, `pathlib`, `ctypes`, `eval`, `exec`, `open`, `__import__`, etc.) and unsafe Node/JS modules (`fs`, `child_process`, `http`, `net`, `eval`, `Function`, `process.env`).
- **Process Isolation:** Executes Python with `-I` (isolated mode), scrubbed environment (`PATH` / minimal vars only, zero app secrets), bounded concurrency (`asyncio.Semaphore(4)`), `2.5s` timeout (`TIME_LIMIT_EXCEEDED`), `16 KB` stdout/stderr limit (`OUTPUT_LIMIT_EXCEEDED`), and immediate temporary directory cleanup.
- **Run vs Submit Separation:**
  - `POST /api/v1/r1/run` runs custom stdin or sample input; creates no attempt or badge record.
  - `POST /api/v1/r1/submit` checks sequential prerequisite (`403` if locked), evaluates public + server-only hidden tests, writes an immutable attempt record to `r1_challenge_attempts`, unlocks the next sequence item when passed, and creates a non-duplicate `r1_skill_badges` record.

---

## 3. Preserved Distinction Across Skill Origins

The platform never treats unverified claims identically to server-graded proof:
- **Resume-Extracted Skills:** Parsed automatically from uploaded resumes (`source_type = 'RESUME'`).
- **Learner-Confirmed Skills:** Reviewed and explicitly confirmed by the learner in R2 (`is_confirmed = true`).
- **R1 Challenge-Verified Skills:** Earned strictly by passing server-side hidden + public test cases (`r1_skill_badges.status = 'EARNED'`).

In **5-Factor Unified Job Matching** (`POST /api/v1/jobs/unified-match`), each matched skill displays its exact origin (`R1_VERIFIED`, `CONFIRMED`, `RESUME_EXTRACTED`):
- `40%` Required skill coverage
- `20%` R1 challenge-verified skill evidence
- `15%` Experience & education alignment
- `15%` Target career role alignment
- `10%` Location & work-mode preference match

*(Note: Calibration of weights against employer hiring outcomes is ongoing; existing R2 60/20/20 matching and the 50-pair offline accuracy benchmark remain preserved on `/api/v1/r2/jobs/match`.)*

---

## 4. Database Additions (`012_shared_platform_r1_integration.sql`)

Added additive PostgreSQL schema with Row-Level Security (`auth.uid() = user_id`):
- `profiles` extensions (`target_role_slug`, `preferred_locations`, `preferred_work_modes`, `experience_level`, `employment_preference`, `profile_visibility`)
- `r1_role_pathways` & `r1_sequential_challenges`
- `r1_challenge_attempts` (immutable per submission)
- `r1_role_progress` (per-user, per-role independent progression)
- `r1_skill_badges` (`unique(user_id, badge_slug)` prevention against duplicates)
- `learning_hub_progress`
- `r1_interview_sessions`
- `r1_learner_applications`
- `platform_audit_logs`
