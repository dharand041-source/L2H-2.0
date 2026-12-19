"""
Unified Connected Modules Router (`/api/v1/learning/*`, `/api/v1/interview/*`,
`/api/v1/jobs/unified-match`, `/api/v1/applications/*`).

Connects Learning Hub, Interview Simulator, 5-Factor Job Matching, and
Application Tracker cleanly to the shared learner profile without modifying R2.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Header, Query
from pydantic import BaseModel, Field

from app.core.auth import resolve_authenticated_user, resolve_mutation_user
from app.r2.job_integration import fetch_r3_standardized_jobs
from app.r2.skill_catalog import normalize_skill_token
from app.r2.store import get_learner_skills
from app.services.platform_store import (
    get_all_r1_progress,
    get_preferences,
    list_applications,
    list_interview_sessions,
    list_learning_topic_progress,
    list_r1_attempts,
    list_r1_badges,
    record_learning_topic_progress,
    save_interview_session,
    upsert_application,
)
from app.services.r1_challenge_bank import CHALLENGE_BY_ID

router = APIRouter(tags=["Connected Learner Platform"])


# ==================== 1. LEARNING HUB ====================

LEARNING_CURRICULUM_CATALOG: List[Dict[str, Any]] = [
    {
        "topic_id": "lh-py-basics",
        "topic_title": "Python Fundamentals: I/O, Variables, Conditionals & Loops",
        "provider": "Harvard CS50P",
        "url": "https://cs50.harvard.edu/python/",
        "skill": "Python",
        "role_slugs": ["python-developer", "data-analyst", "ai-ml-engineer"],
        "level_band": "Beginner",
        "linked_challenge_ids": ["py-01", "py-02", "py-03", "py-04", "py-05", "ml-01", "ml-02"],
    },
    {
        "topic_id": "lh-py-strings-collections",
        "topic_title": "Python Strings, Lists, Sets & Dictionaries",
        "provider": "W3Schools Python",
        "url": "https://www.w3schools.com/python/",
        "skill": "Python Data Structures",
        "role_slugs": ["python-developer"],
        "level_band": "Intermediate",
        "linked_challenge_ids": ["py-06", "py-07", "py-08", "py-09", "py-10"],
    },
    {
        "topic_id": "lh-da-eda-filtering",
        "topic_title": "Data Cleaning, Filtering, Aggregations & Missing Value Handling",
        "provider": "Kaggle Learn",
        "url": "https://www.kaggle.com/learn/data-cleaning",
        "skill": "Data Cleaning",
        "role_slugs": ["data-analyst", "data-scientist", "data-engineer"],
        "level_band": "Intermediate",
        "linked_challenge_ids": ["da-01", "da-02", "da-03", "da-04", "da-05", "da-06", "da-07", "da-08"],
    },
    {
        "topic_id": "lh-da-sql-analytics",
        "topic_title": "SQL Aggregations, Cohort Joins & Analytical Statistics",
        "provider": "SQLBolt",
        "url": "https://sqlbolt.com/",
        "skill": "SQL",
        "role_slugs": ["data-analyst", "python-developer", "backend-developer"],
        "level_band": "Intermediate",
        "linked_challenge_ids": ["da-09", "da-10"],
    },
    {
        "topic_id": "lh-ml-vectors-math",
        "topic_title": "Python Vectors, Euclidean Distance & Min-Max Normalization",
        "provider": "Scikit-Learn & Kaggle",
        "url": "https://www.kaggle.com/learn/intro-to-machine-learning",
        "skill": "Machine Learning",
        "role_slugs": ["ai-ml-engineer", "data-scientist"],
        "level_band": "Beginner",
        "linked_challenge_ids": ["ml-03", "ml-04", "ml-05"],
    },
    {
        "topic_id": "lh-ml-metrics",
        "topic_title": "Supervised Classification: Error, Accuracy, Precision, Recall & F1",
        "provider": "Scikit-Learn User Guide",
        "url": "https://scikit-learn.org/stable/user_guide.html",
        "skill": "Model Evaluation",
        "role_slugs": ["ai-ml-engineer", "data-scientist"],
        "level_band": "Advanced",
        "linked_challenge_ids": ["ml-06", "ml-07", "ml-08", "ml-09", "ml-10"],
    },
    {
        "topic_id": "lh-docker-deploy",
        "topic_title": "Docker Containers & Microservice Packaging",
        "provider": "Docker Docs",
        "url": "https://docs.docker.com/get-started/",
        "skill": "Docker",
        "role_slugs": ["ai-ml-engineer", "python-developer", "cloud-engineer", "full-stack-developer"],
        "level_band": "Advanced",
        "linked_challenge_ids": [],
    },
    {
        "topic_id": "lh-aws-cloud",
        "topic_title": "AWS Cloud Essentials & IAM Foundations",
        "provider": "AWS Skill Builder",
        "url": "https://explore.skillbuilder.aws/learn",
        "skill": "AWS",
        "role_slugs": ["cloud-engineer", "ai-ml-engineer", "python-developer"],
        "level_band": "Advanced",
        "linked_challenge_ids": [],
    },
]


class LearningProgressPayload(BaseModel):
    user_id: Optional[str] = None
    topic_id: str
    topic_title: str
    related_skill: str
    role_slug: str = "python-developer"
    level_band: str = "Beginner"
    status: str = Field(default="OPENED", pattern="^(OPENED|IN_PROGRESS|COMPLETED)$")


@router.get("/learning/recommendations")
async def get_learning_recommendations(
    role_slug: Optional[str] = Query(default=None),
    user_id: str = Depends(resolve_authenticated_user),
):
    prefs = get_preferences(user_id)
    target_role = role_slug or prefs.get("target_role_slug") or "python-developer"
    attempts = list_r1_attempts(user_id)
    weak_challenge_ids = {
        a["challenge_id"]
        for a in attempts
        if a["status"] != "ACCEPTED"
    }
    r2_skills = get_learner_skills(user_id)
    confirmed_ids = {s["skill_id"] for s in r2_skills if s.get("is_confirmed")}
    saved_progress = {p["topic_id"]: p for p in list_learning_topic_progress(user_id)}

    recommended = []
    for item in LEARNING_CURRICULUM_CATALOG:
        spec = normalize_skill_token(item["skill"])
        skill_id = spec.skill_id if spec else item["skill"].lower().replace(" ", "-")
        weak_match = [cid for cid in item["linked_challenge_ids"] if cid in weak_challenge_ids]
        role_match = target_role in item["role_slugs"]
        is_r2_gap = skill_id not in confirmed_ids

        reasons = []
        if weak_match:
            titles = [CHALLENGE_BY_ID[cid]["title"] for cid in weak_match if cid in CHALLENGE_BY_ID]
            reasons.append(f"Recommended from coding challenge(s): {', '.join(titles[:2])}")
        if is_r2_gap and role_match:
            reasons.append(f"Matches unconfirmed/missing skill '{item['skill']}' for {target_role}")
        if not reasons and role_match:
            reasons.append(f"Aligned with {target_role} career pathway")

        prog = saved_progress.get(item["topic_id"])
        priority_score = (3 if weak_match else 0) + (2 if is_r2_gap else 0) + (1 if role_match else 0)

        recommended.append({
            **item,
            "priority_score": priority_score,
            "reasons": reasons,
            "retry_challenge_id": weak_match[0] if weak_match else (item["linked_challenge_ids"][0] if item["linked_challenge_ids"] else None),
            "progress_status": prog["status"] if prog else "NOT_STARTED",
            "last_activity": prog["last_activity"] if prog else None,
            "awards_r1_badge": False,  # Explicit rule: Learning Hub never awards an R1 badge
        })

    recommended.sort(key=lambda x: (-x["priority_score"], x["level_band"]))
    return {
        "user_id": user_id,
        "role_slug": target_role,
        "weak_r1_challenge_ids": sorted(weak_challenge_ids),
        "recommendations": recommended,
    }


@router.post("/learning/progress")
async def update_learning_progress(
    payload: LearningProgressPayload,
    resolved_user: str = Depends(resolve_authenticated_user),
    authorization: Optional[str] = Header(default=None),
):
    uid = resolve_mutation_user(payload.user_id, resolved_user, authorization)
    rec = record_learning_topic_progress(
        user_id=uid,
        topic_id=payload.topic_id,
        topic_title=payload.topic_title,
        related_skill=payload.related_skill,
        role_slug=payload.role_slug,
        level_band=payload.level_band,
        status=payload.status,
    )
    return {"ok": True, "progress": rec, "awards_r1_badge": False}


# ==================== 2. INTERVIEW SIMULATOR ====================

INTERVIEW_QUESTION_BANK: Dict[str, List[Dict[str, Any]]] = {
    "Beginner": [
        {"id": "int-beg-1", "type": "TECHNICAL", "prompt": "Explain the difference between a list and a dictionary (hash map) in Python or JS and when you choose each.", "keywords": ["order", "index", "key", "value", "lookup", "o(1)", "hash", "mutable"]},
        {"id": "int-beg-2", "type": "APTITUDE", "prompt": "If an API endpoint takes 120ms per query and you batch 5 sequential calls vs run them concurrently, what changes for latency and error handling?", "keywords": ["latency", "parallel", "concurrent", "120", "timeout", "error", "retry"]},
    ],
    "Core Technical": [
        {"id": "int-core-1", "type": "TECHNICAL", "prompt": "Walk through how you validate user input and prevent SQL injection or unsafe execution in backend services.", "keywords": ["parameter", "validate", "sanitize", "schema", "ast", "sandbox", "permission"]},
        {"id": "int-core-2", "type": "ROLE_SPECIFIC", "prompt": "Describe how you normalize raw data or handle missing values and edge cases before computing metrics or scores.", "keywords": ["missing", "null", "normalize", "edge", "zero", "clean", "outlier"]},
    ],
    "Problem-Solving": [
        {"id": "int-prob-1", "type": "ROLE_SPECIFIC", "prompt": "Suppose precision is 0.90 but recall is 0.25 on an imbalanced dataset. What does that mean and how would you investigate?", "keywords": ["false negative", "threshold", "imbalance", "precision", "recall", "positive", "f1"]},
    ],
    "Scenario-Based": [
        {"id": "int-scen-1", "type": "ROLE_SPECIFIC", "prompt": "A production job feed starts returning partial or missing skill descriptions. How should a matching system respond instead of showing misleading scores?", "keywords": ["insufficient", "fallback", "validate", "transparent", "log", "threshold", "user"]},
    ],
    "HR & Communication": [
        {"id": "int-hr-1", "type": "HR", "prompt": "Using the STAR format, describe a debugging obstacle you faced in a project or coding task and what concrete outcome you verified.", "keywords": ["situation", "task", "action", "result", "test", "fix", "metric", "team"]},
    ],
}


class InterviewStartRequest(BaseModel):
    user_id: Optional[str] = None
    role_slug: str = "python-developer"
    interview_type: str = "FULL_MOCK"
    stage_level: str = "Full Mock"


class InterviewAnswerItem(BaseModel):
    question_id: str
    prompt: str
    answer_text: str


class InterviewEvaluateRequest(BaseModel):
    user_id: Optional[str] = None
    role_slug: str = "python-developer"
    interview_type: str = "FULL_MOCK"
    stage_level: str = "Full Mock"
    answers: List[InterviewAnswerItem] = Field(min_length=1)


@router.post("/interview/start")
async def start_interview_session(
    payload: InterviewStartRequest,
    resolved_user: str = Depends(resolve_authenticated_user),
    authorization: Optional[str] = Header(default=None),
):
    uid = resolve_mutation_user(payload.user_id, resolved_user, authorization)
    badges = list_r1_badges(uid)
    r1_verified = [b["verified_skill"] for b in badges if b.get("status") == "EARNED"]
    r2_skills = get_learner_skills(uid)
    r2_unverified = [s["canonical_name"] for s in r2_skills if s.get("canonical_name") not in r1_verified]
    learning_items = list_learning_topic_progress(uid)

    questions = []
    if payload.stage_level == "Full Mock" or payload.interview_type == "FULL_MOCK":
        for band, qs in INTERVIEW_QUESTION_BANK.items():
            for q in qs[:1]:
                questions.append({**q, "stage_level": band})
    else:
        for q in INTERVIEW_QUESTION_BANK.get(payload.stage_level, INTERVIEW_QUESTION_BANK["Beginner"]):
            questions.append({**q, "stage_level": payload.stage_level})

    if not questions:
        questions = [{**q, "stage_level": "Beginner"} for q in INTERVIEW_QUESTION_BANK["Beginner"]]

    # Tailor 1 contextual question around unverified resume claims vs verified skills cleanly
    if r2_unverified:
        questions.append({
            "id": "int-verify-r2",
            "type": "ROLE_SPECIFIC",
            "stage_level": "Verification",
            "prompt": f"Your resume mentions {r2_unverified[0]}, which does not have an R1 verified coding badge yet. Describe a concrete implementation problem you solved using {r2_unverified[0]}.",
            "keywords": [r2_unverified[0].lower(), "implement", "test", "error", "design", "data"],
        })

    return {
        "user_id": uid,
        "role_slug": payload.role_slug,
        "interview_type": payload.interview_type,
        "stage_level": payload.stage_level,
        "context": {
            "r1_verified_skills": r1_verified,
            "unverified_resume_skills": r2_unverified[:5],
            "learning_topics_completed": sum(1 for l in learning_items if l.get("status") == "COMPLETED"),
        },
        "questions": questions,
    }


@router.post("/interview/evaluate")
async def evaluate_interview_answers(
    payload: InterviewEvaluateRequest,
    resolved_user: str = Depends(resolve_authenticated_user),
    authorization: Optional[str] = Header(default=None),
):
    uid = resolve_mutation_user(payload.user_id, resolved_user, authorization)
    all_bank = {q["id"]: q for qs in INTERVIEW_QUESTION_BANK.values() for q in qs}
    turn_results = []
    strengths: List[str] = []
    weak_areas: List[str] = []

    for item in payload.answers:
        txt = (item.answer_text or "").strip()
        words = len(re.findall(r"\b\w+\b", txt))
        spec = all_bank.get(item.question_id)
        keywords = spec["keywords"] if spec else ["implement", "test", "data", "error", "result"]
        hits = [kw for kw in keywords if kw.lower() in txt.lower()]
        depth_score = min(words / 28.0, 1.0) * 50.0
        concept_score = min(len(hits) / max(len(keywords) * 0.5, 1.0), 1.0) * 50.0
        score = round(depth_score + concept_score)

        turn_results.append({
            "question_id": item.question_id,
            "score": score,
            "word_count": words,
            "matched_concepts": hits,
            "feedback": "Clear explanation with concrete technical terms."
            if score >= 70
            else "Add specific edge cases, trade-offs, complexity/metrics, or a concrete example.",
        })
        if score >= 70:
            strengths.append(f"Strong answer on {item.prompt[:55]}...")
        else:
            weak_areas.append(f"Needs deeper concrete examples for: {item.prompt[:55]}...")

    overall = round(sum(t["score"] for t in turn_results) / max(len(turn_results), 1))
    recs = (
        ["Practice failed R1 coding topics in Learning Hub to turn unverified claims into verified evidence."]
        if weak_areas
        else ["Proceed to Job Matching to compare your verified profile against live openings."]
    )
    summary = f"Completed {len(turn_results)} interview question(s) with average score {overall}/100."

    saved = save_interview_session(
        user_id=uid,
        role_slug=payload.role_slug,
        interview_type=payload.interview_type,
        stage_level=payload.stage_level,
        questions=[{"id": a.question_id, "prompt": a.prompt} for a in payload.answers],
        answers=turn_results,
        overall_score=overall,
        strengths=strengths[:4],
        weak_areas=weak_areas[:4],
        recommendations=recs,
        feedback_summary=summary,
    )
    return {**saved, "turn_results": turn_results}


@router.get("/interview/history")
async def get_interview_history(user_id: str = Depends(resolve_authenticated_user)):
    sessions = list_interview_sessions(user_id)
    return {"user_id": user_id, "count": len(sessions), "sessions": sessions}


# ==================== 3. UNIFIED 5-FACTOR JOB MATCHING ====================

class UnifiedJobMatchRequest(BaseModel):
    user_id: Optional[str] = None
    target_role_slug: Optional[str] = None
    custom_jobs: Optional[List[Dict[str, Any]]] = None
    limit: int = Field(default=12, ge=1, le=200)


@router.post("/jobs/unified-match")
async def unified_job_matching(
    payload: UnifiedJobMatchRequest,
    resolved_user: str = Depends(resolve_authenticated_user),
    authorization: Optional[str] = Header(default=None),
):
    """
    Scores jobs using the Section 12.3 5-factor formula while preserving exact skill origin:
      - Required skill match: 40%
      - Verified R1 skill evidence: 20%
      - Experience & education fit: 15%
      - Career role alignment: 15%
      - Location & work preferences: 10%
    """
    uid = resolve_mutation_user(payload.user_id, resolved_user, authorization)
    prefs = get_preferences(uid)
    target_role = payload.target_role_slug or prefs.get("target_role_slug") or ""

    r2_skills = get_learner_skills(uid)
    confirmed_ids = {s["skill_id"] for s in r2_skills if s.get("is_confirmed")}
    extracted_ids = {s["skill_id"] for s in r2_skills if str(s.get("source_type", "")).upper() == "RESUME"}
    badges = list_r1_badges(uid)
    verified_raw = [b["verified_skill"] for b in badges if b.get("status") == "EARNED"]
    verified_ids = set()
    for vs in verified_raw:
        spec = normalize_skill_token(vs)
        verified_ids.add(spec.skill_id if spec else vs.lower().replace(" ", "-"))
    # Map challenge verification skills cleanly to base role language/domain too
    for b in badges:
        if b.get("role_slug") == "python-developer":
            verified_ids.add("python")
        elif b.get("role_slug") == "data-analyst":
            verified_ids.update({"sql", "data-cleaning"})
        elif b.get("role_slug") == "ai-ml-engineer":
            verified_ids.update({"python", "machine-learning"})

    all_learner_ids = confirmed_ids | extracted_ids | verified_ids
    pref_modes = {m.lower() for m in prefs.get("preferred_work_modes", [])}
    pref_locs = {l.lower() for l in prefs.get("preferred_locations", [])}

    jobs = payload.custom_jobs if payload.custom_jobs else await fetch_r3_standardized_jobs()
    results = []
    for j in jobs[: payload.limit]:
        req_raw = j.get("required_skills") or []
        req_ids = []
        for r in req_raw:
            sp = normalize_skill_token(str(r))
            req_ids.append(sp.skill_id if sp else str(r).lower().replace(" ", "-"))

        matched = []
        missing = []
        verified_hits = 0
        for sid in req_ids:
            if sid in all_learner_ids:
                origins = []
                if sid in verified_ids:
                    origins.append("R1_VERIFIED")
                    verified_hits += 1
                if sid in confirmed_ids:
                    origins.append("CONFIRMED")
                if sid in extracted_ids:
                    origins.append("RESUME_EXTRACTED")
                matched.append({"skill_id": sid, "origins": origins})
            else:
                missing.append(sid)

        req_ratio = (len(matched) / len(req_ids)) if req_ids else 0.0
        ver_ratio = (verified_hits / max(len(req_ids), 1)) if verified_ids else 0.0
        exp_edu_score = 15.0 if j.get("fresher_eligible", True) or "entry" in str(j.get("experience_level", "")).lower() or "0-" in str(j.get("experience_level", "")) else 8.0
        role_align_score = 15.0 if (not target_role or j.get("role_slug") == target_role) else 6.0

        wm = str(j.get("work_mode") or ("Remote" if j.get("is_remote") else "Onsite")).lower()
        loc_txt = str(j.get("location") or "").lower()
        pref_score = 10.0 if (not pref_modes and not pref_locs) or (wm in pref_modes) or any(pl in loc_txt for pl in pref_locs) else 4.0

        req_pts = round(req_ratio * 40.0, 1)
        ver_pts = round(ver_ratio * 20.0, 1)
        total = min(100, round(req_pts + ver_pts + exp_edu_score + role_align_score + pref_score)) if req_ids else None

        results.append({
            "job_id": j.get("job_id") or j.get("id"),
            "company_name": j.get("company_name") or j.get("companyName"),
            "job_title": j.get("job_title") or j.get("title"),
            "location": j.get("location"),
            "work_mode": j.get("work_mode") or ("Remote" if j.get("is_remote") else "Onsite"),
            "experience_level": j.get("experience_level"),
            "description": j.get("description"),
            "original_application_url": j.get("original_application_url") or j.get("applyUrl"),
            "source_name": j.get("source_name") or j.get("source"),
            "last_verified_at": j.get("last_verified_at"),
            "match_score": total,
            "weights_model": "40% Req + 20% Verified + 15% Exp/Edu + 15% Role + 10% Location/Work (calibration baseline)",
            "breakdown": {
                "required_40": req_pts,
                "verified_evidence_20": ver_pts,
                "experience_education_15": exp_edu_score,
                "role_alignment_15": role_align_score,
                "location_work_10": pref_score,
            },
            "required_skills": req_ids,
            "matched_skills": matched,
            "missing_skills": missing,
        })

    results.sort(key=lambda r: (r["match_score"] is not None, r["match_score"] or -1), reverse=True)
    return {"user_id": uid, "target_role_slug": target_role, "matches": results}


# ==================== 4. APPLICATION TRACKER ====================

class ApplicationUpsertRequest(BaseModel):
    user_id: Optional[str] = None
    job_id: str
    company_name: str = "Employer"
    job_title: str = "Software Role"
    role_slug: Optional[str] = ""
    location: Optional[str] = ""
    work_mode: Optional[str] = ""
    original_job_link: Optional[str] = ""
    status: str = "SAVED"
    applied_date: Optional[str] = None
    interview_date: Optional[str] = None
    reminder_at: Optional[str] = None
    notes: Optional[str] = ""
    note: Optional[str] = ""


@router.get("/applications")
async def get_learner_applications(
    status: Optional[str] = Query(default=None),
    company: Optional[str] = Query(default=None),
    role_slug: Optional[str] = Query(default=None),
    user_id: str = Depends(resolve_authenticated_user),
):
    items = list_applications(user_id, status=status, company=company, role_slug=role_slug)
    return {"user_id": user_id, "count": len(items), "applications": items}


@router.post("/applications")
async def save_or_update_application(
    payload: ApplicationUpsertRequest,
    resolved_user: str = Depends(resolve_authenticated_user),
    authorization: Optional[str] = Header(default=None),
):
    uid = resolve_mutation_user(payload.user_id, resolved_user, authorization)
    rec = upsert_application(uid, payload.model_dump())
    return {"ok": True, "application": rec}
