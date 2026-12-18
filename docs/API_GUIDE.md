# API Guide — Next.js Route Handlers & FastAPI Endpoints

Learn2Hire 2.0 splits server endpoints between Next.js (`apps/web/src/app/api/*`) and the Python FastAPI service (`apps/api/app/*`).

## Next.js App API (`http://localhost:3000/api/*`)

| Method & Path | Purpose | Key Behavior |
| :--- | :--- | :--- |
| `GET /api/coach/chat` | Check AI provider availability | Reports `configured`, `activeProvider`, `availableProviders` without leaking keys |
| `POST /api/coach/chat` | AI Career Coach chat completion | Validates body with Zod (`message`, `history`, `context`), calls configured provider (`GEMINI`/`OPENAI`/`GROQ`), returns honest status if unconfigured |
| `POST /api/contact` | Submit support/contact inquiry | Validates name/email/subject/message with Zod and stores submission safely |
| `POST /api/curriculum/personalized` | Personalized learning steps | Returns targeted study recommendations grounded in selected skills without fake video URLs |
| `POST /api/practice/execute` | Safe coding execution check | Runs static security inspection; forwards to remote sandbox if set or returns `CLIENT_SANDBOX_REQUIRED` for browser Web Worker execution |

## FastAPI Backend (`http://localhost:8000`)

Interactive Swagger docs are available locally at `http://localhost:8000/docs` when running the backend (`openapi.json` is served at `/api/v1/openapi.json`).

| Method & Path | Router | Purpose |
| :--- | :--- | :--- |
| `GET /health` | `main.py` | Service status, environment, and version |
| `GET /api/v1/careers` | `domains/careers.py` | List structured career roles and required skill matrices |
| `GET /api/v1/skills/analysis/{user_id}` | `domains/skills.py` | Retrieve skill gap summary for a candidate |
| `POST /api/v1/skills/analysis` | `domains/skills.py` | Deterministic skill-gap calculation (`L0`–`L5`) across target role competencies |
| `GET /api/v1/assessments/questions/next` | `domains/assessments.py` | Serve non-repeating next question for adaptive checks |
| `POST /api/v1/assessments/submit` | `domains/assessments.py` | Score submitted answers and return structured competency breakdown |
| `POST /api/v1/assessments/execute-code` | `domains/assessments.py` | Static security guard and code-execution validation endpoint |
| `GET /api/v1/opportunities` | `domains/opportunities.py` | Fetch job listings via configured `AdzunaJobAdapter` or `RemotiveJobAdapter` |
| `GET /api/v1/opportunities/eligibility/{opportunity_id}/{user_id}` | `domains/opportunities.py` | Evaluate deterministic eligibility factors for a role |
| `GET /api/v1/coach/status` | `domains/coach.py` | Report backend AI provider availability |
| `POST /api/v1/coach/chat` | `domains/coach.py` | Backend advisory chat endpoint backed by `AIProvider` |

## Important Configuration Notes

- **CORS:** `apps/api/app/main.py` configures allowed frontend origins via `BACKEND_CORS_ORIGINS` (plus Vercel preview regex).
- **Error Handling:** Endpoints validate inputs cleanly (`400` / `422` on malformed input) and avoid leaking stack traces or secrets in JSON responses.
