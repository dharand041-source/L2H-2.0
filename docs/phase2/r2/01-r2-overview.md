# R2 Overview — Skill Intelligence, Career Matching & Personalized Learning System

## 1. Objective

R2 upgrades the existing Learn-2-Hire 2.0 platform so learners gain a connected, explainable, and benchmarked workflow from resume upload to personalized skill acquisition:

1. Identify confirmed current skills from uploaded PDF/DOCX/TXT resumes or manual review.
2. Explore 10 target career roles and their weighted skill requirements without blocking cross-role job discovery.
3. Consume standardized R3 job and internship records and extract structured Required, Preferred, and Related skills.
4. Score compatibility transparently on a **0–100 scale** (`60% Required + 20% Preferred + 20% Related`).
5. Explain the **Top 3 Missing Skills** with concrete learning recommendations and update the personalized learning roadmap.
6. Recalculate job compatibility when completion evidence promotes a learner skill.
7. Benchmark matching quality against 50 independent labeled synthetic resume-job pairs (`>= 80%` target).

## 2. Connected Workflow

```text
RESUME UPLOAD (PDF / DOCX / TXT)
  -> RESUME TEXT EXTRACTION & VALIDATION
  -> CANONICAL SKILL EXTRACTION & NORMALISATION (58-skill vocabulary)
  -> LEARNER SKILL PROFILE CONFIRMATION
  -> CAREER ROLE INTELLIGENCE & R3 JOB/INTERNSHIP DISCOVERY
  -> JOB REQUIREMENT EXTRACTION (Required / Preferred / Related)
  -> 60/20/20 MATCHING ENGINE + TOP 3 SKILL-GAP ANALYSIS
  -> PERSONALIZED LEARNING PATH UPDATE
  -> EVIDENCE COMPLETION -> RECALCULATED JOB MATCHES
```

## 3. Architecture Boundaries & Preservation Rules

- **R1 Preserved:** Baseline assessment, universal bank, coding practice, and existing validation tabs remain untouched.
- **R3 Boundary Respected:** R2 consumes standardized R3 records (`app/r2/job_integration.py`, `OPPORTUNITIES_CATALOG`, `VERIFIED_OPPORTUNITIES`) without creating a duplicate job-ingestion database or scheduler.
- **R4 Security Preserved:** Authenticated ownership via `user_id` scoping, additive RLS migration (`011_r2_skill_intelligence_matching.sql`), 5 MB upload limit, and zero execution of uploaded files.
- **Honesty & Verification:** Scanned/empty/corrupt resumes return explicit `NEEDS_OCR`, `EMPTY`, or `CORRUPTED` states; incomplete job descriptions return `INSUFFICIENT_DATA` rather than fabricated scores; match scores measure skill coverage only and do not represent hiring probability.
