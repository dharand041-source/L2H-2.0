"""
R2 Job Matching & Scoring Engine + Skill Gap Analysis Engine (Modules H & I).

Scoring Formula (0–100, transparent & deterministic):
  - Required Skill Match:   60 points
  - Preferred Skill Match:  20 points
  - Related Skill Relevance: 20 points

Rules:
  - Uses standardized canonical `skill_id`s with zero duplicate counting.
  - Partial credit (0.35) applies ONLY for genuinely related skills when an exact skill is missing.
  - Dynamically normalizes weights if a posting omits preferred or related skills, while
    returning `INSUFFICIENT_DATA` (`match_score=None`) if no required or preferred skills exist.
  - Never misrepresents a match score as a hiring probability.
"""

from __future__ import annotations

from functools import lru_cache
from typing import Any, Dict, List, Optional, Set, Tuple

from app.r2.learning_engine import get_learning_resource_for_skill
from app.r2.skill_catalog import SKILL_BY_ID, get_related_skill_ids, normalize_skill_token

RELATED_PARTIAL_CREDIT = 0.35

SKILL_IMPORTANCE_RATIONALE: Dict[str, str] = {
    "docker": "required for packaging and running applications consistently across environments.",
    "aws": "used for hosting, storage, IAM security, and scaling production services.",
    "sql": "essential for querying, joining, and aggregating relational application data.",
    "postgresql": "widely used for transactional data integrity, indexing, and backend persistence.",
    "python": "core language for backend APIs, data pipelines, and machine learning workflows.",
    "fastapi": "needed to build typed, high-throughput REST APIs in Python.",
    "react": "primary library for building interactive component-based user interfaces.",
    "typescript": "improves UI and API contract reliability via static type checking.",
    "javascript": "foundational language for browser interactivity and Node.js runtimes.",
    "machine-learning": "core competency for training, validating, and deploying predictive models.",
    "scikit-learn": "standard Python toolkit for tabular modeling, pipelines, and evaluation metrics.",
    "pandas": "essential for cleaning, transforming, and aggregating structured datasets.",
    "git": "mandatory for collaborative version control, branching, and code reviews.",
    "pytest": "ensures backend logic and API routes remain regression-free.",
    "ci-cd": "automates testing, linting, and safe deployments on every commit.",
    "model-deployment": "bridges trained ML models to reliable production inference endpoints.",
}


@lru_cache(maxsize=512)
def _cached_normalize_skill_id(raw: str) -> str:
    spec = normalize_skill_token(raw)
    return spec.skill_id if spec else raw.strip().lower().replace(" ", "-")


@lru_cache(maxsize=512)
def _cached_related_skill_ids(sid: str) -> Tuple[str, ...]:
    return tuple(get_related_skill_ids(sid))


def normalize_skill_list(raw_skills: List[str]) -> List[str]:
    seen: Set[str] = set()
    normalized: List[str] = []
    for raw in raw_skills or []:
        if not isinstance(raw, str):
            continue
        sid = _cached_normalize_skill_id(raw)
        if sid and sid not in seen:
            seen.add(sid)
            normalized.append(sid)
    return normalized


def _score_bucket(
    target_ids: List[str],
    learner_ids: Set[str],
    allow_related_partial: bool = True,
) -> Tuple[List[str], List[str], List[Dict[str, str]], float]:
    """
    Returns (matched_exact, missing, partial_via_related, normalized_ratio_0_to_1).
    """
    if not target_ids:
        return [], [], [], 0.0

    matched: List[str] = []
    missing: List[str] = []
    partial_details: List[Dict[str, str]] = []
    earned = 0.0

    for sid in target_ids:
        if sid in learner_ids:
            matched.append(sid)
            earned += 1.0
        else:
            missing.append(sid)
            if allow_related_partial:
                linked_held = [rel for rel in _cached_related_skill_ids(sid) if rel in learner_ids]
                if linked_held:
                    earned += RELATED_PARTIAL_CREDIT
                    partial_details.append({
                        "target_skill": sid,
                        "related_learner_skill": linked_held[0],
                        "credit_fraction": str(RELATED_PARTIAL_CREDIT),
                    })

    ratio = min(1.0, earned / len(target_ids))
    return matched, missing, partial_details, ratio


def _build_top_three_skill_gaps(
    missing_required: List[str],
    missing_preferred: List[str],
    job_title: str,
) -> List[Dict[str, Any]]:
    """
    Build structured explanations for up to the top 3 missing skills,
    answering all 5 diagnostic questions per missing skill.
    """
    prioritized: List[Tuple[str, str]] = [
        *((sid, "REQUIRED") for sid in missing_required),
        *((sid, "PREFERRED") for sid in missing_preferred),
    ]

    gaps: List[Dict[str, Any]] = []
    for rank, (sid, req_kind) in enumerate(prioritized[:3], start=1):
        spec = SKILL_BY_ID.get(sid)
        name = spec.canonical_name if spec else sid
        rationale = SKILL_IMPORTANCE_RATIONALE.get(
            sid,
            f"frequently used in {job_title} production workflows and technical interviews.",
        )
        resource = get_learning_resource_for_skill(sid)

        gaps.append({
            "rank": rank,
            "skill_id": sid,
            "skill_name": name,
            "requirement_type": req_kind,
            "priority": "CRITICAL" if req_kind == "REQUIRED" else "RECOMMENDED",
            "why_required": f"{name} is {rationale}",
            "requirement_satisfied": (
                f"Satisfies a core {req_kind.lower()} skill requirement for {job_title}."
            ),
            "what_to_learn": (
                resource["step_action"]
                if resource
                else f"Learn core {name} concepts and complete an applied practice exercise."
            ),
            "recommended_resource": (
                {
                    "title": resource["title"],
                    "provider": resource["provider"],
                    "url": resource["url"],
                    "is_free": resource["is_free"],
                    "status": "AVAILABLE",
                }
                if resource
                else {
                    "title": None,
                    "provider": None,
                    "url": None,
                    "status": "RESOURCE_NEEDED",
                    "note": f"Add a verified learning resource for {name}.",
                }
            ),
        })

    return gaps


def match_learner_to_job(
    learner_skills_raw: List[str],
    job: Dict[str, Any],
    _pre_normalized_learner: Optional[Tuple[List[str], Set[str]]] = None,
) -> Dict[str, Any]:
    """
    Compute transparent 0–100 R2 skill match score and full gap analysis
    for a single standardized job record.
    """
    if _pre_normalized_learner is not None:
        learner_list, learner_set = _pre_normalized_learner
    else:
        learner_list = normalize_skill_list(learner_skills_raw)
        learner_set = set(learner_list)

    req_ids = normalize_skill_list(job.get("required_skills") or job.get("explicit_required_skills") or [])
    pref_ids = [
        s
        for s in normalize_skill_list(job.get("preferred_skills") or job.get("explicit_preferred_skills") or [])
        if s not in set(req_ids)
    ]
    used_rp = set(req_ids) | set(pref_ids)
    rel_ids = [s for s in normalize_skill_list(job.get("related_skills") or []) if s not in used_rp]

    job_id = str(job.get("job_id") or job.get("id") or "unknown-job")
    job_title = str(job.get("job_title") or job.get("title") or "Target Role")

    # Guard against jobs with insufficient structured skill requirements
    if not req_ids and not pref_ids:
        return {
            "job_id": job_id,
            "job_title": job_title,
            "company_name": job.get("company_name", "Employer"),
            "status": "INSUFFICIENT_DATA",
            "insufficient_data": True,
            "match_score": None,
            "fit_label": "INSUFFICIENT_DATA",
            "weights": {"required": 60, "preferred": 20, "related": 20},
            "breakdown": {
                "required_score": 0.0,
                "preferred_score": 0.0,
                "related_score": 0.0,
            },
            "matched_skills": [],
            "missing_required_skills": [],
            "missing_preferred_skills": [],
            "related_partial_matches": [],
            "top_three_missing_skills": [],
            "explanation": (
                f"'{job_title}' does not list identifiable required or preferred technical skills, "
                "so an accurate skill match score cannot be computed."
            ),
            "disclaimer": "Match score reflects skill coverage only and is not a hiring probability.",
        }

    # Evaluate each bucket
    req_matched, req_missing, req_partial, req_ratio = _score_bucket(req_ids, learner_set, allow_related_partial=True)
    pref_matched, pref_missing, pref_partial, pref_ratio = _score_bucket(pref_ids, learner_set, allow_related_partial=True)

    # Related bucket: direct match on job's related skills + partial links from learner's unmatched skills
    rel_matched_direct = [s for s in rel_ids if s in learner_set]
    rel_ratio = (len(rel_matched_direct) / len(rel_ids)) if rel_ids else 0.0
    if not rel_ids and (req_partial or pref_partial):
        # Credit related-skill overlap when job didn't list separate related skills
        rel_ratio = min(1.0, 0.5 * (len(req_partial) + len(pref_partial)))

    # Dynamic weight distribution anchored on 60 / 20 / 20
    w_req = 60.0 if req_ids else 0.0
    w_pref = 20.0 if pref_ids else 0.0
    w_rel = 20.0 if (rel_ids or req_partial or pref_partial) else 0.0
    total_w = w_req + w_pref + w_rel
    scale = 100.0 / total_w if total_w > 0 else 1.0

    req_points = round(req_ratio * w_req * scale, 1)
    pref_points = round(pref_ratio * w_pref * scale, 1)
    rel_points = round(rel_ratio * w_rel * scale, 1)
    total_score = min(100, round(req_points + pref_points + rel_points))

    fit_label = "GOOD_FIT" if total_score >= 45 else "POOR_FIT"
    if total_score >= 80:
        fit_tier = "EXCELLENT_FIT"
    elif total_score >= 60:
        fit_tier = "GOOD_FIT"
    elif total_score >= 45:
        fit_tier = "MODERATE_FIT"
    else:
        fit_tier = "LOW_FIT"

    top_three_gaps = _build_top_three_skill_gaps(req_missing, pref_missing, job_title)

    def _display_names(ids: List[str]) -> List[str]:
        return [SKILL_BY_ID[s].canonical_name if s in SKILL_BY_ID else s for s in ids]

    matched_all = list(dict.fromkeys(req_matched + pref_matched + rel_matched_direct))
    job_target_set = set(req_ids) | set(pref_ids) | set(rel_ids)
    additional_ids = [s for s in learner_list if s not in job_target_set]
    explanation = (
        f"Scored {total_score}/100 ({fit_tier.replace('_', ' ').title()}): "
        f"Matched {len(req_matched)}/{len(req_ids)} required skills ({req_points} pts), "
        f"{len(pref_matched)}/{len(pref_ids)} preferred skills ({pref_points} pts), "
        f"and {len(rel_matched_direct)}/{len(rel_ids)} related skills ({rel_points} pts)."
    )

    return {
        "job_id": job_id,
        "job_title": job_title,
        "company_name": job.get("company_name", "Employer"),
        "location": job.get("location", ""),
        "work_mode": job.get("work_mode", ""),
        "employment_type": job.get("employment_type", ""),
        "experience_requirements": job.get("experience_requirements"),
        "education_requirements": job.get("education_requirements"),
        "posted_at": job.get("posted_at"),
        "source_name": job.get("source_name", ""),
        "availability_status": job.get("availability_status", "ACTIVE"),
        "last_verified_at": job.get("last_verified_at"),
        "original_application_url": job.get("original_application_url") or job.get("apply_url"),
        "status": "MATCHED",
        "insufficient_data": False,
        "match_score": total_score,
        "fit_label": fit_label,
        "fit_tier": fit_tier,
        "weights": {
            "required": round(w_req * scale, 1),
            "preferred": round(w_pref * scale, 1),
            "related": round(w_rel * scale, 1),
            "base_model": "60/20/20",
        },
        "breakdown": {
            "required_score": req_points,
            "preferred_score": pref_points,
            "related_score": rel_points,
            "required_matched_count": len(req_matched),
            "required_total_count": len(req_ids),
            "preferred_matched_count": len(pref_matched),
            "preferred_total_count": len(pref_ids),
            "related_matched_count": len(rel_matched_direct),
            "related_total_count": len(rel_ids),
        },
        "required_skills": req_ids,
        "required_skill_names": _display_names(req_ids),
        "preferred_skills": pref_ids,
        "preferred_skill_names": _display_names(pref_ids),
        "matched_skills": matched_all,
        "matched_skill_names": _display_names(matched_all),
        "missing_required_skills": req_missing,
        "missing_required_skill_names": _display_names(req_missing),
        "missing_preferred_skills": pref_missing,
        "missing_preferred_skill_names": _display_names(pref_missing),
        "additional_skills": additional_ids,
        "additional_skill_names": _display_names(additional_ids),
        "related_partial_matches": req_partial + pref_partial,
        "top_three_missing_skills": top_three_gaps,
        "explanation": explanation,
        "note": "Missing skills highlight recommended learning priorities and do not imply inability to perform the role.",
        "disclaimer": "Match score reflects skill coverage only and is not a hiring probability.",
    }


def compare_resume_against_jobs(
    learner_skills_raw: List[str],
    jobs: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """Score and rank one resume/skill profile across multiple jobs (e.g., 3-job comparison)."""
    learner_list = normalize_skill_list(learner_skills_raw)
    pre_norm = (learner_list, set(learner_list))
    results = [match_learner_to_job(learner_skills_raw, job, _pre_normalized_learner=pre_norm) for job in jobs]
    results.sort(key=lambda r: (1 if r["insufficient_data"] else 0, -(r["match_score"] or 0)))
    return results
