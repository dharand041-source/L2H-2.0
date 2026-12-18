# AI Integration Audit — Learn2Hire 2.0

## 1. Current State

- **Environment Template (`.env.example`):** Declares `AI_PROVIDER_DEFAULT=gemini`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY`, `OLLAMA_BASE_URL`.
- **FastAPI (`apps/api/app/providers/ai.py`):** Defines `AIProvider` ABC with 4 methods (`analyze_skill_gaps`, `generate_question_variation`, `evaluate_interview_response`, `match_job_eligibility`), but only implements `MockAIAdapter`, which returns hardcoded static scores (`84.0`, `88.5`) and empty arrays.
- **Frontend (`apps/web/src/lib/`):** Zero real LLM API calls. Interview scoring (`interview-intelligence.ts`), roadmap generation (`roadmap-engine.ts`), ATS scoring (`ats-engine.ts`), and practice evaluation (`role-practice-engine.ts`) are 100% deterministic TypeScript rule engines.
- **Missing Module:** **AI Career Coach** does not exist anywhere in `apps/web` or `apps/api`.

## 2. Security & Reliability Risks

1. **No Server-Side AI Gateway:** Calling Gemini/OpenAI directly from browser code would leak API keys; an authenticated Next.js API route (`/api/ai/*`) and FastAPI provider implementation (`GeminiAIAdapter`, `OpenAICompatibleAdapter`) are required.
2. **Mock Adapter Masquerading as AI:** `MockAIAdapter.evaluate_interview_response` returns fixed `84.0` regardless of candidate answer.
3. **Graceful Degradation Requirement:** When `GEMINI_API_KEY` / `OPENAI_API_KEY` / `GROQ_API_KEY` is unconfigured, the system must clearly report `configured: false` / `"AI Provider Not Configured"` rather than fabricating an AI response.

## 3. Target AI Architecture

- Implement real **Gemini REST (`generativelanguage.googleapis.com`)**, **OpenAI**, and **Groq** adapters on the server (both in `apps/api/app/providers/ai.py` and in Next.js server routes under `apps/web/src/lib/ai/` so the Next.js deployment works standalone on Vercel without requiring a separate Python deployment for AI Coach, while keeping `apps/api` equally capable).
- Enforce strict prompt templates, JSON schema validation (`zod` / `pydantic`), PII minimization (never send email/phone/raw auth IDs to external LLMs), and transparent source labeling (`AI_GENERATED` vs `DETERMINISTIC_ENGINE`).
