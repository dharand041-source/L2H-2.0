"""
Phase 3-7 R3 Live Synchronization, Unified Matching, Editable Extraction & Security Tests.

Verifies:
1. Authorized ATS/API adapters (Greenhouse, Lever, Remotive, Adzuna) normalization & employment classification
2. Cross-source deduplication, partial failure recovery, expiry marking, and sync run persistence
3. Protected internal sync authorization (401 anonymous, 403 learner/recruiter, 200 admin / JOB_SYNC_SECRET)
4. Zero fake jobs on live feed failure (honest FEED_UNAVAILABLE / NO_LISTINGS)
5. 5-factor unified matching: Matched, Missing/Unconfirmed + Learning Hub links, Additional skills, R1 provenance, unknown neutrality
6. Editable extraction persistence & cross-user IDOR rejection
"""

from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import json
import time
from typing import Any, Dict, List

import httpx
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.providers.job import (
    AdzunaJobAdapter,
    GreenhouseJobAdapter,
    JobProvider,
    LeverJobAdapter,
    RemotiveJobAdapter,
    classify_employment_type,
)
from app.services.platform_store import set_trusted_user_role
from app.services.r3_sync import list_synced_opportunities, synchronize_live_opportunities

SECRET = "r3-test-jwt-secret-2026"
JOB_SECRET = "r3-cron-secret-2026"
LEARNER_A = "aaaa1111-1111-4111-8111-111111111111"
LEARNER_B = "bbbb2222-2222-4222-8222-222222222222"
RECRUITER_1 = "cccc3333-3333-4333-8333-333333333333"
ADMIN_1 = "dddd4444-4444-4444-8444-444444444444"


def _make_jwt(sub: str, email: str, exp_offset: int = 3600) -> str:
    def b64(obj: dict) -> str:
        raw = json.dumps(obj, separators=(",", ":")).encode("utf-8")
        return base64.urlsafe_b64encode(raw).decode("utf-8").rstrip("=")

    hdr = b64({"alg": "HS256", "typ": "JWT"})
    pld = b64({"sub": sub, "email": email, "exp": int(time.time()) + exp_offset})
    sig = base64.urlsafe_b64encode(
        hmac.new(SECRET.encode("utf-8"), f"{hdr}.{pld}".encode("utf-8"), hashlib.sha256).digest()
    ).decode("utf-8").rstrip("=")
    return f"{hdr}.{pld}.{sig}"


@pytest.fixture()
def r3_env(tmp_path, monkeypatch):
    db_file = tmp_path / "l2h_r3_test.db"
    monkeypatch.setenv("L2H_R2_DB_PATH", str(db_file))
    monkeypatch.setattr("app.core.auth.settings.SUPABASE_JWT_SECRET", SECRET)
    monkeypatch.setattr("app.core.auth.settings.L2H_REQUIRE_AUTH", True)
    monkeypatch.setattr("app.core.auth.settings.SUPABASE_URL", None)
    monkeypatch.setattr("app.domains.r3.settings.JOB_SYNC_SECRET", JOB_SECRET)
    monkeypatch.setattr("app.services.resume_storage.settings.SUPABASE_URL", None)
    monkeypatch.setattr("app.services.resume_storage.settings.SUPABASE_SERVICE_ROLE_KEY", None)

    set_trusted_user_role(RECRUITER_1, "recruiter", "test-seed")
    set_trusted_user_role(ADMIN_1, "admin", "test-seed")
    return db_file


def test_employment_type_never_mislabeled_full_time_as_internship():
    assert classify_employment_type("Senior Backend Engineer", "Full-Time") == "FULL_TIME"
    assert classify_employment_type("Software Engineering Intern", "Full-Time") == "INTERNSHIP"
    assert classify_employment_type("Data Analyst Co-Op", None) == "INTERNSHIP"
    assert classify_employment_type("Platform Contractor", "Contract") == "CONTRACT"
    assert classify_employment_type("Part-Time Support Engineer", None) == "PART_TIME"


def test_authorized_adapters_mocked_http_normalization(monkeypatch):
    async def mock_handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if "boards-api.greenhouse.io" in url:
            return httpx.Response(
                200,
                json={
                    "jobs": [
                        {
                            "id": 9001,
                            "title": "Backend Engineer (Python)",
                            "location": {"name": "Remote - US"},
                            "absolute_url": "https://boards.greenhouse.io/stripe/jobs/9001",
                            "updated_at": "2026-12-10T10:00:00Z",
                            "content": "<p>Requires Python, SQL, FastAPI, Docker, and 2+ years of experience. Bachelor's degree in Computer Science preferred.</p>",
                        },
                        {
                            "id": 9002,
                            "title": "Software Engineering Intern",
                            "location": {"name": "Bengaluru"},
                            "absolute_url": "https://boards.greenhouse.io/stripe/jobs/9002",
                            "updated_at": "2026-12-11T10:00:00Z",
                            "content": "<p>Join our summer internship working on Python and React.</p>",
                        },
                    ]
                },
            )
        if "api.lever.co" in url:
            return httpx.Response(
                200,
                json=[
                    {
                        "id": "lev-101",
                        "text": "Data Analyst Intern",
                        "hostedUrl": "https://jobs.lever.co/spotify/lev-101",
                        "createdAt": 1765324800000,
                        "workplaceType": "hybrid",
                        "categories": {"location": "London", "commitment": "Intern"},
                        "descriptionPlain": "Analyze datasets with SQL, Python, and Tableau.",
                    }
                ],
            )
        if "remotive.com" in url:
            return httpx.Response(
                200,
                json={
                    "jobs": [
                        {
                            "id": 771,
                            "title": "Cloud DevOps Engineer",
                            "company_name": "CloudScale",
                            "url": "https://remotive.com/remote-jobs/771",
                            "publication_date": "2026-12-09T09:00:00",
                            "candidate_required_location": "Worldwide",
                            "job_type": "full_time",
                            "tags": ["AWS", "Docker", "Kubernetes"],
                            "description": "<p>Deploy scalable Kubernetes infrastructure on AWS.</p>",
                            "salary": "",
                        }
                    ]
                },
            )
        if "api.adzuna.com" in url:
            return httpx.Response(
                200,
                json={
                    "results": [
                        {
                            "id": "adz-88",
                            "title": "Full Stack Developer",
                            "company": {"display_name": "Acme FinTech"},
                            "location": {"display_name": "Hyderabad, India"},
                            "redirect_url": "https://www.adzuna.in/details/88",
                            "created": "2026-12-08T12:00:00Z",
                            "contract_time": "full_time",
                            "description": "TypeScript, React, Node.js and PostgreSQL role.",
                        }
                    ]
                },
            )
        return httpx.Response(404, json={})

    real_async_client = httpx.AsyncClient

    def client_factory(*args, **kwargs):
        kwargs["transport"] = httpx.MockTransport(mock_handler)
        return real_async_client(*args, **kwargs)

    monkeypatch.setattr("app.providers.job.httpx.AsyncClient", client_factory)
    monkeypatch.setattr("app.providers.job.settings.ADZUNA_APP_ID", "demo-app")
    monkeypatch.setattr("app.providers.job.settings.ADZUNA_APP_KEY", "demo-key")

    gh_jobs = asyncio.run(GreenhouseJobAdapter(board_tokens=["stripe"]).fetch_opportunities(limit=10))
    lv_jobs = asyncio.run(LeverJobAdapter(site_slugs=["spotify"]).fetch_opportunities(limit=10))
    rm_jobs = asyncio.run(RemotiveJobAdapter().fetch_opportunities(limit=10))
    az_jobs = asyncio.run(AdzunaJobAdapter().fetch_opportunities(limit=10))

    assert len(gh_jobs) == 2
    assert gh_jobs[0]["employment_type"] == "FULL_TIME"
    assert gh_jobs[0]["experience_requirements"] is not None
    assert gh_jobs[0]["education_requirements"] is not None
    assert gh_jobs[1]["employment_type"] == "INTERNSHIP"
    assert gh_jobs[0]["salary_information"] is None

    assert len(lv_jobs) == 1
    assert lv_jobs[0]["employment_type"] == "INTERNSHIP"
    assert lv_jobs[0]["work_mode"] == "Hybrid"

    assert len(rm_jobs) == 1
    assert rm_jobs[0]["salary_information"] is None
    assert "AWS" in rm_jobs[0]["required_skills"]

    assert len(az_jobs) == 1
    assert az_jobs[0]["company_name"] == "Acme FinTech"


def test_r3_deduplication_partial_failure_and_expiry(r3_env):
    class _GreenhouseMock(JobProvider):
        @property
        def provider_name(self) -> str:
            return "greenhouse"

        async def health_check(self) -> bool:
            return True

        async def verify_listing_freshness(self, external_id: str) -> bool:
            return bool(external_id)

        def __init__(self, include_second: bool = True):
            self.include_second = include_second

        async def fetch_opportunities(self, **kwargs) -> List[Dict[str, Any]]:
            items = [
                {
                    "external_id": "gh-1",
                    "source_name": "Greenhouse (Stripe)",
                    "company_name": "Stripe Inc.",
                    "title": "Python Backend Developer",
                    "description": "Python, SQL, Docker microservice development.",
                    "location": "Remote",
                    "work_mode": "Remote",
                    "employment_type": "FULL_TIME",
                    "apply_url": "https://boards.greenhouse.io/stripe/jobs/1",
                    "posted_at": "2026-12-10T00:00:00Z",
                }
            ]
            if self.include_second:
                items.append(
                    {
                        "external_id": "gh-2",
                        "source_name": "Greenhouse (Stripe)",
                        "company_name": "Stripe Inc.",
                        "title": "Software Engineering Intern",
                        "description": "Python and Git summer internship.",
                        "location": "Bengaluru",
                        "work_mode": "Hybrid",
                        "employment_type": "INTERNSHIP",
                        "apply_url": "https://boards.greenhouse.io/stripe/jobs/2",
                        "posted_at": "2026-12-11T00:00:00Z",
                    }
                )
            return items

    class _LeverDuplicateAndFail(JobProvider):
        @property
        def provider_name(self) -> str:
            return "lever"

        async def health_check(self) -> bool:
            return not self.should_fail

        async def verify_listing_freshness(self, external_id: str) -> bool:
            return bool(external_id)

        def __init__(self, should_fail: bool = False):
            self.should_fail = should_fail

        async def fetch_opportunities(self, **kwargs) -> List[Dict[str, Any]]:
            if self.should_fail:
                raise RuntimeError("Lever upstream 503 timeout")
            return [
                {
                    # Same normalized company + title + employment type -> cross-source dedup drops duplicate
                    "external_id": "lv-dup",
                    "source_name": "Lever (Stripe)",
                    "company_name": "Stripe",
                    "title": "Python Backend Developer",
                    "description": "Duplicate cross-post for Python Backend Developer.",
                    "location": "Remote",
                    "work_mode": "Remote",
                    "employment_type": "FULL_TIME",
                    "apply_url": "https://jobs.lever.co/stripe/lv-dup",
                },
                {
                    "external_id": "lv-unique",
                    "source_name": "Lever (Spotify)",
                    "company_name": "Spotify",
                    "title": "Frontend Developer",
                    "description": "React and TypeScript web engineering.",
                    "location": "Remote",
                    "work_mode": "Remote",
                    "employment_type": "FULL_TIME",
                    "apply_url": "https://jobs.lever.co/spotify/lv-unique",
                },
            ]

    # Run 1: Both sources succeed -> cross-source duplicate omitted (3 unique active rows)
    res1 = asyncio.run(synchronize_live_opportunities(providers_override=[_GreenhouseMock(True), _LeverDuplicateAndFail(False)]))
    assert res1["ok"] is True
    assert res1["status"] == "SUCCESS"
    data1 = list_synced_opportunities(limit=50)
    assert data1["total"] == 3

    # Verify internship filter separates jobs vs internships strictly
    interns = list_synced_opportunities(employment_type="INTERNSHIP", limit=50)
    assert interns["total"] == 1
    assert interns["opportunities"][0]["job_title"] == "Software Engineering Intern"

    # Run 2: Lever fails AND gh-2 disappears from Greenhouse -> PARTIAL status, Lever's lv-unique stays ACTIVE, gh-2 becomes EXPIRED
    res2 = asyncio.run(synchronize_live_opportunities(providers_override=[_GreenhouseMock(False), _LeverDuplicateAndFail(True)]))
    assert res2["status"] == "PARTIAL"
    assert res2["expired_count"] >= 1

    active_after = list_synced_opportunities(include_expired=False, limit=50)
    assert active_after["total"] == 2  # gh-1 + lv-unique preserved cleanly despite Lever outage
    all_after = list_synced_opportunities(include_expired=True, limit=50)
    expired_rows = [o for o in all_after["opportunities"] if o["availability_status"] == "EXPIRED"]
    assert len(expired_rows) == 1
    assert expired_rows[0]["source_job_id"] == "gh-2"


def test_r3_protected_sync_endpoint_and_honest_failure_state(r3_env, monkeypatch):
    client = TestClient(app)

    # 1. Anonymous sync -> 401
    assert client.post("/api/v1/internal/jobs/sync").status_code == 401

    # 2. Learner or Recruiter -> 403
    learner_tok = _make_jwt(LEARNER_A, "learner_a@test.dev")
    recruiter_tok = _make_jwt(RECRUITER_1, "recruiter@test.dev")
    assert (
        client.post("/api/v1/internal/jobs/sync", headers={"Authorization": f"Bearer {learner_tok}"}).status_code
        == 403
    )
    assert (
        client.post("/api/v1/internal/jobs/sync", headers={"Authorization": f"Bearer {recruiter_tok}"}).status_code
        == 403
    )

    # 3. Failing external feeds -> honest FEED_UNAVAILABLE with zero fabricated fallback jobs
    async def _fail_fetch(self, **kwargs):
        raise RuntimeError("Upstream feed unreachable")

    monkeypatch.setattr("app.providers.job.GreenhouseJobAdapter.fetch_opportunities", _fail_fetch)
    monkeypatch.setattr("app.providers.job.LeverJobAdapter.fetch_opportunities", _fail_fetch)
    monkeypatch.setattr("app.providers.job.RemotiveJobAdapter.fetch_opportunities", _fail_fetch)

    admin_tok = _make_jwt(ADMIN_1, "admin@test.dev")
    sync_admin = client.post("/api/v1/internal/jobs/sync", headers={"Authorization": f"Bearer {admin_tok}"})
    assert sync_admin.status_code == 200
    assert sync_admin.json()["status"] == "FAILED"

    opps = client.get("/api/v1/r3/opportunities?bootstrap_if_empty=false")
    assert opps.status_code == 200
    assert opps.json()["feed_state"] == "FEED_UNAVAILABLE"
    assert opps.json()["opportunities"] == []

    # 4. Internal cron secret works cleanly
    sync_secret = client.post(
        "/api/v1/internal/jobs/sync",
        headers={"x-job-sync-secret": JOB_SECRET},
    )
    assert sync_secret.status_code == 200


def test_unified_matching_skills_provenance_and_unknown_neutrality(r3_env, monkeypatch):
    client = TestClient(app)
    tok = _make_jwt(LEARNER_A, "learner_a@test.dev")

    # Seed 2 synced opportunities with varied requirements (1 with unknown exp/edu, 1 with senior exp requirement)
    class _MatchSeed(JobProvider):
        @property
        def provider_name(self) -> str:
            return "greenhouse"

        async def health_check(self) -> bool:
            return True

        async def verify_listing_freshness(self, external_id: str) -> bool:
            return bool(external_id)

        async def fetch_opportunities(self, **kwargs) -> List[Dict[str, Any]]:
            return [
                {
                    "external_id": "m-1",
                    "source_name": "Greenhouse (OpenCo)",
                    "company_name": "OpenCo",
                    "title": "Python Backend Developer",
                    "description": "Work with Python, SQL, and Docker in our remote API team.",
                    "location": "Remote",
                    "work_mode": "Remote",
                    "employment_type": "FULL_TIME",
                    "experience_requirements": None,
                    "education_requirements": None,
                    "apply_url": "https://boards.greenhouse.io/openco/jobs/1",
                    "posted_at": "2026-12-12T00:00:00Z",
                },
                {
                    "external_id": "m-2",
                    "source_name": "Greenhouse (SeniorCo)",
                    "company_name": "SeniorCo",
                    "title": "Senior Python Architect",
                    "description": "Requires Python, SQL, Kubernetes and 6+ years of experience.",
                    "location": "New York",
                    "work_mode": "Onsite",
                    "employment_type": "FULL_TIME",
                    "experience_requirements": "6+ years of experience",
                    "education_requirements": "Master's in Computer Science",
                    "apply_url": "https://boards.greenhouse.io/seniorco/jobs/2",
                    "posted_at": "2026-12-01T00:00:00Z",
                },
            ]

    asyncio.run(synchronize_live_opportunities(providers_override=[_MatchSeed()]))

    # Upload resume & confirm skills including an extra skill ("react") not needed by Python roles
    resume_txt = "Learner A\nB.Tech Computer Science\n1 year experience\nSKILLS\nPython, SQL, React\n"
    parse_res = client.post(
        "/api/v1/r2/resume/parse",
        headers={"Authorization": f"Bearer {tok}"},
        files={"file": ("learner_a.txt", resume_txt.encode("utf-8"), "text/plain")},
    )
    assert parse_res.status_code == 200
    resume_id = parse_res.json()["resume_id"]

    # Confirm skills (even with duplicates sent, dedup handles them safely)
    conf_res = client.put(
        "/api/v1/r2/learner/skills",
        headers={"Authorization": f"Bearer {tok}"},
        json={
            "user_id": LEARNER_A,
            "mode": "replace",
            "skills": [
                {"skill_id": "python", "canonical_name": "Python", "category": "Programming Language", "source": "RESUME", "is_confirmed": True},
                {"skill_id": "python", "canonical_name": "Python", "category": "Programming Language", "source": "MANUAL", "is_confirmed": True},
                {"skill_id": "sql", "canonical_name": "SQL", "category": "Database", "source": "RESUME", "is_confirmed": True},
                {"skill_id": "react", "canonical_name": "React", "category": "Framework", "source": "RESUME", "is_confirmed": True},
            ],
        },
    )
    assert conf_res.status_code == 200

    # Set learner preferences & earn R1 badge for py-01 -> sets R1_VERIFIED evidence for Python
    client.put(
        "/api/v1/profile/preferences",
        headers={"Authorization": f"Bearer {tok}"},
        json={"user_id": LEARNER_A, "target_role_slug": "python-developer", "preferred_work_modes": ["Remote"]},
    )
    client.post(
        "/api/v1/r1/submit",
        headers={"Authorization": f"Bearer {tok}"},
        json={"user_id": LEARNER_A, "challenge_id": "py-01", "language": "python", "code": 'print("Hello, World!")'},
    )

    # Check provenance endpoint returns distinct 4 statuses
    sk_get = client.get(f"/api/v1/r2/learner/skills?user_id={LEARNER_A}", headers={"Authorization": f"Bearer {tok}"})
    assert sk_get.status_code == 200
    prov = sk_get.json()["provenance"]
    assert "python" in prov["r1_verified"]
    assert "sql" in prov["learner_confirmed"]

    # Check unified matching output
    match_res = client.post(
        "/api/v1/jobs/unified-match",
        headers={"Authorization": f"Bearer {tok}"},
        json={"user_id": LEARNER_A, "target_role_slug": "python-developer", "limit": 10},
    )
    assert match_res.status_code == 200
    data = match_res.json()
    assert data["feed_state"] == "LIVE_AVAILABLE"
    matches = data["matches"]
    assert len(matches) == 2

    open_co = next(m for m in matches if m["company_name"] == "OpenCo")
    senior_co = next(m for m in matches if m["company_name"] == "SeniorCo")

    assert open_co["match_score"] > senior_co["match_score"]
    # Unknown exp/edu must remain neutral (>= 10/15), not zeroed out
    assert open_co["breakdown"]["experience_education_15"] >= 10
    # Matched skills distinguish confirmed vs R1 verified
    matched_ids = {m["skill_id"]: m["origins"] for m in open_co["matched_skills"]}
    assert "python" in matched_ids and "R1_VERIFIED" in matched_ids["python"]
    assert "sql" in matched_ids
    # Missing Docker includes Learning Hub resource link
    missing_docker = next((m for m in open_co["missing_or_unconfirmed_skills"] if m["skill_id"] == "docker"), None)
    assert missing_docker is not None
    assert missing_docker["learning_resource"] is not None
    # Additional skills includes React
    add_ids = [a["skill_id"] for a in open_co["additional_skills"]]
    assert "react" in add_ids

    # Editable extraction update + cross-user IDOR guard
    upd = client.put(
        f"/api/v1/r2/resumes/{resume_id}/extracted",
        headers={"Authorization": f"Bearer {tok}"},
        json={
            "contact": {"name": "Learner A Updated", "email": "learner_a@test.dev"},
            "education": ["B.Tech Computer Science (2026)"],
            "experience": ["Python Intern (2025)"],
            "projects": ["Learn2Hire Resume Engine"],
            "certifications": ["AWS Cloud Practitioner"],
        },
    )
    assert upd.status_code == 200
    fetched = client.get("/api/v1/r2/resumes", headers={"Authorization": f"Bearer {tok}"})
    assert fetched.status_code == 200
    saved_rec = next(r for r in fetched.json()["resumes"] if r["resume_id"] == resume_id)
    assert saved_rec["contact"]["name"] == "Learner A Updated"
    assert saved_rec["certifications"] == ["AWS Cloud Practitioner"]

    tok_b = _make_jwt(LEARNER_B, "learner_b@test.dev")
    idor = client.put(
        f"/api/v1/r2/resumes/{resume_id}/extracted",
        headers={"Authorization": f"Bearer {tok_b}"},
        json={"certifications": ["Hacked Cert"]},
    )
    assert idor.status_code == 403
