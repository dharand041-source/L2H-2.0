from fastapi import APIRouter, Header, Query
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from uuid import UUID
from datetime import datetime
from app.core.i18n import resolve_request_locale
from app.schemas.domain_schemas import ReadinessAnalysisRead, SkillGapRead, DifficultyLevel
from app.providers.ai import compute_deterministic_skill_gaps

router = APIRouter(prefix="/skills", tags=["Skills & Intelligence"])


class SkillAnalysisRequest(BaseModel):
    user_id: UUID
    target_role_id: UUID
    target_role_name: str
    user_skills: List[Dict[str, Any]]
    required_skills: List[Dict[str, Any]]
    locale: Optional[str] = None


@router.post("/analysis", response_model=ReadinessAnalysisRead)
async def analyze_candidate_skills(
    payload: SkillAnalysisRequest,
    x_l2h_locale: Optional[str] = Header(default=None),
    accept_language: Optional[str] = Header(default=None),
):
    """Compute weighted skill gap analysis from actual candidate and role skill levels."""
    resolved_locale = resolve_request_locale(payload.locale, x_l2h_locale, accept_language)
    gaps = compute_deterministic_skill_gaps(payload.user_skills, payload.required_skills, locale=resolved_locale)
    total = len(gaps)
    satisfied = sum(1 for g in gaps if g.gap_steps == 0)
    score = round((satisfied / total) * 100.0, 1) if total > 0 else 0.0
    return ReadinessAnalysisRead(
        user_id=payload.user_id,
        target_role_id=payload.target_role_id,
        target_role_name=payload.target_role_name,
        overall_readiness_score=score,
        total_required_skills=total,
        satisfied_skills_count=satisfied,
        gaps=gaps,
        generated_at=datetime.utcnow(),
    )


@router.get("/analysis/{user_id}", response_model=ReadinessAnalysisRead)
async def get_candidate_readiness(
    user_id: UUID,
    locale: Optional[str] = Query(default=None),
    x_l2h_locale: Optional[str] = Header(default=None),
    accept_language: Optional[str] = Header(default=None),
):
    """Return baseline uncalibrated gap template when no user submission is supplied."""
    resolved_locale = resolve_request_locale(locale, x_l2h_locale, accept_language)
    default_required = [
        {"skill_id": "40000000-0000-0000-0000-000000000001", "name": "JavaScript", "required_level": "L4"},
        {"skill_id": "40000000-0000-0000-0000-000000000002", "name": "React", "required_level": "L3"},
        {"skill_id": "40000000-0000-0000-0000-000000000003", "name": "Node.js", "required_level": "L3"},
        {"skill_id": "40000000-0000-0000-0000-000000000004", "name": "SQL & Relational DBs", "required_level": "L3"},
    ]
    gaps = compute_deterministic_skill_gaps([], default_required, locale=resolved_locale)
    return ReadinessAnalysisRead(
        user_id=user_id,
        target_role_id=UUID("50000000-0000-0000-0000-000000000001"),
        target_role_name="Full Stack Developer",
        overall_readiness_score=0.0,
        total_required_skills=len(gaps),
        satisfied_skills_count=0,
        gaps=gaps,
        generated_at=datetime.utcnow(),
    )
