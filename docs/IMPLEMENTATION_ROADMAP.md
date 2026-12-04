# Prioritized Implementation Roadmap — Learn2Hire 2.0

## Stage 3 — Foundation, Security & Backend Activation (P0)
1. **Fix Code Execution Security (`sandbox-service.ts` + `/api/practice/execute`):** Remove unsafe server-side Node `vm.Script` execution. Support optional configured remote sandbox (`CODE_EXECUTION_SANDBOX_URL`) and move in-browser JS/TS execution into a strict client Web Worker (`worker-sandbox.ts`) with hard `Worker.terminate()` timeout and zero DOM/cookie/network access, plus a real in-browser SQL engine (`sql-evaluator.ts`) for SQL practice.
2. **Fix `/api/curriculum/personalized/route.ts`:** Replace `'https://fake-project.supabase.co'` fallback with `isValidSupabaseConfig()` guard.
3. **Database Migration `008_security_rls_and_new_modules.sql`:**
   - Add `INSERT` RLS policy on `profiles` and `role` column (`student` / `admin`).
   - Enable RLS on `project_evaluations`, `improvement_plans`, `audit_logs`, and protect `questions` (`correct_answer` restricted or served via RPC/API).
   - Safely `ALTER TABLE` for `resume_versions` and `resume_analyses` columns skipped by `006` `IF NOT EXISTS`.
   - Create tables: `saved_careers`, `learning_bookmarks`, `ai_coach_conversations`, `ai_coach_messages`, `contact_messages`.
4. **Activate FastAPI Backend (`apps/api`) & Next.js AI Gateway:**
   - Implement real `GeminiAIAdapter` & `OpenAICompatibleAdapter` in `apps/api/app/providers/ai.py` and server-side AI service in `apps/web/src/lib/ai/provider.ts`.
   - Implement real `RemotiveJobAdapter` & `AdzunaJobAdapter` HTTP fetches in `apps/api/app/providers/job.py`.
   - Connect `apps/api/app/domains/*` (`careers`, `skills`, `assessments`, `opportunities`, plus new `coach` router) to real catalog/AI/provider logic rather than static hardcoded strings.

## Stage 4 — Core Student Journey & Missing/Broken Routes (P1)
1. **Resolve all 11 Hard 404s & 11 Dynamic Route Collisions:**
   - Add `/auth/reset-password`
   - Add `/app/career/{atlas,recommended,saved,compare}`
   - Add `/app/assessments/{technical,aptitude,logical,role,advanced,company,history}`
   - Add `/app/projects/[id]/evaluation`
   - Add `/app/skill-proof/public`
   - Add `/app/interview/[id]/results`
   - Add `/app/analytics/[section]` (or dedicated pages for `skills`, `assessments`, `learning`, `practice`, `projects`, `interviews`, `applications`)
2. **Replace Stubs with Real Store/State Logic:**
   - `onboarding` persistence (save education, experience, initial skills, work modes to `state-store` + Supabase)
   - `career/goals` persistence (`targetTimeline`, `targetSeniority`)
   - `learning/{bookmarks,progress,weak-topics,lessons}` backed by real stores + `state.skills`
   - `practice/sql` real SQL query engine & `practice/history` real attempt log
   - `projects/[id]/submit` honest `PENDING_REVIEW` status + structural checklist rubric (no auto-`94` verification!)
   - `skill-proof/*` real evidence derived from completed assessments/practice/projects (never labeling `L0` as verified!)
   - `interview/{history,[id]}` real stored sessions + Supabase sync
   - `resume/{builder,job-match,history}` real `ResumeStore` + `OPPORTUNITIES_CATALOG` + `calculateExplainableMatch`
   - `opportunities/{recommended,saved,eligibility/[id]}` real `calculateExplainableMatch`, saved store, and real `evaluateEligibility`
   - `contact` real persistence API (`/api/contact`)

## Stage 5 — Missing Platform Modules (P1)
1. **Module 10 — AI Career Coach (`/app/coach` + `/api/coach/chat`):** Context-aware chat backed by Gemini/OpenAI/Groq with PII minimization, persistent conversation history, prompt chips, and honest unconfigured state.
2. **Module 14 — Fair Student Leaderboard (`/app/leaderboard`):** Transparent points formula (assessments + verified practice + roadmap milestones + project submissions), anti-duplicate rules, privacy opt-in respecting `is_public_profile` / settings.
3. **Module 16 — Admin Dashboard (`/app/admin`):** Role-gated (`profiles.role === 'admin'` or explicit admin session), system health, question/career/opportunity/project review queues, AI provider status, audit log viewer.

## Stage 6 — React Bits & 21st.dev UI Transformation (P2)
- Implement adapted `SplitText`, `BlurText`, `CountUp`, `SpotlightCard`, `TiltedCard`, `AnimatedList`, `ScrollReveal`, `AIChatShell`, `EditorialTabs`, `DataTable` strictly mapped to Learn2Hire tokens (`#E43D12`, `#D6536D`, `#FFA2B6`, `#EFB11D`, `#EBE9E1`, `#171714`, `#F7F5EF`).
- Apply cleanly across Landing, Dashboard, Career Atlas, Roadmap, Practice, Projects, Coach, Leaderboard, Analytics, and Admin.

## Stage 7 & 8 — Testing, Build, Deployment & Hackathon Prep (P0)
- Run `npm run typecheck`, `npm run lint`, `npm run build`, `npm run test*`, Python `pytest`/`unittest`, and add new tests for AI/sandbox/routes/coach/leaderboard/SQL evaluator.
- Complete `TESTING_REPORT.md`, `DEPLOYMENT_GUIDE.md`, `UI_CHANGELOG.md`, `HACKATHON_DEMO_SCRIPT.md`, `INNOVATION_AND_DIFFERENTIATION.md`, `LEVEL_2_PRESENTATION.md`, `KNOWN_LIMITATIONS.md`.
