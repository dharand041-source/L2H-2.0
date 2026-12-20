# Clean-Machine Setup Verification Report

- **Generated**: 2026-12-20
- **Environment Checked**: Windows (`Node.js v24.22.0`, `Python 3.10.11`)

## Verified Checks (`npm run setup`)
- **Node.js `>= 20.0.0`**: ✔ Verified (`v24.22.0`)
- **Python `>= 3.10`**: ✔ Verified (`Python 3.10.11`)
- **Lockfile & Dependencies**: ✔ `package-lock.json` and `apps/api/requirements.txt` present; `node_modules` installed
- **Environment Templates**: ✔ `.env.example` and `.env.test` documented without real secrets; `apps/web/.env.local` preserved non-destructively
- **One-Command Startup**: ✔ `npm run start:dev` (`scripts/dev-setup.mjs`) and `npm run dev:all` verified starting both Next.js (`:3000`) and FastAPI (`:8000`)

## Unverified / Platform Limitations
- **Fresh Git Clone on Empty VM**: Not executed on a separate empty machine in this session (verified in-place via `npm run setup` + isolated test env).
- **Docker Compose (`docker compose up --build`)**: `compose.yaml`, `apps/api/Dockerfile`, and `apps/web/Dockerfile` are included, but `docker` CLI is not installed in this Windows workspace, so container startup remains unverified locally.
