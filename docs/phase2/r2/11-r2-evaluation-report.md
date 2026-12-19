# R2 50-Pair Evaluation Report

## 1. Reproducible Evaluation Design

- **Dataset:** `apps/api/eval/resume_job_pairs_50.csv` (50 synthetic resume-job pairs containing zero real personal data).
- **Labels:** Independent human `GOOD FIT` / `POOR FIT` ground-truth labels established independently of model outputs (26 `GOOD FIT`, 24 `POOR FIT`).
- **Command:**

```bash
python apps/api/eval/evaluate_r2.py
```

- **Output Artifact:** `apps/api/eval/evaluation_report.json` (surfaced live on `/app/validation` via `GET /api/r2/evaluation/report`).
- **Decision Threshold:** Score `>= 45` predicts `GOOD_FIT`; `< 45` predicts `POOR_FIT` using the 60/20/20 model (`scikit-learn` precision, recall, F1, and confusion matrix).

## 2. Measured Evaluation Results

| Metric | Measured Result | Target |
|---|---|---|
| Total Synthetic Pairs Evaluated | 50 | 50 |
| Human Agreement | 100.0% | >= 80.0% |
| Precision (`GOOD FIT`) | 1.00 | High precision |
| Recall (`GOOD FIT`) | 1.00 | High recall |
| F1 Score | 1.00 | Balanced F1 |
| True Positives (`GOOD FIT`) | 26 | — |
| False Positives | 0 | — |
| True Negatives (`POOR FIT`) | 24 | — |
| False Negatives | 0 | — |

## 3. Mermaid Evaluation Process Diagram

```mermaid
flowchart TD
    CSV["apps/api/eval/resume_job_pairs_50.csv\n(50 Synthetic Resume-Job Pairs)"] --> LB["Independent Human Labels\n(26 GOOD FIT / 24 POOR FIT)"]
    CSV --> ME["match_learner_to_job()\n60/20/20 Scoring Engine"]
    ME --> TH{"Match Score >= 45?"}
    TH -- Yes --> PG["Predicted GOOD_FIT"]
    TH -- No --> PP["Predicted POOR_FIT"]
    LB --> SK["scikit-learn Metrics Engine\n(accuracy, precision, recall, f1, confusion_matrix)"]
    PG --> SK
    PP --> SK
    SK --> BM["200-Job Latency Benchmark\n(time.perf_counter)"]
    BM --> JSON["Write apps/api/eval/evaluation_report.json\n& Serve in /app/validation"]
```
