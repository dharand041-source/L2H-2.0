# Learn-2-Hire 2.0 — Testing & Verification Guide

## Quick Command Reference

| Check | Command | Scope |
|---|---|---|
| Full Verification Gate | `npm run verify` | Runs typecheck, lint, i18n, DDL, unit, API coverage, accuracy, benchmark, E2E, build |
| Full CI Pipeline | `npm run test:all` | Runs all 14 sequential stages (`scripts/run-all-tests.mjs`) |
| Frontend Unit & Component Tests | `npm run test:unit` | Vitest + React Testing Library (`apps/web/tests/`) |
| Backend Tests + Coverage | `npm run test:coverage` | `pytest --cov=app --cov-fail-under=60` (`apps/api/tests/`) |
| Matching Accuracy Evaluation | `npm run evaluate` | 50 human-labelled pairs (`apps/api/eval/evaluate_r2.py`) |
| 200-Job Performance Benchmark | `npm run benchmark` | 200 jobs × 5 iterations (`scripts/performance_test.py`) |
| Playwright End-to-End Tests | `npm run test:e2e` | Isolated mock Supabase + FastAPI + Next.js (`apps/web/tests/e2e/`) |
| Mobile Performance Benchmark | `node scripts/mobile_performance_test.mjs` | 390×844, 4× CPU, 1.6 Mbps / 150 ms RTT against port 3010 |
| Accessibility & 360px Audit | `node scripts/accessibility_audit.mjs` | `@axe-core/playwright` WCAG 2.1 AA + 360px overflow check |

## Isolated Test Environment

- Playwright E2E uses [`playwright.config.ts`](playwright.config.ts) and [`scripts/test-mock-supabase.mjs`](scripts/test-mock-supabase.mjs) on `http://127.0.0.1:54321`, FastAPI on `127.0.0.1:8000`, and Next.js on `localhost:3005`.
- No production Supabase credentials or live user records are modified by automated tests.

## GitHub Actions CI

- Configured in [`.github/workflows/ci-tests.yml`](.github/workflows/ci-tests.yml), running `npm run test:all` on pushes and pull requests and uploading Playwright HTML reports and failure screenshots.
