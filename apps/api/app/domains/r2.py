"""
FastAPI Domain Router for R2 Skill Intelligence, Resume Processing,
Career Role Engine, Job Matching, Skill Gaps, Learning Updates, and Evaluation.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field

from app.r2.career_roles import compare_career_roles, get_career_role, list_career_roles
from app.r2.job_integration import extract_job_requirements, fetch_r3_standardized_jobs
from app.r2.learning_engine import build_personalized_learning_steps
from app.r2.matching_engine import compare_resume_against_jobs, match_learner_to_job
from app.r2.resume_processor import process_resume_bytes, process_resume_text
from app.r2.skill_catalog import CANONICAL_SKILL_SPECS, extract_skills_with_provenance
from app.r2.store import (
    get_learner_skills,
    record_learning_steps,
    replace_or_merge_learner_skills,
    save_resume_extraction,
)

router = APIRouter(prefix="/r2", tags=["R2 Skill Intelligence & Matching"])

EVAL_REPORT_PATH = Path(__file__).resolve().parents[2] / "eval" / "evaluation_report.json"


class ResumeTextParseRequest(BaseModel):
    user_id: str = Field(default="demo-learner", min_length=1, max_length=120)
    raw_text: str = Field(..., min_length=1, max_length=250_000)
    file_name: str = Field(default="pasted_resume.txt", max_length=200)


class LearnerSkillInput(BaseModel):
    skill_id: Optional[str] = None
    canonical_name: Optional[str] = None
    original_text: Optional[str] = None
    category: Optional[str] = None
    source_type: str = "MANUAL"
    extraction_method: str = "USER_CONFIRMED"
    confidence: Optional[float] = None
    supporting_text: Optional[str] = None
    evidence_location: Optional[str] = None
    is_confirmed: bool = True
    experience_level: Optional[str] = None


class LearnerSkillsUpdateRequest(BaseModel):
    user_id: str = Field(default="demo-learner", min_length=1, max_length=120)
    mode: str = Field(default="replace", pattern="^(replace|merge)$")
    skills: List[LearnerSkillInput] = Field(default_factory=list, max_length=100)


class JobMatchRequest(BaseModel):
    user_id: str = Field(default="demo-learner", max_length=120)
    learner_skills: List[str] = Field(default_factory=list, max_length=100)
    target_role_slug: Optional[str] = None
    job_ids: Optional[List[str]] = None
    custom_jobs: Optional[List[Dict[str, Any]]] = None
    limit: int = Field(default=10, ge=1, le=200)


class LearningPathUpdateRequest(BaseModel):
    user_id: str = Field(default="demo-learner", max_length=120)
    learner_skills: List[str] = Field(default_factory=list)
    missing_required_skills: List[str] = Field(default_factory=list)
    missing_preferred_skills: List[str] = Field(default_factory=list)
    existing_step_ids: List[str] = Field(default_factory=list)
    completed_step_ids: List[str] = Field(default_factory=list)
    evidence_verified_skill_ids: List[str] = Field(default_factory=list)


@router.get("/skills/catalog")
async def r2_skill_catalog():
    return {
        "total": len(CANONICAL_SKILL_SPECS),
        "skills": [
            {
                "skill_id": s.skill_id,
                "canonical_name": s.canonical_name,
                "category": s.category,
                "esco_label": s.esco_label,
                "aliases": list(s.aliases),
                "related_skills": list(s.related_skills),
            }
            for s in CANONICAL_SKILL_SPECS
        ],
    }


@router.post("/resume/parse")
async def parse_resume_endpoint(
    file: Optional[UploadFile] = File(default=None),
    raw_text: Optional[str] = Form(default=None),
    user_id: str = Form(default="demo-learner"),
):
    """Parse uploaded PDF/DOCX/TXT file or raw resume text with validation and provenance."""
    if file is not None:
        content = await file.read()
        result = process_resume_bytes(
            filename=file.filename or "resume.pdf",
            content_bytes=content,
            content_type=file.content_type or "",
        )
    elif raw_text is not None:
        result = process_resume_text(raw_text=raw_text)
    else:
        raise HTTPException(status_code=400, detail="Provide either a resume file (PDF/DOCX/TXT) or raw_text.")

    if not result.get("ok"):
        status_code = 413 if "exceeds" in str(result.get("error", "")).lower() else 400
        raise HTTPException(status_code=status_code, detail=result)

    stored = save_resume_extraction(user_id, result)
    return {**result, **stored}


@router.post("/resume/parse-text")
async def parse_resume_text_json(payload: ResumeTextParseRequest):
    result = process_resume_text(raw_text=payload.raw_text, file_name=payload.file_name)
    if not result.get("ok"):
        raise HTTPException(status_code=400, detail=result)
    stored = save_resume_extraction(payload.user_id, result)
    return {**result, **stored}


@router.get("/learner/skills")
async def api_get_learner_skills(user_id: str = Query(default="demo-learner")):
    skills = get_learner_skills(user_id)
    return {"user_id": user_id, "count": len(skills), "skills": skills}


@router.put("/learner/skills")
async def api_update_learner_skills(payload: LearnerSkillsUpdateRequest):
    updated = replace_or_merge_learner_skills(
        user_id=payload.user_id,
        skills=[s.model_dump() for s in payload.skills],
        mode=payload.mode,
    )
    return {"user_id": payload.user_id, "count": len(updated), "skills": updated}


@router.get("/career-roles")
async def api_list_career_roles(q: Optional[str] = Query(default=None)):
    roles = list_career_roles(query=q)
    return {"count": len(roles), "roles": roles}


@router.get("/career-roles/compare")
async def api_compare_career_roles(role_a: str = Query(...), role_b: str = Query(...)):
    comp = compare_career_roles(role_a, role_b)
    if not comp:
        raise HTTPException(status_code=404, detail="One or both career role slugs were not found.")
    return comp


@router.get("/career-roles/{role_slug}")
async def api_get_career_role(role_slug: str):
    role = get_career_role(role_slug)
    if not role:
        raise HTTPException(status_code=404, detail=f"Career role '{role_slug}' not found.")
    return role


@router.get("/jobs")
async def api_list_r2_jobs(
    include_live: bool = Query(default=False),
    employment_type: Optional[str] = Query(default=None),
    work_mode: Optional[str] = Query(default=None),
    country: Optional[str] = Query(default=None),
    compensation_status: Optional[str] = Query(default=None),
    fresher_only: Optional[bool] = Query(default=None),
    q: Optional[str] = Query(default=None),
    role_slug: Optional[str] = Query(default=None),
):
    jobs = await fetch_r3_standardized_jobs(
        include_live=include_live,
        employment_type=employment_type,
        work_mode=work_mode,
        country=country,
        compensation_status=compensation_status,
        fresher_only=fresher_only,
        query=q,
        role_slug=role_slug,
    )
    return {"count": len(jobs), "jobs": jobs}


@router.post("/jobs/extract-requirements")
async def api_extract_job_requirements(payload: Dict[str, Any]):
    desc = str(payload.get("description", ""))
    return extract_job_requirements(
        description=desc,
        explicit_required=payload.get("explicit_required"),
        explicit_preferred=payload.get("explicit_preferred"),
    )


@router.post("/jobs/match")
async def api_match_jobs(payload: JobMatchRequest):
    learner_skills = list(payload.learner_skills)
    if not learner_skills:
        saved = get_learner_skills(payload.user_id)
        learner_skills = [s["skill_id"] for s in saved]

    if payload.custom_jobs:
        jobs = [
            {
                **j,
                **extract_job_requirements(
                    j.get("description", ""),
                    j.get("required_skills"),
                    j.get("preferred_skills"),
                ),
            }
            for j in payload.custom_jobs
        ]
    else:
        jobs = await fetch_r3_standardized_jobs(role_slug=payload.target_role_slug)
        if payload.job_ids:
            wanted = set(payload.job_ids)
            jobs = [j for j in jobs if j["job_id"] in wanted]

    matches = compare_resume_against_jobs(learner_skills, jobs[: payload.limit])
    return {
        "user_id": payload.user_id,
        "learner_skill_count": len(learner_skills),
        "total_matched_jobs": len(matches),
        "matches": matches,
    }


@router.get("/jobs/{job_id}/skill-gaps")
async def api_job_skill_gaps(
    job_id: str,
    user_id: str = Query(default="demo-learner"),
    skills: Optional[str] = Query(default=None, description="Comma-separated learner skills"),
):
    learner_skills = [s.strip() for s in skills.split(",") if s.strip()] if skills else [
        s["skill_id"] for s in get_learner_skills(user_id)
    ]
    jobs = await fetch_r3_standardized_jobs()
    job = next((j for j in jobs if j["job_id"] == job_id), None)
    if not job:
        raise HTTPException(status_code=404, detail=f"Job '{job_id}' not found.")
    result = match_learner_to_job(learner_skills, job)
    return result


@router.post("/learning-path/update")
async def api_update_learning_path(payload: LearningPathUpdateRequest):
    learner_set = {
        s["skill_id"] if isinstance(s, dict) else s
        for s in (
            payload.learner_skills
            or [item["skill_id"] for item in get_learner_skills(payload.user_id)]
        )
    }
    plan = build_personalized_learning_steps(
        missing_required_skills=payload.missing_required_skills,
        missing_preferred_skills=payload.missing_preferred_skills,
        learner_skill_ids=learner_set,
        existing_step_ids=set(payload.existing_step_ids),
        completed_step_ids=set(payload.completed_step_ids),
    )
    persisted = record_learning_steps(
        user_id=payload.user_id,
        steps=plan["steps"],
        completed_step_ids=payload.completed_step_ids,
        evidence_verified_skill_ids=payload.evidence_verified_skill_ids,
    )
    return {**plan, **persisted}


@router.get("/evaluation/report")
async def api_get_evaluation_report():
    if not EVAL_REPORT_PATH.exists():
        raise HTTPException(status_code=404, detail="Evaluation report has not been generated yet.")
    return json.loads(EVAL_REPORT_PATH.read_text(encoding="utf-8"))
