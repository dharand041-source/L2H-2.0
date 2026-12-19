"""
Unified Learner Profile Domain Router (`/api/v1/profile/*`).

Connects Personal Info & Education, Career Preferences, R2 (resume status,
resume-extracted skills, learner-confirmed skills), R1 (challenge-verified skills,
sequential role progress, verified badges), Learning Hub progress, Interview Simulator
sessions, and Application Tracker summary into a single shared learner profile.
"""

from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, Header, Query
from pydantic import BaseModel, Field

from app.core.auth import resolve_authenticated_user, resolve_mutation_user
from app.core.i18n import resolve_request_locale, t_backend
from app.r2.store import get_learner_skills
from app.services.platform_store import (
    get_all_r1_progress,
    get_latest_resume_extraction_summary,
    get_preferences,
    get_profile_details,
    list_applications,
    list_interview_sessions,
    list_learning_topic_progress,
    list_r1_attempts,
    list_r1_badges,
    upsert_preferences,
    upsert_profile_details,
)

router = APIRouter(prefix="/profile", tags=["Shared Learner Profile"])


class EducationEntry(BaseModel):
    id: Optional[str] = None
    institution: str = Field(..., min_length=1, max_length=200)
    degree: str = Field(..., min_length=1, max_length=150)
    department: str = Field(default="", max_length=150)
    graduation_year: Optional[int] = Field(default=None, ge=1950, le=2040)
    cgpa: Optional[str] = Field(default=None, max_length=40)


class ProfileDetailsUpdateRequest(BaseModel):
    user_id: Optional[str] = None
    full_name: Optional[str] = Field(default=None, max_length=150)
    headline: Optional[str] = Field(default=None, max_length=200)
    bio: Optional[str] = Field(default=None, max_length=2000)
    phone: Optional[str] = Field(default=None, max_length=40)
    location: Optional[str] = Field(default=None, max_length=160)
    avatar_url: Optional[str] = None
    portfolio_url: Optional[str] = Field(default=None, max_length=300)
    github_url: Optional[str] = Field(default=None, max_length=300)
    linkedin_url: Optional[str] = Field(default=None, max_length=300)
    career_interests: Optional[List[str]] = None
    education: Optional[List[EducationEntry]] = None


class PreferencesUpdateRequest(BaseModel):
    user_id: Optional[str] = None
    target_role_slug: Optional[str] = Field(default=None, max_length=120)
    preferred_locations: Optional[List[str]] = None
    preferred_work_modes: Optional[List[str]] = None
    experience_level: Optional[str] = Field(default=None, max_length=80)
    employment_preference: Optional[str] = Field(default=None, max_length=40)
    profile_visibility: Optional[str] = Field(default=None, pattern="^(PRIVATE|RECRUITER_OPT_IN|PUBLIC)$")


def _compute_profile_completion(
    profile: dict,
    prefs: dict,
    has_resume: bool,
    confirmed_count: int,
    r1_verified_count: int,
) -> int:
    score = 0
    if (profile.get("full_name") or "").strip():
        score += 15
    if (profile.get("avatar_url") or "").strip():
        score += 10
    if (profile.get("phone") or "").strip() and (profile.get("location") or "").strip():
        score += 10
    if len((profile.get("bio") or "").strip()) >= 10:
        score += 10
    if len(profile.get("education") or []) > 0:
        score += 15
    if (prefs.get("target_role_slug") or "").strip():
        score += 15
    if has_resume:
        score += 15
    if confirmed_count > 0 or r1_verified_count > 0:
        score += 10
    return min(100, score)


def _compute_next_action(
    has_resume: bool,
    confirmed_count: int,
    r1_passed_total: int,
    learning_count: int,
    interview_count: int,
    app_count: int,
    locale: str = "en",
) -> dict:
    if not has_resume and confirmed_count == 0:
        return {
            "stage": "R2_RESUME_ANALYSIS",
            "title": t_backend("next_r2_title", locale),
            "cta": t_backend("next_r2_cta", locale),
            "href": "/app/resume",
        }
    if r1_passed_total == 0:
        return {
            "stage": "R1_SEQUENTIAL_CHALLENGES",
            "title": t_backend("next_r1_title", locale),
            "cta": t_backend("next_r1_cta", locale),
            "href": "/app/practice",
        }
    if learning_count == 0:
        return {
            "stage": "LEARNING_HUB",
            "title": t_backend("next_lh_title", locale),
            "cta": t_backend("next_lh_cta", locale),
            "href": "/app/learning",
        }
    if interview_count == 0:
        return {
            "stage": "INTERVIEW_SIMULATOR",
            "title": t_backend("next_int_title", locale),
            "cta": t_backend("next_int_cta", locale),
            "href": "/app/interview/mock",
        }
    if app_count == 0:
        return {
            "stage": "JOB_MATCHING",
            "title": t_backend("next_job_title", locale),
            "cta": t_backend("next_job_cta", locale),
            "href": "/app/resume/job-match",
        }
    return {
        "stage": "APPLICATION_TRACKER",
        "title": t_backend("next_app_title", locale),
        "cta": t_backend("next_app_cta", locale),
        "href": "/app/applications",
    }


@router.get("/unified")
async def get_unified_profile(
    locale: Optional[str] = Query(default=None),
    x_l2h_locale: Optional[str] = Header(default=None),
    accept_language: Optional[str] = Header(default=None),
    user_id: str = Depends(resolve_authenticated_user),
):
    resolved_locale = resolve_request_locale(locale, x_l2h_locale, accept_language)
    profile = get_profile_details(user_id)
    prefs = get_preferences(user_id)
    resume_latest = get_latest_resume_extraction_summary(user_id)
    r2_skills = get_learner_skills(user_id)

    # Strictly preserve distinct skill origins
    resume_extracted_skills = [
        s for s in r2_skills if str(s.get("source_type", "")).upper() == "RESUME"
    ]
    learner_confirmed_skills = [s for s in r2_skills if bool(s.get("is_confirmed"))]

    badges = list_r1_badges(user_id)
    r1_verified_skills = sorted(
        list({b["verified_skill"] for b in badges if b.get("status") == "EARNED"})
    )
    r1_progress = get_all_r1_progress(user_id)
    r1_attempts = list_r1_attempts(user_id)
    learning_items = list_learning_topic_progress(user_id)
    learning_in_progress_skills = sorted(
        list({
            t["related_skill"]
            for t in learning_items
            if t.get("related_skill") and t.get("status") in ("OPENED", "IN_PROGRESS", "COMPLETED")
        })
    )
    interviews = list_interview_sessions(user_id)
    applications = list_applications(user_id)

    r1_passed_total = sum(len(p.get("completed_ids", [])) for p in r1_progress.values())
    completion_pct = _compute_profile_completion(
        profile=profile,
        prefs=prefs,
        has_resume=bool(resume_latest),
        confirmed_count=len(learner_confirmed_skills),
        r1_verified_count=len(r1_verified_skills),
    )

    next_action = _compute_next_action(
        has_resume=bool(resume_latest),
        confirmed_count=len(learner_confirmed_skills),
        r1_passed_total=r1_passed_total,
        learning_count=len(learning_items),
        interview_count=len(interviews),
        app_count=len(applications),
        locale=resolved_locale,
    )

    upcoming_interviews = [
        a for a in applications if a.get("interview_date") and a.get("status") in ("INTERVIEW", "ASSESSMENT")
    ]

    return {
        "user_id": user_id,
        "locale": resolved_locale,
        "profile": profile,
        "profile_completion_pct": completion_pct,
        "preferences": prefs,
        "r2": {
            "resume_status": resume_latest["status"] if resume_latest else "NOT_UPLOADED",
            "latest_resume": {
                "file_name": resume_latest["file_name"],
                "file_type": resume_latest["file_type"],
                "created_at": resume_latest["created_at"],
                "education_count": len(resume_latest.get("education", [])),
                "experience_count": len(resume_latest.get("experience", [])),
                "projects_count": len(resume_latest.get("projects", [])),
            }
            if resume_latest
            else None,
            "resume_extracted_skills": resume_extracted_skills,
            "learner_confirmed_skills": learner_confirmed_skills,
        },
        "r1": {
            "verified_skills": r1_verified_skills,
            "badges": badges,
            "role_progress": r1_progress,
            "total_completed_challenges": r1_passed_total,
            "recent_attempts_count": len(r1_attempts),
        },
        "learning_hub": {
            "topics": learning_items,
            "in_progress_skills": learning_in_progress_skills,
            "completed_count": sum(1 for t in learning_items if t.get("status") == "COMPLETED"),
            "opened_count": len(learning_items),
        },
        "interview_simulator": {
            "sessions": interviews[:10],
            "total_sessions": len(interviews),
            "latest_score": interviews[0]["overall_score"] if interviews else None,
        },
        "applications": {
            "items": applications,
            "total": len(applications),
            "saved_count": sum(1 for a in applications if a.get("status") == "SAVED"),
            "applied_count": sum(1 for a in applications if a.get("status") in ("APPLIED", "ASSESSMENT", "INTERVIEW", "OFFER", "HIRED")),
            "upcoming_interviews": upcoming_interviews,
        },
        "next_action": next_action,
    }


@router.put("/details")
async def update_profile_details(
    payload: ProfileDetailsUpdateRequest,
    resolved_user: str = Depends(resolve_authenticated_user),
    authorization: Optional[str] = Header(default=None),
):
    target_uid = resolve_mutation_user(payload.user_id, resolved_user, authorization)
    data = payload.model_dump(exclude_none=True)
    data.pop("user_id", None)
    updated = upsert_profile_details(target_uid, data)
    return {"ok": True, "profile": updated}


@router.put("/preferences")
async def update_profile_preferences(
    payload: PreferencesUpdateRequest,
    resolved_user: str = Depends(resolve_authenticated_user),
    authorization: Optional[str] = Header(default=None),
):
    target_uid = resolve_mutation_user(payload.user_id, resolved_user, authorization)
    data = payload.model_dump(exclude_none=True)
    data.pop("user_id", None)
    updated = upsert_preferences(target_uid, data)
    return {"ok": True, "preferences": updated}
