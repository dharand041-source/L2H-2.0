"""
R3 Live Opportunity Synchronization, Normalization, Deduplication & Expiry Engine.

Pipeline:
  Fetch -> Validate -> Normalize -> Extract Skills -> Deduplicate -> Upsert -> Expire -> Log

Never invents fake listings or fabricates undisclosed salary, duration, or dates.
Preserves learner Saved/Application Tracker records across feed updates.
"""

from __future__ import annotations

import asyncio
import json
import logging
import re
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Sequence, Set, Tuple

from app.core.config import settings
from app.providers.job import (
    AdzunaJobAdapter,
    GreenhouseJobAdapter,
    JobProvider,
    LeverJobAdapter,
    RemotiveJobAdapter,
)
from app.r2.job_integration import extract_job_requirements
from app.services.platform_store import get_conn, log_audit_event

logger = logging.getLogger(__name__)

_SYNC_LOCK = asyncio.Lock()
_INITIALIZED_R3_DBS: Set[str] = set()


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def ensure_r3_tables() -> None:
    import os
    from pathlib import Path
    from app.services.platform_store import DEFAULT_DB_PATH

    db_key = str(Path(os.environ.get("L2H_R2_DB_PATH", str(DEFAULT_DB_PATH))).resolve())
    if db_key in _INITIALIZED_R3_DBS:
        return
    conn = get_conn()
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS r3_opportunities (
                id TEXT PRIMARY KEY,
                source TEXT NOT NULL,
                source_job_id TEXT NOT NULL,
                source_name TEXT NOT NULL,
                company_name TEXT NOT NULL,
                normalized_company TEXT NOT NULL,
                job_title TEXT NOT NULL,
                normalized_title TEXT NOT NULL,
                dedup_signature TEXT NOT NULL,
                role_slug TEXT NOT NULL DEFAULT 'software-engineer',
                description TEXT NOT NULL,
                required_skills_json TEXT NOT NULL DEFAULT '[]',
                preferred_skills_json TEXT NOT NULL DEFAULT '[]',
                related_skills_json TEXT NOT NULL DEFAULT '[]',
                location TEXT NOT NULL DEFAULT '',
                work_mode TEXT NOT NULL DEFAULT 'Not specified',
                employment_type TEXT NOT NULL DEFAULT 'FULL_TIME',
                experience_requirements TEXT,
                education_requirements TEXT,
                salary_information TEXT,
                original_application_url TEXT NOT NULL,
                posted_at TEXT,
                last_seen_at TEXT NOT NULL,
                synced_at TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'ACTIVE',
                UNIQUE (source, source_job_id)
            );

            CREATE INDEX IF NOT EXISTS idx_r3_opps_status ON r3_opportunities(status, employment_type);
            CREATE INDEX IF NOT EXISTS idx_r3_opps_dedup ON r3_opportunities(dedup_signature);

            CREATE TABLE IF NOT EXISTS r3_sync_runs (
                run_id TEXT PRIMARY KEY,
                trigger_type TEXT NOT NULL,
                started_at TEXT NOT NULL,
                finished_at TEXT,
                status TEXT NOT NULL,
                sources_json TEXT NOT NULL DEFAULT '{}',
                fetched_count INTEGER NOT NULL DEFAULT 0,
                inserted_count INTEGER NOT NULL DEFAULT 0,
                updated_count INTEGER NOT NULL DEFAULT 0,
                expired_count INTEGER NOT NULL DEFAULT 0,
                error_summary TEXT
            );
            """
        )
        conn.commit()
        _INITIALIZED_R3_DBS.add(db_key)
    finally:
        conn.close()


def normalize_company_or_title(value: str) -> str:
    cleaned = re.sub(r"[^a-z0-9\s]", " ", (value or "").lower())
    cleaned = re.sub(r"\b(?:inc|llc|ltd|corp|corporation|pvt|technologies|labs)\b", "", cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def infer_role_slug_from_job(title: str, skill_ids: Sequence[str]) -> str:
    hay = f"{title} {' '.join(skill_ids)}".lower()
    if "machine learning" in hay or "machine-learning" in hay or "ml " in hay or "ai " in hay or "llm" in hay:
        return "ai-ml-engineer"
    if ("data analyst" in hay or "analytics" in hay or "power bi" in hay or "tableau" in hay) and "sql" in hay:
        return "data-analyst"
    if "python" in hay and ("django" in hay or "fastapi" in hay or "flask" in hay or "backend" in hay):
        return "python-developer"
    if "frontend" in hay or "react" in hay or "next.js" in hay or "ui" in hay:
        return "frontend-developer"
    if "full stack" in hay or "full-stack" in hay or "fullstack" in hay:
        return "full-stack-developer"
    if "cloud" in hay or "devops" in hay or "kubernetes" in hay or "sre" in hay:
        return "cloud-engineer"
    if "backend" in hay or "api" in hay or "node" in hay:
        return "backend-developer"
    return "software-engineer"


def _row_to_opportunity(row: Any) -> Dict[str, Any]:
    req_ids = json.loads(row["required_skills_json"] or "[]")
    pref_ids = json.loads(row["preferred_skills_json"] or "[]")
    rel_ids = json.loads(row["related_skills_json"] or "[]")
    return {
        "job_id": row["id"],
        "source": row["source"],
        "source_job_id": row["source_job_id"],
        "source_name": row["source_name"],
        "company_name": row["company_name"],
        "job_title": row["job_title"],
        "role_slug": row["role_slug"],
        "description": row["description"],
        "required_skills": req_ids,
        "preferred_skills": pref_ids,
        "related_skills": rel_ids,
        "location": row["location"],
        "work_mode": row["work_mode"],
        "employment_type": row["employment_type"],
        "experience_requirements": row["experience_requirements"],
        "education_requirements": row["education_requirements"],
        "salary_information": row["salary_information"],
        "original_application_url": row["original_application_url"],
        "posted_at": row["posted_at"],
        "last_verified_at": row["synced_at"],
        "last_seen_at": row["last_seen_at"],
        "availability_status": row["status"],
    }


def get_latest_sync_status() -> Dict[str, Any]:
    ensure_r3_tables()
    conn = get_conn()
    try:
        latest = conn.execute(
            "SELECT * FROM r3_sync_runs ORDER BY started_at DESC LIMIT 1"
        ).fetchone()
        active_cnt = conn.execute(
            "SELECT COUNT(*) AS cnt FROM r3_opportunities WHERE status = 'ACTIVE'"
        ).fetchone()["cnt"]
        expired_cnt = conn.execute(
            "SELECT COUNT(*) AS cnt FROM r3_opportunities WHERE status = 'EXPIRED'"
        ).fetchone()["cnt"]
        if not latest:
            return {
                "has_synced": False,
                "status": "NEVER_SYNCED",
                "last_synced_at": None,
                "sources": {},
                "active_count": active_cnt,
                "expired_count": expired_cnt,
                "is_running": _SYNC_LOCK.locked(),
            }
        return {
            "has_synced": True,
            "run_id": latest["run_id"],
            "trigger_type": latest["trigger_type"],
            "status": latest["status"],
            "started_at": latest["started_at"],
            "last_synced_at": latest["finished_at"] or latest["started_at"],
            "sources": json.loads(latest["sources_json"] or "{}"),
            "fetched_count": latest["fetched_count"],
            "inserted_count": latest["inserted_count"],
            "updated_count": latest["updated_count"],
            "expired_count": latest["expired_count"],
            "error_summary": latest["error_summary"],
            "active_count": active_cnt,
            "total_expired_count": expired_cnt,
            "is_running": _SYNC_LOCK.locked(),
        }
    finally:
        conn.close()


def _build_default_providers() -> List[JobProvider]:
    providers: List[JobProvider] = [
        GreenhouseJobAdapter(),
        LeverJobAdapter(),
        RemotiveJobAdapter(),
    ]
    if settings.ADZUNA_APP_ID and settings.ADZUNA_APP_KEY:
        providers.append(AdzunaJobAdapter())
    return providers


async def synchronize_live_opportunities(
    *,
    trigger_type: str = "manual",
    limit_per_source: int = 20,
    providers_override: Optional[List[JobProvider]] = None,
    actor_user_id: str = "scheduler",
    actor_role: str = "admin",
) -> Dict[str, Any]:
    """
    Synchronize live jobs and internships across authorized adapters with lock protection,
    skill normalization, duplicate prevention, partial-failure safety, and expiry tracking.
    """
    ensure_r3_tables()
    if _SYNC_LOCK.locked():
        return {
            "ok": False,
            "status": "ALREADY_RUNNING",
            "message": "A live job synchronization is already in progress.",
        }

    async with _SYNC_LOCK:
        run_id = str(uuid.uuid4())
        started_at = _now_iso()
        providers = providers_override if providers_override is not None else _build_default_providers()

        async def _run_provider(prov: JobProvider) -> Tuple[str, List[Dict[str, Any]], Optional[str]]:
            try:
                rows = await prov.fetch_opportunities(limit=limit_per_source)
                return prov.provider_name, rows, None
            except Exception as exc:
                logger.warning("R3 sync provider %s failed: %s", prov.provider_name, exc)
                return prov.provider_name, [], str(exc)

        raw_outcomes = await asyncio.gather(*(_run_provider(p) for p in providers))

        sources_summary: Dict[str, Any] = {}
        validated_batch: List[Dict[str, Any]] = []
        succeeded_sources: Set[str] = set()
        seen_source_keys: Set[Tuple[str, str]] = set()
        seen_dedup_sigs: Set[str] = set()
        seen_ids_by_source: Dict[str, Set[str]] = {}
        errors: List[str] = []
        raw_fetched_count = 0
        invalid_excluded_count = 0
        duplicates_skipped_count = 0

        for source_name, rows, err in raw_outcomes:
            if err is not None:
                sources_summary[source_name] = {"status": "FAILED", "fetched": 0, "error": err}
                errors.append(f"{source_name}: {err}")
                continue

            if len(rows) == 0:
                sources_summary[source_name] = {"status": "UNAVAILABLE_OR_EMPTY", "fetched": 0}
                continue

            succeeded_sources.add(source_name)
            sources_summary[source_name] = {"status": "OK", "fetched": len(rows)}
            raw_fetched_count += len(rows)
            seen_ids_by_source.setdefault(source_name, set())

            for item in rows:
                title = str(item.get("title") or item.get("job_title") or "").strip()
                company = str(item.get("company_name") or "").strip()
                apply_url = str(item.get("apply_url") or item.get("original_application_url") or "").strip()
                source_job_id = str(item.get("external_id") or item.get("source_job_id") or "").strip()
                if not title or not company or not source_job_id or not apply_url.startswith(("http://", "https://")):
                    invalid_excluded_count += 1
                    continue

                src_key = (source_name, source_job_id)
                if src_key in seen_source_keys:
                    duplicates_skipped_count += 1
                    continue

                norm_co = normalize_company_or_title(company)
                norm_title = normalize_company_or_title(title)
                loc = str(item.get("location") or "").strip()
                dedup_sig = f"{norm_co}::{norm_title}::{item.get('employment_type', 'FULL_TIME')}"
                if dedup_sig in seen_dedup_sigs:
                    duplicates_skipped_count += 1
                    continue

                seen_source_keys.add(src_key)
                seen_dedup_sigs.add(dedup_sig)
                seen_ids_by_source[source_name].add(source_job_id)

                desc = str(item.get("description") or "")
                reqs = extract_job_requirements(desc, explicit_required=item.get("required_skills"))
                role_slug = infer_role_slug_from_job(title, reqs["required_skills"])

                validated_batch.append({
                    "source": source_name,
                    "source_job_id": source_job_id,
                    "source_name": str(item.get("source_name") or source_name),
                    "company_name": company,
                    "normalized_company": norm_co,
                    "job_title": title,
                    "normalized_title": norm_title,
                    "dedup_signature": dedup_sig,
                    "role_slug": role_slug,
                    "description": desc,
                    "required_skills": reqs["required_skills"],
                    "preferred_skills": reqs["preferred_skills"],
                    "related_skills": reqs["related_skills"],
                    "location": loc,
                    "work_mode": str(item.get("work_mode") or "Not specified"),
                    "employment_type": str(item.get("employment_type") or "FULL_TIME").upper(),
                    "experience_requirements": item.get("experience_requirements"),
                    "education_requirements": item.get("education_requirements"),
                    "salary_information": item.get("salary_information"),
                    "original_application_url": apply_url,
                    "posted_at": item.get("posted_at"),
                })

        now_iso = _now_iso()
        inserted_count = 0
        updated_count = 0
        expired_count = 0

        conn = get_conn()
        try:
            for item in validated_batch:
                existing = conn.execute(
                    "SELECT id FROM r3_opportunities WHERE source = ? AND source_job_id = ?",
                    (item["source"], item["source_job_id"]),
                ).fetchone()

                if not existing:
                    # Also check cross-source dedup signature to prevent duplicate cards across feeds
                    dup_sig_row = conn.execute(
                        "SELECT id FROM r3_opportunities WHERE dedup_signature = ? AND status = 'ACTIVE' LIMIT 1",
                        (item["dedup_signature"],),
                    ).fetchone()
                    if dup_sig_row:
                        continue

                if existing:
                    conn.execute(
                        """
                        UPDATE r3_opportunities SET
                            source_name=?, company_name=?, normalized_company=?, job_title=?, normalized_title=?,
                            dedup_signature=?, role_slug=?, description=?,
                            required_skills_json=?, preferred_skills_json=?, related_skills_json=?,
                            location=?, work_mode=?, employment_type=?,
                            experience_requirements=?, education_requirements=?, salary_information=?,
                            original_application_url=?, posted_at=?,
                            last_seen_at=?, synced_at=?, status='ACTIVE'
                        WHERE id=?
                        """,
                        (
                            item["source_name"],
                            item["company_name"],
                            item["normalized_company"],
                            item["job_title"],
                            item["normalized_title"],
                            item["dedup_signature"],
                            item["role_slug"],
                            item["description"],
                            json.dumps(item["required_skills"]),
                            json.dumps(item["preferred_skills"]),
                            json.dumps(item["related_skills"]),
                            item["location"],
                            item["work_mode"],
                            item["employment_type"],
                            item["experience_requirements"],
                            item["education_requirements"],
                            item["salary_information"],
                            item["original_application_url"],
                            item["posted_at"],
                            now_iso,
                            now_iso,
                            existing["id"],
                        ),
                    )
                    updated_count += 1
                else:
                    conn.execute(
                        """
                        INSERT INTO r3_opportunities (
                            id, source, source_job_id, source_name, company_name, normalized_company,
                            job_title, normalized_title, dedup_signature, role_slug, description,
                            required_skills_json, preferred_skills_json, related_skills_json,
                            location, work_mode, employment_type,
                            experience_requirements, education_requirements, salary_information,
                            original_application_url, posted_at, last_seen_at, synced_at, status
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')
                        """,
                        (
                            f"r3-{uuid.uuid4().hex[:12]}",
                            item["source"],
                            item["source_job_id"],
                            item["source_name"],
                            item["company_name"],
                            item["normalized_company"],
                            item["job_title"],
                            item["normalized_title"],
                            item["dedup_signature"],
                            item["role_slug"],
                            item["description"],
                            json.dumps(item["required_skills"]),
                            json.dumps(item["preferred_skills"]),
                            json.dumps(item["related_skills"]),
                            item["location"],
                            item["work_mode"],
                            item["employment_type"],
                            item["experience_requirements"],
                            item["education_requirements"],
                            item["salary_information"],
                            item["original_application_url"],
                            item["posted_at"],
                            now_iso,
                            now_iso,
                        ),
                    )
                    inserted_count += 1

            # Mark missing active listings as EXPIRED ONLY for sources that completed cleanly with items
            for src in succeeded_sources:
                active_ids = seen_ids_by_source.get(src, set())
                rows = conn.execute(
                    "SELECT id, source_job_id FROM r3_opportunities WHERE source = ? AND status = 'ACTIVE'",
                    (src,),
                ).fetchall()
                for row in rows:
                    if row["source_job_id"] not in active_ids:
                        conn.execute(
                            "UPDATE r3_opportunities SET status = 'EXPIRED', synced_at = ? WHERE id = ?",
                            (now_iso, row["id"]),
                        )
                        expired_count += 1

            # Expire stale records older than 60 days by source posted_at
            stale_cutoff = (datetime.now(timezone.utc) - timedelta(days=60)).isoformat()
            stale_res = conn.execute(
                "UPDATE r3_opportunities SET status = 'EXPIRED' WHERE status = 'ACTIVE' AND posted_at IS NOT NULL AND posted_at < ?",
                (stale_cutoff,),
            )
            expired_count += max(0, stale_res.rowcount or 0)

            finished_at = _now_iso()
            if len(succeeded_sources) == 0:
                run_status = "FAILED"
            elif errors:
                run_status = "PARTIAL"
            else:
                run_status = "SUCCESS"

            conn.execute(
                """
                INSERT INTO r3_sync_runs (
                    run_id, trigger_type, started_at, finished_at, status,
                    sources_json, fetched_count, inserted_count, updated_count,
                    expired_count, error_summary
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    run_id,
                    trigger_type,
                    started_at,
                    finished_at,
                    run_status,
                    json.dumps(sources_summary),
                    len(validated_batch),
                    inserted_count,
                    updated_count,
                    expired_count,
                    "; ".join(errors) if errors else None,
                ),
            )
            conn.commit()
        finally:
            conn.close()

        log_audit_event(
            actor_user_id,
            "R3_LIVE_SYNC_COMPLETED",
            "r3_job_sync",
            {
                "run_id": run_id,
                "status": run_status,
                "fetched_count": len(validated_batch),
                "inserted_count": inserted_count,
                "updated_count": updated_count,
                "expired_count": expired_count,
            },
            actor_role=actor_role,
            target_resource_type="r3_sync_run",
            target_resource_id=run_id,
            result="ALLOWED",
        )

        return {
            "ok": run_status != "FAILED",
            "run_id": run_id,
            "status": run_status,
            "last_synced_at": finished_at,
            "sources": sources_summary,
            "raw_fetched_count": raw_fetched_count,
            "invalid_excluded_count": invalid_excluded_count,
            "duplicates_skipped_count": duplicates_skipped_count,
            "fetched_count": len(validated_batch),
            "inserted_count": inserted_count,
            "updated_count": updated_count,
            "expired_count": expired_count,
            "error_summary": "; ".join(errors) if errors else None,
        }


def list_synced_opportunities(
    *,
    employment_type: Optional[str] = None,
    role_slug: Optional[str] = None,
    work_mode: Optional[str] = None,
    location: Optional[str] = None,
    skill: Optional[str] = None,
    query: Optional[str] = None,
    include_expired: bool = False,
    limit: int = 100,
) -> Dict[str, Any]:
    ensure_r3_tables()
    conn = get_conn()
    try:
        sql = "SELECT * FROM r3_opportunities WHERE 1=1"
        params: List[Any] = []
        if not include_expired:
            sql += " AND status = 'ACTIVE'"
        if employment_type and employment_type.upper() != "ALL":
            sql += " AND employment_type = ?"
            params.append(employment_type.upper())
        if work_mode and work_mode.upper() != "ALL":
            sql += " AND LOWER(work_mode) = ?"
            params.append(work_mode.lower())
        if location:
            sql += " AND LOWER(location) LIKE ?"
            params.append(f"%{location.lower()}%")
        sql += " ORDER BY CASE WHEN status = 'ACTIVE' THEN 0 ELSE 1 END, COALESCE(posted_at, synced_at) DESC"
        rows = conn.execute(sql, tuple(params)).fetchall()
    finally:
        conn.close()

    items = [_row_to_opportunity(r) for r in rows]
    if role_slug:
        rs = role_slug.lower()
        items.sort(key=lambda x: (0 if x.get("role_slug") == rs else 1))
    if skill:
        sk = skill.strip().lower().replace(" ", "-")
        items = [x for x in items if sk in x["required_skills"] or sk in x["preferred_skills"] or sk in " ".join(x["required_skills"])]
    if query:
        ql = query.strip().lower()
        items = [
            x
            for x in items
            if ql in x["job_title"].lower()
            or ql in x["company_name"].lower()
            or ql in x["description"].lower()
            or any(ql in s for s in x["required_skills"])
        ]

    sync_meta = get_latest_sync_status()
    return {
        "opportunities": items[:limit],
        "total": len(items),
        "sync_status": sync_meta,
    }
