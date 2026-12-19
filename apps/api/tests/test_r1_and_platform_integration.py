import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

API_ROOT = Path(__file__).resolve().parents[1]
if str(API_ROOT) not in sys.path:
    sys.path.insert(0, str(API_ROOT))

from app.main import app  # noqa: E402
from app.services.r1_challenge_bank import CHALLENGES_BY_ROLE, R1_ROLE_PATHWAYS  # noqa: E402
from app.services.r1_sandbox import execute_sandbox_tests  # noqa: E402


@pytest.fixture()
def isolated_env(tmp_path, monkeypatch):
    db_file = tmp_path / "l2h_master_test.db"
    monkeypatch.setenv("L2H_R2_DB_PATH", str(db_file))
    return db_file


def test_r1_three_roles_and_ten_sequential_challenges_each():
    assert [r["role_slug"] for r in R1_ROLE_PATHWAYS] == [
        "python-developer",
        "data-analyst",
        "ai-ml-engineer",
    ]
    for role in R1_ROLE_PATHWAYS:
        ch_list = CHALLENGES_BY_ROLE[role["role_slug"]]
        assert len(ch_list) == 10
        assert [c["sequence_number"] for c in ch_list] == list(range(1, 11))
        assert ch_list[0]["level_code"] == "LEVEL_1_BEGINNER"
        assert ch_list[-1]["level_code"] == "LEVEL_4_ADVANCED"


def test_r1_sandbox_security_limits_and_states():
    # 1. Hostile import blocked
    sec = execute_sandbox_tests("python", "import os\nprint(os.environ)", [{"name": "t", "stdin": "", "expected": ""}])
    assert sec["status"] == "RUNTIME_ERROR"
    assert sec["error_category"] == "SECURITY_VIOLATION"

    # 2. Empty code & syntax error
    empty_res = execute_sandbox_tests("python", "   ", [{"name": "t", "stdin": "", "expected": ""}])
    assert empty_res["status"] == "COMPILATION_ERROR"

    syntax_res = execute_sandbox_tests("python", "def broken(:\n  pass", [{"name": "t", "stdin": "", "expected": ""}])
    assert syntax_res["status"] == "COMPILATION_ERROR"

    # 3. Unsupported language
    lang_res = execute_sandbox_tests("ruby", "puts 'hi'", [{"name": "t", "stdin": "", "expected": ""}])
    assert lang_res["status"] == "COMPILATION_ERROR"

    # 4. Infinite loop -> TIME_LIMIT_EXCEEDED
    tle_res = execute_sandbox_tests("python", "while True:\n    pass\n", [{"name": "t", "stdin": "", "expected": ""}])
    assert tle_res["status"] == "TIME_LIMIT_EXCEEDED"

    # 5. Excessive output -> OUTPUT_LIMIT_EXCEEDED
    ole_res = execute_sandbox_tests("python", "print('A' * 25000)", [{"name": "t", "stdin": "", "expected": ""}])
    assert ole_res["status"] == "OUTPUT_LIMIT_EXCEEDED"


def test_r1_sequential_unlock_hidden_test_privacy_run_vs_submit_and_badges(isolated_env):
    client = TestClient(app)
    uid = "r1-student-1"

    # Hidden test strings must NEVER leak in challenge list or detail
    list_res = client.get(f"/api/v1/r1/roles/python-developer/challenges?user_id={uid}")
    assert list_res.status_code == 200
    challenges = list_res.json()["challenges"]
    assert challenges[0]["is_unlocked"] is True
    assert challenges[1]["is_unlocked"] is False
    assert "hidden_tests" not in challenges[0]

    detail_res = client.get(f"/api/v1/r1/challenges/py-02?user_id={uid}")
    assert detail_res.status_code == 200
    assert detail_res.json()["is_unlocked"] is False
    assert "hidden_tests" not in detail_res.json()["challenge"]

    # Locked challenge cannot be submitted (403 enforced server-side)
    locked_submit = client.post(
        "/api/v1/r1/submit",
        json={
            "user_id": uid,
            "challenge_id": "py-02",
            "language": "python",
            "code": "a,b=map(int,input().split());print(a+b)",
        },
    )
    assert locked_submit.status_code == 403

    # RUN on py-01 must NOT unlock py-02 or create badge/attempts
    run_res = client.post(
        "/api/v1/r1/run",
        json={
            "challenge_id": "py-01",
            "language": "python",
            "code": 'print("Hello, World!")',
        },
    )
    assert run_res.status_code == 200
    assert run_res.json()["passed_count"] == 1
    still_locked = client.get(f"/api/v1/r1/challenges/py-02?user_id={uid}").json()
    assert still_locked["is_unlocked"] is False

    # Wrong SUBMIT on py-01 saves failed attempt #1 without unlocking py-02
    wrong_sub = client.post(
        "/api/v1/r1/submit",
        json={"user_id": uid, "challenge_id": "py-01", "language": "python", "code": 'print("Wrong")'},
    )
    assert wrong_sub.status_code == 200
    assert wrong_sub.json()["passed"] is False
    assert wrong_sub.json()["attempt_number"] == 1
    assert wrong_sub.json()["badge_awarded"] is None

    # Correct SUBMIT on py-01 passes public + hidden tests, unlocks py-02, issues unique badge
    good_sub = client.post(
        "/api/v1/r1/submit",
        json={"user_id": uid, "challenge_id": "py-01", "language": "python", "code": 'print("Hello, World!")'},
    )
    assert good_sub.status_code == 200
    good_data = good_sub.json()
    assert good_data["passed"] is True
    assert good_data["score"] == 100
    assert good_data["attempt_number"] == 2
    assert good_data["badge_awarded"]["status"] == "EARNED"
    # Verify hidden tests report count/pass without leaking hidden stdin/expected strings
    assert good_data["hidden_summary"]["hidden_total"] == 1
    assert "stdin" not in str(good_data["hidden_summary"])
    assert "expected" not in str(good_data["hidden_summary"])

    # Duplicate SUBMIT does NOT issue duplicate badge
    dup_sub = client.post(
        "/api/v1/r1/submit",
        json={"user_id": uid, "challenge_id": "py-01", "language": "python", "code": 'print("Hello, World!")'},
    )
    assert dup_sub.status_code == 200
    assert dup_sub.json()["badge_awarded"] is None
    assert dup_sub.json()["attempt_number"] == 3

    # Independent progress: data-analyst still at seq 0 while python-developer unlocked py-02
    da_list = client.get(f"/api/v1/r1/roles/data-analyst/challenges?user_id={uid}").json()["challenges"]
    py_list = client.get(f"/api/v1/r1/roles/python-developer/challenges?user_id={uid}").json()["challenges"]
    assert py_list[1]["is_unlocked"] is True
    assert da_list[0]["is_unlocked"] is True
    assert da_list[1]["is_unlocked"] is False


def test_complete_end_to_end_platform_flow(isolated_env):
    client = TestClient(app)
    uid = "e2e-learner-001"

    # 1. R2 Resume Upload + Confirm Skills (Preserved R2)
    resume_txt = "Jane Doe\nB.Tech CSE\nSKILLS\nPython, SQL, Docker\n"
    r2_parse = client.post(
        "/api/v1/r2/resume/parse",
        files={"file": ("jane.txt", resume_txt.encode("utf-8"), "text/plain")},
        data={"user_id": uid},
    )
    assert r2_parse.status_code == 200
    extracted = r2_parse.json()["extracted_skills"]
    assert len(extracted) >= 3

    save_sk = client.put(
        "/api/v1/r2/learner/skills",
        json={"user_id": uid, "mode": "replace", "skills": extracted},
    )
    assert save_sk.status_code == 200

    # Set shared career preference
    pref_res = client.put(
        "/api/v1/profile/preferences",
        json={"user_id": uid, "target_role_slug": "python-developer", "preferred_work_modes": ["Remote"]},
    )
    assert pref_res.status_code == 200

    # 2. R1 Failed attempt triggers weak-area Learning Hub recommendation; Passed attempt earns badge
    fail_r1 = client.post(
        "/api/v1/r1/submit",
        json={"user_id": uid, "challenge_id": "py-01", "language": "python", "code": "print('nope')"},
    )
    assert fail_r1.status_code == 200
    assert fail_r1.json()["passed"] is False

    # 3. Learning Hub recommendations connect weak challenge & missing skills without awarding badges
    lh_recs = client.get(f"/api/v1/learning/recommendations?user_id={uid}&role_slug=python-developer")
    assert lh_recs.status_code == 200
    assert "py-01" in lh_recs.json()["weak_r1_challenge_ids"]
    first_topic = lh_recs.json()["recommendations"][0]

    lh_prog = client.post(
        "/api/v1/learning/progress",
        json={
            "user_id": uid,
            "topic_id": first_topic["topic_id"],
            "topic_title": first_topic["topic_title"],
            "related_skill": first_topic["skill"],
            "role_slug": "python-developer",
            "status": "COMPLETED",
        },
    )
    assert lh_prog.status_code == 200
    assert lh_prog.json()["awards_r1_badge"] is False
    # Confirm no false badge created
    assert len(client.get(f"/api/v1/r1/portfolio?user_id={uid}").json()["badges"]) == 0

    # Retry py-01 cleanly and pass
    pass_r1 = client.post(
        "/api/v1/r1/submit",
        json={"user_id": uid, "challenge_id": "py-01", "language": "python", "code": 'print("Hello, World!")'},
    )
    assert pass_r1.json()["passed"] is True
    assert len(client.get(f"/api/v1/r1/portfolio?user_id={uid}").json()["badges"]) == 1

    # 4. Interview Simulator start + evaluate + history
    int_start = client.post(
        "/api/v1/interview/start",
        json={"user_id": uid, "role_slug": "python-developer", "interview_type": "FULL_MOCK", "stage_level": "Full Mock"},
    )
    assert int_start.status_code == 200
    qs = int_start.json()["questions"]
    assert len(qs) >= 3

    int_eval = client.post(
        "/api/v1/interview/evaluate",
        json={
            "user_id": uid,
            "role_slug": "python-developer",
            "interview_type": "FULL_MOCK",
            "stage_level": "Full Mock",
            "answers": [
                {
                    "question_id": qs[0]["id"],
                    "prompt": qs[0]["prompt"],
                    "answer_text": "Python lists preserve order with O(n) scan while dicts provide O(1) hash key-value lookup for fast mutable indexing and caching.",
                }
            ],
        },
    )
    assert int_eval.status_code == 200
    assert int_eval.json()["overall_score"] >= 50
    assert client.get(f"/api/v1/interview/history?user_id={uid}").json()["count"] == 1

    # 5. Unified 5-Factor Job Matching (via deterministic R3 synced store)
    import asyncio
    from app.providers.job import JobProvider
    from app.services.r3_sync import synchronize_live_opportunities

    class _SeedProvider(JobProvider):
        @property
        def provider_name(self) -> str:
            return "greenhouse"

        async def health_check(self) -> bool:
            return True

        async def verify_listing_freshness(self, external_id: str) -> bool:
            return bool(external_id)

        async def fetch_opportunities(self, **kwargs):
            return [
                {
                    "external_id": "gh-py-e2e-1",
                    "source": "greenhouse",
                    "source_name": "Greenhouse (Test)",
                    "company_name": "Stripe",
                    "title": "Python Backend Developer",
                    "description": "Build FastAPI and Python microservices backed by PostgreSQL, SQL, and Docker.",
                    "location": "Remote",
                    "work_mode": "Remote",
                    "employment_type": "FULL_TIME",
                    "apply_url": "https://boards.greenhouse.io/example/jobs/1",
                }
            ]

    asyncio.run(synchronize_live_opportunities(providers_override=[_SeedProvider()]))

    match_res = client.post(
        "/api/v1/jobs/unified-match",
        json={"user_id": uid, "target_role_slug": "python-developer", "limit": 5},
    )
    assert match_res.status_code == 200
    matches = match_res.json()["matches"]
    assert len(matches) >= 1
    top_job = matches[0]
    assert "breakdown" in top_job

    # 6. Application Tracker (SAVED -> APPLIED -> ASSESSMENT -> INTERVIEW)
    save_app = client.post(
        "/api/v1/applications",
        json={
            "user_id": uid,
            "job_id": top_job["job_id"],
            "company_name": top_job["company_name"],
            "job_title": top_job["job_title"],
            "role_slug": "python-developer",
            "status": "SAVED",
        },
    )
    assert save_app.status_code == 200
    upd_app = client.post(
        "/api/v1/applications",
        json={
            "user_id": uid,
            "job_id": top_job["job_id"],
            "status": "INTERVIEW",
            "interview_date": "2026-12-25",
            "reminder_at": "2026-12-24 10:00",
            "notes": "Prepare Python dictionary & FastAPI questions.",
        },
    )
    assert upd_app.status_code == 200
    assert upd_app.json()["application"]["status"] == "INTERVIEW"
    assert len(upd_app.json()["application"]["history"]) == 2

    # 7. Unified Career Dashboard State
    unified = client.get(f"/api/v1/profile/unified?user_id={uid}")
    assert unified.status_code == 200
    u_data = unified.json()
    assert u_data["r2"]["resume_status"] == "PARSED"
    assert len(u_data["r2"]["learner_confirmed_skills"]) >= 3
    assert u_data["r1"]["total_completed_challenges"] == 1
    assert len(u_data["r1"]["badges"]) == 1
    assert u_data["learning_hub"]["completed_count"] == 1
    assert u_data["interview_simulator"]["total_sessions"] == 1
    assert u_data["applications"]["total"] == 1
    assert len(u_data["applications"]["upcoming_interviews"]) == 1


def test_profile_details_completion_and_jwt_ownership_guard(isolated_env, monkeypatch):
    import base64
    import hashlib
    import hmac
    import json
    import time

    secret = "test-jwt-secret-key"
    monkeypatch.setattr("app.core.auth.settings.SUPABASE_JWT_SECRET", secret)

    def make_jwt(sub_email: str) -> str:
        def b64(obj: dict) -> str:
            raw = json.dumps(obj, separators=(",", ":")).encode("utf-8")
            return base64.urlsafe_b64encode(raw).decode("utf-8").rstrip("=")

        hdr = b64({"alg": "HS256", "typ": "JWT"})
        pld = b64({"email": sub_email, "exp": int(time.time()) + 3600})
        sig = base64.urlsafe_b64encode(
            hmac.new(secret.encode("utf-8"), f"{hdr}.{pld}".encode("utf-8"), hashlib.sha256).digest()
        ).decode("utf-8").rstrip("=")
        return f"{hdr}.{pld}.{sig}"

    client = TestClient(app)
    alice = "alice@example.com"
    alice_headers = {"Authorization": f"Bearer {make_jwt(alice)}"}

    # Cross-user spoofing via query param or body must return 403
    spoof_get = client.get("/api/v1/profile/unified?user_id=bob@example.com", headers=alice_headers)
    assert spoof_get.status_code == 403

    spoof_put = client.put(
        "/api/v1/profile/details",
        headers=alice_headers,
        json={"user_id": "bob@example.com", "full_name": "Mallory"},
    )
    assert spoof_put.status_code == 403

    # Legitimate authenticated profile + education + preferences update
    det_res = client.put(
        "/api/v1/profile/details",
        headers=alice_headers,
        json={
            "full_name": "Alice Learner",
            "headline": "Python & Backend Engineer",
            "bio": "Building reliable APIs and passing coding challenges.",
            "phone": "+91 90000 11111",
            "location": "Chennai, India",
            "education": [
                {
                    "institution": "Anna University",
                    "degree": "B.Tech",
                    "department": "Computer Science",
                    "graduation_year": 2026,
                    "cgpa": "8.9",
                }
            ],
        },
    )
    assert det_res.status_code == 200
    assert det_res.json()["profile"]["full_name"] == "Alice Learner"

    pref_res = client.put(
        "/api/v1/profile/preferences",
        headers=alice_headers,
        json={
            "target_role_slug": "python-developer",
            "preferred_locations": ["Chennai", "Remote"],
            "preferred_work_modes": ["Remote", "Hybrid"],
            "profile_visibility": "RECRUITER_OPT_IN",
        },
    )
    assert pref_res.status_code == 200

    uni = client.get("/api/v1/profile/unified", headers=alice_headers)
    assert uni.status_code == 200
    body = uni.json()
    assert body["user_id"] == alice
    assert body["profile"]["education"][0]["institution"] == "Anna University"
    assert body["preferences"]["profile_visibility"] == "RECRUITER_OPT_IN"
    assert body["profile_completion_pct"] >= 60
