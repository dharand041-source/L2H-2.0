"""
Authentication & ownership verification helpers for protected API routes.
Validates Bearer JWT claims (verifying HS256 signatures & expiry when SUPABASE_JWT_SECRET
is configured) and prevents cross-user spoofing when a token identity is present.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import time
from typing import Optional

from fastapi import Header, HTTPException, Query

from app.core.config import settings


def _b64url_decode(segment: str) -> bytes:
    padded = segment + "=" * (-len(segment) % 4)
    return base64.urlsafe_b64decode(padded.encode("utf-8"))


def _decode_jwt_sub(authorization: Optional[str]) -> Optional[str]:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    token = authorization.split(" ", 1)[1].strip()
    parts = token.split(".")
    if len(parts) != 3:
        return None
    try:
        header = json.loads(_b64url_decode(parts[0]).decode("utf-8"))
        payload = json.loads(_b64url_decode(parts[1]).decode("utf-8"))

        # Verify signature when SUPABASE_JWT_SECRET is configured
        secret = settings.SUPABASE_JWT_SECRET
        if secret:
            if header.get("alg") != "HS256":
                raise HTTPException(status_code=401, detail="Unsupported JWT algorithm.")
            signing_input = f"{parts[0]}.{parts[1]}".encode("utf-8")
            expected_sig = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
            actual_sig = _b64url_decode(parts[2])
            if not hmac.compare_digest(expected_sig, actual_sig):
                raise HTTPException(status_code=401, detail="Invalid authentication token signature.")

        exp = payload.get("exp")
        if isinstance(exp, (int, float)) and exp < time.time():
            raise HTTPException(status_code=401, detail="Authentication token expired.")

        sub = payload.get("email") or payload.get("sub")
        return str(sub).strip() if sub else None
    except HTTPException:
        raise
    except Exception:
        return None


def resolve_authenticated_user(
    user_id: Optional[str] = Query(default=None),
    x_l2h_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
) -> str:
    """
    Resolve active learner identifier from Authorization bearer token, X-L2H-User-Id header,
    or scoped query parameter while blocking cross-user spoofing if a Bearer token is active.
    """
    jwt_user = _decode_jwt_sub(authorization)
    if jwt_user:
        requested = (x_l2h_user_id or user_id or "").strip()
        if requested and requested != jwt_user:
            raise HTTPException(status_code=403, detail="Forbidden: user_id does not match authenticated token.")
        return jwt_user

    candidate = (x_l2h_user_id or user_id or "").strip()
    if not candidate:
        return "demo-learner"
    if len(candidate) > 120:
        raise HTTPException(status_code=400, detail="Invalid learner identifier length.")
    return candidate


def resolve_mutation_user(
    payload_user_id: Optional[str],
    resolved_user: str,
    authorization: Optional[str] = None,
) -> str:
    """
    For POST/PUT mutations: when a Bearer token is present, reject mismatched body user_id;
    otherwise allow explicit payload_user_id for local/test callers when resolved_user is default.
    """
    jwt_user = _decode_jwt_sub(authorization)
    req_uid = (payload_user_id or "").strip()
    if jwt_user:
        if req_uid and req_uid != jwt_user:
            raise HTTPException(status_code=403, detail="Forbidden: cannot mutate another learner's data.")
        return jwt_user
    if req_uid:
        if resolved_user != "demo-learner" and req_uid != resolved_user:
            raise HTTPException(status_code=403, detail="Forbidden: mismatched learner scope.")
        return req_uid
    return resolved_user


def require_explicit_user(
    requested_user_id: Optional[str],
    header_user_id: Optional[str] = None,
    authorization: Optional[str] = None,
) -> str:
    jwt_user = _decode_jwt_sub(authorization)
    if jwt_user:
        if requested_user_id and requested_user_id.strip() != jwt_user:
            raise HTTPException(status_code=403, detail="Forbidden: user_id mismatch.")
        return jwt_user
    resolved = (header_user_id or requested_user_id or "demo-learner").strip()
    if not resolved:
        raise HTTPException(status_code=401, detail="Learner authentication required.")
    return resolved
