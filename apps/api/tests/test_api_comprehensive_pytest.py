from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_api_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body.get("status") in {"ok", "healthy"}


def test_career_roles_endpoint_returns_catalog():
    res = client.get("/api/v1/r2/career-roles")
    assert res.status_code == 200
    data = res.json()
    roles = data if isinstance(data, list) else data.get("roles", [])
    assert len(roles) >= 10


def test_events_query_validation_rejects_out_of_range_limit():
    res = client.get("/api/v1/events?limit=999")
    assert res.status_code == 422


def test_events_filters_and_sources_status_schemas():
    filters_res = client.get("/api/v1/events/filters")
    assert filters_res.status_code == 200
    filters_body = filters_res.json()
    assert "roles" in filters_body
    assert len(filters_body["roles"]) >= 17
    assert "event_types" in filters_body

    status_res = client.get("/api/v1/events/sources/status")
    assert status_res.status_code == 200
    status_body = status_res.json()
    assert "sources" in status_body
    assert isinstance(status_body["sources"], list)


def test_rate_limiter_enforces_limit_and_resets_cleanly():
    from starlette.requests import Request
    import pytest
    from fastapi import HTTPException
    from app.core.rate_limit import check_rate_limit, reset_rate_limits

    reset_rate_limits("unit_test_scope")
    scope_req = Request({"type": "http", "headers": [], "client": ("127.0.0.1", 12345)})

    rem1, lim1 = check_rate_limit(scope_req, scope="unit_test_scope", max_requests=2)
    assert lim1 == 2 and rem1 == 1
    rem2, _ = check_rate_limit(scope_req, scope="unit_test_scope", max_requests=2)
    assert rem2 == 0

    with pytest.raises(HTTPException) as exc_info:
        check_rate_limit(scope_req, scope="unit_test_scope", max_requests=2)
    assert exc_info.value.status_code == 429
    assert "Retry-After" in (exc_info.value.headers or {})
    reset_rate_limits("unit_test_scope")


def test_matching_engine_pre_normalization_consistency_and_edge_cases():
    from app.r2.matching_engine import compare_resume_against_jobs, match_learner_to_job

    skills = ["Python", "FastAPI", "SQL", "React", "Docker"]
    jobs = [
        {
            "job_id": "j1",
            "job_title": "Full-Stack Engineer",
            "required_skills": ["Python", "FastAPI", "React", "SQL"],
            "preferred_skills": ["Docker"],
        },
        {
            "job_id": "j2",
            "job_title": "Empty Skill Job",
            "required_skills": [],
            "preferred_skills": [],
        },
    ]

    compared = compare_resume_against_jobs(skills, jobs)
    single_j1 = match_learner_to_job(skills, jobs[0])
    assert compared[0]["job_id"] == "j1"
    assert compared[0]["match_score"] == single_j1["match_score"]
    assert compared[1]["status"] == "INSUFFICIENT_DATA"
    assert compared[1]["match_score"] is None

    empty_res = match_learner_to_job([], jobs[0])
    assert empty_res["match_score"] == 0
