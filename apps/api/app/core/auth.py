"""
Authentication, JWT verification, RBAC role resolution, and anti-IDOR ownership helpers (R4).

Supports:
1. Local HS256 JWT verification when `SUPABASE_JWT_SECRET` is configured.
2. Live Supabase Auth `/auth/v1/user` verification for asymmetric (ES256/RS256) tokens
   or environments configured with `NEXT_PUBLIC_SUPABASE_URL` + publishable/service key.
3. Strict server-side trusted role resolution (`learner` | `recruiter` | `admin`) from
   trusted server storage (never trusting client-supplied role headers or payloads).
4. Audit logging for authentication failures, IDOR attempts, and RBAC denials.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import threading
import time
from dataclasses import dataclass
from typing import Any, Callable, Dict, Optional, Tuple

import httpx
from fastapi import Depends, Header, HTTPException, Query

from app.core.config import settings
from app.services.platform_store import get_trusted_user_role, log_audit_event, normalize_role

_TOKEN_CACHE_LOCK = threading.Lock()
_TOKEN_CACHE: Dict[str, Tuple[Dict[str, Any], float]] = {}


@dataclass(frozen=True)
class AuthActor:
    user_id: str
    email: Optional[str]
    role: str
    is_authenticated: bool
    auth_method: str


def _b64url_decode(segment: str) -> bytes:
    padded = segment + "=" * (-len(segment) % 4)
    return base64.urlsafe_b64decode(padded.encode("utf-8"))


def _strict_auth_required() -> bool:
    return bool(settings.L2H_REQUIRE_AUTH or settings.ENVIRONMENT.lower() == "production")


def _lookup_supabase_role(user_id: str) -> Optional[str]:
    if not (settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY):
        return None
    # Only query Supabase UUID profiles
    if len(user_id) < 32 or "@" in user_id:
        return None
    url = f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/profiles"
    headers = {
        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
    }
    try:
        resp = httpx.get(url, params={"id": f"eq.{user_id}", "select": "role"}, headers=headers, timeout=3.0)
        if resp.status_code == 200:
            rows = resp.json()
            if isinstance(rows, list) and rows and rows[0].get("role"):
                return normalize_role(rows[0]["role"])
    except Exception:
        return None
    return None


def _resolve_server_role(user_id: str) -> str:
    remote_role = _lookup_supabase_role(user_id)
    if remote_role:
        return remote_role
    return get_trusted_user_role(user_id)


def _verify_via_supabase_auth(token: str, exp: Any) -> Optional[Dict[str, Any]]:
    supabase_url = (settings.SUPABASE_URL or "").strip().rstrip("/")
    apikey = (
        settings.SUPABASE_SERVICE_ROLE_KEY
        or settings.SUPABASE_PUBLISHABLE_KEY
        or settings.SUPABASE_ANON_KEY
        or ""
    ).strip()
    if not supabase_url or not apikey:
        return None

    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    now = time.time()
    with _TOKEN_CACHE_LOCK:
        cached = _TOKEN_CACHE.get(token_hash)
        if cached and cached[1] > now:
            return cached[0]

    try:
        resp = httpx.get(
            f"{supabase_url}/auth/v1/user",
            headers={
                "Authorization": f"Bearer {token}",
                "apikey": apikey,
            },
            timeout=4.0,
        )
    except Exception:
        return None

    if resp.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid or revoked authentication session.")

    data = resp.json()
    sub = str(data.get("id") or "").strip()
    if not sub:
        raise HTTPException(status_code=401, detail="Verified session missing user identifier.")

    claims = {
        "sub": sub,
        "email": str(data.get("email")).strip() if data.get("email") else None,
        "auth_method": "supabase_auth",
    }
    ttl_end = min(now + 300.0, float(exp)) if isinstance(exp, (int, float)) else now + 300.0
    with _TOKEN_CACHE_LOCK:
        _TOKEN_CACHE[token_hash] = (claims, ttl_end)
    return claims


def verify_bearer_token(authorization: Optional[str]) -> Optional[Dict[str, Any]]:
    """
    Strictly verifies an Authorization: Bearer <jwt> header.
    Returns verified claims dict (`sub`, `email`, `auth_method`) or None if header is absent.
    Raises HTTP 401 whenever a Bearer header is present but invalid, expired, or unverifiable.
    """
    if not authorization:
        return None
    if not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Invalid Authorization header scheme.")

    token = authorization.split(" ", 1)[1].strip()
    parts = token.split(".")
    if len(parts) != 3:
        raise HTTPException(status_code=401, detail="Malformed bearer token.")

    try:
        header = json.loads(_b64url_decode(parts[0]).decode("utf-8"))
        payload = json.loads(_b64url_decode(parts[1]).decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=401, detail="Unable to parse bearer token.")

    exp = payload.get("exp")
    if isinstance(exp, (int, float)) and exp < time.time():
        raise HTTPException(status_code=401, detail="Authentication token expired.")

    alg = str(header.get("alg") or "")
    secret = (settings.SUPABASE_JWT_SECRET or "").strip()

    if secret and alg == "HS256":
        signing_input = f"{parts[0]}.{parts[1]}".encode("utf-8")
        expected_sig = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
        try:
            actual_sig = _b64url_decode(parts[2])
        except Exception:
            raise HTTPException(status_code=401, detail="Malformed JWT signature.")
        if not hmac.compare_digest(expected_sig, actual_sig):
            log_audit_event(
                "anonymous",
                "AUTH_INVALID_SIGNATURE",
                "r4_auth",
                {"alg": alg},
                actor_role="learner",
                result="DENIED",
            )
            raise HTTPException(status_code=401, detail="Invalid authentication token signature.")
        sub = str(payload.get("sub") or payload.get("email") or "").strip()
        if not sub:
            raise HTTPException(status_code=401, detail="Token missing subject identifier.")
        return {
            "sub": sub,
            "email": str(payload.get("email")).strip() if payload.get("email") else None,
            "auth_method": "jwt_hs256",
        }

    # Asymmetric JWT (ES256/RS256) or missing local secret -> verify via Supabase Auth API
    if secret and alg != "HS256" and not settings.SUPABASE_URL:
        raise HTTPException(status_code=401, detail="Unsupported JWT algorithm.")

    verified = _verify_via_supabase_auth(token, exp)
    if verified:
        return verified

    log_audit_event(
        "anonymous",
        "AUTH_UNVERIFIABLE_TOKEN",
        "r4_auth",
        {"alg": alg},
        actor_role="learner",
        result="DENIED",
    )
    raise HTTPException(status_code=401, detail="Could not cryptographically verify bearer token.")


def _matches_claims(candidate: str, claims: Dict[str, Any]) -> bool:
    clean = candidate.strip()
    if not clean:
        return True
    if clean == claims["sub"]:
        return True
    if claims.get("email") and clean == claims["email"]:
        return True
    return False


def require_strict_actor(
    user_id: Optional[str] = Query(default=None),
    x_l2h_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
) -> AuthActor:
    """
    Always requires verified Bearer authentication (returns 401 when missing/invalid).
    Resolves trusted role from server storage and prevents IDOR spoofing (returns 403).
    """
    claims = verify_bearer_token(authorization)
    if not claims:
        log_audit_event(
            "anonymous",
            "AUTH_REQUIRED_MISSING_TOKEN",
            "r4_auth",
            {},
            actor_role="learner",
            result="DENIED",
        )
        raise HTTPException(status_code=401, detail="Authentication required.")

    requested = (x_l2h_user_id or user_id or "").strip()
    if requested and not _matches_claims(requested, claims):
        role = _resolve_server_role(claims["sub"])
        log_audit_event(
            claims["sub"],
            "IDOR_USER_IMPERSONATION_ATTEMPT",
            "r4_auth",
            {"requested_user_id": requested},
            actor_role=role,
            target_resource_type="user",
            target_resource_id=requested,
            result="DENIED",
        )
        raise HTTPException(status_code=403, detail="Forbidden: requested user_id does not match authenticated user.")

    role = _resolve_server_role(claims["sub"])
    return AuthActor(
        user_id=claims["sub"],
        email=claims.get("email"),
        role=role,
        is_authenticated=True,
        auth_method=claims["auth_method"],
    )


def require_roles(*allowed_roles: str) -> Callable[[AuthActor], AuthActor]:
    allowed = {normalize_role(r) for r in allowed_roles}

    def _checker(actor: AuthActor = Depends(require_strict_actor)) -> AuthActor:
        if actor.role not in allowed:
            log_audit_event(
                actor.user_id,
                "RBAC_FORBIDDEN",
                "r4_auth",
                {"required_roles": sorted(allowed), "actual_role": actor.role},
                actor_role=actor.role,
                result="DENIED",
            )
            raise HTTPException(
                status_code=403,
                detail=f"Forbidden: role '{actor.role}' is not authorized for this resource.",
            )
        return actor

    return _checker


def assert_owner_or_forbidden(
    actor: AuthActor,
    owner_user_id: str,
    resource_type: str,
    resource_id: str,
    *,
    allow_admin: bool = False,
) -> None:
    if actor.user_id == owner_user_id or (actor.email and actor.email == owner_user_id):
        return
    if allow_admin and actor.role == "admin":
        return
    log_audit_event(
        actor.user_id,
        "IDOR_RESOURCE_ACCESS_DENIED",
        "r4_auth",
        {"owner_user_id": owner_user_id},
        actor_role=actor.role,
        target_resource_type=resource_type,
        target_resource_id=resource_id,
        result="DENIED",
    )
    raise HTTPException(status_code=403, detail="Forbidden: you do not own this resource.")


def resolve_authenticated_user(
    user_id: Optional[str] = Query(default=None),
    x_l2h_user_id: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
) -> str:
    """
    Resolve active learner identifier cleanly.
    - When Bearer token is present OR strict mode (`L2H_REQUIRE_AUTH` / `production`) is active,
      enforces strict cryptographic verification and blocks spoofing (401/403).
    - Preserves local dev/pytest execution for unauthenticated legacy R1/R2 fixtures when
      no Bearer token is supplied and strict mode is off.
    """
    claims = verify_bearer_token(authorization)
    if claims:
        requested = (x_l2h_user_id or user_id or "").strip()
        if requested and not _matches_claims(requested, claims):
            log_audit_event(
                claims["sub"],
                "IDOR_USER_IMPERSONATION_ATTEMPT",
                "r4_auth",
                {"requested_user_id": requested},
                actor_role=_resolve_server_role(claims["sub"]),
                target_resource_type="user",
                target_resource_id=requested,
                result="DENIED",
            )
            raise HTTPException(status_code=403, detail="Forbidden: user_id does not match authenticated token.")
        return claims["sub"]

    if _strict_auth_required():
        raise HTTPException(status_code=401, detail="Authentication required.")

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
    For POST/PUT mutations: when Bearer token is present or strict mode is active,
    reject any mismatched payload user_id with 403.
    """
    claims = verify_bearer_token(authorization)
    req_uid = (payload_user_id or "").strip()
    if claims:
        if req_uid and not _matches_claims(req_uid, claims):
            log_audit_event(
                claims["sub"],
                "IDOR_MUTATION_ATTEMPT",
                "r4_auth",
                {"payload_user_id": req_uid},
                actor_role=_resolve_server_role(claims["sub"]),
                target_resource_type="user",
                target_resource_id=req_uid,
                result="DENIED",
            )
            raise HTTPException(status_code=403, detail="Forbidden: cannot mutate another learner's data.")
        return claims["sub"]

    if _strict_auth_required():
        raise HTTPException(status_code=401, detail="Authentication required.")

    if req_uid:
        if resolved_user != "demo-learner" and req_uid != resolved_user:
            raise HTTPException(status_code=403, detail="Forbidden: mismatched learner scope.")
        return req_uid
    return resolved_user
