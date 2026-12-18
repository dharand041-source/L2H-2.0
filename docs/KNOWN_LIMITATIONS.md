# Known Limitations & Environment Dependencies

1. **External Credentials Required for Full Live Services:**
   - **Supabase Auth & DB:** Requires `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `apps/web/.env.local` (plus migrations `001..008` applied). Without them, OAuth and protected `/app/*` portal access cleanly block with setup guidance, while public pages and test suites work normally.
   - **AI Career Coach & FastAPI LLM Evaluation:** Requires server-side `GEMINI_API_KEY`, `OPENAI_API_KEY`, or `GROQ_API_KEY`. When unset, the platform explicitly displays an unconfigured notice rather than fabricating AI output.
   - **Adzuna Live India Job Feed:** Requires `ADZUNA_APP_ID` and `ADZUNA_APP_KEY` on FastAPI (`apps/api`); Remotive remote listings work without an API key when network access is available.
2. **Sandboxed Code Execution Languages:**
   - JavaScript executes locally inside an isolated browser Web Worker with hard termination timeout.
   - Python/server-compiled languages require configuring an isolated remote runner (`CODE_EXECUTION_SANDBOX_URL`, e.g., Judge0/Piston) on the server.
   - SQL practice runs against a read-only in-memory dataset supporting `SELECT`, `JOIN`, `WHERE`, `GROUP BY`, aggregates, `ORDER BY`, and `LIMIT`.
3. **Resume File Formats:**
   - Browser upload reads plain-text/UTF-8 text cleanly; binary `.pdf` / `.docx` extraction requires server-side parsing or pasting text content in the Resume Hub.
4. **Offline / Local Persistence Fallback:**
   - Secondary stores (`PracticeHistoryStore`, `LearningBookmarksStore`, `SavedOpportunitiesStore`, `ProjectSubmissionsStore`, `InterviewHistoryStore`, `NotificationStore`, `SettingsStore`) use `localStorage` when unauthenticated or offline alongside Supabase sync on core tables.
