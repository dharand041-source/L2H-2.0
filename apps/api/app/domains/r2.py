"""
FastAPI Domain Router for R2 Skill Intelligence, Resume Processing,
Career Role Engine, Job Matching, Skill Gaps, Learning Updates, and Evaluation.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, Query, Request, Response, UploadFile
from pydantic import BaseModel, Field

from app.core.auth import (
    AuthActor,
    assert_owner_or_forbidden,
    require_strict_actor,
    resolve_authenticated_user,
    resolve_mutation_user,
    verify_bearer_token,
)
from app.core.rate_limit import check_rate_limit
from app.r2.career_roles import compare_career_roles, get_career_role, list_career_roles
from app.r2.job_integration import extract_job_requirements, fetch_r3_standardized_jobs
from app.r2.learning_engine import build_personalized_learning_steps
from app.r2.matching_engine import compare_resume_against_jobs, match_learner_to_job
from app.r2.resume_processor import process_resume_bytes, process_resume_text
from app.r2.skill_catalog import CANONICAL_SKILL_SPECS, extract_skills_with_provenance, normalize_skill_token
from app.r2.store import (
    get_learner_skills,
    get_resume_extraction_by_id,
    list_user_resumes,
    record_learning_steps,
    replace_or_merge_learner_skills,
    save_resume_extraction,
    update_resume_extracted_data,
    update_resume_storage_path,
)
from app.services.platform_store import (
    get_trusted_user_role,
    list_learning_topic_progress,
    list_r1_badges,
    log_audit_event,
)
from app.services.resume_preview import render_resume_preview
from app.services.resume_storage import (
    create_short_lived_download_url,
    infer_mime_type,
    read_private_resume_bytes,
    store_private_resume_bytes,
    verify_signed_download_token,
)

router = APIRouter(prefix="/r2", tags=["R2 Skill Intelligence & Matching"])

EVAL_REPORT_PATH = Path(__file__).resolve().parents[2] / "eval" / "evaluation_report.json"


class ResumeTextParseRequest(BaseModel):
    user_id: Optional[str] = Field(default=None, min_length=1, max_length=120)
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
    user_id: Optional[str] = Field(default=None, min_length=1, max_length=120)
    mode: str = Field(default="replace", pattern="^(replace|merge)$")
    skills: List[LearnerSkillInput] = Field(default_factory=list, max_length=100)


class JobMatchRequest(BaseModel):
    user_id: Optional[str] = Field(default=None, max_length=120)
    learner_skills: List[str] = Field(default_factory=list, max_length=100)
    target_role_slug: Optional[str] = None
    job_ids: Optional[List[str]] = None
    custom_jobs: Optional[List[Dict[str, Any]]] = None
    limit: int = Field(default=10, ge=1, le=200)


class LearningPathUpdateRequest(BaseModel):
    user_id: Optional[str] = Field(default=None, max_length=120)
    learner_skills: List[str] = Field(default_factory=list)
    missing_required_skills: List[str] = Field(default_factory=list)
    missing_preferred_skills: List[str] = Field(default_factory=list)
    existing_step_ids: List[str] = Field(default_factory=list)
    completed_step_ids: List[str] = Field(default_factory=list)
    evidence_verified_skill_ids: List[str] = Field(default_factory=list)


class ExtractedResumeCorrectionRequest(BaseModel):
    contact: Optional[Dict[str, Any]] = None
    education: Optional[List[Any]] = None
    experience: Optional[List[Any]] = None
    projects: Optional[List[Any]] = None
    certifications: Optional[List[Any]] = None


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
    request: Request,
    file: Optional[UploadFile] = File(default=None),
    raw_text: Optional[str] = Form(default=None),
    user_id: Optional[str] = Form(default=None),
    resolved_user: str = Depends(resolve_authenticated_user),
    authorization: Optional[str] = Header(default=None),
):
    """Parse uploaded PDF/DOCX/TXT file or raw resume text with private binary storage and provenance."""
    check_rate_limit(request, scope="resume_upload", max_requests=20)
    actor_uid = resolve_mutation_user(user_id, resolved_user, authorization)
    raw_bytes: Optional[bytes] = None
    safe_filename = "pasted_resume.txt"
    mime_hint: Optional[str] = None

    if file is not None:
        raw_bytes = await file.read()
        safe_filename = file.filename or "resume.pdf"
        mime_hint = file.content_type or ""
        result = process_resume_bytes(
            filename=safe_filename,
            content_bytes=raw_bytes,
            content_type=mime_hint,
        )
    elif raw_text is not None:
        result = process_resume_text(raw_text=raw_text)
        raw_bytes = raw_text.encode("utf-8")
        mime_hint = "text/plain"
    else:
        raise HTTPException(status_code=400, detail="Provide either a resume file (PDF/DOCX/TXT) or raw_text.")

    if not result.get("ok"):
        status_code = 413 if "exceeds" in str(result.get("error", "")).lower() else 400
        raise HTTPException(status_code=status_code, detail=result)

    stored = save_resume_extraction(actor_uid, result)
    resume_id = stored["resume_id"]

    if raw_bytes is not None and not stored.get("storage_path"):
        storage_path, stored_mime = store_private_resume_bytes(
            user_id=actor_uid,
            resume_id=resume_id,
            filename=result.get("file_name") or safe_filename,
            content_bytes=raw_bytes,
            content_type=mime_hint,
        )
        update_resume_storage_path(resume_id, actor_uid, storage_path, stored_mime)
        stored["storage_path"] = storage_path
        stored["mime_type"] = stored_mime

    log_audit_event(
        actor_uid,
        "RESUME_UPLOADED",
        "r2_resume",
        {
            "file_name": result.get("file_name"),
            "file_type": result.get("file_type"),
            "is_duplicate": stored.get("is_duplicate", False),
        },
        actor_role=get_trusted_user_role(actor_uid),
        target_resource_type="resume",
        target_resource_id=resume_id,
        result="ALLOWED",
    )
    return {**result, **stored}


@router.get("/resumes")
async def api_list_my_resumes(actor: AuthActor = Depends(require_strict_actor)):
    """List only the authenticated learner's private resume records."""
    resumes = list_user_resumes(actor.user_id)
    return {"user_id": actor.user_id, "count": len(resumes), "resumes": resumes}


@router.get("/resumes/{resume_id}/download-url")
async def api_get_resume_download_url(
    resume_id: str,
    request: Request,
    actor: AuthActor = Depends(require_strict_actor),
):
    """Issue a short-lived (60s) signed download URL strictly for the verified resume owner."""
    check_rate_limit(request, scope="resume_download", max_requests=30)
    rec = get_resume_extraction_by_id(resume_id)
    if not rec:
        raise HTTPException(status_code=404, detail="Resume record not found.")

    # Never allow recruiters, admins, or other learners to download another user's private original resume
    assert_owner_or_forbidden(actor, rec["user_id"], "resume", resume_id, allow_admin=False)

    storage_path = rec.get("storage_path")
    if not storage_path:
        raise HTTPException(status_code=404, detail="Original binary is unavailable for this resume extraction.")

    signed_url, ttl_sec, backend = create_short_lived_download_url(
        resume_id=resume_id,
        owner_user_id=rec["user_id"],
        storage_path=storage_path,
        ttl_seconds=60,
    )
    log_audit_event(
        actor.user_id,
        "RESUME_SIGNED_URL_ISSUED",
        "r4_resume_storage",
        {"storage_backend": backend, "expires_in_seconds": ttl_sec},
        actor_role=actor.role,
        target_resource_type="resume",
        target_resource_id=resume_id,
        result="ALLOWED",
    )
    return {
        "resume_id": resume_id,
        "file_name": rec["file_name"],
        "download_url": signed_url,
        "expires_in_seconds": ttl_sec,
        "storage_backend": backend,
    }


@router.get("/resumes/{resume_id}/download")
async def api_download_private_resume(
    resume_id: str,
    token: Optional[str] = Query(default=None),
    authorization: Optional[str] = Header(default=None),
):
    """Serve private resume binary via short-lived signed token or verified owner session."""
    rec = get_resume_extraction_by_id(resume_id)
    if not rec:
        raise HTTPException(status_code=404, detail="Resume record not found.")

    storage_path = rec.get("storage_path") or ""
    authorized = False
    actor_id = "anonymous"
    actor_role = "learner"

    if token:
        if verify_signed_download_token(token, resume_id, rec["user_id"], storage_path):
            authorized = True
            actor_id = rec["user_id"]
            actor_role = get_trusted_user_role(rec["user_id"])
    elif authorization:
        claims = verify_bearer_token(authorization)
        if claims:
            actor_id = claims["sub"]
            actor_role = get_trusted_user_role(actor_id)
            if actor_id == rec["user_id"] or (claims.get("email") and claims["email"] == rec["user_id"]):
                authorized = True

    if not authorized:
        log_audit_event(
            actor_id,
            "RESUME_DOWNLOAD_DENIED",
            "r4_resume_storage",
            {"had_token": bool(token), "had_auth": bool(authorization)},
            actor_role=actor_role,
            target_resource_type="resume",
            target_resource_id=resume_id,
            result="DENIED",
        )
        raise HTTPException(status_code=403 if (token or authorization) else 401, detail="Unauthorized resume download.")

    data = read_private_resume_bytes(storage_path, owner_user_id=rec["user_id"])
    if data is None:
        raise HTTPException(status_code=404, detail="Stored resume binary not found.")

    mime = rec.get("mime_type") or infer_mime_type(rec["file_name"], None)
    safe_dl_name = Path(rec["file_name"] or "resume.pdf").name.replace('"', "")
    log_audit_event(
        actor_id,
        "RESUME_DOWNLOADED",
        "r4_resume_storage",
        {"file_name": safe_dl_name},
        actor_role=actor_role,
        target_resource_type="resume",
        target_resource_id=resume_id,
        result="ALLOWED",
    )
    return Response(
        content=data,
        media_type=mime,
        headers={
            "Content-Disposition": f'attachment; filename="{safe_dl_name}"',
            "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.get("/resumes/{resume_id}/preview")
async def api_preview_private_resume(
    resume_id: str,
    page: int = Query(default=1, ge=1, le=200),
    zoom: float = Query(default=1.25, ge=0.5, le=2.5),
    actor: AuthActor = Depends(require_strict_actor),
):
    """
    Render an actual document preview (PDF page image or safe structured DOCX AST)
    strictly for the verified resume owner. Never exposes raw XML or executable HTML.
    """
    rec = get_resume_extraction_by_id(resume_id)
    if not rec:
        raise HTTPException(status_code=404, detail="Resume record not found.")

    assert_owner_or_forbidden(actor, rec["user_id"], "resume", resume_id, allow_admin=False)

    storage_path = rec.get("storage_path")
    if not storage_path:
        raise HTTPException(
            status_code=404,
            detail="Original uploaded file is unavailable for document preview.",
        )

    data = read_private_resume_bytes(storage_path, owner_user_id=rec["user_id"])
    if data is None:
        raise HTTPException(
            status_code=404,
            detail="Original uploaded file could not be loaded from private storage.",
        )

    rendered = render_resume_preview(
        file_type=rec.get("file_type") or "PDF",
        content_bytes=data,
        page=page,
        zoom=zoom,
    )
    if not rendered.get("ok"):
        raise HTTPException(status_code=422, detail=rendered)

    log_audit_event(
        actor.user_id,
        "RESUME_PREVIEW_RENDERED",
        "r4_resume_storage",
        {"file_type": rec.get("file_type"), "page": rendered.get("current_page", 1)},
        actor_role=actor.role,
        target_resource_type="resume",
        target_resource_id=resume_id,
        result="ALLOWED",
    )

    return {
        **rendered,
        "resume_id": resume_id,
        "file_name": rec.get("file_name"),
        "file_type": rec.get("file_type"),
        "file_size_bytes": rec.get("file_size_bytes"),
        "created_at": rec.get("created_at"),
    }


@router.put("/resumes/{resume_id}/extracted")
async def api_update_extracted_resume_sections(
    resume_id: str,
    payload: ExtractedResumeCorrectionRequest,
    actor: AuthActor = Depends(require_strict_actor),
):
    """Allow the resume owner to correct extracted Personal Info, Education, Experience, Projects, or Certifications."""
    rec = get_resume_extraction_by_id(resume_id)
    if not rec:
        raise HTTPException(status_code=404, detail="Resume record not found.")

    assert_owner_or_forbidden(actor, rec["user_id"], "resume", resume_id, allow_admin=False)

    updated = update_resume_extracted_data(
        resume_id,
        rec["user_id"],
        contact=payload.contact,
        education=payload.education,
        experience=payload.experience,
        projects=payload.projects,
        certifications=payload.certifications,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Resume record not found.")

    log_audit_event(
        actor.user_id,
        "RESUME_EXTRACTED_UPDATED",
        "r2_resume",
        {"resume_id": resume_id},
        actor_role=actor.role,
        target_resource_type="resume",
        target_resource_id=resume_id,
        result="ALLOWED",
    )
    return {"ok": True, **updated}


@router.post("/resume/parse-text")
async def parse_resume_text_json(
    payload: ResumeTextParseRequest,
    resolved_user: str = Depends(resolve_authenticated_user),
    authorization: Optional[str] = Header(default=None),
):
    actor_uid = resolve_mutation_user(payload.user_id, resolved_user, authorization)
    result = process_resume_text(raw_text=payload.raw_text, file_name=payload.file_name)
    if not result.get("ok"):
        raise HTTPException(status_code=400, detail=result)
    stored = save_resume_extraction(actor_uid, result)
    if not stored.get("storage_path"):
        storage_path, stored_mime = store_private_resume_bytes(
            user_id=actor_uid,
            resume_id=stored["resume_id"],
            filename=result.get("file_name") or payload.file_name or "pasted_resume.txt",
            content_bytes=payload.raw_text.encode("utf-8"),
            content_type="text/plain",
        )
        update_resume_storage_path(stored["resume_id"], actor_uid, storage_path, stored_mime)
        stored["storage_path"] = storage_path
        stored["mime_type"] = stored_mime
    return {**result, **stored}


@router.get("/learner/skills")
async def api_get_learner_skills(resolved_user: str = Depends(resolve_authenticated_user)):
    skills = get_learner_skills(resolved_user)
    learning_topics = list_learning_topic_progress(resolved_user)
    badges = [b for b in list_r1_badges(resolved_user) if b.get("status") == "EARNED"]

    resume_extracted = [s["skill_id"] for s in skills if not s.get("is_confirmed") and str(s.get("source_type", "")).upper() == "RESUME"]
    learner_confirmed = [s["skill_id"] for s in skills if s.get("is_confirmed")]
    learning_in_progress = sorted({str(t.get("related_skill", "")).lower().replace(" ", "-") for t in learning_topics if t.get("related_skill")})
    r1_verified_set = set()
    for b in badges:
        vs = b.get("verified_skill")
        if vs:
            r1_verified_set.add(vs)
            spec = normalize_skill_token(vs)
            if spec:
                r1_verified_set.add(spec.skill_id)
        if b.get("role_slug") == "python-developer":
            r1_verified_set.add("python")
        elif b.get("role_slug") == "data-analyst":
            r1_verified_set.update({"sql", "data-cleaning"})
        elif b.get("role_slug") == "ai-ml-engineer":
            r1_verified_set.update({"python", "machine-learning"})
    r1_verified = sorted(r1_verified_set)

    return {
        "user_id": resolved_user,
        "count": len(skills),
        "skills": skills,
        "provenance": {
            "resume_extracted": resume_extracted,
            "learner_confirmed": learner_confirmed,
            "learning_in_progress": learning_in_progress,
            "r1_verified": r1_verified,
        },
    }


@router.put("/learner/skills")
async def api_update_learner_skills(
    payload: LearnerSkillsUpdateRequest,
    resolved_user: str = Depends(resolve_authenticated_user),
    authorization: Optional[str] = Header(default=None),
):
    actor_uid = resolve_mutation_user(payload.user_id, resolved_user, authorization)
    updated = replace_or_merge_learner_skills(
        user_id=actor_uid,
        skills=[s.model_dump() for s in payload.skills],
        mode=payload.mode,
    )
    return {"user_id": actor_uid, "count": len(updated), "skills": updated}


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
async def api_match_jobs(
    payload: JobMatchRequest,
    resolved_user: str = Depends(resolve_authenticated_user),
    authorization: Optional[str] = Header(default=None),
):
    actor_uid = resolve_mutation_user(payload.user_id, resolved_user, authorization)
    learner_skills = list(payload.learner_skills)
    if not learner_skills:
        saved = get_learner_skills(actor_uid)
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
        "user_id": actor_uid,
        "learner_skill_count": len(learner_skills),
        "total_matched_jobs": len(matches),
        "matches": matches,
    }


@router.get("/jobs/{job_id}/skill-gaps")
async def api_job_skill_gaps(
    job_id: str,
    skills: Optional[str] = Query(default=None, description="Comma-separated learner skills"),
    resolved_user: str = Depends(resolve_authenticated_user),
):
    learner_skills = [s.strip() for s in skills.split(",") if s.strip()] if skills else [
        s["skill_id"] for s in get_learner_skills(resolved_user)
    ]
    jobs = await fetch_r3_standardized_jobs()
    job = next((j for j in jobs if j["job_id"] == job_id), None)
    if not job:
        raise HTTPException(status_code=404, detail=f"Job '{job_id}' not found.")
    result = match_learner_to_job(learner_skills, job)
    return result


@router.post("/learning-path/update")
async def api_update_learning_path(
    payload: LearningPathUpdateRequest,
    resolved_user: str = Depends(resolve_authenticated_user),
    authorization: Optional[str] = Header(default=None),
):
    actor_uid = resolve_mutation_user(payload.user_id, resolved_user, authorization)
    learner_set = {
        s["skill_id"] if isinstance(s, dict) else s
        for s in (
            payload.learner_skills
            or [item["skill_id"] for item in get_learner_skills(actor_uid)]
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
        user_id=actor_uid,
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
