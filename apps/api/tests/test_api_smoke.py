from uuid import UUID
from datetime import datetime
from fastapi.testclient import TestClient
from app.main import app
from app.schemas.domain_schemas import (
    CareerRoleRead,
    CareerTrack,
)
from app.providers.ai import MockAIAdapter
from app.providers.job import RemotiveJobAdapter

client = TestClient(app)


def test_career_schema_validation():
    role = CareerRoleRead(
        id=UUID("50000000-0000-0000-0000-000000000001"),
        category_id=UUID("30000000-0000-0000-0000-000000000001"),
        name="Full Stack Developer",
        slug="full-stack-developer",
        description="Comprehensive web application engineer.",
        track=CareerTrack.TECHNICAL,
        industry="Technology",
        average_salary_usd=105000.0,
        market_demand="VERY_HIGH",
        tasks=["API design", "React UI"],
        education_requirements=["CS Degree"],
        source="ESCO",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    assert role.name == "Full Stack Developer"
    assert role.track == CareerTrack.TECHNICAL


def test_mock_ai_adapter():
    ai = MockAIAdapter()
    assert ai.provider_name == "MOCK_AI"


def test_job_adapter():
    job_provider = RemotiveJobAdapter()
    assert job_provider.provider_name == "REMOTIVE"


def test_api_health_and_careers_filtering():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"

    tech = client.get("/api/v1/careers?track=TECHNICAL")
    assert tech.status_code == 200
    assert all(r["track"] == "TECHNICAL" for r in tech.json())

    search = client.get("/api/v1/careers?q=machine")
    assert search.status_code == 200
    assert any("Machine Learning" in r["name"] for r in search.json())


def test_assessment_scoring_is_not_hardcoded():
    res = client.post(
        "/api/v1/assessments/submit",
        json={
            "attempt_id": "10000000-0000-0000-0000-000000000001",
            "answers": [
                {
                    "question_id": "70000000-0000-0000-0000-000000000001",
                    "user_answer": "WRONG_OPTION",
                    "time_spent_seconds": 10,
                }
            ],
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["score"] == 0.0
    assert data["passed"] is False


def test_code_execute_never_runs_untrusted_code():
    bad = client.post("/api/v1/assessments/execute-code", json={"code": "import os\nos.system('id')"})
    assert bad.status_code == 200
    assert bad.json()["status"] == "SECURITY_VIOLATION"

    safe = client.post("/api/v1/assessments/execute-code", json={"code": "const x = 1 + 1;"})
    assert safe.status_code == 200
    assert safe.json()["status"] == "CLIENT_SANDBOX_REQUIRED"


def test_coach_status_and_eligibility():
    status = client.get("/api/v1/coach/status")
    assert status.status_code == 200
    assert "configured" in status.json()

    elig = client.get("/api/v1/opportunities/eligibility/80000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002?skills=JavaScript,React")
    assert elig.status_code == 200
    assert elig.json()["match_score"] == 50.0
