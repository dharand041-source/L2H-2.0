# Learn-2-Hire 2.0 — 3-Minute Live Judge Demonstration Script

## Recommended Browser Tab Order & Synthetic Demo Assets
- **Tab 1**: `http://localhost:3000/en/app/practice` (R1 Challenges & Verified Badges)
- **Tab 2**: `http://localhost:3000/en/app/resume/job-match` (R2 Resume Upload & 3-Job Match; synthetic resume: [`docs/demo-data/L2H-Demo-Resume.pdf`](docs/demo-data/L2H-Demo-Resume.pdf))
- **Tab 3**: `http://localhost:3000/en/app/opportunities/jobs` & `/en/app/events` (R3 Live Jobs, Events & Application Tracker)
- **Tab 4**: `http://localhost:3000/en/app/admin` (R4 Audit Logs & RBAC)
- **Tab 5**: `http://localhost:3000/te/app/dashboard` (R5 Telugu / Hindi & 360px Mobile View)

*(Use synthetic demo accounts configured in your local Supabase test environment; never display real passwords or keys on screen.)*

## Timed Walkthrough (3:00 Total)

- **00:00 – 00:10 | Introduction**: Show `http://localhost:3000/en` — Learn → Prove → Match → Get Hired.
- **00:10 – 00:50 | R1 Coding Challenges**: Open `/en/app/practice`, select a challenge, submit an incorrect solution (`WRONG_ANSWER`), submit a valid solution (`ACCEPTED`), show test-level pass/fail, execution time, attempt history, generated badge, and recruiter skill filter.
- **00:50 – 01:30 | R2 Resume & Job Matching**: Upload `docs/demo-data/L2H-Demo-Resume.pdf` on `/en/app/resume`, view extracted normalized skills, open `/en/app/resume/job-match` to compare 3 jobs, inspect top 3 missing skills + learning path update, and show `npm run evaluate` (`100.0%` on 50 pairs).
- **01:30 – 01:55 | R3 Live Jobs & Events**: Show `/en/app/opportunities/jobs` (Greenhouse/Lever/Remotive sync & deduplication), `/en/app/events` (7 free live sources), and `/en/app/applications` status persistence.
- **01:55 – 02:20 | R4 Defensive Controls**: Show learner vs recruiter vs admin boundaries, `403` / `429` automated test evidence (`SECURITY.md`), and `/en/app/admin` audit logs.
- **02:20 – 02:40 | R5 Multilingual & Accessibility**: Switch header language selector to **తెలుగు** and **हिन्दी**, demonstrate speech output, show `360px` mobile view (`0` horizontal overflow), and onboarding replay (`/en/onboarding`).
- **02:40 – 02:57 | NFR & Verification**: Show `npm run verify:phase2` (`11/11` gates, `83.97%` coverage, `200` jobs in `~12 ms`, mobile `< 3s` median) and `npm run start:phase2`.
- **02:57 – 03:00 | Closing**: *"Learn. Prove. Get Hired."*
