"""
R4 Role-Based Access Control, Explicit Portfolio Sharing, Revocation & Admin Governance Router.

Strictly enforces:
- Verified session tokens (`require_strict_actor`)
- Least-privilege RBAC (`learner` | `recruiter` | `admin`)
- Separation of private original resumes / applications / interview prep from
  explicitly shared recruiter-facing portfolio evidence
- Immediate access denial upon revocation
- Server-side prevention of user self-elevation (`403` + audit log)
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field

from app.core.auth import AuthActor, require_roles, require_strict_actor
from app.core.rate_limit import check_rate_limit
from app.services.platform_store import (
    get_conn,
    get_latest_resume_extraction_summary,
    get_portfolio_share,
    get_portfolio_share_by_identifier,
    get_preferences,
    get_profile_details,
    list_audit_logs,
    list_r1_badges,
    log_audit_event,
    normalize_role,
    revoke_portfolio_share,
    set_trusted_user_role,
    upsert_portfolio_share,
)

router = APIRouter(tags=["R4 Security, Roles & Portfolio Sharing"])


class PortfolioShareUpdateRequest(BaseModel):
    visibility: Optional[str] = Field(default=None, pattern="^(PRIVATE|RECRUITER_SHARED|PUBLIC_LINK)$")
    share_verified_skills: Optional[bool] = None
    share_projects_achievements: Optional[bool] = None
    share_contact_info: Optional[bool] = None
    rotate_slug: bool = False


class RoleUpdateRequest(BaseModel):
    target_user_id: Optional[str] = None
    role: str


@router.get("/auth/me")
async def get_authenticated_actor_info(actor: AuthActor = Depends(require_strict_actor)):
    """Return trusted server-verified identity and role."""
    return {
        "user_id": actor.user_id,
        "email": actor.email,
        "role": actor.role,
        "auth_method": actor.auth_method,
    }


@router.put("/profile/role")
async def attempt_or_assign_profile_role(
    payload: RoleUpdateRequest,
    request: Request,
    actor: AuthActor = Depends(require_strict_actor),
):
    """
    Prevent self-elevation: learners and recruiters CANNOT modify roles.
    Only admins may assign roles via this endpoint or `/api/v1/admin/roles`.
    """
    check_rate_limit(request, scope="role_change", max_requests=15)
    requested_role = normalize_role(payload.role)
    target_id = (payload.target_user_id or actor.user_id).strip()

    if actor.role != "admin":
        log_audit_event(
            actor.user_id,
            "ROLE_ESCALATION_ATTEMPT",
            "r4_rbac",
            {"requested_role": payload.role, "normalized_role": requested_role},
            actor_role=actor.role,
            target_resource_type="user_role",
            target_resource_id=target_id,
            result="DENIED",
        )
        raise HTTPException(
            status_code=403,
            detail="Forbidden: users cannot assign or elevate their own role.",
        )

    updated = set_trusted_user_role(target_id, requested_role, actor.user_id)
    log_audit_event(
        actor.user_id,
        "ADMIN_ROLE_UPDATED",
        "r4_rbac",
        {"new_role": updated["role"]},
        actor_role=actor.role,
        target_resource_type="user_role",
        target_resource_id=target_id,
        result="ALLOWED",
    )
    return {"ok": True, **updated}


@router.get("/portfolio/sharing")
async def get_my_portfolio_sharing(actor: AuthActor = Depends(require_strict_actor)):
    share = get_portfolio_share(actor.user_id)
    return {
        "sharing": share,
        "private_resume_shared": False,
        "applications_shared": False,
        "interview_history_shared": False,
    }


@router.put("/portfolio/sharing")
async def update_my_portfolio_sharing(
    payload: PortfolioShareUpdateRequest,
    actor: AuthActor = Depends(require_strict_actor),
):
    updated = upsert_portfolio_share(
        actor.user_id,
        visibility=payload.visibility,
        share_verified_skills=payload.share_verified_skills,
        share_projects_achievements=payload.share_projects_achievements,
        share_contact_info=payload.share_contact_info,
        rotate_slug=payload.rotate_slug,
    )
    log_audit_event(
        actor.user_id,
        "PORTFOLIO_SHARING_UPDATED",
        "r4_portfolio_sharing",
        {
            "visibility": updated["visibility"],
            "share_verified_skills": updated["share_verified_skills"],
            "share_projects_achievements": updated["share_projects_achievements"],
            "share_contact_info": updated["share_contact_info"],
        },
        actor_role=actor.role,
        target_resource_type="portfolio_share",
        target_resource_id=updated["share_slug"],
        result="ALLOWED",
    )
    return {"ok": True, "sharing": updated}


@router.post("/portfolio/sharing/revoke")
async def revoke_my_portfolio_sharing(actor: AuthActor = Depends(require_strict_actor)):
    revoked = revoke_portfolio_share(actor.user_id)
    log_audit_event(
        actor.user_id,
        "PORTFOLIO_SHARING_REVOKED",
        "r4_portfolio_sharing",
        {"share_slug": revoked["share_slug"]},
        actor_role=actor.role,
        target_resource_type="portfolio_share",
        target_resource_id=revoked["share_slug"],
        result="ALLOWED",
    )
    return {"ok": True, "sharing": revoked}


@router.get("/portfolio/shared/{identifier}")
async def view_shared_portfolio(
    identifier: str,
    actor: AuthActor = Depends(require_strict_actor),
):
    """
    Authorized Recruiter / Admin / Owner endpoint to inspect an explicitly shared portfolio.
    Strictly omits private original resumes, private applications, interview history, and
    unshared contact details.
    """
    share = get_portfolio_share_by_identifier(identifier)
    if not share:
        raise HTTPException(status_code=404, detail="Shared portfolio not found.")

    owner_id = share["user_id"]
    is_owner = actor.user_id == owner_id or (actor.email and actor.email == owner_id)

    if not is_owner and actor.role not in ("recruiter", "admin"):
        log_audit_event(
            actor.user_id,
            "PORTFOLIO_CROSS_LEARNER_DENIED",
            "r4_portfolio_sharing",
            {"identifier": identifier},
            actor_role=actor.role,
            target_resource_type="portfolio_share",
            target_resource_id=owner_id,
            result="DENIED",
        )
        raise HTTPException(status_code=403, detail="Forbidden: recruiter or owner authorization required.")

    if not is_owner and (share["is_revoked"] or share["visibility"] == "PRIVATE"):
        log_audit_event(
            actor.user_id,
            "PORTFOLIO_REVOKED_OR_PRIVATE_DENIED",
            "r4_portfolio_sharing",
            {"visibility": share["visibility"], "is_revoked": share["is_revoked"]},
            actor_role=actor.role,
            target_resource_type="portfolio_share",
            target_resource_id=owner_id,
            result="DENIED",
        )
        raise HTTPException(status_code=403, detail="Portfolio sharing is disabled or has been revoked by the learner.")

    details = get_profile_details(owner_id)
    prefs = get_preferences(owner_id)
    badges = [b for b in list_r1_badges(owner_id) if b["status"] == "EARNED"]
    resume_summary = get_latest_resume_extraction_summary(owner_id)

    public_profile: Dict[str, Any] = {
        "full_name": details.get("full_name") or "Candidate",
        "headline": details.get("headline") or "",
        "bio": details.get("bio") or "",
        "target_role_slug": prefs.get("target_role_slug") or "",
        "education": [
            {
                "institution": e.get("institution", ""),
                "degree": e.get("degree", ""),
                "department": e.get("department", ""),
                "graduation_year": e.get("graduation_year"),
            }
            for e in (details.get("education") or [])
        ],
    }

    if share["share_contact_info"]:
        public_profile["contact"] = {
            "phone": details.get("phone") or None,
            "location": details.get("location") or None,
            "portfolio_url": details.get("portfolio_url") or None,
            "github_url": details.get("github_url") or None,
            "linkedin_url": details.get("linkedin_url") or None,
        }
    else:
        public_profile["contact"] = None

    verified_skills = sorted({b["verified_skill"] for b in badges}) if share["share_verified_skills"] else []
    sanitized_badges = (
        [
            {
                "badge_id": b["badge_id"],
                "badge_title": b["badge_title"],
                "verified_skill": b["verified_skill"],
                "role_slug": b["role_slug"],
                "award_date": b["award_date"],
            }
            for b in badges
        ]
        if share["share_verified_skills"]
        else []
    )
    projects = (resume_summary.get("projects") or []) if (share["share_projects_achievements"] and resume_summary) else []

    log_audit_event(
        actor.user_id,
        "PORTFOLIO_SHARED_VIEWED",
        "r4_portfolio_sharing",
        {"viewer_role": actor.role, "share_slug": share["share_slug"]},
        actor_role=actor.role,
        target_resource_type="portfolio_share",
        target_resource_id=owner_id,
        result="ALLOWED",
    )

    return {
        "share_slug": share["share_slug"],
        "visibility": share["visibility"],
        "profile": public_profile,
        "verified_skills": verified_skills,
        "badges": sanitized_badges,
        "projects": projects,
        "private_resume_included": False,
    }


@router.get("/recruiter/candidates")
async def list_recruiter_shared_candidates(actor: AuthActor = Depends(require_roles("recruiter", "admin"))):
    """List only explicitly shared, non-revoked learner portfolios for recruiters/admins."""
    conn = get_conn()
    try:
        rows = conn.execute(
            """
            SELECT user_id, share_slug, visibility, share_verified_skills,
                   share_projects_achievements, share_contact_info, updated_at
            FROM portfolio_shares
            WHERE is_revoked = 0 AND visibility IN ('RECRUITER_SHARED', 'PUBLIC_LINK')
            ORDER BY updated_at DESC
            LIMIT 50
            """
        ).fetchall()
    finally:
        conn.close()

    candidates: List[Dict[str, Any]] = []
    for r in rows:
        uid = r["user_id"]
        details = get_profile_details(uid)
        prefs = get_preferences(uid)
        badges = [b for b in list_r1_badges(uid) if b["status"] == "EARNED"]
        candidates.append({
            "share_slug": r["share_slug"],
            "visibility": r["visibility"],
            "full_name": details.get("full_name") or "Candidate",
            "headline": details.get("headline") or "",
            "target_role_slug": prefs.get("target_role_slug") or "",
            "verified_skills": sorted({b["verified_skill"] for b in badges}) if r["share_verified_skills"] else [],
            "badges_count": len(badges) if r["share_verified_skills"] else 0,
            "updated_at": r["updated_at"],
        })

    log_audit_event(
        actor.user_id,
        "RECRUITER_CANDIDATES_LISTED",
        "r4_portfolio_sharing",
        {"count": len(candidates)},
        actor_role=actor.role,
        result="ALLOWED",
    )
    return {"count": len(candidates), "candidates": candidates}


@router.get("/admin/audit-logs")
async def get_admin_audit_logs(
    limit: int = Query(default=100, ge=1, le=500),
    action: Optional[str] = Query(default=None),
    result: Optional[str] = Query(default=None),
    actor: AuthActor = Depends(require_roles("admin")),
):
    """Strictly admin-only audit log retrieval."""
    logs = list_audit_logs(limit=limit, action=action, result=result)
    log_audit_event(
        actor.user_id,
        "ADMIN_AUDIT_LOG_READ",
        "r4_audit",
        {"returned_count": len(logs)},
        actor_role=actor.role,
        result="ALLOWED",
    )
    return {"count": len(logs), "logs": logs}


@router.post("/admin/roles")
async def admin_assign_role(
    payload: RoleUpdateRequest,
    request: Request,
    actor: AuthActor = Depends(require_roles("admin")),
):
    """Strictly admin-only role assignment endpoint."""
    check_rate_limit(request, scope="admin_role", max_requests=30)
    if not payload.target_user_id:
        raise HTTPException(status_code=400, detail="target_user_id is required.")
    updated = set_trusted_user_role(payload.target_user_id, payload.role, actor.user_id)
    log_audit_event(
        actor.user_id,
        "ADMIN_ROLE_ASSIGNED",
        "r4_rbac",
        {"assigned_role": updated["role"]},
        actor_role=actor.role,
        target_resource_type="user_role",
        target_resource_id=updated["user_id"],
        result="ALLOWED",
    )
    return {"ok": True, **updated}
