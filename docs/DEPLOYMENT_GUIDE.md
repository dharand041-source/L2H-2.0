# Deployment Guide & Production Checklist — Learn2Hire 2.0

## 1. Frontend Deployment (`apps/web` — Vercel)
- **Root Directory:** `apps/web` (or monorepo root with workspace build `npm run build --workspace=apps/web`).
- **Required Public Env Vars:**
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
  - `NEXT_PUBLIC_APP_URL` (e.g. `https://l2-h-2-0.vercel.app`)
  - `NEXT_PUBLIC_API_URL` (your deployed FastAPI `/api/v1` base URL)
- **Required Server-Only Env Vars (for AI Career Coach):**
  - `AI_PROVIDER_DEFAULT=gemini`
  - `GEMINI_API_KEY` (or `OPENAI_API_KEY` / `GROQ_API_KEY`) — **never prefix with `NEXT_PUBLIC_`**
  - Optional isolated sandbox: `CODE_EXECUTION_SANDBOX_URL` + `CODE_EXECUTION_SANDBOX_TOKEN`

## 2. Backend Deployment (`apps/api` — Render / Railway / Docker)
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT` (from `apps/api`)
- **Health Check:** `GET /health`
- **Server Env Vars:**
  - `GEMINI_API_KEY`, `AI_PROVIDER_DEFAULT=gemini`
  - `ADZUNA_APP_ID`, `ADZUNA_APP_KEY`, `ADZUNA_COUNTRY=in` (for live Indian job search)
  - `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_SERVICE_ROLE_KEY`

## 3. Supabase Configuration Checklist
1. Execute SQL migrations `001` through `008` in order (`packages/database/migrations/001..008`) + `seeds/001_initial_seed.sql`.
2. In **Authentication -> URL Configuration**, set **Site URL** and add `<origin>/auth/callback` and `<origin>/auth/reset-password` to **Redirect URLs**.
3. Enable Google OAuth provider with Google Cloud callback `https://<project-ref>.supabase.co/auth/v1/callback`.
4. To grant admin dashboard access (`/app/admin`), explicitly update `public.profiles SET role = 'admin'` for authorized user UUIDs in Supabase SQL Editor.
