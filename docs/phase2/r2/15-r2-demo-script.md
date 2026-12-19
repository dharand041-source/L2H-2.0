# R2 Hackathon Evaluation Demo Script

## Step-by-Step Live Walkthrough (~4 Minutes)

### 1. Start the Platform
```bash
npm run dev:all
```
Open `http://localhost:3000/app/resume`.

### 2. Upload Synthetic Resume & Review Normalized Skills (R2 Modules A–D)
1. Upload a synthetic PDF or DOCX resume (or paste resume text containing `"Python Programming, ML, SQL, FastAPI"`).
2. Point out the **R2 Skill Intelligence & Review** panel:
   - Alias normalization (`ML -> Machine Learning`, `Python Programming -> Python`).
   - Line-level supporting snippet & extraction confidence.
   - Add `"Docker"` manually, toggle confirmation, and click **Save Confirmed Skills** (`PUT /api/r2/learner/skills`).

### 3. Compare 1 Resume Against 3 Jobs (R2 Modules E–I)
1. Click **Compare 1 Resume vs 3 Jobs →** (`/app/resume/job-match`).
2. Select target role (e.g., `AI / ML Engineer`) or keep **All Roles** active.
3. Show the 3-column side-by-side comparison (`Job 1`, `Job 2`, `Job 3`), each displaying:
   - Match Score (`0–100`) and honest `Required (60) / Preferred (20) / Related (20)` breakdown.
   - Matched skills vs Missing Required / Preferred skills.
4. Click **Open Full Skill-Gap Analysis** on Job 1 to display the Top 3 Missing Skills with the 5-part explanation and verified official tutorial URL.

### 4. Update Learning Path & Recalculate Match Score (R2 Module J)
1. Click **Add Gaps** on Job 1, then open **Learning Path →** (`/app/learning/roadmap`).
2. Show the prioritized missing-skill steps in **Missing-Skill Learning Queue**.
3. Click **Mark Completed with Evidence** on one missing skill (e.g. `Kubernetes` or `Docker`) to promote it to the confirmed learner skill profile.
4. Click **Recalculate Job Match →** and re-run **Recalculate Match** to show the score increasing deterministically.

### 5. Live Jobs, Internships & Verified Evaluation Report (R2 Modules F & K)
1. Open `/app/opportunities/internships` and demonstrate **Region (India / International)**, **Compensation (Paid / Unpaid / Not Disclosed)**, **Duration**, and **Work Mode** filters plus source attribution (`ADZUNA`, `REMOTIVE`, `EMPLOYER_PORTAL`).
2. Open `/app/validation` and scroll to the **R2 Phase-2 Evaluation & Benchmark** panel showing:
   - **50 synthetic pairs** (`resume_job_pairs_50.csv`) with independent labels.
   - **100.0% human agreement** (`>= 80%` acceptance target met), Precision/Recall/F1, and 2x2 confusion matrix.
   - **200-job latency benchmark** well below `2000 ms`.
