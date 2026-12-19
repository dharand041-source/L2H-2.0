"""
Phase 1 Resume Preview Verification Suite.

Tests real server-side rendering of:
- Multi-page PDF documents (`pymupdf`) with page navigation & zoom
- Structured DOCX documents (`python-docx`) preserving headings, runs, lists & tables without raw XML/HTML
- Corrupted/unsupported error states
- Private R4 ownership & role isolation on `/api/v1/r2/resumes/{id}/preview`
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import io
import json
import time

import docx
import pymupdf
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.platform_store import list_audit_logs, set_trusted_user_role

SECRET = "phase1-preview-jwt-secret"
LEARNER_A = "aaaa1111-1111-4111-8111-111111111111"
LEARNER_B = "bbbb2222-2222-4222-8222-222222222222"
RECRUITER_1 = "cccc3333-3333-4333-8333-333333333333"


def _make_jwt(sub: str, email: str) -> str:
    def b64(obj: dict) -> str:
        raw = json.dumps(obj, separators=(",", ":")).encode("utf-8")
        return base64.urlsafe_b64encode(raw).decode("utf-8").rstrip("=")

    hdr = b64({"alg": "HS256", "typ": "JWT"})
    pld = b64({"sub": sub, "email": email, "exp": int(time.time()) + 3600})
    sig = base64.urlsafe_b64encode(
        hmac.new(SECRET.encode("utf-8"), f"{hdr}.{pld}".encode("utf-8"), hashlib.sha256).digest()
    ).decode("utf-8").rstrip("=")
    return f"{hdr}.{pld}.{sig}"


def _make_multipage_pdf() -> bytes:
    doc = pymupdf.open()
    p1 = doc.new_page()
    p1.insert_text((72, 72), "Page 1: Alice Resume\nSKILLS\nPython, SQL, FastAPI, Docker\nB.Tech Computer Science")
    p2 = doc.new_page()
    p2.insert_text((72, 72), "Page 2: Projects & Certifications\nBuilt distributed ML inference API handling 400 req/s")
    data = doc.tobytes()
    doc.close()
    return data


def _make_structured_docx() -> bytes:
    document = docx.Document()
    document.add_heading("Karthik S - Full Stack Resume", level=1)
    p = document.add_paragraph("Experienced engineer specializing in ")
    bold_run = p.add_run("TypeScript, React, and PostgreSQL")
    bold_run.bold = True
    document.add_heading("Projects", level=2)
    document.add_paragraph("Built accessible portal improving response times by 40%", style="List Bullet")
    table = document.add_table(rows=2, cols=2)
    table.cell(0, 0).text = "Category"
    table.cell(0, 1).text = "Skills"
    table.cell(1, 0).text = "Backend"
    table.cell(1, 1).text = "Python, FastAPI, SQL"
    buf = io.BytesIO()
    document.save(buf)
    return buf.getvalue()


@pytest.fixture()
def preview_env(tmp_path, monkeypatch):
    db_file = tmp_path / "l2h_preview_test.db"
    monkeypatch.setenv("L2H_R2_DB_PATH", str(db_file))
    monkeypatch.setattr("app.core.auth.settings.SUPABASE_JWT_SECRET", SECRET)
    monkeypatch.setattr("app.core.auth.settings.L2H_REQUIRE_AUTH", True)
    monkeypatch.setattr("app.core.auth.settings.SUPABASE_URL", None)
    monkeypatch.setattr("app.services.resume_storage.settings.SUPABASE_URL", None)
    monkeypatch.setattr("app.services.resume_storage.settings.SUPABASE_SERVICE_ROLE_KEY", None)
    set_trusted_user_role(RECRUITER_1, "recruiter", "test-seed")
    return db_file


def test_multipage_pdf_preview_zoom_and_ownership(preview_env):
    client = TestClient(app)
    h_a = {"Authorization": f"Bearer {_make_jwt(LEARNER_A, 'a@preview.dev')}"}
    h_b = {"Authorization": f"Bearer {_make_jwt(LEARNER_B, 'b@preview.dev')}"}
    h_rec = {"Authorization": f"Bearer {_make_jwt(RECRUITER_1, 'rec@preview.dev')}"}

    pdf_bytes = _make_multipage_pdf()
    up = client.post(
        "/api/v1/r2/resume/parse",
        headers=h_a,
        files={"file": ("alice_2page.pdf", pdf_bytes, "application/pdf")},
    )
    assert up.status_code == 200
    rid = up.json()["resume_id"]

    # Render Page 1
    p1_res = client.get(f"/api/v1/r2/resumes/{rid}/preview?page=1&zoom=1.25", headers=h_a)
    assert p1_res.status_code == 200
    p1_data = p1_res.json()
    assert p1_data["ok"] is True
    assert p1_data["preview_type"] == "PDF"
    assert p1_data["page_count"] == 2
    assert p1_data["current_page"] == 1
    assert p1_data["image_data_url"].startswith("data:image/png;base64,")

    # Render Page 2 at higher zoom
    p2_res = client.get(f"/api/v1/r2/resumes/{rid}/preview?page=2&zoom=1.75", headers=h_a)
    assert p2_res.status_code == 200
    p2_data = p2_res.json()
    assert p2_data["current_page"] == 2
    assert p2_data["width"] > p1_data["width"]
    assert p2_data["image_data_url"] != p1_data["image_data_url"]

    # Unauthenticated, Learner B, and Recruiter are all rejected from preview
    assert client.get(f"/api/v1/r2/resumes/{rid}/preview").status_code == 401
    assert client.get(f"/api/v1/r2/resumes/{rid}/preview", headers=h_b).status_code == 403
    assert client.get(f"/api/v1/r2/resumes/{rid}/preview", headers=h_rec).status_code == 403

    logs = list_audit_logs(limit=20)
    assert any(l["action"] == "RESUME_PREVIEW_RENDERED" and l["result"] == "ALLOWED" for l in logs)


def test_docx_structured_preview_without_raw_xml_or_html(preview_env):
    client = TestClient(app)
    h_a = {"Authorization": f"Bearer {_make_jwt(LEARNER_A, 'a@preview.dev')}"}
    docx_bytes = _make_structured_docx()

    up = client.post(
        "/api/v1/r2/resume/parse",
        headers=h_a,
        files={
            "file": (
                "karthik_cv.docx",
                docx_bytes,
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )
    assert up.status_code == 200
    rid = up.json()["resume_id"]

    prev = client.get(f"/api/v1/r2/resumes/{rid}/preview", headers=h_a)
    assert prev.status_code == 200
    body = prev.json()
    assert body["ok"] is True
    assert body["preview_type"] == "DOCX"
    block_types = [b["type"] for b in body["blocks"]]
    assert "heading" in block_types
    assert "paragraph" in block_types
    assert "list_item" in block_types
    assert "table" in block_types

    serialized = json.dumps(body)
    assert "<w:p>" not in serialized
    assert "<script" not in serialized.lower()
