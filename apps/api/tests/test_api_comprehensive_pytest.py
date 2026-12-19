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
