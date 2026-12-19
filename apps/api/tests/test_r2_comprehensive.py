"""
Comprehensive Unit, Integration & Performance Test Suite for R2 Skill Intelligence & Matching.
Covers:
- Resume processing (PDF, DOCX, TXT, empty, corrupt, unsupported, >5MB, scanned PDF, duplicate checksum)
- Skill extraction & normalisation (exact, aliases, duplicates, false positives, provenance)
- Job description requirement extraction (required/preferred/related, incomplete/ambiguous)
- 60/20/20 Matching engine (excellent/good/moderate/poor/insufficient-data, 3-job comparison, score recalculation)
- Personalized learning path (prerequisites, deduplication, evidence-verified skill promotion)
- FastAPI /api/v1/r2/* endpoints & 200-job <2s benchmark
"""

from __future__ import annotations

import io
import os
import tempfile
import time
import zipfile
from pathlib import Path

import docx
import pymupdf
from fastapi.testclient import TestClient

from app.main import app
from app.r2.career_roles import compare_career_roles, get_career_role, list_career_roles
from app.r2.job_integration import R3_STANDARD_RECORDS, extract_job_requirements
from app.r2.learning_engine import build_personalized_learning_steps
from app.r2.matching_engine import compare_resume_against_jobs, match_learner_to_job
from app.r2.resume_processor import MAX_RESUME_BYTES, process_resume_bytes
from app.r2.skill_catalog import extract_skills_with_provenance, normalize_skill_token

# Isolate test SQLite DB in temp file so production/workspace DB is never polluted
_TMP_DB = Path(tempfile.gettempdir()) / f"l2h_r2_test_{os.getpid()}.db"
os.environ["L2H_R2_DB_PATH"] = str(_TMP_DB)

client = TestClient(app)


def _make_pdf_bytes(text: str) -> bytes:
    doc = pymupdf.open()
    page = doc.new_page()
    if text:
        page.insert_text((72, 72), text)
    data = doc.tobytes()
    doc.close()
    return data


def _make_docx_bytes(lines: list[str]) -> bytes:
    document = docx.Document()
    for line in lines:
        document.add_paragraph(line)
    buf = io.BytesIO()
    document.save(buf)
    return buf.getvalue()


# ---------------------------------------------------------------------------
# 1. Resume Processing Tests
# ---------------------------------------------------------------------------

def test_resume_pdf_extraction():
    pdf_bytes = _make_pdf_bytes(
        "Asha Rao\nasha@example.com\nSKILLS\nPython Programming, SQL, Machine Learning, PostgreSQL Database, Docker\n"
        "EDUCATION\nB.Tech in Computer Science\nEXPERIENCE\n2023 - Present: ML Intern\n"
    )
    res = process_resume_bytes("asha_resume.pdf", pdf_bytes, "application/pdf")
    assert res["ok"] is True
    assert res["status"] == "PARSED"
    assert res["extractor"] == "pymupdf"
    skill_ids = {s["skill_id"] for s in res["extracted_skills"]}
    assert {"python", "sql", "machine-learning", "postgresql", "docker"}.issubset(skill_ids)
    assert len(res["education"]) >= 1
    assert res["total_years_experience"] >= 1


def test_resume_docx_extraction():
    docx_bytes = _make_docx_bytes([
        "Karthik M",
        "karthik@example.com | github.com/karthikm",
        "SKILLS",
        "JavaScript, TypeScript, React, REST API, Git",
        "PROJECTS",
        "- Built an accessible analytics portal reducing load latency by 35%",
    ])
    res = process_resume_bytes(
        "karthik_cv.docx",
        docx_bytes,
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    )
    assert res["ok"] is True
    assert res["status"] == "PARSED"
    assert res["extractor"] == "python-docx"
    skill_ids = {s["skill_id"] for s in res["extracted_skills"]}
    assert {"javascript", "typescript", "react", "rest-api", "git"}.issubset(skill_ids)
    assert len(res["projects"]) == 1
    assert res["projects"][0]["hasAuditableMetrics"] is True


def test_resume_empty_corrupt_unsupported_large_and_scanned():
    # Empty
    empty = process_resume_bytes("empty.pdf", b"", "application/pdf")
    assert empty["ok"] is False and empty["status"] == "EMPTY"

    # Corrupt PDF
    corrupt_pdf = process_resume_bytes("broken.pdf", b"%PDF-1.4\nnot-a-valid-pdf", "application/pdf")
    assert corrupt_pdf["ok"] is False and corrupt_pdf["status"] == "CORRUPTED"

    # Corrupt DOCX
    corrupt_docx = process_resume_bytes("broken.docx", b"not-a-zip", "application/vnd.openxmlformats-officedocument.wordprocessingml.document")
    assert corrupt_docx["ok"] is False and corrupt_docx["status"] == "CORRUPTED"

    # Unsupported extension
    bad_ext = process_resume_bytes("malware.exe", b"MZ...", "application/octet-stream")
    assert bad_ext["ok"] is False and bad_ext["status"] == "UNSUPPORTED"

    # Oversized (> 5 MB)
    huge = process_resume_bytes("huge.txt", b"a" * (MAX_RESUME_BYTES + 10), "text/plain")
    assert huge["ok"] is False and huge["status"] == "UNSUPPORTED"

    # Scanned / Image-only PDF (valid PDF page with no selectable text)
    scanned_pdf = _make_pdf_bytes("")
    scanned = process_resume_bytes("scan.pdf", scanned_pdf, "application/pdf")
    assert scanned["ok"] is True
    assert scanned["status"] == "NEEDS_OCR"
    assert scanned["is_scanned_pdf"] is True
    assert scanned["needs_ocr"] is True


# ---------------------------------------------------------------------------
# 2. Skill Extraction & Normalisation Tests
# ---------------------------------------------------------------------------

def test_skill_aliases_duplicates_and_false_positives():
    assert normalize_skill_token("ML").skill_id == "machine-learning"
    assert normalize_skill_token("Machine Learning").skill_id == "machine-learning"
    assert normalize_skill_token("Python Programming").skill_id == "python"
    assert normalize_skill_token("Natural Language Processing").skill_id == "nlp"
    assert normalize_skill_token("PostgreSQL Database").skill_id == "postgresql"

    # Duplicate mentions collapse to one canonical entry; non-tech prose avoids false positives
    text = (
        "SKILLS\n"
        "ML, Machine Learning, Python Programming, py, Natural Language Processing, PostgreSQL Database, postgres\n"
        "SUMMARY\n"
        "Ready to go to market and rest assured of quality deliverables.\n"
    )
    extracted = extract_skills_with_provenance(text, source_type="RESUME")
    ids = [s["skill_id"] for s in extracted]
    assert len(ids) == len(set(ids))  # no duplicate canonical IDs
    assert {"machine-learning", "python", "nlp", "postgresql"}.issubset(set(ids))
    assert "go" not in ids
    assert "rest-api" not in ids
    for item in extracted:
        assert item["supporting_text"]
        assert item["evidence_location"]


# ---------------------------------------------------------------------------
# 3. Career Roles & Job Requirement Extraction Tests
# ---------------------------------------------------------------------------

def test_ten_career_roles_and_comparison():
    roles = list_career_roles()
    assert len(roles) >= 10
    slugs = {r["role_slug"] for r in roles}
    expected = {
        "ai-ml-engineer", "data-analyst", "python-developer", "data-scientist",
        "full-stack-developer", "cloud-engineer", "backend-developer",
        "frontend-developer", "data-engineer", "software-engineer",
    }
    assert expected.issubset(slugs)
    comp = compare_career_roles("ai-ml-engineer", "data-analyst")
    assert comp is not None
    assert "python" in comp["shared_required_skills"]
    assert "sql" in comp["shared_required_skills"]


def test_job_requirement_extraction_and_ambiguous_handling():
    reqs = extract_job_requirements(
        "Required: Python, SQL, Machine Learning, Docker. Preferred: AWS, Git."
    )
    assert reqs["has_sufficient_data"] is True
    assert set(reqs["required_skills"]) == {"python", "sql", "machine-learning", "docker"}
    assert set(reqs["preferred_skills"]) == {"aws", "git"}
    assert len(reqs["related_skills"]) > 0

    ambiguous = extract_job_requirements("Looking for a motivated self-starter to join our team.")
    assert ambiguous["has_sufficient_data"] is False
    assert ambiguous["ambiguous_notes"] is not None


# ---------------------------------------------------------------------------
# 4. 60/20/20 Job Matching, Gaps & 3-Job Comparison Tests
# ---------------------------------------------------------------------------

def test_matching_tiers_and_insufficient_data():
    job = {
        "job_id": "j-test-1",
        "job_title": "AI / ML Engineer",
        "required_skills": ["python", "sql", "machine-learning", "docker"],
        "preferred_skills": ["aws", "git"],
        "related_skills": ["linux", "statistics"],
    }

    # Excellent fit
    ex = match_learner_to_job(
        ["python", "sql", "machine-learning", "docker", "aws", "git", "linux", "statistics"],
        job,
    )
    assert ex["match_score"] == 100
    assert ex["fit_tier"] == "EXCELLENT_FIT"

    # Good fit (matches Python, SQL, ML + Git + Statistics; missing Docker & AWS)
    good = match_learner_to_job(["python", "sql", "machine-learning", "git", "statistics"], job)
    assert 60 <= good["match_score"] < 85
    assert good["fit_label"] == "GOOD_FIT"
    assert "docker" in good["missing_required_skills"]
    assert "aws" in good["missing_preferred_skills"]
    assert len(good["top_three_missing_skills"]) >= 2
    gap1 = good["top_three_missing_skills"][0]
    assert gap1["skill_id"] == "docker"
    assert gap1["why_required"] and gap1["what_to_learn"] and gap1["recommended_resource"]["url"]

    # Poor fit
    poor = match_learner_to_job(["html", "css"], job)
    assert poor["match_score"] < 45
    assert poor["fit_label"] == "POOR_FIT"

    # Insufficient data
    empty_job = {"job_id": "j-empty", "job_title": "Mystery Role", "required_skills": [], "preferred_skills": []}
    insuff = match_learner_to_job(["python"], empty_job)
    assert insuff["insufficient_data"] is True
    assert insuff["match_score"] is None
    assert insuff["status"] == "INSUFFICIENT_DATA"


def test_compare_one_resume_against_three_jobs():
    learner = ["python", "sql", "machine-learning", "pandas", "git"]
    three_jobs = R3_STANDARD_RECORDS[:3]
    ranked = compare_resume_against_jobs(learner, three_jobs)
    assert len(ranked) == 3
    scores = [r["match_score"] for r in ranked]
    assert scores == sorted(scores, reverse=True)
    for r in ranked:
        assert 0 <= r["match_score"] <= 100
        assert "breakdown" in r
        assert r["original_application_url"]


# ---------------------------------------------------------------------------
# 5. Personalized Learning Path & Recalculation Tests
# ---------------------------------------------------------------------------

def test_learning_path_prerequisites_dedup_and_recalculation():
    plan = build_personalized_learning_steps(
        missing_required_skills=["docker", "fastapi"],
        missing_preferred_skills=["aws"],
        learner_skill_ids={"python"},
        existing_step_ids={"r2-step-aws"},
    )
    step_ids = [s["step_id"] for s in plan["steps"]]
    # Deduplicated: r2-step-aws skipped
    assert "r2-step-aws" in plan["skipped_duplicate_step_ids"]
    # Prerequisite 'rest-api' placed before 'fastapi'
    assert step_ids.index("r2-step-rest-api") < step_ids.index("r2-step-fastapi")
    for s in plan["steps"]:
        assert s["resource_url"].startswith("https://")

    # Unknown skill never invents a URL
    unknown_plan = build_personalized_learning_steps(
        missing_required_skills=["quantum-foo-bar"],
        missing_preferred_skills=[],
        learner_skill_ids=set(),
    )
    assert unknown_plan["steps"][0]["resource_status"] == "RESOURCE_NEEDED"
    assert unknown_plan["steps"][0]["resource_url"] is None


# ---------------------------------------------------------------------------
# 6. End-to-End FastAPI Integration & 200-Job Benchmark Tests
# ---------------------------------------------------------------------------

def test_r2_end_to_end_api_flow():
    uid = "test-user-r2-e2e"
    pdf_bytes = _make_pdf_bytes(
        "Priya S\nSKILLS\nPython Programming, SQL, Machine Learning, Pandas, Git\n"
    )
    # 1. Upload & parse resume
    up = client.post(
        "/api/v1/r2/resume/parse",
        data={"user_id": uid},
        files={"file": ("priya.pdf", pdf_bytes, "application/pdf")},
    )
    assert up.status_code == 200
    parsed = up.json()
    assert parsed["status"] == "PARSED"

    # Duplicate upload detected via SHA-256 checksum
    up_dup = client.post(
        "/api/v1/r2/resume/parse",
        data={"user_id": uid},
        files={"file": ("priya_copy.pdf", pdf_bytes, "application/pdf")},
    )
    assert up_dup.status_code == 200
    assert up_dup.json()["is_duplicate"] is True

    # 2. Save confirmed learner skills
    put_skills = client.put(
        "/api/v1/r2/learner/skills",
        json={"user_id": uid, "mode": "replace", "skills": parsed["extracted_skills"]},
    )
    assert put_skills.status_code == 200
    assert put_skills.json()["count"] >= 5

    # 3. Match against 3 jobs
    m1 = client.post(
        "/api/v1/r2/jobs/match",
        json={"user_id": uid, "target_role_slug": "ai-ml-engineer", "limit": 3},
    )
    assert m1.status_code == 200
    matches_before = m1.json()["matches"]
    assert len(matches_before) == 3
    aiml_before = next(m for m in matches_before if m["job_id"] == "r3-aiml-intern-002")

    # 4. Update learning path & verify evidence-backed skill promotion recalculates score
    lp = client.post(
        "/api/v1/r2/learning-path/update",
        json={
            "user_id": uid,
            "missing_required_skills": aiml_before["missing_required_skills"],
            "missing_preferred_skills": aiml_before["missing_preferred_skills"],
            "evidence_verified_skill_ids": ["docker", "scikit-learn"],
        },
    )
    assert lp.status_code == 200
    assert "docker" in lp.json()["verified_skills_promoted"]

    m2 = client.post(
        "/api/v1/r2/jobs/match",
        json={"user_id": uid, "job_ids": ["r3-aiml-intern-002"]},
    )
    assert m2.status_code == 200
    aiml_after = m2.json()["matches"][0]
    assert aiml_after["match_score"] > aiml_before["match_score"]


def test_r2_200_job_matching_performance_under_2s():
    jobs_200 = [
        {
            **R3_STANDARD_RECORDS[i % len(R3_STANDARD_RECORDS)],
            **extract_job_requirements(
                R3_STANDARD_RECORDS[i % len(R3_STANDARD_RECORDS)]["description"],
                R3_STANDARD_RECORDS[i % len(R3_STANDARD_RECORDS)]["explicit_required_skills"],
                R3_STANDARD_RECORDS[i % len(R3_STANDARD_RECORDS)]["explicit_preferred_skills"],
            ),
            "job_id": f"perf-{i}",
        }
        for i in range(200)
    ]
    t0 = time.perf_counter()
    res = compare_resume_against_jobs(["python", "sql", "machine-learning", "docker", "git"], jobs_200)
    elapsed = time.perf_counter() - t0
    assert len(res) == 200
    assert elapsed < 2.0, f"Expected < 2.0s for 200 jobs, took {elapsed:.3f}s"
