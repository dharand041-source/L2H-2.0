# NFR Evidence — Performance, Coverage, E2E & One-Command Setup (4 Marks)

- **200-Job Matching Benchmark**: `scripts/performance_test.py` (`0.0117s` avg, `0.0127s` worst across 5 iterations — `< 2.00s` target **PASS**)
- **Mobile Page Performance**: `scripts/mobile_performance_test.mjs` (`390×844`, 4× CPU, 1.6 Mbps / 150 ms RTT — 7/8 routes `< 3.0s`; `/en` cold hit `3044 ms` with `FCP/LCP = 2236 ms`)
- **Backend Test Coverage**: `reports/coverage-summary.json` (`83.97%` across `4,461` statements — `>= 60%` target **PASS**)
- **End-to-End Tests**: `apps/web/tests/e2e/{public-and-auth,app-flows-and-events}.spec.ts` (`5/5` **PASS**)
- **One-Command Setup**: `npm run setup` + `npm run start:dev` (`scripts/dev-setup.mjs`), plus `compose.yaml` + `Dockerfile`s (Docker not installed locally)
