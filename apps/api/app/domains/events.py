"""
Live Hackathons, Workshops & Technical Competitions Router (`/api/v1/events/*`).

Endpoints:
  GET /api/v1/events
  GET /api/v1/events/hackathons
  GET /api/v1/events/workshops
  GET /api/v1/events/competitions
  GET /api/v1/events/recommended
  GET /api/v1/events/filters
  GET /api/v1/events/sources/status
  GET /api/v1/events/{event_id}
"""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query

from app.core.auth import resolve_authenticated_user
from app.core.i18n import resolve_request_locale
from app.r2.store import get_learner_skills
from app.services.event_recommender import ROLE_EVENT_PROFILES, score_event_for_role
from app.services.event_service import event_service
from app.services.platform_store import get_preferences

router = APIRouter(prefix="/events", tags=["Events & Hackathons"])


def _learner_context(user_id: str, role_id: Optional[str]) -> tuple[Optional[str], list[str], Optional[str]]:
    prefs = get_preferences(user_id)
    selected_role = role_id or prefs.get("target_role_slug") or None
    skills = [
        s.get("canonical_name") or s.get("skill_id") or ""
        for s in get_learner_skills(user_id)
        if s.get("is_confirmed")
    ]
    return selected_role, [s for s in skills if s], prefs.get("experience_level")


@router.get("")
async def list_events(
    role_id: Optional[str] = Query(default=None),
    skill: Optional[str] = Query(default=None),
    event_type: Optional[str] = Query(default=None, pattern="^(HACKATHON|WORKSHOP|COMPETITION|MEETUP)$"),
    level: Optional[str] = Query(default=None, pattern="^(BEGINNER|INTERMEDIATE|ADVANCED)$"),
    mode: Optional[str] = Query(default=None, pattern="^(ONLINE|OFFLINE|HYBRID)$"),
    free: Optional[bool] = Query(default=None),
    city: Optional[str] = Query(default=None),
    country: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=120),
    deadline: Optional[str] = Query(default=None),
    closing_soon: bool = Query(default=False),
    recently_added: bool = Query(default=False),
    page: int = Query(default=1, ge=1, le=200),
    limit: int = Query(default=24, ge=1, le=100),
    sort: str = Query(default="recommended", pattern="^(recommended|deadline|start_date|recent)$"),
    locale: Optional[str] = Query(default=None),
    x_l2h_locale: Optional[str] = Header(default=None),
    accept_language: Optional[str] = Header(default=None),
    user_id: str = Depends(resolve_authenticated_user),
):
    resolved_locale = resolve_request_locale(locale, x_l2h_locale, accept_language)
    selected_role, learner_skills, learner_level = _learner_context(user_id, role_id)
    return await event_service.query_events(
        role_id=selected_role,
        skill=skill,
        event_type=event_type,
        level=level,
        mode=mode,
        free=free,
        city=city,
        country=country,
        search=search,
        deadline=deadline,
        closing_soon=closing_soon,
        recently_added=recently_added,
        page=page,
        limit=limit,
        sort=sort,
        learner_skills=learner_skills,
        learner_level=learner_level,
        locale=resolved_locale,
    )


@router.get("/hackathons")
async def list_hackathons(
    role_id: Optional[str] = Query(default=None),
    skill: Optional[str] = Query(default=None),
    mode: Optional[str] = Query(default=None, pattern="^(ONLINE|OFFLINE|HYBRID)$"),
    free: Optional[bool] = Query(default=None),
    city: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1, le=200),
    limit: int = Query(default=24, ge=1, le=100),
    locale: Optional[str] = Query(default=None),
    x_l2h_locale: Optional[str] = Header(default=None),
    accept_language: Optional[str] = Header(default=None),
    user_id: str = Depends(resolve_authenticated_user),
):
    resolved_locale = resolve_request_locale(locale, x_l2h_locale, accept_language)
    selected_role, learner_skills, learner_level = _learner_context(user_id, role_id)
    return await event_service.query_events(
        role_id=selected_role,
        skill=skill,
        event_type="HACKATHON",
        mode=mode,
        free=free,
        city=city,
        search=search,
        page=page,
        limit=limit,
        learner_skills=learner_skills,
        learner_level=learner_level,
        locale=resolved_locale,
    )


@router.get("/workshops")
async def list_workshops(
    role_id: Optional[str] = Query(default=None),
    skill: Optional[str] = Query(default=None),
    mode: Optional[str] = Query(default=None, pattern="^(ONLINE|OFFLINE|HYBRID)$"),
    free: Optional[bool] = Query(default=None),
    city: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1, le=200),
    limit: int = Query(default=24, ge=1, le=100),
    locale: Optional[str] = Query(default=None),
    x_l2h_locale: Optional[str] = Header(default=None),
    accept_language: Optional[str] = Header(default=None),
    user_id: str = Depends(resolve_authenticated_user),
):
    resolved_locale = resolve_request_locale(locale, x_l2h_locale, accept_language)
    selected_role, learner_skills, learner_level = _learner_context(user_id, role_id)
    return await event_service.query_events(
        role_id=selected_role,
        skill=skill,
        event_type="WORKSHOP",
        mode=mode,
        free=free,
        city=city,
        search=search,
        page=page,
        limit=limit,
        learner_skills=learner_skills,
        learner_level=learner_level,
        locale=resolved_locale,
    )


@router.get("/competitions")
async def list_competitions(
    role_id: Optional[str] = Query(default=None),
    skill: Optional[str] = Query(default=None),
    mode: Optional[str] = Query(default=None, pattern="^(ONLINE|OFFLINE|HYBRID)$"),
    free: Optional[bool] = Query(default=None),
    city: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1, le=200),
    limit: int = Query(default=24, ge=1, le=100),
    locale: Optional[str] = Query(default=None),
    x_l2h_locale: Optional[str] = Header(default=None),
    accept_language: Optional[str] = Header(default=None),
    user_id: str = Depends(resolve_authenticated_user),
):
    resolved_locale = resolve_request_locale(locale, x_l2h_locale, accept_language)
    selected_role, learner_skills, learner_level = _learner_context(user_id, role_id)
    return await event_service.query_events(
        role_id=selected_role,
        skill=skill,
        event_type="COMPETITION",
        mode=mode,
        free=free,
        city=city,
        search=search,
        page=page,
        limit=limit,
        learner_skills=learner_skills,
        learner_level=learner_level,
        locale=resolved_locale,
    )


@router.get("/recommended")
async def list_recommended_events(
    role_id: Optional[str] = Query(default=None),
    limit: int = Query(default=12, ge=1, le=50),
    locale: Optional[str] = Query(default=None),
    x_l2h_locale: Optional[str] = Header(default=None),
    accept_language: Optional[str] = Header(default=None),
    user_id: str = Depends(resolve_authenticated_user),
):
    resolved_locale = resolve_request_locale(locale, x_l2h_locale, accept_language)
    selected_role, learner_skills, learner_level = _learner_context(user_id, role_id)
    return await event_service.query_events(
        role_id=selected_role,
        recommended_only=True,
        limit=limit,
        sort="recommended",
        learner_skills=learner_skills,
        learner_level=learner_level,
        locale=resolved_locale,
    )


@router.get("/filters")
async def get_event_filters():
    events = await event_service.get_all_events()
    cities = sorted({e.city for e in events if e.city})
    countries = sorted({e.country for e in events if e.country})
    skills = sorted({s for e in events for s in e.required_skills})
    return {
        "event_types": ["HACKATHON", "WORKSHOP", "COMPETITION"],
        "modes": ["ONLINE", "OFFLINE", "HYBRID"],
        "difficulty_levels": ["BEGINNER", "INTERMEDIATE", "ADVANCED"],
        "roles": [
            {"role_slug": slug, "title": cfg["title"]}
            for slug, cfg in ROLE_EVENT_PROFILES.items()
        ],
        "cities": cities[:80],
        "countries": countries[:40],
        "skills": skills[:100],
    }


@router.get("/sources/status")
async def get_event_sources_status(refresh: bool = Query(default=False)):
    if refresh:
        await event_service.refresh_if_needed(force_refresh=True)
    else:
        await event_service.refresh_if_needed(force_refresh=False)
    return {"sources": event_service.get_source_statuses()}


@router.get("/{event_id}")
async def get_event_detail(
    event_id: str,
    role_id: Optional[str] = Query(default=None),
    locale: Optional[str] = Query(default=None),
    x_l2h_locale: Optional[str] = Header(default=None),
    accept_language: Optional[str] = Header(default=None),
    user_id: str = Depends(resolve_authenticated_user),
):
    resolved_locale = resolve_request_locale(locale, x_l2h_locale, accept_language)
    selected_role, learner_skills, learner_level = _learner_context(user_id, role_id)
    events = await event_service.get_all_events()
    found = next((e for e in events if e.event_id == event_id), None)
    if not found:
        raise HTTPException(status_code=404, detail="Event not found or expired.")
    match = score_event_for_role(
        found,
        role_slug=selected_role,
        learner_skills=learner_skills,
        learner_level=learner_level,
        locale=resolved_locale,
    )
    return {
        **found.to_dict(),
        "match_score": match.score,
        "match_confidence": match.match_confidence,
        "matched_skills": match.matched_skills,
        "matched_categories": match.matched_categories,
        "match_explanation": match.explanation,
        "match_breakdown": match.breakdown,
    }
