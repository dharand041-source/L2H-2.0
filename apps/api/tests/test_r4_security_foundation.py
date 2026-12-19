"""
Phase 1 R4 Security Foundation Verification Suite.

Tests real server-side controls with 4 distinct synthetic identities:
- Learner A (UUID sub)
- Learner B (UUID sub)
- Recruiter (trusted server role 'recruiter')
- Admin (trusted server role 'admin')
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import time
from pathlib import Path

import pymupdf
import pytest
from fastapi import HTTPException, Request
from fastapi.testclient import TestClient

from app.core.rate_limit import check_rate_limit
from app.main import app
from app.services.platform_store import set_trusted_user_role
from app.services.resume_storage import create_signed_download_token

SECRET = "r4-test-jwt-secret-2026"
LEARNER_A = "11111111-1111-4111-8111-111111111111"
LEARNER_B = "22222222-2222-4222-8222-222222222222"
RECRUITER_1 = "33333333-3333-4333-8333-333333333333"
ADMIN_1 = "44444444-4444-4444-8444-444444444444"


def _make_jwt(sub: str, email: str, exp_offset: int = 3600, secret: str = SECRET) -> str:
    def b64(obj: dict) -> str:
        raw = json.dumps(obj, separators=(",", ":")).encode("utf-8")
        return base64.urlsafe_b64encode(raw).decode("utf-8").rstrip("=")

    hdr = b64({"alg": "HS256", "typ": "JWT"})
    pld = b64({"sub": sub, "email": email, "exp": int(time.time()) + exp_offset})
    sig = base64.urlsafe_b64encode(
        hmac.new(secret.encode("utf-8"), f"{hdr}.{pld}".encode("utf-8"), hashlib.sha256).digest()
    ).decode("utf-8").rstrip("=")
    return f"{hdr}.{pld}.{sig}"


def _make_pdf_bytes(text: str) -> bytes:
    doc = pymupdf.open()
    page = doc.new_page()
    page.insert_text((72, 72), text)
    data = doc.tobytes()
    doc.close()
    return data


@pytest.fixture()
def r4_env(tmp_path, monkeypatch):
    db_file = tmp_path / "l2h_r4_test.db"
    monkeypatch.setenv("L2H_R2_DB_PATH", str(db_file))
    monkeypatch.setattr("app.core.auth.settings.SUPABASE_JWT_SECRET", SECRET)
    monkeypatch.setattr("app.core.auth.settings.L2H_REQUIRE_AUTH", True)
    monkeypatch.setattr("app.core.auth.settings.SUPABASE_URL", None)
    monkeypatch.setattr("app.services.resume_storage.settings.SUPABASE_URL", None)
    monkeypatch.setattr("app.services.resume_storage.settings.SUPABASE_SERVICE_ROLE_KEY", None)

    set_trusted_user_role(RECRUITER_1, "recruiter", "test-seed")
    set_trusted_user_role(ADMIN_1, "admin", "test-seed")
    return db_file


def test_r4_auth_and_forged_jwt_rejection(r4_env):
    client = TestClient(app)

    # Unauthenticated calls fail safely with 401
    assert client.get("/api/v1/portfolio/sharing").status_code == 401
    assert client.get("/api/v1/admin/audit-logs").status_code == 401
    assert client.get("/api/v1/r2/resumes").status_code == 401

    # Tampered signature -> 401
    bad_tok = _make_jwt(LEARNER_A, "a@test.dev", secret="wrong-secret")
    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {bad_tok}"}).status_code == 401

    # Expired token -> 401
    exp_tok = _make_jwt(LEARNER_A, "a@test.dev", exp_offset=-60)
    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {exp_tok}"}).status_code == 401


def test_r4_private_resume_upload_magic_bytes_and_owner_only_download(r4_env):
    client = TestClient(app)
    h_a = {"Authorization": f"Bearer {_make_jwt(LEARNER_A, 'learnerA@test.dev')}"}
    h_b = {"Authorization": f"Bearer {_make_jwt(LEARNER_B, 'learnerB@test.dev')}"}
    h_rec = {"Authorization": f"Bearer {_make_jwt(RECRUITER_1, 'recruiter@test.dev')}"}
    h_adm = {"Authorization": f"Bearer {_make_jwt(ADMIN_1, 'admin@test.dev')}"}

    # Magic-byte mismatch (PE executable disguised as .pdf) -> 400 CORRUPTED
    spoof_pdf = client.post(
        "/api/v1/r2/resume/parse",
        headers=h_a,
        files={"file": ("evil.pdf", b"MZ\x90\x00not-a-pdf", "application/pdf")},
    )
    assert spoof_pdf.status_code == 400
    assert spoof_pdf.json()["detail"]["status"] == "CORRUPTED"

    # Learner A uploads genuine PDF resume -> private storage resumes/{uid}/{resume_id}/...
    pdf_bytes = _make_pdf_bytes("Learner A\nSKILLS\nPython, SQL, FastAPI, Docker\nPROJECTS\n- Built API gateway handling 500 requests/s")
    up = client.post(
        "/api/v1/r2/resume/parse",
        headers=h_a,
        files={"file": ("../../etc/learner_a.pdf", pdf_bytes, "application/pdf")},
    )
    assert up.status_code == 200
    data = up.json()
    resume_id = data["resume_id"]
    assert data["storage_path"].startswith(f"resumes/{LEARNER_A}/{resume_id}/")
    assert ".." not in data["storage_path"]

    # Learner B trying to upload resume under Learner A's user_id -> 403
    idor_upload = client.post(
        "/api/v1/r2/resume/parse",
        headers=h_b,
        data={"user_id": LEARNER_A},
        files={"file": ("spoof.pdf", pdf_bytes, "application/pdf")},
    )
    assert idor_upload.status_code == 403

    # Learner A gets 60s signed download URL and downloads own binary
    dl_meta = client.get(f"/api/v1/r2/resumes/{resume_id}/download-url", headers=h_a)
    assert dl_meta.status_code == 200
    assert dl_meta.json()["expires_in_seconds"] == 60
    dl_url = dl_meta.json()["download_url"]
    dl_bin = client.get(dl_url)
    assert dl_bin.status_code == 200
    assert dl_bin.content == pdf_bytes
    assert "no-store" in dl_bin.headers.get("cache-control", "")

    # Learner B, Recruiter, and Admin are all DENIED from Learner A's original private resume
    assert client.get(f"/api/v1/r2/resumes/{resume_id}/download-url", headers=h_b).status_code == 403
    assert client.get(f"/api/v1/r2/resumes/{resume_id}/download-url", headers=h_rec).status_code == 403
    assert client.get(f"/api/v1/r2/resumes/{resume_id}/download-url", headers=h_adm).status_code == 403
    assert client.get(f"/api/v1/r2/resumes/{resume_id}/download", headers=h_b).status_code == 403
    assert client.get(f"/api/v1/r2/resumes/{resume_id}/download?token=bad.token").status_code == 403

    # Expired signed token rejected
    bad_exp_tok, _ = create_signed_download_token(resume_id, LEARNER_A, data["storage_path"], ttl_seconds=60)
    parts = bad_exp_tok.split(".")
    assert client.get(f"/api/v1/r2/resumes/{resume_id}/download?token=1000.{parts[1]}").status_code == 403


def test_r4_portfolio_sharing_revocation_rbac_and_audit_logs(r4_env):
    client = TestClient(app)
    h_a = {"Authorization": f"Bearer {_make_jwt(LEARNER_A, 'learnerA@test.dev')}"}
    h_b = {"Authorization": f"Bearer {_make_jwt(LEARNER_B, 'learnerB@test.dev')}"}
    h_rec = {"Authorization": f"Bearer {_make_jwt(RECRUITER_1, 'recruiter@test.dev')}"}
    h_adm = {"Authorization": f"Bearer {_make_jwt(ADMIN_1, 'admin@test.dev')}"}

    # Learner A populates private profile + contact details
    assert (
        client.put(
            "/api/v1/profile/details",
            headers=h_a,
            json={
                "full_name": "Alice Verified",
                "headline": "Backend Python Developer",
                "bio": "Focused on secure APIs and automated verification.",
                "phone": "+91-99999-88888",
                "location": "Chennai, India",
            },
        ).status_code
        == 200
    )

    # Learner B IDOR attempt -> 403
    assert client.get(f"/api/v1/profile/unified?user_id={LEARNER_A}", headers=h_b).status_code == 403

    # Learner A attempts self-elevation -> 403
    esc = client.put("/api/v1/profile/role", headers=h_a, json={"role": "admin"})
    assert esc.status_code == 403

    # Learner and Recruiter denied from Admin endpoints -> 403
    assert client.get("/api/v1/admin/audit-logs", headers=h_a).status_code == 403
    assert client.get("/api/v1/admin/audit-logs", headers=h_rec).status_code == 403
    assert client.post("/api/v1/admin/roles", headers=h_a, json={"target_user_id": LEARNER_A, "role": "admin"}).status_code == 403

    # Default sharing is PRIVATE -> Recruiter denied
    assert client.put("/api/v1/portfolio/sharing", headers=h_a, json={"visibility": "PRIVATE"}).status_code == 200
    assert client.get(f"/api/v1/portfolio/shared/{LEARNER_A}", headers=h_rec).status_code == 403

    # Enable RECRUITER_SHARED without contact info
    share_res = client.put(
        "/api/v1/portfolio/sharing",
        headers=h_a,
        json={
            "visibility": "RECRUITER_SHARED",
            "share_verified_skills": True,
            "share_projects_achievements": True,
            "share_contact_info": False,
        },
    )
    assert share_res.status_code == 200
    slug = share_res.json()["sharing"]["share_slug"]

    # Recruiter can view shared portfolio, WITHOUT private resume or unshared contact info
    rec_view = client.get(f"/api/v1/portfolio/shared/{slug}", headers=h_rec)
    assert rec_view.status_code == 200
    body = rec_view.json()
    assert body["profile"]["full_name"] == "Alice Verified"
    assert body["profile"]["contact"] is None
    assert body["private_resume_included"] is False

    # Learner B still cannot view Learner A's portfolio -> 403
    assert client.get(f"/api/v1/portfolio/shared/{slug}", headers=h_b).status_code == 403

    # Explicit contact opt-in reveals contact info to Recruiter
    assert client.put("/api/v1/portfolio/sharing", headers=h_a, json={"share_contact_info": True}).status_code == 200
    rec_view_contact = client.get(f"/api/v1/portfolio/shared/{slug}", headers=h_rec)
    assert rec_view_contact.status_code == 200
    assert rec_view_contact.json()["profile"]["contact"]["phone"] == "+91-99999-88888"

    # Learner A revokes sharing -> subsequent Recruiter access immediately denied (403)
    assert client.post("/api/v1/portfolio/sharing/revoke", headers=h_a).status_code == 200
    assert client.get(f"/api/v1/portfolio/shared/{slug}", headers=h_rec).status_code == 403

    # Admin can inspect security audit logs (with zero leaked secrets/raw resume text)
    logs_res = client.get("/api/v1/admin/audit-logs?limit=50", headers=h_adm)
    assert logs_res.status_code == 200
    actions = {item["action"] for item in logs_res.json()["logs"]}
    assert "ROLE_ESCALATION_ATTEMPT" in actions
    assert "RBAC_FORBIDDEN" in actions
    assert "PORTFOLIO_SHARING_REVOKED" in actions
    assert "IDOR_USER_IMPERSONATION_ATTEMPT" in actions


def test_r4_rate_limiter_and_migration_013_guards():
    scope = {"type": "http", "headers": [], "client": ("10.0.0.99", 1234)}
    req = Request(scope)
    check_rate_limit(req, scope="unit-rl", max_requests=2)
    check_rate_limit(req, scope="unit-rl", max_requests=2)
    with pytest.raises(HTTPException) as exc:
        check_rate_limit(req, scope="unit-rl", max_requests=2)
    assert exc.value.status_code == 429

    mig_path = Path(__file__).resolve().parents[3] / "packages" / "database" / "migrations" / "013_r4_security_storage_portfolio_audit.sql"
    sql = mig_path.read_text(encoding="utf-8")
    for required_token in (
        "prevent_profile_role_escalation",
        "prevent_employer_self_verification",
        "ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY",
        "storage.buckets",
        "CREATE TABLE IF NOT EXISTS public.portfolio_shares",
        "Admins read platform_audit_logs",
    ):
        assert required_token in sql
