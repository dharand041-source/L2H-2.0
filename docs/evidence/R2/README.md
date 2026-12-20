# R2 Evidence — AI Job Matching & Measured Accuracy (9 Marks)

- **Source Code**: `apps/api/app/r2/matching_engine.py`, `apps/api/app/r2/resume_processor.py`, `apps/api/app/r2/skill_catalog.py`, `apps/api/app/r2/learning_engine.py`, `apps/api/eval/evaluate_r2.py`
- **Routes & Endpoints**: `/[locale]/app/resume`, `/[locale]/app/resume/job-match`, `POST /api/v1/r2/resume/parse`, `POST /api/v1/r2/jobs/match`, `POST /api/v1/jobs/unified-match`
- **Dataset & Reports**: `datasets/evaluation/labelled-pairs.csv` (`apps/api/eval/resume_job_pairs_50.csv`), `reports/accuracy-report.json`, `reports/accuracy-report.md`
- **Automated Tests**: `apps/api/tests/test_r2_comprehensive.py`, `apps/api/tests/test_api_comprehensive_pytest.py`
- **Measured Results**:
  - **50-Pair Accuracy**: **`100.0%`** (`50/50`), Precision `1.0`, Recall `1.0`, F1 `1.0` (`TP=26, FP=0, TN=24, FN=0`, threshold `45/100`)
  - **200-Job Benchmark**: `9.1 ms` in `evaluate_r2.py`; `0.0117s` avg / `0.0127s` worst in `scripts/performance_test.py` (`< 2.00s` target)
