# Feature Inventory — Learn2Hire 2.0

| Module | Route(s) | Current Status | Key Gaps / Findings |
|---|---|---|---|
| **1. Landing Page** | `/` | **Working** | Good editorial showcase; can elevate with React Bits (`SplitText`, `SpotlightCard`) while keeping exact tokens. |
| **2. Authentication** | `/auth/login`, `/auth/signup`, `/auth/forgot-password`, `/auth/callback`, `/auth/reset-password` | **Partially Working** | OAuth guard & `GoogleOAuthButton` fixed; `/auth/reset-password` is a **404**. |
| **3. Dashboard** | `/app/dashboard` | **Working** | Driven by `useCandidateState` + `getNextBestAction`; can integrate `CountUp` and Coach/Leaderboard quick cards. |
| **4. Career Atlas** | `/careers`, `/careers/[slug]`, `/app/career/discover`, `/app/career/goals`, `/app/career/[slug]`, `/app/career/{atlas,recommended,saved,compare}` | **Partially Working** | `/app/career/{atlas,recommended,saved,compare}` collide with `[slug]` -> 404 card; `goals` timeline/seniority not persisted; saved careers missing. |
| **5. Baseline Assessment** | `/app/assessments`, `/app/assessments/baseline`, `/app/assessments/[id]`, `/app/assessments/[id]/results`, `/app/assessments/{technical,aptitude,logical,role,advanced,company,history}` | **Working (Core) / Collisions (Sub-routes)** | `baseline` & `[id]` engines work; `/assessments/history` & category routes collide with `[id]`; `results` free resources hardcoded. |
| **6. Skill Gap Intelligence** | `/app/skill-analysis`, `/app/improve/*` | **Working (Client) / Stub (Backend)** | Client engine computes L0–L5 deltas & reassessment; backend `/api/v1/skills/analysis/{id}` is static mock; AI explanation missing. |
| **7. Learning Roadmap** | `/app/learning`, `/app/learning/roadmap`, `/app/learning/{resources,courses,bookmarks,lessons,practice,progress,weak-topics}` | **Partially Working** | `roadmap` works with DAG & Supabase; `bookmarks`, `progress`, `weak-topics`, `lessons` are hardcoded stubs. |
| **8. Practice Arena** | `/app/practice`, `/app/practice/{coding,role,sql,debugging,dsa,aptitude,logical,verbal,company,history}` | **Partially Working + Security Issue** | `coding` uses unsafe Node `vm` on server; `sql` and `history` are hardcoded mocks; Python/SQL execution missing. |
| **9. Projects & Proof** | `/app/projects/*`, `/app/skill-proof/*`, `/app/projects/[id]/evaluation` | **Partially Working** | `submit` auto-sets score `94` via `setTimeout` & marks `EVALUATED` automatically; `/evaluation` & `/skill-proof/public` are **404**; `skill-proof/*` subpages hardcoded. |
| **10. AI Career Coach** | `/app/coach` | **Missing** | Not implemented anywhere in frontend or backend. |
| **11. Interview Prep** | `/app/interview/*`, `/app/interview/[id]/results` | **Partially Working** | `mock` uses real speech/evaluator + Supabase write; `history` & `[id]` are hardcoded mocks; `[id]/results` is **404**. |
| **12. Resume Analyzer** | `/app/resume/*` | **Partially Working** | `page`, `versions`, `analyzer` work in `localStorage` only; `builder`, `job-match`, `history` have hardcoded scores/data. |
| **13. Job Discovery & Tracker** | `/app/opportunities/*`, `/app/applications/*` | **Partially Working** | Core catalog, eligibility, apply gate & Kanban lifecycle work; `recommended`, `saved`, `eligibility/[id]` are stubs; backend job adapters return `[]`. |
| **14. Leaderboard** | `/app/leaderboard` | **Missing** | Not implemented anywhere. |
| **15. Student Analytics** | `/app/analytics`, `/app/analytics/{skills,assessments,learning,practice,projects,interviews,applications}` | **Partially Working** | `/app/analytics` works; all 7 sub-routes in `ROUTES` are **404s**. |
| **16. Admin Dashboard** | `/app/admin` | **Missing** | Not implemented; no role-based admin guard or audit UI. |
| **Public Pages** | `/how-it-works`, `/resources`, `/about`, `/ethics`, `/validation`, `/contact` | **Working / Stub (`contact`)** | `contact` form submit does not persist or send to an API. |
