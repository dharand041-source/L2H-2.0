"""
R1 Sequential Role-Based Challenges, Isolated Sandbox Execution, Server-Side Grading,
Hidden-Test Privacy, Immutable Attempt History & Verified Skill Portfolio Router (`/api/v1/r1/*`).
"""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import BaseModel, Field

from app.core.auth import resolve_authenticated_user, resolve_mutation_user
from app.services.platform_store import (
    get_all_r1_progress,
    get_r1_role_progress,
    list_r1_attempts,
    list_r1_badges,
    record_r1_submission,
)
from app.services.r1_challenge_bank import (
    CHALLENGES_BY_ROLE,
    CHALLENGE_BY_ID,
    R1_ROLE_PATHWAYS,
    sanitize_challenge_for_client,
)
from app.services.r1_sandbox import execute_sandbox_tests

router = APIRouter(prefix="/r1", tags=["R1 Sequential Skill Evidence"])


class R1RunRequest(BaseModel):
    challenge_id: str
    language: str = Field(default="python")
    code: str
    custom_stdin: Optional[str] = None


class R1SubmitRequest(BaseModel):
    user_id: Optional[str] = None
    challenge_id: str
    language: str = Field(default="python")
    code: str


def _is_challenge_unlocked(seq_num: int, highest_passed_seq: int) -> bool:
    return seq_num <= highest_passed_seq + 1


@router.get("/roles")
async def list_r1_roles(user_id: str = Depends(resolve_authenticated_user)):
    progress_map = get_all_r1_progress(user_id)
    badges = list_r1_badges(user_id)
    roles_out = []
    for r in R1_ROLE_PATHWAYS:
        slug = r["role_slug"]
        prog = progress_map.get(slug, {"highest_passed_seq": 0, "completed_ids": []})
        role_challenges = CHALLENGES_BY_ROLE.get(slug, [])
        roles_out.append({
            **r,
            "total_challenges": len(role_challenges),
            "completed_count": len(prog.get("completed_ids", [])),
            "highest_passed_seq": prog.get("highest_passed_seq", 0),
            "earned_badges_count": sum(1 for b in badges if b["role_slug"] == slug and b["status"] == "EARNED"),
        })
    return {"user_id": user_id, "roles": roles_out}


@router.get("/roles/{role_slug}/challenges")
async def list_role_challenges(
    role_slug: str,
    user_id: str = Depends(resolve_authenticated_user),
):
    if role_slug not in CHALLENGES_BY_ROLE:
        raise HTTPException(status_code=404, detail=f"Unknown R1 career role '{role_slug}'.")
    prog = get_r1_role_progress(user_id, role_slug)
    highest_seq = prog["highest_passed_seq"]
    completed_set = set(prog["completed_ids"])
    badges_by_ch = {b["challenge_id"]: b for b in list_r1_badges(user_id) if b["role_slug"] == role_slug}
    attempts = list_r1_attempts(user_id, role_slug=role_slug)

    out = []
    for ch in CHALLENGES_BY_ROLE[role_slug]:
        cid = ch["challenge_id"]
        ch_attempts = [a for a in attempts if a["challenge_id"] == cid]
        is_completed = cid in completed_set
        badge_rec = badges_by_ch.get(cid)
        badge_status = badge_rec["status"] if badge_rec else ("IN_PROGRESS" if ch_attempts else "NOT_EARNED")
        out.append({
            **sanitize_challenge_for_client(ch),
            "is_unlocked": _is_challenge_unlocked(ch["sequence_number"], highest_seq),
            "is_completed": is_completed,
            "best_score": max((a["score"] for a in ch_attempts), default=0),
            "attempts_count": len(ch_attempts),
            "badge_status": badge_status,
        })
    return {
        "role_slug": role_slug,
        "highest_passed_seq": highest_seq,
        "challenges": out,
    }


@router.get("/challenges/{challenge_id}")
async def get_challenge_detail(
    challenge_id: str,
    user_id: str = Depends(resolve_authenticated_user),
):
    ch = CHALLENGE_BY_ID.get(challenge_id)
    if not ch:
        raise HTTPException(status_code=404, detail=f"Challenge '{challenge_id}' not found.")
    prog = get_r1_role_progress(user_id, ch["role_slug"])
    unlocked = _is_challenge_unlocked(ch["sequence_number"], prog["highest_passed_seq"])
    attempts = list_r1_attempts(user_id, challenge_id=challenge_id)
    return {
        "challenge": sanitize_challenge_for_client(ch),
        "is_unlocked": unlocked,
        "is_completed": challenge_id in set(prog["completed_ids"]),
        "attempts_history": attempts,
    }


@router.post("/run")
async def run_challenge_code(
    payload: R1RunRequest,
    _user_id: str = Depends(resolve_authenticated_user),
):
    """
    Execute user code cleanly against custom input OR public sample tests.
    NEVER records an attempt, NEVER unlocks next task, and NEVER issues a badge.
    """
    ch = CHALLENGE_BY_ID.get(payload.challenge_id)
    if not ch:
        raise HTTPException(status_code=404, detail=f"Challenge '{payload.challenge_id}' not found.")

    if payload.custom_stdin is not None:
        cases = [{"name": "Custom Input Run", "stdin": payload.custom_stdin, "expected": ""}]
        exec_res = execute_sandbox_tests(payload.language, payload.code, cases)
        first = exec_res["results"][0] if exec_res["results"] else {}
        return {
            "mode": "CUSTOM_INPUT",
            "status": "OK" if exec_res["error"] is None else exec_res["status"],
            "stdout": first.get("actual_output", ""),
            "error": exec_res["error"],
            "execution_time_ms": exec_res["execution_time_ms"],
        }

    pub_cases = ch.get("public_tests", [])
    exec_res = execute_sandbox_tests(payload.language, payload.code, pub_cases)
    public_rows = []
    for idx, tc in enumerate(pub_cases):
        r = exec_res["results"][idx] if idx < len(exec_res["results"]) else {}
        public_rows.append({
            "name": tc["name"],
            "stdin": tc["stdin"],
            "expected": tc["expected"],
            "actual_output": r.get("actual_output", ""),
            "passed": bool(r.get("passed", False)),
            "error": r.get("error"),
        })
    return {
        "mode": "PUBLIC_SAMPLE_RUN",
        "status": exec_res["status"],
        "passed_count": exec_res["passed_count"],
        "total_count": exec_res["total_count"],
        "execution_time_ms": exec_res["execution_time_ms"],
        "error": exec_res["error"],
        "public_results": public_rows,
    }


@router.post("/submit")
async def submit_challenge_solution(
    payload: R1SubmitRequest,
    resolved_user: str = Depends(resolve_authenticated_user),
    authorization: Optional[str] = Header(default=None),
):
    """
    Server-enforced R1 challenge grading:
      - Verifies prerequisite challenge is already passed (`403` if locked)
      - Executes public + private hidden tests strictly on the server
      - Computes score = round((passed / total) * max_score)
      - Persists immutable attempt history
      - Unlocks next challenge and issues unique badge only when pass_threshold is met
      - NEVER returns hidden test inputs or expected outputs to browser
    """
    user_id = resolve_mutation_user(payload.user_id, resolved_user, authorization)
    ch = CHALLENGE_BY_ID.get(payload.challenge_id)
    if not ch:
        raise HTTPException(status_code=404, detail=f"Challenge '{payload.challenge_id}' not found.")

    role_slug = ch["role_slug"]
    prog = get_r1_role_progress(user_id, role_slug)
    if not _is_challenge_unlocked(ch["sequence_number"], prog["highest_passed_seq"]):
        raise HTTPException(
            status_code=403,
            detail=f"Challenge '{ch['title']}' is locked. Pass challenge #{ch['sequence_number'] - 1} first.",
        )

    public_tests = ch.get("public_tests", [])
    hidden_tests = ch.get("hidden_tests", [])
    combined = public_tests + hidden_tests

    exec_res = execute_sandbox_tests(payload.language, payload.code, combined)
    total_tests = max(len(combined), 1)
    passed_tests = exec_res["passed_count"]
    score = round((passed_tests / total_tests) * ch["max_score"])
    passed_threshold = score >= ch["pass_threshold"] and exec_res["status"] in ("ACCEPTED", "PARTIALLY_ACCEPTED")

    pub_len = len(public_tests)
    public_results = []
    for idx, tc in enumerate(public_tests):
        r = exec_res["results"][idx] if idx < len(exec_res["results"]) else {}
        public_results.append({
            "name": tc["name"],
            "stdin": tc["stdin"],
            "expected": tc["expected"],
            "actual_output": r.get("actual_output", ""),
            "passed": bool(r.get("passed", False)),
            "error": r.get("error"),
        })

    # Mask private hidden test inputs & expected outputs strictly
    hidden_results = []
    for j in range(len(hidden_tests)):
        idx = pub_len + j
        r = exec_res["results"][idx] if idx < len(exec_res["results"]) else {}
        hidden_results.append({
            "name": f"Hidden Test #{j + 1}",
            "passed": bool(r.get("passed", False)),
        })

    hidden_passed = sum(1 for h in hidden_results if h["passed"])
    hidden_summary = {
        "hidden_passed": hidden_passed,
        "hidden_total": len(hidden_tests),
        "tests": hidden_results,
    }

    stored = record_r1_submission(
        user_id=user_id,
        role_slug=role_slug,
        challenge_id=ch["challenge_id"],
        sequence_number=ch["sequence_number"],
        language=payload.language,
        code=payload.code,
        status=exec_res["status"],
        score=score,
        passed_tests=passed_tests,
        total_tests=len(combined),
        public_results=public_results,
        hidden_summary=hidden_summary,
        execution_time_ms=exec_res["execution_time_ms"],
        memory_kb=None,
        error_category=exec_res["error_category"],
        passed_threshold=passed_threshold,
        verified_skill=ch["skill_tested"],
        badge_title=ch["badge_title"],
    )

    updated_prog = get_r1_role_progress(user_id, role_slug)
    return {
        "submission_id": stored["submission_id"],
        "attempt_number": stored["attempt_number"],
        "challenge_id": ch["challenge_id"],
        "role_slug": role_slug,
        "status": exec_res["status"],
        "score": score,
        "pass_threshold": ch["pass_threshold"],
        "passed": passed_threshold,
        "passed_tests": passed_tests,
        "total_tests": len(combined),
        "execution_time_ms": exec_res["execution_time_ms"],
        "error_category": exec_res["error_category"],
        "error": exec_res["error"],
        "public_results": public_results,
        "hidden_summary": hidden_summary,
        "badge_awarded": stored["badge_awarded"],
        "next_unlocked_seq": updated_prog["highest_passed_seq"] + 1,
        "remediation_topic": ch["remediation_topic"] if not passed_threshold else None,
        "created_at": stored["created_at"],
    }


@router.get("/portfolio")
async def get_r1_portfolio(user_id: str = Depends(resolve_authenticated_user)):
    badges = list_r1_badges(user_id)
    attempts = list_r1_attempts(user_id)
    progress = get_all_r1_progress(user_id)
    languages = sorted({a["language"] for a in attempts})
    verified_skills = sorted({b["verified_skill"] for b in badges if b.get("status") == "EARNED"})
    return {
        "user_id": user_id,
        "verified_skills": verified_skills,
        "badges": badges,
        "role_progress": progress,
        "languages_used": languages,
        "attempts": attempts,
        "completed_challenges_count": sum(len(p.get("completed_ids", [])) for p in progress.values()),
    }
