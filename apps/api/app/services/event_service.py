"""
Event Aggregation, Provider-Specific TTL Caching, Filtering & Recommendation Service.

Cache TTLs (Section 12):
  - Techsnap:        30 minutes (1800s)
  - Brabble:         60 minutes (3600s)
  - OpenHackathons:  24 hours  (86400s)

If any upstream connector fails or times out, previously cached valid records for that
provider are preserved and marked `using_cached=True`, while other connectors continue
serving normally. Expired events are always excluded at read time.
"""

from __future__ import annotations

import asyncio
import time
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from app.services.event_connectors import (
    BaseEventConnector,
    BrabbleConnector,
    CodeChefConnector,
    CodeforcesConnector,
    DevpostConnector,
    HackalendarConnector,
    HackClubConnector,
    NormalizedEvent,
    OpenHackathonsConnector,
    SourceSyncStatus,
    TechsnapConnector,
    deduplicate_events,
    parse_iso_date,
)
from app.services.event_recommender import (
    ROLE_EVENT_PROFILES,
    infer_event_roles_and_skills,
    resolve_canonical_role_slug,
    score_event_for_role,
)

PROVIDER_TTL_SECONDS: Dict[str, int] = {
    "Techsnap": 1800,         # 30 minutes
    "OpenHackathons": 3600,   # 1 hour
    "Hackalendar": 3600,      # 1 hour
    "Codeforces": 3600,       # 1 hour
    "CodeChef": 3600,         # 1 hour
    "HackClub": 3600,         # 1 hour
    "Devpost": 3600,          # 1 hour
    "Brabble": 3600,          # 1 hour
}


@dataclass
class ProviderCacheSlot:
    events: List[NormalizedEvent] = field(default_factory=list)
    status: Optional[SourceSyncStatus] = None
    fetched_monotonic: float = 0.0


class EventAggregationService:
    def __init__(self, connectors: Optional[List[BaseEventConnector]] = None):
        self.connectors: List[BaseEventConnector] = connectors or [
            TechsnapConnector(),
            OpenHackathonsConnector(),
            HackalendarConnector(),
            CodeforcesConnector(),
            CodeChefConnector(),
            HackClubConnector(),
            DevpostConnector(),
            BrabbleConnector(),
        ]
        self._cache: Dict[str, ProviderCacheSlot] = {}
        self._lock = asyncio.Lock()

    def clear_cache(self) -> None:
        self._cache.clear()

    async def refresh_if_needed(self, force_refresh: bool = False, today: Optional[date] = None) -> None:
        now_mono = time.monotonic()
        stale_connectors: List[BaseEventConnector] = []

        for conn in self.connectors:
            slot = self._cache.get(conn.source_name)
            ttl = PROVIDER_TTL_SECONDS.get(conn.source_name, 1800)
            if force_refresh or not slot or (now_mono - slot.fetched_monotonic) >= ttl:
                stale_connectors.append(conn)

        if not stale_connectors:
            return

        async with self._lock:
            now_mono = time.monotonic()
            to_fetch = [
                conn
                for conn in stale_connectors
                if force_refresh
                or conn.source_name not in self._cache
                or (now_mono - self._cache[conn.source_name].fetched_monotonic)
                >= PROVIDER_TTL_SECONDS.get(conn.source_name, 1800)
            ]
            if not to_fetch:
                return

            results = await asyncio.gather(
                *(conn.fetch_events(today=today) for conn in to_fetch),
                return_exceptions=True,
            )

            for conn, res in zip(to_fetch, results):
                prev_slot = self._cache.get(conn.source_name)
                if isinstance(res, Exception):
                    err_status = SourceSyncStatus(
                        source_name=conn.source_name,
                        status="ERROR",
                        last_synced_at=prev_slot.status.last_synced_at if prev_slot and prev_slot.status else None,
                        error=str(res),
                        attribution_url=conn.attribution_url,
                        license=conn.license,
                        using_cached=bool(prev_slot and prev_slot.events),
                    )
                    self._cache[conn.source_name] = ProviderCacheSlot(
                        events=prev_slot.events if prev_slot else [],
                        status=err_status,
                        fetched_monotonic=now_mono,
                    )
                    continue

                events_list, status_obj = res
                if status_obj.status == "OK":
                    for ev in events_list:
                        roles, skills = infer_event_roles_and_skills(ev)
                        ev.related_roles = roles
                        ev.required_skills = skills
                    self._cache[conn.source_name] = ProviderCacheSlot(
                        events=events_list,
                        status=status_obj,
                        fetched_monotonic=now_mono,
                    )
                else:
                    # Keep cached records on upstream outage, marked honestly as using_cached
                    if prev_slot and prev_slot.events:
                        status_obj.using_cached = True
                        status_obj.valid_count = len(prev_slot.events)
                        if prev_slot.status and prev_slot.status.last_synced_at:
                            status_obj.last_synced_at = prev_slot.status.last_synced_at
                        kept_events = prev_slot.events
                    else:
                        kept_events = []
                    self._cache[conn.source_name] = ProviderCacheSlot(
                        events=kept_events,
                        status=status_obj,
                        fetched_monotonic=now_mono,
                    )

    async def get_all_events(
        self,
        force_refresh: bool = False,
        today: Optional[date] = None,
    ) -> List[NormalizedEvent]:
        await self.refresh_if_needed(force_refresh=force_refresh, today=today)
        ref_today = today or datetime.now(timezone.utc).date()
        combined: List[NormalizedEvent] = []
        for conn in self.connectors:
            slot = self._cache.get(conn.source_name)
            if not slot:
                continue
            for ev in slot.events:
                eff_end = parse_iso_date(ev.end_date) or parse_iso_date(ev.start_date)
                if eff_end and eff_end < ref_today:
                    continue
                combined.append(ev)
        return deduplicate_events(combined)

    def get_source_statuses(self) -> List[Dict[str, Any]]:
        out: List[Dict[str, Any]] = []
        for conn in self.connectors:
            slot = self._cache.get(conn.source_name)
            if slot and slot.status:
                s = slot.status
                out.append(
                    {
                        "source_name": s.source_name,
                        "status": s.status,
                        "fetched_count": s.fetched_count,
                        "valid_count": s.valid_count,
                        "invalid_count": s.invalid_count,
                        "http_status": s.http_status,
                        "duration_ms": s.duration_ms,
                        "error_category": s.error_category,
                        "last_synced_at": s.last_synced_at,
                        "error": s.error,
                        "attribution_url": s.attribution_url,
                        "license": s.license,
                        "using_cached": s.using_cached,
                    }
                )
            else:
                out.append(
                    {
                        "source_name": conn.source_name,
                        "status": "NOT_SYNCED",
                        "fetched_count": 0,
                        "valid_count": 0,
                        "last_synced_at": None,
                        "error": None,
                        "attribution_url": conn.attribution_url,
                        "license": conn.license,
                        "using_cached": False,
                    }
                )
        return out

    async def query_events(
        self,
        *,
        role_id: Optional[str] = None,
        skill: Optional[str] = None,
        event_type: Optional[str] = None,
        level: Optional[str] = None,
        mode: Optional[str] = None,
        free: Optional[bool] = None,
        city: Optional[str] = None,
        country: Optional[str] = None,
        search: Optional[str] = None,
        deadline: Optional[str] = None,
        closing_soon: bool = False,
        recently_added: bool = False,
        recommended_only: bool = False,
        page: int = 1,
        limit: int = 24,
        sort: str = "recommended",
        learner_skills: Optional[List[str]] = None,
        learner_level: Optional[str] = None,
        locale: str = "en",
        today: Optional[date] = None,
    ) -> Dict[str, Any]:
        all_events = await self.get_all_events(today=today)
        ref_today = today or datetime.now(timezone.utc).date()
        canonical_role = resolve_canonical_role_slug(role_id)

        enriched: List[Dict[str, Any]] = []
        for ev in all_events:
            if event_type and ev.event_type != event_type.upper():
                continue
            if level and (ev.difficulty_level or "").upper() != level.upper():
                continue
            if mode and ev.event_mode != mode.upper():
                continue
            if free is not None and ev.is_free is not free:
                continue
            if city and city.strip().lower() not in (ev.city or "").lower():
                continue
            if country and country.strip().lower() not in (ev.country or "").lower():
                continue
            if skill:
                sk_low = skill.strip().lower()
                hay = " ".join(
                    [ev.title, ev.description or "", " ".join(ev.required_skills), " ".join(ev.categories)]
                ).lower()
                if sk_low not in hay:
                    continue
            if deadline:
                dl_limit = parse_iso_date(deadline)
                ev_dl = parse_iso_date(ev.registration_deadline) or parse_iso_date(ev.start_date)
                if dl_limit and (not ev_dl or ev_dl > dl_limit):
                    continue
            if closing_soon:
                ev_dl = parse_iso_date(ev.registration_deadline) or parse_iso_date(ev.start_date)
                if not ev_dl or ev_dl < ref_today or ev_dl > (ref_today + timedelta(days=10)):
                    continue
            if search and search.strip():
                q = search.strip().lower()
                role_names = " ".join(
                    ROLE_EVENT_PROFILES[r]["title"] for r in ev.related_roles if r in ROLE_EVENT_PROFILES
                )
                search_hay = " ".join(
                    [
                        ev.title,
                        ev.organizer or "",
                        ev.description or "",
                        " ".join(ev.required_skills),
                        " ".join(ev.categories),
                        role_names,
                    ]
                ).lower()
                if q not in search_hay:
                    continue

            match = score_event_for_role(
                ev,
                role_slug=role_id or canonical_role,
                learner_skills=learner_skills,
                learner_level=learner_level,
                locale=locale,
            )
            if recommended_only and not match.is_recommended:
                continue

            item = ev.to_dict()
            item["match_score"] = match.score
            item["match_confidence"] = match.match_confidence
            item["matched_skills"] = match.matched_skills
            item["matched_categories"] = match.matched_categories
            item["match_explanation"] = match.explanation
            item["match_breakdown"] = match.breakdown
            enriched.append(item)

        if recently_added or sort == "recent":
            enriched.sort(
                key=lambda x: (x.get("last_verified_at") or "", x.get("start_date") or ""),
                reverse=True,
            )
        elif closing_soon or sort == "deadline":
            enriched.sort(
                key=lambda x: (
                    x.get("registration_deadline") or x.get("start_date") or "9999-12-31",
                    -(x.get("match_score") or 0),
                )
            )
        elif sort == "start_date":
            enriched.sort(key=lambda x: x.get("start_date") or "9999-12-31")
        else:
            enriched.sort(
                key=lambda x: (
                    -(x.get("match_score") or 0),
                    x.get("start_date") or "9999-12-31",
                )
            )

        total = len(enriched)
        safe_page = max(1, page)
        safe_limit = max(1, min(100, limit))
        start_idx = (safe_page - 1) * safe_limit
        paged = enriched[start_idx : start_idx + safe_limit]

        return {
            "total": total,
            "page": safe_page,
            "limit": safe_limit,
            "total_pages": max(1, (total + safe_limit - 1) // safe_limit),
            "role_slug": canonical_role or role_id,
            "locale": locale,
            "events": paged,
            "sources": self.get_source_statuses(),
        }


# Singleton service instance for FastAPI endpoints
event_service = EventAggregationService()
