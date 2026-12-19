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
from app.core.i18n import resolve_request_locale, t_backend
from app.r2.job_integration import extract_job_requirements, fetch_r3_standardized_jobs
from app.r2.learning_engine import get_learning_resource_for_skill
from app.r2.skill_catalog import SKILL_BY_ID, normalize_skill_token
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
    record_learning_topic_progress,
    save_interview_session,
    upsert_application,
)
from app.services.r1_challenge_bank import CHALLENGE_BY_ID
from app.services.r3_sync import list_synced_opportunities, synchronize_live_opportunities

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
    locale: Optional[str] = Query(default=None),
    x_l2h_locale: Optional[str] = Header(default=None),
    accept_language: Optional[str] = Header(default=None),
    user_id: str = Depends(resolve_authenticated_user),
):
    resolved_locale = resolve_request_locale(locale, x_l2h_locale, accept_language)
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
            reasons.append(t_backend("learn_reason_weak", resolved_locale, titles=", ".join(titles[:2])))
        if is_r2_gap and role_match:
            reasons.append(t_backend("learn_reason_gap", resolved_locale, skill=item["skill"], role=target_role))
        if not reasons and role_match:
            reasons.append(t_backend("learn_reason_aligned", resolved_locale, role=target_role))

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
        "locale": resolved_locale,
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
    locale: Optional[str] = None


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
    x_l2h_locale: Optional[str] = Header(default=None),
    accept_language: Optional[str] = Header(default=None),
):
    resolved_locale = resolve_request_locale(payload.locale, x_l2h_locale, accept_language)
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
            "feedback": t_backend("interview_fb_strong", resolved_locale)
            if score >= 70
            else t_backend("interview_fb_weak", resolved_locale),
        })
        if score >= 70:
            strengths.append(t_backend("interview_strength", resolved_locale, prompt=item.prompt[:55]))
        else:
            weak_areas.append(t_backend("interview_weak", resolved_locale, prompt=item.prompt[:55]))

    overall = round(sum(t["score"] for t in turn_results) / max(len(turn_results), 1))
    recs = (
        [t_backend("interview_rec_weak", resolved_locale)]
        if weak_areas
        else [t_backend("interview_rec_strong", resolved_locale)]
    )
    summary = t_backend("interview_summary", resolved_locale, count=len(turn_results), score=overall)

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
    return {**saved, "turn_results": turn_results, "locale": resolved_locale}


@router.get("/interview/history")
async def get_interview_history(user_id: str = Depends(resolve_authenticated_user)):
    sessions = list_interview_sessions(user_id)
    return {"user_id": user_id, "count": len(sessions), "sessions": sessions}


# ==================== 3. UNIFIED 5-FACTOR JOB MATCHING ====================

class UnifiedJobMatchRequest(BaseModel):
    user_id: Optional[str] = None
    target_role_slug: Optional[str] = None
    employment_type: Optional[str] = None
    include_expired: bool = False
    custom_jobs: Optional[List[Dict[str, Any]]] = None
    limit: int = Field(default=30, ge=1, le=200)
    locale: Optional[str] = None


def _skill_display_name(skill_id: str) -> str:
    spec = SKILL_BY_ID.get(skill_id)
    return spec.canonical_name if spec else skill_id.replace("-", " ").title()


def _find_learning_link(skill_id: str) -> Optional[Dict[str, Any]]:
    norm = skill_id.lower().strip()
    for topic in LEARNING_CURRICULUM_CATALOG:
        ts_spec = normalize_skill_token(topic["skill"])
        ts_id = ts_spec.skill_id if ts_spec else topic["skill"].lower().replace(" ", "-")
        if ts_id == norm:
            return {
                "topic_id": topic["topic_id"],
                "title": topic["topic_title"],
                "provider": topic["provider"],
                "url": topic["url"],
                "learning_hub_href": f"/app/learning?skill={norm}",
            }
    res = get_learning_resource_for_skill(norm)
    if res:
        return {
            "topic_id": f"r2-{norm}",
            "title": res["title"],
            "provider": res["provider"],
            "url": res["url"],
            "learning_hub_href": f"/app/learning?skill={norm}",
        }
    return None


@router.post("/jobs/unified-match")
async def unified_job_matching(
    payload: UnifiedJobMatchRequest,
    resolved_user: str = Depends(resolve_authenticated_user),
    authorization: Optional[str] = Header(default=None),
    x_l2h_locale: Optional[str] = Header(default=None),
    accept_language: Optional[str] = Header(default=None),
):
    resolved_locale = resolve_request_locale(payload.locale, x_l2h_locale, accept_language)
    """
    Scores live-synced R3 jobs & internships using the 5-factor formula while preserving
    exact skill provenance and treating unknown job/learner metadata neutrally:
      - Required skill compatibility: 40%
      - Relevant R1-verified evidence: 20% (confidence boost; missing badge never means lacking skill)
      - Education & experience eligibility: 15%
      - Target career role alignment: 15%
      - Location & work preferences: 10%
    """
    uid = resolve_mutation_user(payload.user_id, resolved_user, authorization)
    prefs = get_preferences(uid)
    details = get_profile_details(uid)
    resume_summary = get_latest_resume_extraction_summary(uid)
    target_role = payload.target_role_slug or prefs.get("target_role_slug") or ""

    r2_skills = get_learner_skills(uid)
    confirmed_ids = {s["skill_id"] for s in r2_skills if s.get("is_confirmed")}
    extracted_ids = {s["skill_id"] for s in r2_skills if str(s.get("source_type", "")).upper() == "RESUME"}
    learning_topics = list_learning_topic_progress(uid)
    learning_ids = {
        (normalize_skill_token(t["related_skill"]).skill_id if normalize_skill_token(t["related_skill"]) else str(t["related_skill"]).lower().replace(" ", "-"))
        for t in learning_topics
        if t.get("related_skill")
    }

    badges = list_r1_badges(uid)
    verified_raw = [b["verified_skill"] for b in badges if b.get("status") == "EARNED"]
    verified_ids = set()
    for vs in verified_raw:
        spec = normalize_skill_token(vs)
        verified_ids.add(spec.skill_id if spec else vs.lower().replace(" ", "-"))
    for b in badges:
        if b.get("status") != "EARNED":
            continue
        if b.get("role_slug") == "python-developer":
            verified_ids.add("python")
        elif b.get("role_slug") == "data-analyst":
            verified_ids.update({"sql", "data-cleaning"})
        elif b.get("role_slug") == "ai-ml-engineer":
            verified_ids.update({"python", "machine-learning"})

    all_held_ids = confirmed_ids | extracted_ids | verified_ids
    pref_modes = {m.lower() for m in prefs.get("preferred_work_modes", [])}
    pref_locs = {l.lower() for l in prefs.get("preferred_locations", [])}

    # Resolve genuine learner education & experience for eligibility checks
    learner_edu = (details.get("education") or []) or (resume_summary.get("education") if resume_summary else []) or []
    learner_exp_items = (resume_summary.get("experience") if resume_summary else []) or []
    learner_years = len(learner_exp_items)

    sync_status_meta: Optional[Dict[str, Any]] = None
    feed_state = "CUSTOM"
    if payload.custom_jobs is not None:
        jobs = payload.custom_jobs
    else:
        synced = list_synced_opportunities(
            employment_type=payload.employment_type,
            role_slug=target_role or None,
            include_expired=payload.include_expired,
            limit=max(payload.limit, 60),
        )
        if not synced["sync_status"].get("has_synced"):
            await synchronize_live_opportunities(trigger_type="initial_bootstrap", limit_per_source=15)
            synced = list_synced_opportunities(
                employment_type=payload.employment_type,
                role_slug=target_role or None,
                include_expired=payload.include_expired,
                limit=max(payload.limit, 60),
            )
        jobs = synced["opportunities"]
        sync_status_meta = synced["sync_status"]
        feed_state = (
            "LIVE_AVAILABLE"
            if len(jobs) > 0
            else ("FEED_UNAVAILABLE" if sync_status_meta.get("status") == "FAILED" else "NO_LISTINGS")
        )

    results = []
    for j in jobs[: payload.limit]:
        req_raw = j.get("required_skills") or []
        pref_raw = j.get("preferred_skills") or []
        req_ids: List[str] = []
        for r in req_raw:
            sp = normalize_skill_token(str(r))
            sid = sp.skill_id if sp else str(r).lower().replace(" ", "-")
            if sid and sid not in req_ids:
                req_ids.append(sid)

        pref_ids: List[str] = []
        for r in pref_raw:
            sp = normalize_skill_token(str(r))
            sid = sp.skill_id if sp else str(r).lower().replace(" ", "-")
            if sid and sid not in req_ids and sid not in pref_ids:
                pref_ids.append(sid)

        if not req_ids and j.get("description"):
            extracted = extract_job_requirements(str(j.get("description") or ""))
            req_ids = extracted["required_skills"]
            if not pref_ids:
                pref_ids = extracted["preferred_skills"]

        matched: List[Dict[str, Any]] = []
        missing_unconfirmed: List[Dict[str, Any]] = []
        missing_ids: List[str] = []
        verified_hits = 0

        for sid in req_ids:
            if sid in all_held_ids:
                origins = []
                if sid in verified_ids:
                    origins.append("R1_VERIFIED")
                    verified_hits += 1
                if sid in confirmed_ids:
                    origins.append("CONFIRMED")
                if sid in extracted_ids:
                    origins.append("RESUME_EXTRACTED")
                if sid in learning_ids:
                    origins.append("LEARNING_IN_PROGRESS")
                matched.append({
                    "skill_id": sid,
                    "canonical_name": _skill_display_name(sid),
                    "origins": origins,
                })
            else:
                missing_ids.append(sid)
                missing_unconfirmed.append({
                    "skill_id": sid,
                    "canonical_name": _skill_display_name(sid),
                    "requirement_type": "REQUIRED",
                    "in_learning": sid in learning_ids,
                    "learning_resource": _find_learning_link(sid),
                })

        for sid in pref_ids:
            if sid in all_held_ids and not any(m["skill_id"] == sid for m in matched):
                origins = []
                if sid in verified_ids:
                    origins.append("R1_VERIFIED")
                if sid in confirmed_ids:
                    origins.append("CONFIRMED")
                if sid in extracted_ids:
                    origins.append("RESUME_EXTRACTED")
                matched.append({
                    "skill_id": sid,
                    "canonical_name": _skill_display_name(sid),
                    "origins": origins,
                    "is_preferred": True,
                })
            elif sid not in all_held_ids and sid not in missing_ids:
                missing_unconfirmed.append({
                    "skill_id": sid,
                    "canonical_name": _skill_display_name(sid),
                    "requirement_type": "PREFERRED",
                    "in_learning": sid in learning_ids,
                    "learning_resource": _find_learning_link(sid),
                })

        job_skill_universe = set(req_ids) | set(pref_ids)
        additional_skills = [
            {"skill_id": sid, "canonical_name": _skill_display_name(sid)}
            for sid in sorted(all_held_ids)
            if sid not in job_skill_universe
        ]

        # 1. Required skills (40%)
        req_ratio = (sum(1 for m in matched if not m.get("is_preferred")) / len(req_ids)) if req_ids else 0.0
        req_pts = round(req_ratio * 40.0, 1)

        # 2. R1 verified confidence boost (20%) — absence of badge never marks skill missing
        ver_ratio = (verified_hits / max(len(req_ids), 1)) if (req_ids and verified_hits > 0) else 0.0
        ver_pts = round(ver_ratio * 20.0, 1)

        # 3. Education & Experience (15%) — treat unknown requirements as unknown neutral (not failure)
        exp_req = j.get("experience_requirements") or j.get("experience_level")
        edu_req = j.get("education_requirements")
        exp_score = 7.5
        edu_score = 7.5
        eligibility_notes: List[str] = []

        if exp_req:
            exp_low = str(exp_req).lower()
            m_yrs = re.search(r"(\d+)\s*(?:\+|-|years?|yrs?)", exp_low)
            req_min_yrs = int(m_yrs.group(1)) if m_yrs else 0
            if "fresher" in exp_low or "entry" in exp_low or "grad" in exp_low or "intern" in str(j.get("employment_type", "")).lower():
                exp_score = 7.5
            elif req_min_yrs > 0 and learner_years == 0:
                exp_score = 3.0
                eligibility_notes.append(f"Experience listed ({exp_req}) exceeds recorded history.")
            elif req_min_yrs > learner_years:
                exp_score = 4.5
        else:
            eligibility_notes.append("Experience requirements unspecified by source (treated neutrally).")

        if edu_req:
            if len(learner_edu) > 0:
                edu_score = 7.5
            else:
                edu_score = 4.5
                eligibility_notes.append(f"Education requested ({edu_req}); add education to profile if applicable.")
        exp_edu_score = round(exp_score + edu_score, 1)

        # 4. Career role alignment (15%)
        role_align_score = 15.0 if (not target_role or j.get("role_slug") == target_role) else 6.0

        # 5. Location & work preference (10%)
        wm = str(j.get("work_mode") or ("Remote" if j.get("is_remote") else "Onsite")).lower()
        loc_txt = str(j.get("location") or "").lower()
        if not pref_modes and not pref_locs:
            pref_score = 10.0
        elif wm in pref_modes or any(pl in loc_txt for pl in pref_locs):
            pref_score = 10.0
        else:
            pref_score = 4.0

        insufficient = len(req_ids) == 0 and len(pref_ids) == 0
        total = None if insufficient else min(100, round(req_pts + ver_pts + exp_edu_score + role_align_score + pref_score))

        explanation = (
            t_backend("job_match_insufficient", resolved_locale)
            if insufficient
            else t_backend(
                "job_match_summary",
                resolved_locale,
                total=total,
                matched=sum(1 for m in matched if not m.get("is_preferred")),
                required=len(req_ids),
                verified=verified_hits,
                notes=" ".join(eligibility_notes)
                if eligibility_notes
                else t_backend("job_match_default_notes", resolved_locale),
            )
        )

        results.append({
            "job_id": j.get("job_id") or j.get("id"),
            "company_name": j.get("company_name") or j.get("companyName"),
            "job_title": j.get("job_title") or j.get("title"),
            "role_slug": j.get("role_slug"),
            "employment_type": j.get("employment_type") or "FULL_TIME",
            "location": j.get("location"),
            "work_mode": j.get("work_mode") or ("Remote" if j.get("is_remote") else "Not specified"),
            "experience_requirements": exp_req,
            "education_requirements": edu_req,
            "posted_at": j.get("posted_at"),
            "availability_status": j.get("availability_status", "ACTIVE"),
            "description": j.get("description"),
            "original_application_url": j.get("original_application_url") or j.get("applyUrl"),
            "source_name": j.get("source_name") or j.get("source"),
            "last_verified_at": j.get("last_verified_at"),
            "match_score": total,
            "insufficient_data": insufficient,
            "weights_model": "40% Req + 20% R1 Verified Confidence + 15% Exp/Edu + 15% Role + 10% Location/Work (compatibility estimate, not hiring guarantee)",
            "breakdown": {
                "required_40": req_pts,
                "verified_evidence_20": ver_pts,
                "experience_education_15": exp_edu_score,
                "role_alignment_15": role_align_score,
                "location_work_10": pref_score,
            },
            "required_skills": req_ids,
            "required_skill_names": [_skill_display_name(s) for s in req_ids],
            "preferred_skills": pref_ids,
            "preferred_skill_names": [_skill_display_name(s) for s in pref_ids],
            "matched_skills": matched,
            "missing_skills": missing_ids,
            "missing_or_unconfirmed_skills": missing_unconfirmed,
            "additional_skills": additional_skills,
            "explanation": explanation,
        })

    results.sort(key=lambda r: (r["match_score"] is not None, r["match_score"] or -1), reverse=True)
    return {
        "user_id": uid,
        "target_role_slug": target_role,
        "locale": resolved_locale,
        "feed_state": feed_state,
        "sync_status": sync_status_meta,
        "confirmed_skill_count": len(confirmed_ids),
        "matches": results,
    }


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
