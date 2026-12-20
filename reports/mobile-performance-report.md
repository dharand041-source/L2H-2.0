# L2H 2.0 Mobile Performance Report

- **Generated**: 2026-12-20T05:51:02.388Z
- **Profile**: Mid-range mobile (390x844, 4x CPU throttling, 1.6 Mbps down / 750 Kbps up / 150 ms RTT)
- **Runs per route**: 3 | **Target**: `< 3000 ms`

| Route | Median Nav (ms) | Slowest Nav (ms) | FCP (ms) | LCP (ms) | TBT (ms) | < 3000 ms (Median) |
|---|---:|---:|---:|---:|---:|---|
| `/en` | 2803 | 2820 | 1020 | 1020 | 0 | PASS |
| `/en/auth/login` | 2144 | 2161 | 976 | 976 | 0 | PASS |
| `/en/careers` | 2446 | 2454 | 924 | 924 | 0 | PASS |
| `/en/app/dashboard` | 2274 | 2440 | - | 0 | 0 | PASS |
| `/en/app/profile` | 2315 | 2333 | 1056 | 1056 | 0 | PASS |
| `/en/app/resume` | 405 | 2327 | 1044 | 1044 | 0 | PASS |
| `/en/app/resume/job-match` | 394 | 2349 | - | 0 | 0 | PASS |
| `/en/app/events` | 2336 | 2362 | - | 0 | 0 | PASS |

## Lighthouse Mobile Audit (`/en`)
- **Accessibility Score**: `93 / 100` (`reports/lighthouse-accessibility.html`)
- **Performance Score**: `55 / 100` (`FCP: 2.1 s`, `LCP: 5.1 s`, `CLS: 0`, `TBT: 1,150 ms`)