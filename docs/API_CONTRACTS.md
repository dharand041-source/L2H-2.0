# API Contracts — Learn2Hire 2.0

## 1. Next.js Server Routes (`apps/web/src/app/api/`)

### `POST /api/coach/chat`
- **Request:** `{ message: string, history?: Array<{ role: 'user' | 'assistant', content: string }>, context?: { targetCareerSlug?: string, readinessScore?: number, stage?: string, weakSkills?: string[] } }`
- **Response (`200`):** `{ reply: string, provider: string, aiPowered: boolean, configured: boolean, suggestedPrompts: string[], disclaimer: string }`
- **When AI keys are unset:** Returns `200` with `configured: false, aiPowered: false` and an explicit notice explaining which server env var (`GEMINI_API_KEY` / `OPENAI_API_KEY` / `GROQ_API_KEY`) is missing — never fabricates an AI reply.

### `POST /api/practice/execute`
- **Request:** `{ code: string, language: 'javascript' | 'typescript' | 'python' | 'sql', challengeId?: string, testCases?: [...] }`
- **Security Contract:** Never executes untrusted student code with Node `vm`, `eval`, or `subprocess` on the Next.js server. Either proxies to an explicitly configured isolated external runner (`CODE_EXECUTION_SANDBOX_URL`) or returns `{ status: 'CLIENT_SANDBOX_REQUIRED', ... }` so the browser executes JS/TS inside a strict isolated Web Worker (`worker-sandbox.ts`).

### `GET /api/curriculum/personalized?career=<slug>`
- **Response (`200`):** Personalized DAG roadmap (`phases`, `weekly_plan`, `dependency_graph`, `readiness`, `progress_percent`, `next_best_action`).

### `POST /api/contact`
- **Request:** `{ name: string, email: string, subject: string, message: string }`
- **Response (`200`):** `{ ok: true, id: string, persistedTo: 'supabase' | 'local_log' }`

## 2. FastAPI Endpoints (`apps/api/app/`)

- `GET /health` -> Service status & configured provider flags (never exposes secret values).
- `GET /api/v1/careers?track=&category_id=&q=&limit=` -> Filters real career taxonomy catalog (+ optional Supabase query).
- `GET /api/v1/skills/analysis/{user_id}` -> Computes weighted gap report or queries Supabase when configured.
- `POST /api/v1/skills/analysis` -> Accepts user skills & target role to compute deterministic + optional AI gap recommendations.
- `GET /api/v1/assessments/questions/next` -> Selects calibrated non-repeating questions.
- `POST /api/v1/assessments/submit` -> Evaluates answers against answer keys (never hardcodes `100.0`).
- `POST /api/v1/coach/chat` -> Calls configured `AIProvider` (`GeminiAIAdapter` / `OpenAICompatibleAdapter` / unconfigured status).
- `GET /api/v1/opportunities?employment_type=&is_remote=&q=&live=false` -> Returns normalized listings + live Remotive/Adzuna results when requested/configured.
