"""
R2 Persistent Store (Module D).

Stores learner skill profiles (confirmed, resume-derived, manually added),
resume extractions, match results, and learning path progress in SQLite
(`apps/api/data/l2h_phase2.db`), partitioned strictly by `user_id`.
"""

from __future__ import annotations

import json
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from app.r2.skill_catalog import SKILL_BY_ID, normalize_skill_token

DEFAULT_DB_PATH = Path(__file__).resolve().parents[2] / "data" / "l2h_phase2.db"
_INITIALIZED_R2_DBS: set[str] = set()


def _get_conn() -> sqlite3.Connection:
    db_path = Path(os.environ.get("L2H_R2_DB_PATH", str(DEFAULT_DB_PATH)))
    db_path.parent.mkdir(parents=True, exist_ok=True)
    db_key = str(db_path.resolve())
    conn = sqlite3.connect(str(db_path), timeout=15.0)
    conn.row_factory = sqlite3.Row
    if db_key not in _INITIALIZED_R2_DBS:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA synchronous=NORMAL;")
        _ensure_tables(conn)
        _INITIALIZED_R2_DBS.add(db_key)
    return conn


def _ensure_tables(conn: sqlite3.Connection) -> None:
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS r2_learner_skills (
            user_id TEXT NOT NULL,
            skill_id TEXT NOT NULL,
            canonical_name TEXT NOT NULL,
            original_text TEXT NOT NULL,
            category TEXT NOT NULL,
            source_type TEXT NOT NULL,
            extraction_method TEXT NOT NULL,
            confidence REAL,
            supporting_text TEXT,
            evidence_location TEXT,
            is_confirmed INTEGER NOT NULL DEFAULT 0,
            experience_level TEXT,
            updated_at TEXT NOT NULL,
            PRIMARY KEY (user_id, skill_id)
        );

        CREATE TABLE IF NOT EXISTS r2_resume_extractions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            file_name TEXT NOT NULL,
            file_type TEXT NOT NULL,
            file_size_bytes INTEGER NOT NULL,
            checksum TEXT NOT NULL,
            status TEXT NOT NULL,
            is_scanned_pdf INTEGER NOT NULL DEFAULT 0,
            needs_ocr INTEGER NOT NULL DEFAULT 0,
            extracted_text_length INTEGER NOT NULL DEFAULT 0,
            storage_path TEXT,
            mime_type TEXT,
            contact_json TEXT NOT NULL DEFAULT '{}',
            education_json TEXT NOT NULL,
            experience_json TEXT NOT NULL,
            projects_json TEXT NOT NULL,
            certifications_json TEXT NOT NULL DEFAULT '[]',
            skills_json TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS r2_learning_progress (
            user_id TEXT NOT NULL,
            step_id TEXT NOT NULL,
            skill_id TEXT NOT NULL,
            title TEXT NOT NULL,
            resource_url TEXT,
            completed INTEGER NOT NULL DEFAULT 0,
            evidence_verified INTEGER NOT NULL DEFAULT 0,
            updated_at TEXT NOT NULL,
            PRIMARY KEY (user_id, step_id)
        );
        """
    )
    conn.commit()
    existing_resume_cols = {
        row["name"]
        for row in conn.execute("PRAGMA table_info(r2_resume_extractions)").fetchall()
    }
    for col_name, col_ddl in (
        ("storage_path", "TEXT"),
        ("mime_type", "TEXT"),
        ("contact_json", "TEXT NOT NULL DEFAULT '{}'"),
        ("certifications_json", "TEXT NOT NULL DEFAULT '[]'"),
        ("raw_text", "TEXT"),
    ):
        if col_name not in existing_resume_cols:
            conn.execute(f"ALTER TABLE r2_resume_extractions ADD COLUMN {col_name} {col_ddl}")
    conn.commit()


def save_resume_extraction(
    user_id: str,
    parsed: Dict[str, Any],
    *,
    storage_path: Optional[str] = None,
    mime_type: Optional[str] = None,
) -> Dict[str, Any]:
    """Store parsed resume metadata (excluding raw full text from logs) with duplicate checksum check."""
    uid = (user_id or "anonymous").strip()
    checksum = str(parsed.get("checksum") or "")
    now = datetime.now(timezone.utc).isoformat()

    with _get_conn() as conn:
        existing = conn.execute(
            "SELECT id, storage_path, created_at, raw_text FROM r2_resume_extractions WHERE user_id = ? AND checksum = ? LIMIT 1",
            (uid, checksum),
        ).fetchone()
        if existing:
            raw_text_val = parsed.get("raw_text") or ""
            if raw_text_val and not existing["raw_text"]:
                conn.execute(
                    "UPDATE r2_resume_extractions SET raw_text = ? WHERE id = ?",
                    (raw_text_val, existing["id"]),
                )
                conn.commit()
            return {
                "resume_id": existing["id"],
                "storage_path": existing["storage_path"],
                "is_duplicate": True,
                "created_at": existing["created_at"],
            }

        rid = str(uuid.uuid4())
        conn.execute(
            """
            INSERT INTO r2_resume_extractions (
                id, user_id, file_name, file_type, file_size_bytes, checksum,
                status, is_scanned_pdf, needs_ocr, extracted_text_length,
                storage_path, mime_type,
                contact_json, education_json, experience_json, projects_json, certifications_json,
                skills_json, raw_text, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                rid,
                uid,
                str(parsed.get("file_name", "resume.txt")),
                str(parsed.get("file_type", "TXT")),
                int(parsed.get("file_size_bytes", 0)),
                checksum,
                str(parsed.get("status", "PARSED")),
                1 if parsed.get("is_scanned_pdf") else 0,
                1 if parsed.get("needs_ocr") else 0,
                int(parsed.get("extracted_text_length", 0)),
                storage_path,
                mime_type,
                json.dumps(parsed.get("contact") or {}),
                json.dumps(parsed.get("education", [])),
                json.dumps(parsed.get("experience", [])),
                json.dumps(parsed.get("projects", [])),
                json.dumps(parsed.get("certifications", [])),
                json.dumps(parsed.get("extracted_skills", [])),
                str(parsed.get("raw_text") or ""),
                now,
            ),
        )
        conn.commit()
        return {"resume_id": rid, "storage_path": storage_path, "is_duplicate": False, "created_at": now}


def update_resume_storage_path(resume_id: str, user_id: str, storage_path: str, mime_type: str) -> None:
    with _get_conn() as conn:
        conn.execute(
            "UPDATE r2_resume_extractions SET storage_path = ?, mime_type = ? WHERE id = ? AND user_id = ?",
            (storage_path, mime_type, resume_id, user_id),
        )
        conn.commit()


def update_resume_extracted_data(
    resume_id: str,
    user_id: str,
    *,
    contact: Optional[Dict[str, Any]] = None,
    education: Optional[List[Any]] = None,
    experience: Optional[List[Any]] = None,
    projects: Optional[List[Any]] = None,
    certifications: Optional[List[Any]] = None,
) -> Optional[Dict[str, Any]]:
    """Update learner-corrected structured sections without altering original file binary."""
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM r2_resume_extractions WHERE id = ? AND user_id = ?",
            (resume_id, user_id),
        ).fetchone()
        if not row:
            return None

        next_contact = contact if contact is not None else json.loads(row["contact_json"] or "{}")
        next_edu = education if education is not None else json.loads(row["education_json"] or "[]")
        next_exp = experience if experience is not None else json.loads(row["experience_json"] or "[]")
        next_proj = projects if projects is not None else json.loads(row["projects_json"] or "[]")
        next_certs = certifications if certifications is not None else json.loads(row["certifications_json"] or "[]")

        conn.execute(
            """
            UPDATE r2_resume_extractions
            SET contact_json = ?, education_json = ?, experience_json = ?,
                projects_json = ?, certifications_json = ?
            WHERE id = ? AND user_id = ?
            """,
            (
                json.dumps(next_contact),
                json.dumps(next_edu),
                json.dumps(next_exp),
                json.dumps(next_proj),
                json.dumps(next_certs),
                resume_id,
                user_id,
            ),
        )
        conn.commit()
        return {
            "resume_id": resume_id,
            "contact": next_contact,
            "education": next_edu,
            "experience": next_exp,
            "projects": next_proj,
            "certifications": next_certs,
        }


def get_resume_extraction_by_id(resume_id: str) -> Optional[Dict[str, Any]]:
    with _get_conn() as conn:
        row = conn.execute("SELECT * FROM r2_resume_extractions WHERE id = ?", (resume_id,)).fetchone()
        if not row:
            return None
        return dict(row)


def list_user_resumes(user_id: str) -> List[Dict[str, Any]]:
    with _get_conn() as conn:
        rows = conn.execute(
            """
            SELECT id, user_id, file_name, file_type, file_size_bytes, checksum, status,
                   storage_path, mime_type, contact_json, education_json, experience_json,
                   projects_json, certifications_json, skills_json, raw_text, created_at
            FROM r2_resume_extractions
            WHERE user_id = ?
            ORDER BY created_at DESC
            """,
            (user_id,),
        ).fetchall()
        return [
            {
                "resume_id": r["id"],
                "file_name": r["file_name"],
                "file_type": r["file_type"],
                "file_size_bytes": r["file_size_bytes"],
                "status": r["status"],
                "has_private_file": bool(r["storage_path"]),
                "raw_text": r["raw_text"] or "",
                "contact": json.loads(r["contact_json"] or "{}"),
                "education": json.loads(r["education_json"] or "[]"),
                "experience": json.loads(r["experience_json"] or "[]"),
                "projects": json.loads(r["projects_json"] or "[]"),
                "certifications": json.loads(r["certifications_json"] or "[]"),
                "extracted_skills": json.loads(r["skills_json"] or "[]"),
                "created_at": r["created_at"],
            }
            for r in rows
        ]


def get_learner_skills(user_id: str) -> List[Dict[str, Any]]:
    uid = (user_id or "anonymous").strip()
    with _get_conn() as conn:
        rows = conn.execute(
            """
            SELECT skill_id, canonical_name, original_text, category, source_type,
                   extraction_method, confidence, supporting_text, evidence_location,
                   is_confirmed, experience_level, updated_at
            FROM r2_learner_skills
            WHERE user_id = ?
            ORDER BY is_confirmed DESC, canonical_name ASC
            """,
            (uid,),
        ).fetchall()

    return [
        {
            "skill_id": r["skill_id"],
            "canonical_name": r["canonical_name"],
            "original_text": r["original_text"],
            "category": r["category"],
            "source_type": r["source_type"],
            "extraction_method": r["extraction_method"],
            "confidence": r["confidence"],
            "supporting_text": r["supporting_text"],
            "evidence_location": r["evidence_location"],
            "is_confirmed": bool(r["is_confirmed"]),
            "experience_level": r["experience_level"],
            "updated_at": r["updated_at"],
        }
        for r in rows
    ]


def replace_or_merge_learner_skills(
    user_id: str,
    skills: List[Dict[str, Any]],
    mode: str = "replace",
) -> List[Dict[str, Any]]:
    """Persist learner-confirmed, resume-derived, or manually added skills."""
    uid = (user_id or "anonymous").strip()
    now = datetime.now(timezone.utc).isoformat()

    with _get_conn() as conn:
        if mode == "replace":
            conn.execute("DELETE FROM r2_learner_skills WHERE user_id = ?", (uid,))

        for item in skills:
            raw_name = str(item.get("original_text") or item.get("canonical_name") or item.get("skill_id") or "").strip()
            if not raw_name:
                continue
            spec = normalize_skill_token(str(item.get("skill_id") or raw_name))
            skill_id = spec.skill_id if spec else raw_name.lower().replace(" ", "-")
            canonical_name = spec.canonical_name if spec else str(item.get("canonical_name") or raw_name)
            category = spec.category if spec else str(item.get("category") or "technical")

            conn.execute(
                """
                INSERT INTO r2_learner_skills (
                    user_id, skill_id, canonical_name, original_text, category,
                    source_type, extraction_method, confidence, supporting_text,
                    evidence_location, is_confirmed, experience_level, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(user_id, skill_id) DO UPDATE SET
                    canonical_name = excluded.canonical_name,
                    original_text = excluded.original_text,
                    category = excluded.category,
                    source_type = excluded.source_type,
                    extraction_method = excluded.extraction_method,
                    confidence = excluded.confidence,
                    supporting_text = excluded.supporting_text,
                    evidence_location = excluded.evidence_location,
                    is_confirmed = excluded.is_confirmed,
                    experience_level = excluded.experience_level,
                    updated_at = excluded.updated_at
                """,
                (
                    uid,
                    skill_id,
                    canonical_name,
                    raw_name,
                    category,
                    str(item.get("source_type") or "MANUAL"),
                    str(item.get("extraction_method") or "USER_CONFIRMED"),
                    item.get("confidence"),
                    item.get("supporting_text"),
                    item.get("evidence_location"),
                    1 if item.get("is_confirmed", True) else 0,
                    item.get("experience_level"),
                    now,
                ),
            )
        conn.commit()

    return get_learner_skills(uid)


def record_learning_steps(
    user_id: str,
    steps: List[Dict[str, Any]],
    completed_step_ids: Optional[List[str]] = None,
    evidence_verified_skill_ids: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """Save recommended learning steps and promote evidence-verified completions to learner profile."""
    uid = (user_id or "anonymous").strip()
    now = datetime.now(timezone.utc).isoformat()
    completed_set = set(completed_step_ids or [])
    verified_skills = set(evidence_verified_skill_ids or [])

    with _get_conn() as conn:
        for st in steps:
            sid = str(st["step_id"])
            skill_id = str(st["skill_id"])
            is_comp = 1 if (st.get("is_completed") or sid in completed_set) else 0
            ev_ver = 1 if skill_id in verified_skills else 0
            conn.execute(
                """
                INSERT INTO r2_learning_progress (
                    user_id, step_id, skill_id, title, resource_url,
                    completed, evidence_verified, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(user_id, step_id) DO UPDATE SET
                    completed = MAX(completed, excluded.completed),
                    evidence_verified = MAX(evidence_verified, excluded.evidence_verified),
                    updated_at = excluded.updated_at
                """,
                (
                    uid,
                    sid,
                    skill_id,
                    str(st.get("title", skill_id)),
                    st.get("resource_url"),
                    is_comp,
                    ev_ver,
                    now,
                ),
            )
        conn.commit()

        existing_rows = conn.execute(
            "SELECT step_id, skill_id, title, resource_url, completed, evidence_verified FROM r2_learning_progress WHERE user_id = ?",
            (uid,),
        ).fetchall()

    # Only promote skills to learner profile when completion is backed by verified evidence
    if verified_skills:
        promoted = []
        for sk_id in verified_skills:
            spec = SKILL_BY_ID.get(sk_id)
            promoted.append({
                "skill_id": sk_id,
                "canonical_name": spec.canonical_name if spec else sk_id,
                "original_text": spec.canonical_name if spec else sk_id,
                "category": spec.category if spec else "technical",
                "source_type": "PRACTICE",
                "extraction_method": "EVIDENCE_VERIFIED_LEARNING",
                "confidence": 0.95,
                "is_confirmed": True,
            })
        replace_or_merge_learner_skills(uid, promoted, mode="merge")

    return {
        "saved_steps_count": len(existing_rows),
        "completed_step_ids": [r["step_id"] for r in existing_rows if r["completed"]],
        "verified_skills_promoted": sorted(verified_skills),
    }
