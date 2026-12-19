"""
Private Resume Storage & Short-Lived Signed Download Service (R4).

- Stores uploaded binaries privately under `resumes/{user_id}/{resume_id}/{safe_filename}`
  in Supabase Storage (when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are configured)
  or server-private local storage alongside `L2H_R2_DB_PATH` (never under webroot).
- Generates short-lived (60s) signed download URLs / HMAC tokens strictly for the
  verified resume owner. Never exposes permanent public links.
"""

from __future__ import annotations

import hashlib
import hmac
import os
import re
import time
from pathlib import Path
from typing import Optional, Tuple

import httpx

from app.core.config import settings

DEFAULT_DB_PATH = Path(__file__).resolve().parents[2] / "data" / "l2h_phase2.db"
RESUME_BUCKET = "resumes"
DEFAULT_SIGNED_TTL_SECONDS = 60


def _signing_secret() -> bytes:
    raw = (
        settings.L2H_RESUME_SIGNING_SECRET
        or settings.SUPABASE_SERVICE_ROLE_KEY
        or settings.SUPABASE_JWT_SECRET
        or "l2h-local-dev-resume-signing-secret"
    )
    return raw.encode("utf-8")


def sanitize_path_segment(value: str, fallback: str = "item") -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9._-]+", "_", (value or "").strip()).strip("._")
    return cleaned[:100] or fallback


def sanitize_filename(filename: str) -> str:
    base = Path(filename or "resume.pdf").name
    cleaned = re.sub(r"[^a-zA-Z0-9._-]+", "_", base).strip("._")
    return cleaned[:120] or "resume.pdf"


def build_storage_object_key(user_id: str, resume_id: str, filename: str) -> str:
    safe_uid = sanitize_path_segment(user_id, "user")
    safe_rid = sanitize_path_segment(resume_id, "resume")
    safe_file = sanitize_filename(filename)
    return f"{safe_uid}/{safe_rid}/{safe_file}"


def _private_root_dir() -> Path:
    db_path = Path(os.environ.get("L2H_R2_DB_PATH", str(DEFAULT_DB_PATH)))
    root = db_path.parent / "private_resumes"
    root.mkdir(parents=True, exist_ok=True)
    return root


def _can_use_supabase_storage(user_id: str) -> bool:
    return bool(
        settings.SUPABASE_URL
        and settings.SUPABASE_SERVICE_ROLE_KEY
        and len(user_id) >= 32
        and "@" not in user_id
    )


def infer_mime_type(filename: str, content_type: Optional[str]) -> str:
    ext = Path(filename or "").suffix.lower()
    if ext == ".pdf":
        return "application/pdf"
    if ext == ".docx":
        return "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    if ext == ".txt":
        return "text/plain"
    if content_type and "/" in content_type:
        return content_type.split(";")[0].strip().lower()
    return "application/octet-stream"


def store_private_resume_bytes(
    *,
    user_id: str,
    resume_id: str,
    filename: str,
    content_bytes: bytes,
    content_type: Optional[str] = None,
) -> Tuple[str, str]:
    """
    Persist original resume bytes privately under `resumes/{user_id}/{resume_id}/{filename}`.
    Returns (logical_storage_path, mime_type).
    """
    object_key = build_storage_object_key(user_id, resume_id, filename)
    mime = infer_mime_type(filename, content_type)
    logical_path = f"{RESUME_BUCKET}/{object_key}"

    if _can_use_supabase_storage(user_id):
        supabase_url = settings.SUPABASE_URL.rstrip("/")
        upload_url = f"{supabase_url}/storage/v1/object/{RESUME_BUCKET}/{object_key}"
        try:
            resp = httpx.post(
                upload_url,
                headers={
                    "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
                    "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
                    "Content-Type": mime,
                    "x-upsert": "true",
                },
                content=content_bytes,
                timeout=8.0,
            )
            if resp.status_code in (200, 201):
                return logical_path, mime
        except Exception:
            pass

    target = (_private_root_dir() / object_key).resolve()
    root_resolved = _private_root_dir().resolve()
    if root_resolved not in target.parents:
        raise ValueError("Invalid storage path traversal attempt.")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(content_bytes)
    return logical_path, mime


def create_signed_download_token(resume_id: str, owner_user_id: str, storage_path: str, ttl_seconds: int = DEFAULT_SIGNED_TTL_SECONDS) -> Tuple[str, int]:
    exp = int(time.time()) + max(15, min(ttl_seconds, 300))
    payload = f"{resume_id}|{owner_user_id}|{storage_path}|{exp}"
    sig = hmac.new(_signing_secret(), payload.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{exp}.{sig}", exp


def verify_signed_download_token(token: str, resume_id: str, owner_user_id: str, storage_path: str) -> bool:
    try:
        exp_str, sig = token.split(".", 1)
        exp = int(exp_str)
    except Exception:
        return False
    if exp < int(time.time()):
        return False
    payload = f"{resume_id}|{owner_user_id}|{storage_path}|{exp}"
    expected_sig = hmac.new(_signing_secret(), payload.encode("utf-8"), hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected_sig, sig)


def create_short_lived_download_url(
    *,
    resume_id: str,
    owner_user_id: str,
    storage_path: str,
    ttl_seconds: int = DEFAULT_SIGNED_TTL_SECONDS,
) -> Tuple[str, int, str]:
    """
    Create a short-lived signed URL (Supabase Storage `sign` endpoint or local HMAC-signed URL).
    Returns (download_url, expires_in_seconds, storage_backend).
    """
    ttl = max(15, min(ttl_seconds, 300))
    object_key = storage_path.removeprefix(f"{RESUME_BUCKET}/")

    if _can_use_supabase_storage(owner_user_id):
        supabase_url = settings.SUPABASE_URL.rstrip("/")
        sign_url = f"{supabase_url}/storage/v1/object/sign/{RESUME_BUCKET}/{object_key}"
        try:
            resp = httpx.post(
                sign_url,
                headers={
                    "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
                    "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
                    "Content-Type": "application/json",
                },
                json={"expiresIn": ttl},
                timeout=5.0,
            )
            if resp.status_code == 200:
                data = resp.json()
                signed_part = data.get("signedURL") or data.get("signedUrl") or ""
                if signed_part:
                    full_url = signed_part if signed_part.startswith("http") else f"{supabase_url}/storage/v1{signed_part}"
                    return full_url, ttl, "supabase_storage"
        except Exception:
            pass

    token, _ = create_signed_download_token(resume_id, owner_user_id, storage_path, ttl)
    return f"/api/v1/r2/resumes/{resume_id}/download?token={token}", ttl, "private_local"


def read_private_resume_bytes(storage_path: str, owner_user_id: Optional[str] = None) -> Optional[bytes]:
    object_key = storage_path.removeprefix(f"{RESUME_BUCKET}/")
    if owner_user_id and _can_use_supabase_storage(owner_user_id):
        supabase_url = settings.SUPABASE_URL.rstrip("/")
        dl_url = f"{supabase_url}/storage/v1/object/{RESUME_BUCKET}/{object_key}"
        try:
            resp = httpx.get(
                dl_url,
                headers={
                    "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
                    "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
                },
                timeout=8.0,
            )
            if resp.status_code == 200:
                return resp.content
        except Exception:
            pass

    root_resolved = _private_root_dir().resolve()
    target = (root_resolved / object_key).resolve()
    if root_resolved not in target.parents or not target.exists() or not target.is_file():
        return None
    return target.read_bytes()
