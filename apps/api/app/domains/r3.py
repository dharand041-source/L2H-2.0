"""
R3 Live Job & Internship Synchronization, Feed Retrieval & Status Router.

Endpoints:
- `GET /api/v1/r3/opportunities` — query live-synced, deduplicated jobs & internships with honest sync status
- `GET /api/v1/r3/sync-status` — latest synchronization run timestamp, source attribution & counts
- `POST /api/v1/internal/jobs/sync` — protected synchronization endpoint (requires JOB_SYNC_SECRET or Admin role)
"""

from __future__ import annotations

import hmac
from typing import Optional

from fastapi import APIRouter, Header, HTTPException, Query

from app.core.auth import verify_bearer_token
from app.core.config import settings
from app.services.platform_store import get_trusted_user_role, log_audit_event
from app.services.r3_sync import (
    get_latest_sync_status,
    list_synced_opportunities,
    synchronize_live_opportunities,
)

router = APIRouter(tags=["R3 Live Jobs & Sync"])


def _authorize_sync_caller(
    x_job_sync_secret: Optional[str],
    authorization: Optional[str],
) -> tuple[str, str]:
    configured_secret = (settings.JOB_SYNC_SECRET or "").strip()

    if configured_secret and x_job_sync_secret and hmac.compare_digest(x_job_sync_secret.strip(), configured_secret):
        return "internal-scheduler", "admin"

    if authorization and authorization.lower().startswith("bearer "):
        bearer_val = authorization.split(" ", 1)[1].strip()
        if configured_secret and hmac.compare_digest(bearer_val, configured_secret):
            return "cron-scheduler", "admin"

        claims = verify_bearer_token(authorization)
        if claims:
            role = get_trusted_user_role(claims["sub"])
            if role == "admin":
                return claims["sub"], "admin"
            log_audit_event(
                claims["sub"],
                "R3_SYNC_FORBIDDEN",
                "r3_job_sync",
                {"actual_role": role},
                actor_role=role,
                result="DENIED",
            )
            raise HTTPException(
                status_code=403,
                detail="Forbidden: job synchronization requires administrator or internal scheduler authorization.",
            )

    log_audit_event(
        "anonymous",
        "R3_SYNC_UNAUTHORIZED",
        "r3_job_sync",
        {},
        actor_role="learner",
        result="DENIED",
    )
    raise HTTPException(
        status_code=401,
        detail="Unauthorized: provide a valid JOB_SYNC_SECRET or administrator bearer token.",
    )


@router.get("/r3/sync-status")
async def r3_sync_status():
    return get_latest_sync_status()


@router.get("/r3/opportunities")
async def r3_live_opportunities(
    employment_type: Optional[str] = Query(default=None),
    role_slug: Optional[str] = Query(default=None),
    work_mode: Optional[str] = Query(default=None),
    location: Optional[str] = Query(default=None),
    skill: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    include_expired: bool = Query(default=False),
    limit: int = Query(default=60, ge=1, le=200),
    bootstrap_if_empty: bool = Query(default=True),
):
    """
    Return persisted live opportunities. If no sync has ever occurred yet and `bootstrap_if_empty`
    is True, perform an initial safe live fetch; otherwise return existing synced rows and honest
    sync/availability status without inventing fake jobs.
    """
    data = list_synced_opportunities(
        employment_type=employment_type,
        role_slug=role_slug,
        work_mode=work_mode,
        location=location,
        skill=skill,
        query=q,
        include_expired=include_expired,
        limit=limit,
    )
    if bootstrap_if_empty and not data["sync_status"].get("has_synced"):
        await synchronize_live_opportunities(trigger_type="initial_bootstrap", limit_per_source=15)
        data = list_synced_opportunities(
            employment_type=employment_type,
            role_slug=role_slug,
            work_mode=work_mode,
            location=location,
            skill=skill,
            query=q,
            include_expired=include_expired,
            limit=limit,
        )

    sync_st = data["sync_status"].get("status", "NEVER_SYNCED")
    feed_state = (
        "LIVE_AVAILABLE"
        if data["total"] > 0
        else ("FEED_UNAVAILABLE" if sync_st == "FAILED" else "NO_LISTINGS")
    )
    return {
        **data,
        "feed_state": feed_state,
    }


@router.post("/internal/jobs/sync")
async def trigger_internal_job_sync(
    limit_per_source: int = Query(default=20, ge=1, le=50),
    x_job_sync_secret: Optional[str] = Header(default=None),
    authorization: Optional[str] = Header(default=None),
):
    """Protected live job & internship synchronization endpoint."""
    actor_id, actor_role = _authorize_sync_caller(x_job_sync_secret, authorization)
    res = await synchronize_live_opportunities(
        trigger_type="protected_api",
        limit_per_source=limit_per_source,
        actor_user_id=actor_id,
        actor_role=actor_role,
    )
    if res.get("status") == "ALREADY_RUNNING":
        raise HTTPException(status_code=409, detail=res["message"])
    return res
