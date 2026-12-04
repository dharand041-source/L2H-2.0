# Testing Guide — How to Verify Learn2Hire 2.0

Use the commands below from the repository root (`L2H-2.0/`) after making changes to verify code quality, routes, schemas, and backend logic.

## 1. TypeScript, Linting & Production Build

```bash
npm run typecheck
npm run lint
npm run build
```

> **Note:** Stop any running `next dev` process before executing `npm run build` so the `.next` build folder is not locked or overwritten concurrently.

## 2. Domain & Route Verification Scripts

```bash
npx tsx scripts/test-platform-enhancements.ts
npm run test
npm run test:phase0
npm run test:universal
npm run test:practice
npm run test:roadmap
npm run test:master
```

What these check:
- `test-platform-enhancements.ts` — Verifies every route declared in `ROUTES` has a working page implementation and checks core stores/config.
- `test` — Validates SQL schema tables and structural integrity across `packages/database/migrations`.
- `test:phase0`, `test:universal`, `test:practice`, `test:roadmap`, `test:master` — Verify question banks, practice modules, roadmaps, and end-to-end state flows.

## 3. Python FastAPI Backend Tests

```bash
python -m pytest -c apps/api/pyproject.toml apps/api/tests/ -q
```

## 4. Running Locally Together

```bash
npm run dev:all
```

This launches the Next.js frontend on `http://localhost:3000` and the FastAPI service on `http://127.0.0.1:8000` (`http://127.0.0.1:8000/docs` for Swagger UI).
