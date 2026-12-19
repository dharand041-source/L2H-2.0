"""
Unified SQLite Persistence Store for Shared Platform State:
- Career & Job Preferences
- R1 Attempts, Independent Per-Role Sequential Progress & Verified Badges
- Learning Hub Topic Progress
- Interview Simulator Sessions
- Integrated Job Applications (SAVED -> APPLIED -> ASSESSMENT -> INTERVIEW -> OFFER -> HIRED)
- Server Audit Logs

Shares the exact SQLite DB file with `app.r2.store` (`L2H_R2_DB_PATH` or `apps/api/data/l2h_phase2.db`).
"""

from __future__ import annotations

import json
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

DEFAULT_DB_PATH = Path(__file__).resolve().parents[2] / "data" / "l2h_phase2.db"
_INITIALIZED_DBS: set[str] = set()


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_conn() -> sqlite3.Connection:
    db_path = Path(os.environ.get("L2H_R2_DB_PATH", str(DEFAULT_DB_PATH)))
    db_path.parent.mkdir(parents=True, exist_ok=True)
    db_key = str(db_path.resolve())
    conn = sqlite3.connect(str(db_path), timeout=15.0)
    conn.row_factory = sqlite3.Row
    if db_key not in _INITIALIZED_DBS:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA synchronous=NORMAL;")
        _ensure_tables(conn)
        _INITIALIZED_DBS.add(db_key)
    return conn


def _ensure_tables(conn: sqlite3.Connection) -> None:
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS learner_preferences (
            user_id TEXT PRIMARY KEY,
            target_role_slug TEXT NOT NULL DEFAULT '',
            preferred_locations_json TEXT NOT NULL DEFAULT '[]',
            preferred_work_modes_json TEXT NOT NULL DEFAULT '["Remote","Hybrid"]',
            experience_level TEXT NOT NULL DEFAULT 'Entry-Level',
            employment_preference TEXT NOT NULL DEFAULT 'ALL',
            profile_visibility TEXT NOT NULL DEFAULT 'PRIVATE',
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS r1_attempts (
            submission_id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            role_slug TEXT NOT NULL,
            challenge_id TEXT NOT NULL,
            sequence_number INTEGER NOT NULL,
            language TEXT NOT NULL,
            code TEXT NOT NULL,
            attempt_number INTEGER NOT NULL,
            status TEXT NOT NULL,
            score INTEGER NOT NULL,
            passed_tests INTEGER NOT NULL,
            total_tests INTEGER NOT NULL,
            public_results_json TEXT NOT NULL,
            hidden_summary_json TEXT NOT NULL,
            execution_time_ms INTEGER NOT NULL,
            memory_kb INTEGER,
            error_category TEXT,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS r1_role_progress (
            user_id TEXT NOT NULL,
            role_slug TEXT NOT NULL,
            highest_passed_seq INTEGER NOT NULL DEFAULT 0,
            completed_ids_json TEXT NOT NULL DEFAULT '[]',
            updated_at TEXT NOT NULL,
            PRIMARY KEY (user_id, role_slug)
        );

        CREATE TABLE IF NOT EXISTS r1_verified_badges (
            badge_id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            role_slug TEXT NOT NULL,
            challenge_id TEXT NOT NULL,
            verified_skill TEXT NOT NULL,
            badge_title TEXT NOT NULL,
            status TEXT NOT NULL,
            evidence_reference TEXT NOT NULL,
            award_date TEXT NOT NULL,
            UNIQUE (user_id, role_slug, challenge_id)
        );

        CREATE TABLE IF NOT EXISTS learning_hub_progress (
            user_id TEXT NOT NULL,
            topic_id TEXT NOT NULL,
            topic_title TEXT NOT NULL,
            related_skill TEXT NOT NULL,
            role_slug TEXT NOT NULL,
            level_band TEXT NOT NULL,
            status TEXT NOT NULL,
            last_activity TEXT NOT NULL,
            PRIMARY KEY (user_id, topic_id)
        );

        CREATE TABLE IF NOT EXISTS r1_interview_sessions (
            session_id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            role_slug TEXT NOT NULL,
            interview_type TEXT NOT NULL,
            stage_level TEXT NOT NULL,
            questions_json TEXT NOT NULL,
            answers_json TEXT NOT NULL,
            overall_score INTEGER NOT NULL,
            strengths_json TEXT NOT NULL,
            weak_areas_json TEXT NOT NULL,
            recommendations_json TEXT NOT NULL,
            feedback_summary TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS learner_applications (
            application_id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            job_id TEXT NOT NULL,
            company_name TEXT NOT NULL,
            job_title TEXT NOT NULL,
            role_slug TEXT NOT NULL DEFAULT '',
            location TEXT NOT NULL DEFAULT '',
            work_mode TEXT NOT NULL DEFAULT '',
            original_job_link TEXT NOT NULL DEFAULT '',
            status TEXT NOT NULL,
            applied_date TEXT,
            interview_date TEXT,
            reminder_at TEXT,
            notes TEXT NOT NULL DEFAULT '',
            history_json TEXT NOT NULL DEFAULT '[]',
            updated_at TEXT NOT NULL,
            UNIQUE (user_id, job_id)
        );

        CREATE TABLE IF NOT EXISTS learner_profile_details (
            user_id TEXT PRIMARY KEY,
            full_name TEXT NOT NULL DEFAULT '',
            headline TEXT NOT NULL DEFAULT '',
            bio TEXT NOT NULL DEFAULT '',
            phone TEXT NOT NULL DEFAULT '',
            location TEXT NOT NULL DEFAULT '',
            avatar_url TEXT NOT NULL DEFAULT '',
            portfolio_url TEXT NOT NULL DEFAULT '',
            github_url TEXT NOT NULL DEFAULT '',
            linkedin_url TEXT NOT NULL DEFAULT '',
            career_interests_json TEXT NOT NULL DEFAULT '[]',
            education_json TEXT NOT NULL DEFAULT '[]',
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS user_roles (
            user_id TEXT PRIMARY KEY,
            role TEXT NOT NULL CHECK (role IN ('learner', 'recruiter', 'admin')),
            updated_by TEXT NOT NULL DEFAULT 'system',
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS portfolio_shares (
            user_id TEXT PRIMARY KEY,
            share_slug TEXT UNIQUE NOT NULL,
            visibility TEXT NOT NULL DEFAULT 'PRIVATE'
                CHECK (visibility IN ('PRIVATE', 'RECRUITER_SHARED', 'PUBLIC_LINK')),
            share_verified_skills INTEGER NOT NULL DEFAULT 1,
            share_projects_achievements INTEGER NOT NULL DEFAULT 1,
            share_contact_info INTEGER NOT NULL DEFAULT 0,
            is_revoked INTEGER NOT NULL DEFAULT 0,
            revoked_at TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS platform_audit_logs (
            id TEXT PRIMARY KEY,
            actor_user_id TEXT NOT NULL,
            actor_role TEXT NOT NULL DEFAULT 'learner',
            action TEXT NOT NULL,
            module TEXT NOT NULL,
            target_resource_type TEXT,
            target_resource_id TEXT,
            result TEXT NOT NULL DEFAULT 'ALLOWED',
            request_id TEXT,
            details_json TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        """
    )
    existing_cols = {
        row["name"]
        for row in conn.execute("PRAGMA table_info(platform_audit_logs)").fetchall()
    }
    for col_name, col_ddl in (
        ("actor_role", "TEXT NOT NULL DEFAULT 'learner'"),
        ("target_resource_type", "TEXT"),
        ("target_resource_id", "TEXT"),
        ("result", "TEXT NOT NULL DEFAULT 'ALLOWED'"),
        ("request_id", "TEXT"),
    ):
        if col_name not in existing_cols:
            conn.execute(f"ALTER TABLE platform_audit_logs ADD COLUMN {col_name} {col_ddl}")
    conn.commit()


_SENSITIVE_DETAIL_KEYS = {
    "password",
    "token",
    "access_token",
    "refresh_token",
    "secret",
    "secret_key",
    "service_role",
    "raw_text",
    "resume_text",
    "authorization",
    "jwt",
    "code",
}


def _sanitize_audit_details(details: Dict[str, Any]) -> Dict[str, Any]:
    cleaned: Dict[str, Any] = {}
    for k, v in (details or {}).items():
        kl = str(k).lower()
        if any(bad in kl for bad in _SENSITIVE_DETAIL_KEYS):
            cleaned[k] = "[REDACTED]"
        elif isinstance(v, dict):
            cleaned[k] = _sanitize_audit_details(v)
        elif isinstance(v, str) and len(v) > 300:
            cleaned[k] = v[:300] + "..."
        else:
            cleaned[k] = v
    return cleaned


def log_audit_event(
    actor_user_id: str,
    action: str,
    module: str,
    details: Dict[str, Any],
    *,
    actor_role: str = "learner",
    target_resource_type: Optional[str] = None,
    target_resource_id: Optional[str] = None,
    result: str = "ALLOWED",
    request_id: Optional[str] = None,
) -> None:
    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT INTO platform_audit_logs (
                id, actor_user_id, actor_role, action, module,
                target_resource_type, target_resource_id, result, request_id,
                details_json, created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                str(uuid.uuid4()),
                actor_user_id,
                normalize_role(actor_role),
                action,
                module,
                target_resource_type,
                target_resource_id,
                result,
                request_id or str(uuid.uuid4())[:12],
                json.dumps(_sanitize_audit_details(details)),
                _now_iso(),
            ),
        )
        conn.commit()
    finally:
        conn.close()


def list_audit_logs(
    limit: int = 100,
    action: Optional[str] = None,
    result: Optional[str] = None,
) -> List[Dict[str, Any]]:
    conn = get_conn()
    try:
        sql = "SELECT * FROM platform_audit_logs WHERE 1=1"
        params: List[Any] = []
        if action:
            sql += " AND action = ?"
            params.append(action)
        if result:
            sql += " AND result = ?"
            params.append(result)
        sql += " ORDER BY created_at DESC LIMIT ?"
        params.append(max(1, min(limit, 500)))
        rows = conn.execute(sql, tuple(params)).fetchall()
        out = []
        for r in rows:
            item = dict(r)
            item["details"] = json.loads(item.pop("details_json", "{}") or "{}")
            out.append(item)
        return out
    finally:
        conn.close()


def normalize_role(raw_role: Optional[str]) -> str:
    val = (raw_role or "").strip().lower()
    if val in ("admin",):
        return "admin"
    if val in ("recruiter", "employer"):
        return "recruiter"
    return "learner"


def get_trusted_user_role(user_id: str) -> str:
    uid = (user_id or "").strip()
    if not uid:
        return "learner"
    conn = get_conn()
    try:
        row = conn.execute("SELECT role FROM user_roles WHERE user_id = ?", (uid,)).fetchone()
        if row:
            return normalize_role(row["role"])
    finally:
        conn.close()
    return "learner"


def set_trusted_user_role(target_user_id: str, role: str, actor_user_id: str) -> Dict[str, Any]:
    uid = (target_user_id or "").strip()
    canonical_role = normalize_role(role)
    if canonical_role not in ("learner", "recruiter", "admin"):
        canonical_role = "learner"
    now = _now_iso()
    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT INTO user_roles (user_id, role, updated_by, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                role = excluded.role,
                updated_by = excluded.updated_by,
                updated_at = excluded.updated_at
            """,
            (uid, canonical_role, actor_user_id, now),
        )
        conn.commit()
    finally:
        conn.close()
    return {"user_id": uid, "role": canonical_role, "updated_by": actor_user_id, "updated_at": now}


def _default_share_slug(user_id: str) -> str:
    clean = "".join(ch for ch in user_id.lower() if ch.isalnum())[:12] or "learner"
    return f"l2h-{clean}-{uuid.uuid5(uuid.NAMESPACE_URL, user_id).hex[:6]}"


def get_portfolio_share(user_id: str) -> Dict[str, Any]:
    conn = get_conn()
    try:
        row = conn.execute("SELECT * FROM portfolio_shares WHERE user_id = ?", (user_id,)).fetchone()
        if not row:
            return {
                "user_id": user_id,
                "share_slug": _default_share_slug(user_id),
                "visibility": "PRIVATE",
                "share_verified_skills": True,
                "share_projects_achievements": True,
                "share_contact_info": False,
                "is_revoked": False,
                "revoked_at": None,
                "updated_at": None,
            }
        return {
            "user_id": row["user_id"],
            "share_slug": row["share_slug"],
            "visibility": row["visibility"],
            "share_verified_skills": bool(row["share_verified_skills"]),
            "share_projects_achievements": bool(row["share_projects_achievements"]),
            "share_contact_info": bool(row["share_contact_info"]),
            "is_revoked": bool(row["is_revoked"]),
            "revoked_at": row["revoked_at"],
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
        }
    finally:
        conn.close()


def upsert_portfolio_share(
    user_id: str,
    *,
    visibility: Optional[str] = None,
    share_verified_skills: Optional[bool] = None,
    share_projects_achievements: Optional[bool] = None,
    share_contact_info: Optional[bool] = None,
    rotate_slug: bool = False,
) -> Dict[str, Any]:
    current = get_portfolio_share(user_id)
    now = _now_iso()
    next_vis = visibility if visibility in ("PRIVATE", "RECRUITER_SHARED", "PUBLIC_LINK") else current["visibility"]
    next_slug = _default_share_slug(f"{user_id}:{now}") if rotate_slug else current["share_slug"]
    next_skills = current["share_verified_skills"] if share_verified_skills is None else bool(share_verified_skills)
    next_proj = current["share_projects_achievements"] if share_projects_achievements is None else bool(share_projects_achievements)
    next_contact = current["share_contact_info"] if share_contact_info is None else bool(share_contact_info)
    # Re-enabling visibility clears revocation
    is_revoked = 1 if next_vis == "PRIVATE" else 0
    revoked_at = now if is_revoked else None

    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT INTO portfolio_shares (
                user_id, share_slug, visibility, share_verified_skills,
                share_projects_achievements, share_contact_info, is_revoked,
                revoked_at, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                share_slug = excluded.share_slug,
                visibility = excluded.visibility,
                share_verified_skills = excluded.share_verified_skills,
                share_projects_achievements = excluded.share_projects_achievements,
                share_contact_info = excluded.share_contact_info,
                is_revoked = excluded.is_revoked,
                revoked_at = excluded.revoked_at,
                updated_at = excluded.updated_at
            """,
            (
                user_id,
                next_slug,
                next_vis,
                1 if next_skills else 0,
                1 if next_proj else 0,
                1 if next_contact else 0,
                is_revoked,
                revoked_at,
                current.get("created_at") or now,
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    return get_portfolio_share(user_id)


def revoke_portfolio_share(user_id: str) -> Dict[str, Any]:
    current = get_portfolio_share(user_id)
    now = _now_iso()
    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT INTO portfolio_shares (
                user_id, share_slug, visibility, share_verified_skills,
                share_projects_achievements, share_contact_info, is_revoked,
                revoked_at, created_at, updated_at
            ) VALUES (?, ?, 'PRIVATE', ?, ?, ?, 1, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                visibility = 'PRIVATE',
                is_revoked = 1,
                revoked_at = excluded.revoked_at,
                updated_at = excluded.updated_at
            """,
            (
                user_id,
                current["share_slug"],
                1 if current["share_verified_skills"] else 0,
                1 if current["share_projects_achievements"] else 0,
                1 if current["share_contact_info"] else 0,
                now,
                current.get("created_at") or now,
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    return get_portfolio_share(user_id)


def get_portfolio_share_by_identifier(identifier: str) -> Optional[Dict[str, Any]]:
    ident = (identifier or "").strip()
    if not ident:
        return None
    conn = get_conn()
    try:
        row = conn.execute(
            "SELECT * FROM portfolio_shares WHERE share_slug = ? OR user_id = ? LIMIT 1",
            (ident, ident),
        ).fetchone()
        if not row:
            return None
        return {
            "user_id": row["user_id"],
            "share_slug": row["share_slug"],
            "visibility": row["visibility"],
            "share_verified_skills": bool(row["share_verified_skills"]),
            "share_projects_achievements": bool(row["share_projects_achievements"]),
            "share_contact_info": bool(row["share_contact_info"]),
            "is_revoked": bool(row["is_revoked"]),
            "revoked_at": row["revoked_at"],
            "created_at": row["created_at"],
            "updated_at": row["updated_at"],
        }
    finally:
        conn.close()


def get_latest_resume_extraction_summary(user_id: str) -> Optional[Dict[str, Any]]:
    conn = get_conn()
    try:
        tbl = conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='r2_resume_extractions'"
        ).fetchone()
        if not tbl:
            return None
        row = conn.execute(
            """
            SELECT id, file_name, file_type, file_size_bytes, status, education_json, experience_json, projects_json, created_at
            FROM r2_resume_extractions
            WHERE user_id = ?
            ORDER BY created_at DESC LIMIT 1
            """,
            (user_id,),
        ).fetchone()
        if not row:
            return None
        return {
            "resume_id": row["id"],
            "file_name": row["file_name"],
            "file_type": row["file_type"],
            "file_size_bytes": row["file_size_bytes"],
            "status": row["status"],
            "education": json.loads(row["education_json"] or "[]"),
            "experience": json.loads(row["experience_json"] or "[]"),
            "projects": json.loads(row["projects_json"] or "[]"),
            "created_at": row["created_at"],
        }
    finally:
        conn.close()


# ---------------- Preferences ----------------

def get_preferences(user_id: str) -> Dict[str, Any]:
    conn = get_conn()
    try:
        row = conn.execute("SELECT * FROM learner_preferences WHERE user_id = ?", (user_id,)).fetchone()
        if not row:
            return {
                "user_id": user_id,
                "target_role_slug": "",
                "preferred_locations": [],
                "preferred_work_modes": ["Remote", "Hybrid"],
                "experience_level": "Entry-Level",
                "employment_preference": "ALL",
                "profile_visibility": "PRIVATE",
                "updated_at": None,
            }
        return {
            "user_id": row["user_id"],
            "target_role_slug": row["target_role_slug"],
            "preferred_locations": json.loads(row["preferred_locations_json"]),
            "preferred_work_modes": json.loads(row["preferred_work_modes_json"]),
            "experience_level": row["experience_level"],
            "employment_preference": row["employment_preference"],
            "profile_visibility": row["profile_visibility"],
            "updated_at": row["updated_at"],
        }
    finally:
        conn.close()


def upsert_preferences(user_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    cur = get_preferences(user_id)
    merged = {
        "target_role_slug": data.get("target_role_slug", cur["target_role_slug"]) or "",
        "preferred_locations": data.get("preferred_locations", cur["preferred_locations"]),
        "preferred_work_modes": data.get("preferred_work_modes", cur["preferred_work_modes"]),
        "experience_level": data.get("experience_level", cur["experience_level"]) or "Entry-Level",
        "employment_preference": data.get("employment_preference", cur["employment_preference"]) or "ALL",
        "profile_visibility": data.get("profile_visibility", cur["profile_visibility"]) or "PRIVATE",
    }
    now = _now_iso()
    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT INTO learner_preferences (
                user_id, target_role_slug, preferred_locations_json, preferred_work_modes_json,
                experience_level, employment_preference, profile_visibility, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                target_role_slug=excluded.target_role_slug,
                preferred_locations_json=excluded.preferred_locations_json,
                preferred_work_modes_json=excluded.preferred_work_modes_json,
                experience_level=excluded.experience_level,
                employment_preference=excluded.employment_preference,
                profile_visibility=excluded.profile_visibility,
                updated_at=excluded.updated_at
            """,
            (
                user_id,
                merged["target_role_slug"],
                json.dumps(merged["preferred_locations"]),
                json.dumps(merged["preferred_work_modes"]),
                merged["experience_level"],
                merged["employment_preference"],
                merged["profile_visibility"],
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    log_audit_event(user_id, "UPDATE_PREFERENCES", "PROFILE", {"target_role_slug": merged["target_role_slug"]})
    return get_preferences(user_id)


# ---------------- Profile Details (Personal & Education) ----------------

def get_profile_details(user_id: str) -> Dict[str, Any]:
    conn = get_conn()
    try:
        row = conn.execute("SELECT * FROM learner_profile_details WHERE user_id = ?", (user_id,)).fetchone()
        if not row:
            return {
                "user_id": user_id,
                "full_name": "",
                "headline": "",
                "bio": "",
                "phone": "",
                "location": "",
                "avatar_url": "",
                "portfolio_url": "",
                "github_url": "",
                "linkedin_url": "",
                "career_interests": [],
                "education": [],
                "updated_at": None,
            }
        return {
            "user_id": row["user_id"],
            "full_name": row["full_name"],
            "headline": row["headline"],
            "bio": row["bio"],
            "phone": row["phone"],
            "location": row["location"],
            "avatar_url": row["avatar_url"],
            "portfolio_url": row["portfolio_url"],
            "github_url": row["github_url"],
            "linkedin_url": row["linkedin_url"],
            "career_interests": json.loads(row["career_interests_json"] or "[]"),
            "education": json.loads(row["education_json"] or "[]"),
            "updated_at": row["updated_at"],
        }
    finally:
        conn.close()


def upsert_profile_details(user_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    cur = get_profile_details(user_id)
    merged = {
        "full_name": data["full_name"] if "full_name" in data else cur["full_name"],
        "headline": data["headline"] if "headline" in data else cur["headline"],
        "bio": data["bio"] if "bio" in data else cur["bio"],
        "phone": data["phone"] if "phone" in data else cur["phone"],
        "location": data["location"] if "location" in data else cur["location"],
        "avatar_url": data["avatar_url"] if "avatar_url" in data else cur["avatar_url"],
        "portfolio_url": data["portfolio_url"] if "portfolio_url" in data else cur["portfolio_url"],
        "github_url": data["github_url"] if "github_url" in data else cur["github_url"],
        "linkedin_url": data["linkedin_url"] if "linkedin_url" in data else cur["linkedin_url"],
        "career_interests": data["career_interests"] if "career_interests" in data else cur["career_interests"],
        "education": data["education"] if "education" in data else cur["education"],
    }
    now = _now_iso()
    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT INTO learner_profile_details (
                user_id, full_name, headline, bio, phone, location, avatar_url,
                portfolio_url, github_url, linkedin_url, career_interests_json, education_json, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                full_name=excluded.full_name,
                headline=excluded.headline,
                bio=excluded.bio,
                phone=excluded.phone,
                location=excluded.location,
                avatar_url=excluded.avatar_url,
                portfolio_url=excluded.portfolio_url,
                github_url=excluded.github_url,
                linkedin_url=excluded.linkedin_url,
                career_interests_json=excluded.career_interests_json,
                education_json=excluded.education_json,
                updated_at=excluded.updated_at
            """,
            (
                user_id,
                str(merged["full_name"] or ""),
                str(merged["headline"] or ""),
                str(merged["bio"] or ""),
                str(merged["phone"] or ""),
                str(merged["location"] or ""),
                str(merged["avatar_url"] or ""),
                str(merged["portfolio_url"] or ""),
                str(merged["github_url"] or ""),
                str(merged["linkedin_url"] or ""),
                json.dumps(merged["career_interests"] or []),
                json.dumps(merged["education"] or []),
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    log_audit_event(user_id, "UPDATE_PROFILE_DETAILS", "PROFILE", {"has_education": bool(merged["education"])})
    return get_profile_details(user_id)


# ---------------- R1 Progress, Attempts & Badges ----------------

def get_r1_role_progress(user_id: str, role_slug: str) -> Dict[str, Any]:
    conn = get_conn()
    try:
        row = conn.execute(
            "SELECT * FROM r1_role_progress WHERE user_id = ? AND role_slug = ?",
            (user_id, role_slug),
        ).fetchone()
        if not row:
            return {"user_id": user_id, "role_slug": role_slug, "highest_passed_seq": 0, "completed_ids": [], "updated_at": None}
        return {
            "user_id": row["user_id"],
            "role_slug": row["role_slug"],
            "highest_passed_seq": row["highest_passed_seq"],
            "completed_ids": json.loads(row["completed_ids_json"]),
            "updated_at": row["updated_at"],
        }
    finally:
        conn.close()


def get_all_r1_progress(user_id: str) -> Dict[str, Dict[str, Any]]:
    conn = get_conn()
    try:
        rows = conn.execute("SELECT * FROM r1_role_progress WHERE user_id = ?", (user_id,)).fetchall()
        return {
            r["role_slug"]: {
                "user_id": r["user_id"],
                "role_slug": r["role_slug"],
                "highest_passed_seq": r["highest_passed_seq"],
                "completed_ids": json.loads(r["completed_ids_json"]),
                "updated_at": r["updated_at"],
            }
            for r in rows
        }
    finally:
        conn.close()


def record_r1_submission(
    user_id: str,
    role_slug: str,
    challenge_id: str,
    sequence_number: int,
    language: str,
    code: str,
    status: str,
    score: int,
    passed_tests: int,
    total_tests: int,
    public_results: List[Dict[str, Any]],
    hidden_summary: Dict[str, Any],
    execution_time_ms: int,
    memory_kb: Optional[int],
    error_category: Optional[str],
    passed_threshold: bool,
    verified_skill: str,
    badge_title: str,
) -> Dict[str, Any]:
    now = _now_iso()
    conn = get_conn()
    try:
        cnt_row = conn.execute(
            "SELECT COUNT(*) AS cnt FROM r1_attempts WHERE user_id = ? AND challenge_id = ?",
            (user_id, challenge_id),
        ).fetchone()
        attempt_number = int(cnt_row["cnt"] if cnt_row else 0) + 1
        sub_id = str(uuid.uuid4())

        conn.execute(
            """
            INSERT INTO r1_attempts (
                submission_id, user_id, role_slug, challenge_id, sequence_number, language,
                code, attempt_number, status, score, passed_tests, total_tests,
                public_results_json, hidden_summary_json, execution_time_ms, memory_kb,
                error_category, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                sub_id, user_id, role_slug, challenge_id, sequence_number, language,
                code, attempt_number, status, score, passed_tests, total_tests,
                json.dumps(public_results), json.dumps(hidden_summary), execution_time_ms, memory_kb,
                error_category, now,
            ),
        )

        prog_row = conn.execute(
            "SELECT highest_passed_seq, completed_ids_json FROM r1_role_progress WHERE user_id = ? AND role_slug = ?",
            (user_id, role_slug),
        ).fetchone()
        cur_seq = int(prog_row["highest_passed_seq"]) if prog_row else 0
        completed_ids = json.loads(prog_row["completed_ids_json"]) if prog_row else []

        badge_awarded: Optional[Dict[str, Any]] = None
        if passed_threshold:
            new_seq = max(cur_seq, sequence_number)
            if challenge_id not in completed_ids:
                completed_ids.append(challenge_id)
            conn.execute(
                """
                INSERT INTO r1_role_progress (user_id, role_slug, highest_passed_seq, completed_ids_json, updated_at)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(user_id, role_slug) DO UPDATE SET
                    highest_passed_seq=excluded.highest_passed_seq,
                    completed_ids_json=excluded.completed_ids_json,
                    updated_at=excluded.updated_at
                """,
                (user_id, role_slug, new_seq, json.dumps(completed_ids), now),
            )

            existing_badge = conn.execute(
                "SELECT * FROM r1_verified_badges WHERE user_id = ? AND role_slug = ? AND challenge_id = ?",
                (user_id, role_slug, challenge_id),
            ).fetchone()
            if not existing_badge:
                badge_id = str(uuid.uuid4())
                ev_ref = f"/app/skill-proof?submission={sub_id}"
                conn.execute(
                    """
                    INSERT INTO r1_verified_badges (
                        badge_id, user_id, role_slug, challenge_id, verified_skill,
                        badge_title, status, evidence_reference, award_date
                    ) VALUES (?, ?, ?, ?, ?, ?, 'EARNED', ?, ?)
                    """,
                    (badge_id, user_id, role_slug, challenge_id, verified_skill, badge_title, ev_ref, now),
                )
                badge_awarded = {
                    "badge_id": badge_id,
                    "user_id": user_id,
                    "role_slug": role_slug,
                    "challenge_id": challenge_id,
                    "verified_skill": verified_skill,
                    "badge_title": badge_title,
                    "status": "EARNED",
                    "evidence_reference": ev_ref,
                    "award_date": now,
                }

        conn.commit()
    finally:
        conn.close()

    log_audit_event(user_id, "R1_SUBMIT", "R1", {"challenge_id": challenge_id, "status": status, "score": score})
    return {
        "submission_id": sub_id,
        "attempt_number": attempt_number,
        "badge_awarded": badge_awarded,
        "created_at": now,
    }


def list_r1_attempts(user_id: str, challenge_id: Optional[str] = None, role_slug: Optional[str] = None) -> List[Dict[str, Any]]:
    conn = get_conn()
    try:
        sql = "SELECT submission_id, user_id, role_slug, challenge_id, sequence_number, language, code, attempt_number, status, score, passed_tests, total_tests, public_results_json, hidden_summary_json, execution_time_ms, memory_kb, error_category, created_at FROM r1_attempts WHERE user_id = ?"
        params: List[Any] = [user_id]
        if challenge_id:
            sql += " AND challenge_id = ?"
            params.append(challenge_id)
        if role_slug:
            sql += " AND role_slug = ?"
            params.append(role_slug)
        sql += " ORDER BY created_at DESC LIMIT 50"
        rows = conn.execute(sql, tuple(params)).fetchall()
        return [
            {
                "submission_id": r["submission_id"],
                "user_id": r["user_id"],
                "role_slug": r["role_slug"],
                "challenge_id": r["challenge_id"],
                "sequence_number": r["sequence_number"],
                "language": r["language"],
                "code": r["code"],
                "attempt_number": r["attempt_number"],
                "status": r["status"],
                "score": r["score"],
                "passed_tests": r["passed_tests"],
                "total_tests": r["total_tests"],
                "public_results": json.loads(r["public_results_json"]),
                "hidden_summary": json.loads(r["hidden_summary_json"]),
                "execution_time_ms": r["execution_time_ms"],
                "memory_kb": r["memory_kb"],
                "error_category": r["error_category"],
                "created_at": r["created_at"],
            }
            for r in rows
        ]
    finally:
        conn.close()


def list_r1_badges(user_id: str) -> List[Dict[str, Any]]:
    conn = get_conn()
    try:
        rows = conn.execute(
            "SELECT * FROM r1_verified_badges WHERE user_id = ? ORDER BY award_date DESC",
            (user_id,),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


# ---------------- Learning Hub Progress ----------------

def record_learning_topic_progress(
    user_id: str,
    topic_id: str,
    topic_title: str,
    related_skill: str,
    role_slug: str,
    level_band: str,
    status: str,
) -> Dict[str, Any]:
    if status not in ("OPENED", "IN_PROGRESS", "COMPLETED"):
        status = "OPENED"
    now = _now_iso()
    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT INTO learning_hub_progress (user_id, topic_id, topic_title, related_skill, role_slug, level_band, status, last_activity)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_id, topic_id) DO UPDATE SET
                topic_title=excluded.topic_title,
                related_skill=excluded.related_skill,
                role_slug=excluded.role_slug,
                level_band=excluded.level_band,
                status=excluded.status,
                last_activity=excluded.last_activity
            """,
            (user_id, topic_id, topic_title, related_skill, role_slug, level_band, status, now),
        )
        conn.commit()
    finally:
        conn.close()
    return {
        "user_id": user_id,
        "topic_id": topic_id,
        "topic_title": topic_title,
        "related_skill": related_skill,
        "role_slug": role_slug,
        "level_band": level_band,
        "status": status,
        "last_activity": now,
    }


def list_learning_topic_progress(user_id: str) -> List[Dict[str, Any]]:
    conn = get_conn()
    try:
        rows = conn.execute(
            "SELECT * FROM learning_hub_progress WHERE user_id = ? ORDER BY last_activity DESC",
            (user_id,),
        ).fetchall()
        return [dict(r) for r in rows]
    finally:
        conn.close()


# ---------------- Interview Sessions ----------------

def save_interview_session(
    user_id: str,
    role_slug: str,
    interview_type: str,
    stage_level: str,
    questions: List[Dict[str, Any]],
    answers: List[Dict[str, Any]],
    overall_score: int,
    strengths: List[str],
    weak_areas: List[str],
    recommendations: List[str],
    feedback_summary: str,
) -> Dict[str, Any]:
    sid = str(uuid.uuid4())
    now = _now_iso()
    conn = get_conn()
    try:
        conn.execute(
            """
            INSERT INTO r1_interview_sessions (
                session_id, user_id, role_slug, interview_type, stage_level,
                questions_json, answers_json, overall_score, strengths_json,
                weak_areas_json, recommendations_json, feedback_summary, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                sid, user_id, role_slug, interview_type, stage_level,
                json.dumps(questions), json.dumps(answers), int(overall_score),
                json.dumps(strengths), json.dumps(weak_areas), json.dumps(recommendations),
                feedback_summary, now,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    log_audit_event(user_id, "INTERVIEW_SESSION", "INTERVIEW", {"session_id": sid, "score": overall_score})
    return {
        "session_id": sid,
        "user_id": user_id,
        "role_slug": role_slug,
        "interview_type": interview_type,
        "stage_level": stage_level,
        "overall_score": int(overall_score),
        "strengths": strengths,
        "weak_areas": weak_areas,
        "recommendations": recommendations,
        "feedback_summary": feedback_summary,
        "created_at": now,
    }


def list_interview_sessions(user_id: str) -> List[Dict[str, Any]]:
    conn = get_conn()
    try:
        rows = conn.execute(
            "SELECT * FROM r1_interview_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 30",
            (user_id,),
        ).fetchall()
        return [
            {
                "session_id": r["session_id"],
                "user_id": r["user_id"],
                "role_slug": r["role_slug"],
                "interview_type": r["interview_type"],
                "stage_level": r["stage_level"],
                "questions": json.loads(r["questions_json"]),
                "answers": json.loads(r["answers_json"]),
                "overall_score": r["overall_score"],
                "strengths": json.loads(r["strengths_json"]),
                "weak_areas": json.loads(r["weak_areas_json"]),
                "recommendations": json.loads(r["recommendations_json"]),
                "feedback_summary": r["feedback_summary"],
                "created_at": r["created_at"],
            }
            for r in rows
        ]
    finally:
        conn.close()


# ---------------- Application Tracker ----------------

VALID_APP_STATUSES = ("SAVED", "APPLIED", "ASSESSMENT", "INTERVIEW", "OFFER", "HIRED", "REJECTED", "WITHDRAWN")


def upsert_application(user_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    job_id = str(payload.get("job_id") or uuid.uuid4())
    status = str(payload.get("status") or "SAVED").upper()
    if status not in VALID_APP_STATUSES:
        status = "SAVED"
    now = _now_iso()
    conn = get_conn()
    try:
        existing = conn.execute(
            "SELECT * FROM learner_applications WHERE user_id = ? AND job_id = ?",
            (user_id, job_id),
        ).fetchone()
        if existing:
            app_id = existing["application_id"]
            history = json.loads(existing["history_json"])
            if existing["status"] != status:
                history.append({"status": status, "at": now, "note": payload.get("note", "")})
            applied_date = payload.get("applied_date") if "applied_date" in payload else existing["applied_date"]
            if status == "APPLIED" and not applied_date:
                applied_date = now[:10]
            interview_date = payload.get("interview_date") if "interview_date" in payload else existing["interview_date"]
            reminder_at = payload.get("reminder_at") if "reminder_at" in payload else existing["reminder_at"]
            notes = payload.get("notes") if "notes" in payload else existing["notes"]
            conn.execute(
                """
                UPDATE learner_applications SET
                    status=?, applied_date=?, interview_date=?, reminder_at=?, notes=?,
                    history_json=?, updated_at=?
                WHERE application_id=? AND user_id=?
                """,
                (status, applied_date, interview_date, reminder_at, notes or "", json.dumps(history), now, app_id, user_id),
            )
        else:
            app_id = str(uuid.uuid4())
            history = [{"status": status, "at": now, "note": "Created in tracker"}]
            applied_date = payload.get("applied_date") or (now[:10] if status == "APPLIED" else None)
            conn.execute(
                """
                INSERT INTO learner_applications (
                    application_id, user_id, job_id, company_name, job_title, role_slug,
                    location, work_mode, original_job_link, status, applied_date,
                    interview_date, reminder_at, notes, history_json, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    app_id,
                    user_id,
                    job_id,
                    str(payload.get("company_name") or "Employer"),
                    str(payload.get("job_title") or "Role"),
                    str(payload.get("role_slug") or ""),
                    str(payload.get("location") or ""),
                    str(payload.get("work_mode") or ""),
                    str(payload.get("original_job_link") or ""),
                    status,
                    applied_date,
                    payload.get("interview_date"),
                    payload.get("reminder_at"),
                    str(payload.get("notes") or ""),
                    json.dumps(history),
                    now,
                ),
            )
        conn.commit()
        row = conn.execute("SELECT * FROM learner_applications WHERE application_id = ?", (app_id,)).fetchone()
        return {
            **dict(row),
            "history": json.loads(row["history_json"]),
        }
    finally:
        conn.close()


def list_applications(
    user_id: str,
    status: Optional[str] = None,
    company: Optional[str] = None,
    role_slug: Optional[str] = None,
) -> List[Dict[str, Any]]:
    conn = get_conn()
    try:
        sql = "SELECT * FROM learner_applications WHERE user_id = ?"
        params: List[Any] = [user_id]
        if status and status.upper() in VALID_APP_STATUSES:
            sql += " AND status = ?"
            params.append(status.upper())
        if company:
            sql += " AND LOWER(company_name) LIKE ?"
            params.append(f"%{company.lower()}%")
        if role_slug:
            sql += " AND role_slug = ?"
            params.append(role_slug)
        sql += " ORDER BY updated_at DESC"
        rows = conn.execute(sql, tuple(params)).fetchall()
        return [{**dict(r), "history": json.loads(r["history_json"])} for r in rows]
    finally:
        conn.close()
