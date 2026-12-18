# Changelog — Learn2Hire 2.0

## Unreleased / Recent Improvements

### Authentication & Security
- Fixed Google OAuth callback session cookie forwarding (`apps/web/src/app/auth/callback/route.ts`) and clean query-free callback URL handling (`GoogleOAuthButton`, `middleware.ts`).
- Replaced server-side `vm.Script` code evaluation with static inspection (`sandbox-service.ts`), isolated browser Web Worker JavaScript execution (`browser-sandbox.ts`), and an in-memory read-only SQL evaluator (`sql-evaluator.ts`).
- Hardened Supabase Row-Level Security and added new module tables in `packages/database/migrations/008_security_rls_and_new_modules.sql`.

### Platform Features & Pages
- Added missing portal and auth routes including `/auth/reset-password`, `/app/career/{atlas,recommended,saved,compare}`, `/app/assessments/{technical,aptitude,logical,role,advanced,company,history}`, `/app/projects/[id]/evaluation`, `/app/skill-proof/public`, `/app/interview/[id]/results`, `/app/analytics/[section]`, `/app/coach`, `/app/leaderboard`, and `/app/admin`.
- Added AI Career Coach API (`/api/coach/chat`) and Contact API (`/api/contact`) with Zod validation and honest provider configuration checks.
- Upgraded FastAPI domain routers (`careers`, `skills`, `assessments`, `opportunities`, `coach`) and job provider adapters (`AdzunaJobAdapter`, `RemotiveJobAdapter`).

### User Experience & Documentation
- Connected topbar notification badge to real `NotificationStore.getUnreadCount()` counts and removed temporary demonstration overlays.
- Humanized user-facing portal copy, added real Sign Out and Local Cache clearing controls in Settings, and persisted Profile bio updates to Supabase + local storage with clear error feedback.
- Added developer/user guides in `docs/`, `README.md`, `CONTRIBUTING.md`, and educational comments across core modules.
