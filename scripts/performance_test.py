#!/usr/bin/env python3
"""
L2H 2.0 Reproducible Job-Matching Performance Benchmark.

Executes the real R2 job-matching engine (`compare_resume_against_jobs`)
across 200 representative job postings for 5 iterations and asserts that
scoring completes in under 2.00 seconds.
"""

from __future__ import annotations

import os
import sys
import time
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
API_DIR = ROOT_DIR / "apps" / "api"
sys.path.insert(0, str(API_DIR))

from app.r2.matching_engine import compare_resume_against_jobs  # noqa: E402

TARGET_SECONDS = 2.0
ITERATIONS = 5
JOB_COUNT = 200


def build_representative_jobs(count: int = JOB_COUNT):
    templates = [
        {
            "title": "Full-Stack Web Developer",
            "required": ["Python", "FastAPI", "React", "TypeScript", "SQL", "Git"],
            "preferred": ["PostgreSQL", "Docker", "CI/CD"],
            "related": ["JavaScript", "REST API"],
        },
        {
            "title": "AI / Machine Learning Engineer",
            "required": ["Python", "Machine Learning", "Scikit-learn", "Pandas", "SQL"],
            "preferred": ["Docker", "Model Deployment", "AWS"],
            "related": ["Statistics", "Pytest"],
        },
        {
            "title": "Data / BI Analyst",
            "required": ["SQL", "Python", "Pandas", "Excel", "Data Visualization"],
            "preferred": ["PostgreSQL", "Tableau", "Power BI"],
            "related": ["Statistics", "Git"],
        },
        {
            "title": "Backend / API Engineer",
            "required": ["Python", "FastAPI", "PostgreSQL", "Docker", "REST API"],
            "preferred": ["Redis", "AWS", "Pytest"],
            "related": ["Git", "CI/CD"],
        },
    ]

    jobs = []
    for i in range(count):
        tpl = templates[i % len(templates)]
        jobs.append(
            {
                "job_id": f"bench-job-{i + 1:03d}",
                "job_title": f"{tpl['title']} #{i + 1}",
                "company_name": f"Benchmark Partner {(i % 15) + 1}",
                "required_skills": list(tpl["required"]),
                "preferred_skills": list(tpl["preferred"]),
                "related_skills": list(tpl["related"]),
                "location": "Bengaluru / Remote",
                "work_mode": "Hybrid" if i % 2 == 0 else "Remote",
                "employment_type": "Full-time",
            }
        )
    return jobs


def main() -> int:
    learner_skills = [
        "Python",
        "FastAPI",
        "React",
        "TypeScript",
        "SQL",
        "PostgreSQL",
        "Docker",
        "Git",
        "Pytest",
        "Pandas",
    ]
    jobs = build_representative_jobs(JOB_COUNT)

    timings = []
    last_results = []
    for _ in range(ITERATIONS):
        t0 = time.perf_counter()
        results = compare_resume_against_jobs(learner_skills, jobs)
        elapsed = time.perf_counter() - t0
        timings.append(elapsed)
        last_results = results

    if len(last_results) != JOB_COUNT:
        print(f"ERROR: Expected {JOB_COUNT} scored jobs, got {len(last_results)}")
        return 1

    for r in last_results:
        score = r.get("match_score")
        if score is None or not (0 <= score <= 100):
            print(f"ERROR: Invalid match score in result: {r.get('job_id')} -> {score}")
            return 1

    avg_sec = sum(timings) / len(timings)
    worst_sec = max(timings)
    passed = avg_sec < TARGET_SECONDS and worst_sec < TARGET_SECONDS

    print("============================================================")
    print("L2H 2.0 JOB MATCHING PERFORMANCE")
    print("============================================================")
    print(f"Jobs processed: {len(last_results)}")
    print(f"Iterations: {ITERATIONS}")
    print(f"Average scoring time: {avg_sec:.4f} seconds")
    print(f"Worst scoring time:   {worst_sec:.4f} seconds")
    print(f"Target: Under {TARGET_SECONDS:.2f} seconds")
    print(f"Top Match Sample:     {last_results[0]['job_title']} ({last_results[0]['match_score']}/100)")
    print(f"RESULT: {'PASS' if passed else 'FAIL'}")
    print("============================================================")

    return 0 if passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
