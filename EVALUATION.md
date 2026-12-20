# Learn-2-Hire 2.0 — Phase 2 Evaluation Guide

## Overview

Learn-2-Hire 2.0 (`L2H 2.0`) is an AI-assisted career-readiness platform connecting verified skill evidence, deterministic job matching, personalized learning paths, live jobs & events, and role-based access control.

## Evaluation Summary (42 Marks)

| ID | Requirement | Marks | Status | Evidence |
|----|-------------|-------|--------|----------|
| **R1** | Verified skill portfolio & isolated sandbox | 10 | Implemented & Verified | [docs/evidence/R1/README.md](docs/evidence/R1/README.md) |
| **R2** | Job matching & 50-pair accuracy evaluation | 9 | Implemented & Verified (`100.0%`) | [docs/evidence/R2/README.md](docs/evidence/R2/README.md) |
| **R3** | Live job & event integration | 7 | Implemented & Verified | [docs/evidence/R3/README.md](docs/evidence/R3/README.md) |
| **R4** | Security, RBAC & audit logging | 7 | Implemented & Verified | [docs/evidence/R4/README.md](docs/evidence/R4/README.md) |
| **R5** | English, Telugu & Hindi accessibility | 5 | Implemented & Verified (`2,951` keys) | [docs/evidence/R5/README.md](docs/evidence/R5/README.md) |
| **NFR** | Performance, tests, coverage & setup | 4 | Implemented & Verified (`83.97%` cov) | [docs/evidence/NFR/README.md](docs/evidence/NFR/README.md) |

## Quick Start

```bash
npm run setup      # Non-destructive check (Node >= 20, Python >= 3.10, deps, env files)
npm run start:dev  # Launch Next.js frontend (port 3000) + FastAPI backend (port 8000)
# Or via Docker Compose (requires Docker Engine):
docker compose up --build
```

- **Local Frontend URL**: `http://localhost:3000/en`
- **Local Backend Health**: `http://127.0.0.1:8000/health`

## Automated Verification Commands

| Purpose | Command |
|---------|---------|
| Full Phase-2 Verification Gate | `npm run verify` |
| Full 14-Stage CI Pipeline | `npm run test:all` |
| Frontend Unit & Component Tests | `npm run test:unit` |
| Backend Tests + Coverage (`>= 60%`) | `npm run test:coverage` |
| Playwright E2E Workflow | `npm run test:e2e` |
| 200-Job Matching Benchmark (`< 2s`) | `npm run benchmark` |
| 50-Pair Accuracy Evaluation (`>= 80%`) | `npm run evaluate` |

## Key Documentation

- Architecture & Mermaid Diagram: [ARCHITECTURE.md](ARCHITECTURE.md)
- Requirements Traceability: [REQUIREMENTS.md](REQUIREMENTS.md)
- Security & Permission Matrix: [SECURITY.md](SECURITY.md)
- Testing Guide: [TESTING.md](TESTING.md)
- Live 3-Minute Demo Script: [DEMO.md](DEMO.md)
- Final Readiness Report: [FINAL_EVALUATION_REPORT.md](FINAL_EVALUATION_REPORT.md)
