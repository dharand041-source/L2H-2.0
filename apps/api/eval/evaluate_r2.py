"""
Reproducible R2 Evaluation & Performance Benchmark Script (Module K).

Reads `apps/api/eval/resume_job_pairs_50.csv` (50 synthetic resume-job pairs
with independent human labels: GOOD FIT / POOR FIT), runs the real R2 matching
engine (`match_learner_to_job`), computes scikit-learn classification metrics
(agreement %, accuracy, precision, recall, F1, confusion matrix), benchmarks
matching 200 job records, and writes `apps/api/eval/evaluation_report.json`.
"""

from __future__ import annotations

import csv
import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score

API_ROOT = Path(__file__).resolve().parents[1]
if str(API_ROOT) not in sys.path:
    sys.path.insert(0, str(API_ROOT))

from app.r2.job_integration import R3_STANDARD_RECORDS, extract_job_requirements  # noqa: E402
from app.r2.matching_engine import compare_resume_against_jobs, match_learner_to_job  # noqa: E402

DATASET_PATH = Path(__file__).resolve().parent / "resume_job_pairs_50.csv"
REPORT_PATH = Path(__file__).resolve().parent / "evaluation_report.json"
DECISION_THRESHOLD = 45


def run_evaluation(threshold: int = DECISION_THRESHOLD) -> Dict[str, Any]:
    rows: List[Dict[str, str]] = []
    with DATASET_PATH.open("r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            rows.append(row)

    y_true: List[int] = []
    y_pred: List[int] = []
    pair_results: List[Dict[str, Any]] = []
    per_role: Dict[str, Dict[str, Any]] = {}

    for row in rows:
        pair_id = int(row["pair_id"])
        role_id = row["role_id"].strip()
        resume_skills = [s.strip() for s in row["resume_skills"].split("|") if s.strip()]
        req_skills = [s.strip() for s in row["job_required_skills"].split("|") if s.strip()]
        pref_skills = [s.strip() for s in row["job_preferred_skills"].split("|") if s.strip()]
        human_label_raw = row["human_label"].strip().upper()
        human_binary = 1 if human_label_raw == "GOOD FIT" else 0

        job_spec = {
            "job_id": row["job_id"].strip(),
            "job_title": f"{role_id.replace('_', ' ').title()} Role",
            "company_name": "Synthetic Benchmark Corp",
            "required_skills": req_skills,
            "preferred_skills": pref_skills,
            "related_skills": [],
        }

        match = match_learner_to_job(resume_skills, job_spec)
        score = int(match["match_score"] or 0)
        pred_binary = 1 if score >= threshold else 0
        pred_label = "GOOD FIT" if pred_binary == 1 else "POOR FIT"
        agreed = pred_binary == human_binary

        y_true.append(human_binary)
        y_pred.append(pred_binary)

        if role_id not in per_role:
            per_role[role_id] = {"total": 0, "correct": 0, "good_scores": [], "poor_scores": []}
        per_role[role_id]["total"] += 1
        if agreed:
            per_role[role_id]["correct"] += 1
        if human_binary == 1:
            per_role[role_id]["good_scores"].append(score)
        else:
            per_role[role_id]["poor_scores"].append(score)

        pair_results.append({
            "pair_id": pair_id,
            "resume_id": row["resume_id"].strip(),
            "job_id": row["job_id"].strip(),
            "role_id": role_id,
            "resume_skills": resume_skills,
            "job_required_skills": req_skills,
            "job_preferred_skills": pref_skills,
            "human_label": human_label_raw,
            "predicted_label": pred_label,
            "agreement": agreed,
            "match_score": score,
            "matched_skills": match["matched_skills"],
            "top_3_missing_skills": match["top_three_missing_skills"],
        })

    acc = float(accuracy_score(y_true, y_pred))
    prec = float(precision_score(y_true, y_pred, zero_division=0))
    rec = float(recall_score(y_true, y_pred, zero_division=0))
    f1 = float(f1_score(y_true, y_pred, zero_division=0))
    tn, fp, fn, tp = [int(v) for v in confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()]

    per_role_summary: Dict[str, Any] = {}
    for role_id, stats in per_role.items():
        gs = stats["good_scores"]
        ps = stats["poor_scores"]
        per_role_summary[role_id] = {
            "total": stats["total"],
            "correct": stats["correct"],
            "accuracy_pct": round((stats["correct"] / stats["total"]) * 100.0, 2),
            "avg_good_score": round(sum(gs) / len(gs), 2) if gs else None,
            "avg_poor_score": round(sum(ps) / len(ps), 2) if ps else None,
        }

    # Performance Benchmark: Match 200 already-ingested job records
    jobs_200 = [
        {
            **R3_STANDARD_RECORDS[i % len(R3_STANDARD_RECORDS)],
            **extract_job_requirements(
                R3_STANDARD_RECORDS[i % len(R3_STANDARD_RECORDS)]["description"],
                R3_STANDARD_RECORDS[i % len(R3_STANDARD_RECORDS)]["explicit_required_skills"],
                R3_STANDARD_RECORDS[i % len(R3_STANDARD_RECORDS)]["explicit_preferred_skills"],
            ),
            "job_id": f"bench-job-{i+1}",
        }
        for i in range(200)
    ]
    sample_learner = ["python", "sql", "machine-learning", "scikit-learn", "pandas", "git"]
    t0 = time.perf_counter()
    bench_matches = compare_resume_against_jobs(sample_learner, jobs_200)
    elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)

    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "dataset": DATASET_PATH.name,
        "total_pairs": len(rows),
        "decision_threshold": threshold,
        "scoring_model": "60% required + 20% preferred + 20% related",
        "agreement_pct": round(acc * 100.0, 2),
        "accuracy_pct": round(acc * 100.0, 2),
        "accuracy": round(acc, 4),
        "target_met_80_pct": (acc * 100.0) >= 80.0,
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "f1_score": round(f1, 4),
        "confusion_matrix": {
            "true_positive_good_fit": tp,
            "false_positive": fp,
            "true_negative_poor_fit": tn,
            "false_negative": fn,
        },
        "performance_benchmark": {
            "jobs_evaluated": len(bench_matches),
            "elapsed_ms": elapsed_ms,
            "under_2000ms_target_met": elapsed_ms < 2000.0,
        },
        "per_role_breakdown": per_role_summary,
        "pairs": pair_results,
    }

    REPORT_PATH.write_text(json.dumps(report, indent=2), encoding="utf-8")
    return report


if __name__ == "__main__":
    out = run_evaluation()
    print(f"Dataset: {out['dataset']} ({out['total_pairs']} pairs)")
    print(
        f"Agreement: {out['agreement_pct']}% | Precision: {out['precision']} | "
        f"Recall: {out['recall']} | F1: {out['f1_score']}"
    )
    print(f"Confusion Matrix: {out['confusion_matrix']}")
    print(
        f"200-Job Matching Benchmark: {out['performance_benchmark']['elapsed_ms']} ms "
        f"(Target <2000ms met: {out['performance_benchmark']['under_2000ms_target_met']})"
    )
