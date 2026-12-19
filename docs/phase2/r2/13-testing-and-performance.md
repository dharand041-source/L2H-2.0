# R2 Testing Strategy and Performance Benchmarks

## 1. Automated Test Coverage (`apps/api/tests/test_r2_comprehensive.py`)

21 pytest test cases cover every R2 boundary:
- **Resume Processing:** Real PyMuPDF PDF extraction, real `python-docx` DOCX extraction, empty byte payload, corrupt PDF payload, unsupported `.exe` extension, `> 5 MB` upload rejection, scanned image-only PDF (`NEEDS_OCR`) detection, duplicate SHA-256 upload detection, education/experience/project parsing.
- **Skill Normalisation & Extraction:** Exact matches, alias normalization (`ML -> Machine Learning`, `Python Programming -> Python`, `PostgreSQL Database -> PostgreSQL`, `NLP -> NLP`), duplicate deduplication, false-positive boundaries (`"to go"` / `"or"` not matched to `Go`/`R`), provenance retention.
- **Career Roles & Learning Path:** All 10 required career roles queryable & comparable, personalized learning step prerequisite ordering, duplicate step avoidance, unmapped skill `RESOURCE_NEEDED` behavior, evidence-only skill promotion + score recalculation.
- **Matching & API Integration:** High-fit, moderate-fit, poor-fit, insufficient-data (`INSUFFICIENT_DATA`) guard, 1-resume-vs-3-jobs comparison sorting, full FastAPI TestClient end-to-end flow (`/api/v1/r2/resume/parse` -> `learner/skills` -> `jobs/match` -> `learning-path/update` -> `evaluation/report`), and `< 2000 ms` latency for 200 jobs.

## 2. Verification Commands

```bash
# Backend R2 unit & integration tests (21 cases)
python -m pytest -c apps/api/pyproject.toml apps/api/tests/ -v

# Reproducible 50-pair accuracy + 200-job performance benchmark
python apps/api/eval/evaluate_r2.py

# Frontend TypeScript, ESLint, R1/platform regression suites, and production build
npm run typecheck
npm run lint
npm run test
npm run test:master
npx --yes tsx scripts/test-platform-enhancements.ts
npm run build
```

## 3. Documented Performance Target vs Benchmark

- **Target:** Match **200 already-ingested R3 job records in < 2 seconds (2000 ms)**.
- **Measured Result (`evaluate_r2.py`):** Matching 200 job records completed in **70.97 ms** (well under the 2000 ms threshold), because canonical `skill_id` normalization avoids external API calls or LLM roundtrips inside the scoring loop.
