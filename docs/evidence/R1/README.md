# R1 Evidence — Skill-Evidence Portfolio & Isolated Sandbox (10 Marks)

- **Source Code**: `apps/api/app/domains/r1.py`, `apps/api/app/services/r1_challenge_bank.py`, `apps/api/app/services/r1_sandbox.py`, `apps/web/src/components/practice/r1-sequential-workspace.tsx`
- **Routes & Endpoints**: `/[locale]/app/practice`, `/[locale]/app/skill-proof`, `GET /api/v1/r1/roles/{slug}/challenges`, `POST /api/v1/r1/run`, `POST /api/v1/r1/submit`, `GET /api/v1/r1/portfolio`
- **Database Tables**: `r1_attempts`, `r1_skill_badges` (SQLite `platform_store.py` + Supabase migration `012_shared_platform_r1_integration.sql`)
- **Automated Tests**: `apps/api/tests/test_r1_and_platform_integration.py`
- **Verified Behavior**: 3 pathways × 10 sequential challenges (30 total), `403` on locked challenge submission, hidden tests stripped from list/detail responses, Python `-I` + AST firewall + 2.5s timeout, automatic badge award only on full pass.
