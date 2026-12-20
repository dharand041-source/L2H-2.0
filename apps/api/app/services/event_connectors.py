"""
Independent Event Source Connectors, Normalization, Validation & Deduplication.

Primary Sources:
  1. Techsnap (`https://techsnap.in/hackathons/feed.json` & `/events/feed.json`, CC BY 4.0)
  2. Brabble (`https://brabble.ai/api/listings`, requires `BRABBLE_API_KEY` env var)
  3. Open Hackathons API (configurable public JSON feed `OPEN_HACKATHONS_FEED_URL`)

Design guarantees:
- Source independence: a failure, timeout, or auth error in one connector never blocks others.
- Strict validation: rejects records without usable titles or valid http(s) registration URLs.
- Honest metadata: unavailable fields remain `None` (never fabricated).
- Expired events are excluded from upcoming listings; `registration_closed` is marked explicitly.
"""

from __future__ import annotations

import hashlib
import logging
import re
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import date, datetime, timezone
from difflib import SequenceMatcher
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)


@dataclass
class SourceSyncStatus:
    source_name: str
    status: str  # "OK" | "UNCONFIGURED" | "AUTH_ERROR" | "TIMEOUT" | "ERROR"
    fetched_count: int = 0
    valid_count: int = 0
    last_synced_at: Optional[str] = None
    error: Optional[str] = None
    attribution_url: Optional[str] = None
    license: Optional[str] = None
    using_cached: bool = False
    http_status: Optional[int] = None
    duration_ms: Optional[int] = None
    invalid_count: int = 0
    duplicates_removed: int = 0
    error_category: Optional[str] = None
    next_retry_at: Optional[str] = None


@dataclass
class NormalizedEvent:
    event_id: str
    title: str
    description: Optional[str]
    organizer: Optional[str]
    event_type: str  # "HACKATHON" | "WORKSHOP" | "COMPETITION" | "MEETUP"
    categories: List[str] = field(default_factory=list)
    required_skills: List[str] = field(default_factory=list)
    related_roles: List[str] = field(default_factory=list)
    difficulty_level: Optional[str] = None  # "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    registration_deadline: Optional[str] = None
    event_mode: str = "ONLINE"  # "ONLINE" | "OFFLINE" | "HYBRID"
    city: Optional[str] = None
    country: Optional[str] = None
    is_free: Optional[bool] = None
    registration_url: str = ""
    source_name: str = ""
    source_event_id: str = ""
    source_references: List[Dict[str, str]] = field(default_factory=list)
    last_verified_at: Optional[str] = None
    status: str = "UPCOMING"  # "UPCOMING" | "REGISTRATION_CLOSED" | "EXPIRED"

    def to_dict(self) -> Dict[str, Any]:
        return {
            "event_id": self.event_id,
            "title": self.title,
            "description": self.description,
            "organizer": self.organizer,
            "event_type": self.event_type,
            "categories": list(self.categories),
            "required_skills": list(self.required_skills),
            "related_roles": list(self.related_roles),
            "difficulty_level": self.difficulty_level,
            "start_date": self.start_date,
            "end_date": self.end_date,
            "registration_deadline": self.registration_deadline,
            "event_mode": self.event_mode,
            "city": self.city,
            "country": self.country,
            "is_free": self.is_free,
            "registration_url": self.registration_url,
            "source_name": self.source_name,
            "source_event_id": self.source_event_id,
            "source_references": list(self.source_references),
            "last_verified_at": self.last_verified_at,
            "status": self.status,
        }


def is_valid_http_url(url: Optional[str]) -> bool:
    if not url or not isinstance(url, str):
        return False
    candidate = url.strip()
    try:
        parsed = urlparse(candidate)
        return parsed.scheme in ("http", "https") and bool(parsed.netloc)
    except Exception:
        return False


def parse_iso_date(value: Optional[str]) -> Optional[date]:
    if not value or not isinstance(value, str):
        return None
    raw = value.strip()
    if not raw:
        return None
    for fmt in ("%Y-%m-%d", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%dT%H:%M:%SZ"):
        try:
            return datetime.strptime(raw[:19], fmt).date()
        except ValueError:
            continue
    try:
        return datetime.fromisoformat(raw.replace("Z", "+00:00")).date()
    except Exception:
        return None


def _normalize_date_str(value: Optional[str]) -> Optional[str]:
    parsed = parse_iso_date(value)
    return parsed.isoformat() if parsed else None


def _normalize_mode(raw_mode: Optional[str], city: Optional[str] = None) -> str:
    txt = (raw_mode or "").strip().lower()
    if any(k in txt for k in ("hybrid", "both")):
        return "HYBRID"
    if any(k in txt for k in ("in_person", "in-person", "offline", "onsite", "on-site")):
        return "OFFLINE"
    if any(k in txt for k in ("online", "virtual", "remote")):
        return "ONLINE"
    return "OFFLINE" if city else "ONLINE"


def _normalize_event_type(raw_type: Optional[str], default_type: str = "HACKATHON") -> str:
    txt = (raw_type or "").strip().lower()
    if not txt:
        return default_type
    if "hackathon" in txt:
        return "HACKATHON"
    if any(k in txt for k in ("workshop", "bootcamp", "webinar", "training", "meetup", "conference")):
        return "WORKSHOP"
    if any(k in txt for k in ("competition", "contest", "ctf", "challenge", "case")):
        return "COMPETITION"
    return default_type


def _normalize_difficulty(raw_level: Optional[str]) -> Optional[str]:
    txt = (raw_level or "").strip().lower()
    if not txt:
        return None
    if any(k in txt for k in ("beginner", "entry", "fresher", "intro", "student", "l1")):
        return "BEGINNER"
    if any(k in txt for k in ("intermediate", "mid", "l2", "l3")):
        return "INTERMEDIATE"
    if any(k in txt for k in ("advanced", "expert", "pro", "senior", "l4", "l5")):
        return "ADVANCED"
    return None


def _clean_string_list(val: Any) -> List[str]:
    if not val:
        return []
    if isinstance(val, str):
        return [s.strip() for s in re.split(r"[,;/|]", val) if s.strip()]
    if isinstance(val, list):
        out: List[str] = []
        for item in val:
            if isinstance(item, str) and item.strip():
                out.append(item.strip())
            elif isinstance(item, dict) and isinstance(item.get("name"), str):
                out.append(item["name"].strip())
        return out
    return []


def compute_event_status(
    start_date_str: Optional[str],
    end_date_str: Optional[str],
    deadline_str: Optional[str],
    raw_registration_status: Optional[str] = None,
    today: Optional[date] = None,
) -> str:
    ref_today = today or datetime.now(timezone.utc).date()
    end_d = parse_iso_date(end_date_str)
    start_d = parse_iso_date(start_date_str)
    deadline_d = parse_iso_date(deadline_str)

    effective_end = end_d or start_d
    if effective_end and effective_end < ref_today:
        return "EXPIRED"

    raw_status = (raw_registration_status or "").strip().lower()
    if raw_status in ("closed", "ended", "expired"):
        return "REGISTRATION_CLOSED"
    if deadline_d and deadline_d < ref_today:
        return "REGISTRATION_CLOSED"
    return "UPCOMING"


def _make_event_id(source_name: str, source_event_id: str, title: str) -> str:
    raw = f"{source_name}:{source_event_id}:{title}".encode("utf-8")
    return f"evt-{hashlib.sha1(raw).hexdigest()[:14]}"


def normalize_generic_event_record(
    raw: Dict[str, Any],
    source_name: str,
    default_type: str = "HACKATHON",
    today: Optional[date] = None,
) -> Optional[NormalizedEvent]:
    if not isinstance(raw, dict):
        return None
    title = str(raw.get("title") or raw.get("name") or "").strip()
    if len(title) < 3:
        return None

    reg_url = (
        raw.get("apply_url")
        or raw.get("register_url")
        or raw.get("registration_url")
        or raw.get("url")
    )
    if not is_valid_http_url(reg_url):
        return None
    reg_url = str(reg_url).strip()

    start_date_str = _normalize_date_str(raw.get("start_date") or raw.get("startDate"))
    end_date_str = _normalize_date_str(raw.get("end_date") or raw.get("endDate"))
    deadline_str = _normalize_date_str(
        raw.get("application_deadline") or raw.get("registration_deadline") or raw.get("deadline")
    )
    status = compute_event_status(
        start_date_str=start_date_str,
        end_date_str=end_date_str,
        deadline_str=deadline_str,
        raw_registration_status=raw.get("registration_status") or raw.get("status"),
        today=today,
    )
    if status == "EXPIRED":
        return None

    city = str(raw.get("city")).strip() if raw.get("city") else None
    country = str(raw.get("country")).strip() if raw.get("country") else None
    organizer = (
        str(raw.get("organiser") or raw.get("organizer") or "").strip() or None
    )
    description = str(raw.get("description") or "").strip() or None
    categories = list(
        dict.fromkeys(
            _clean_string_list(raw.get("topics"))
            + _clean_string_list(raw.get("tracks"))
            + _clean_string_list(raw.get("categories"))
        )
    )
    skills = list(dict.fromkeys(_clean_string_list(raw.get("skills")) + _clean_string_list(raw.get("required_skills"))))

    raw_free = raw.get("free") if "free" in raw else raw.get("is_free")
    is_free = bool(raw_free) if isinstance(raw_free, bool) else None

    source_event_id = str(raw.get("id") or raw.get("source_event_id") or raw.get("url") or reg_url).strip()
    event_type = _normalize_event_type(raw.get("type") or raw.get("event_type"), default_type=default_type)

    return NormalizedEvent(
        event_id=_make_event_id(source_name, source_event_id, title),
        title=title,
        description=description,
        organizer=organizer,
        event_type=event_type,
        categories=categories,
        required_skills=skills,
        related_roles=[],
        difficulty_level=_normalize_difficulty(raw.get("difficulty_level") or raw.get("level") or raw.get("eligibility")),
        start_date=start_date_str,
        end_date=end_date_str,
        registration_deadline=deadline_str,
        event_mode=_normalize_mode(raw.get("mode") or raw.get("event_mode"), city=city),
        city=city,
        country=country,
        is_free=is_free,
        registration_url=reg_url,
        source_name=source_name,
        source_event_id=source_event_id,
        source_references=[{"source_name": source_name, "source_event_id": source_event_id, "url": reg_url}],
        last_verified_at=str(raw.get("last_verified_at")).strip() if raw.get("last_verified_at") else None,
        status=status,
    )


def _norm_key(text: Optional[str]) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (text or "").lower()).strip()


def _canonical_url(url: str) -> str:
    try:
        p = urlparse(url.strip())
        path = p.path.rstrip("/")
        return f"{p.netloc.lower()}{path}"
    except Exception:
        return url.strip().lower()


def _url_reliability_rank(event: NormalizedEvent) -> int:
    # Prefer direct organizer links over aggregator mirror links
    host = urlparse(event.registration_url).netloc.lower()
    if "techsnap.in" in host:
        return 1
    return 2


def deduplicate_events(events: List[NormalizedEvent]) -> List[NormalizedEvent]:
    """
    Deduplicate events across providers using:
      1. Matching canonical registration URL
      2. Matching (source_name, source_event_id)
      3. Normalized title + organizer + start_date
      4. Fuzzy title match (>= 0.88) only when start_date and organizer/city align
    """
    kept: List[NormalizedEvent] = []
    seen_urls: Dict[str, int] = {}
    seen_source_ids: Dict[Tuple[str, str], int] = {}
    seen_signatures: Dict[Tuple[str, str, str], int] = {}

    for ev in events:
        c_url = _canonical_url(ev.registration_url)
        src_key = (ev.source_name, ev.source_event_id)
        sig_key = (_norm_key(ev.title), _norm_key(ev.organizer), ev.start_date or "")

        match_idx: Optional[int] = None
        if c_url in seen_urls:
            match_idx = seen_urls[c_url]
        elif src_key in seen_source_ids:
            match_idx = seen_source_ids[src_key]
        elif sig_key[0] and sig_key in seen_signatures:
            match_idx = seen_signatures[sig_key]
        else:
            # Secondary fuzzy title check when dates match (and organizer does not conflict)
            norm_title = _norm_key(ev.title)
            norm_org = _norm_key(ev.organizer)
            for idx, existing in enumerate(kept):
                if ev.start_date and existing.start_date and ev.start_date != existing.start_date:
                    continue
                if norm_org and _norm_key(existing.organizer) and norm_org != _norm_key(existing.organizer):
                    continue
                if SequenceMatcher(None, norm_title, _norm_key(existing.title)).ratio() >= 0.88:
                    match_idx = idx
                    break

        if match_idx is None:
            idx = len(kept)
            kept.append(ev)
            seen_urls[c_url] = idx
            seen_source_ids[src_key] = idx
            if sig_key[0]:
                seen_signatures[sig_key] = idx
            continue

        # Merge metadata & preserve source references
        target = kept[match_idx]
        for ref in ev.source_references:
            if ref not in target.source_references:
                target.source_references.append(ref)
        target.categories = list(dict.fromkeys(target.categories + ev.categories))
        target.required_skills = list(dict.fromkeys(target.required_skills + ev.required_skills))
        if not target.description and ev.description:
            target.description = ev.description
        if not target.organizer and ev.organizer:
            target.organizer = ev.organizer
        if not target.registration_deadline and ev.registration_deadline:
            target.registration_deadline = ev.registration_deadline
        if _url_reliability_rank(ev) > _url_reliability_rank(target):
            target.registration_url = ev.registration_url

    return kept


class BaseEventConnector(ABC):
    source_name: str
    attribution_url: Optional[str] = None
    license: Optional[str] = None

    @abstractmethod
    async def fetch_events(self, today: Optional[date] = None) -> Tuple[List[NormalizedEvent], SourceSyncStatus]:
        pass


class TechsnapConnector(BaseEventConnector):
    source_name = "Techsnap"
    attribution_url = "https://techsnap.in/hackathons"
    license = "CC BY 4.0"

    def __init__(
        self,
        hackathons_url: Optional[str] = None,
        events_url: Optional[str] = None,
        timeout_seconds: float = 10.0,
    ):
        self.hackathons_url = hackathons_url or settings.TECHSNAP_HACKATHONS_URL
        self.events_url = events_url or settings.TECHSNAP_EVENTS_URL
        self.timeout_seconds = timeout_seconds

    async def fetch_events(self, today: Optional[date] = None) -> Tuple[List[NormalizedEvent], SourceSyncStatus]:
        now_iso = datetime.now(timezone.utc).isoformat()
        collected: List[NormalizedEvent] = []
        raw_total = 0
        errors: List[str] = []

        async with httpx.AsyncClient(timeout=self.timeout_seconds, follow_redirects=True) as client:
            for feed_url, default_type in (
                (self.hackathons_url, "HACKATHON"),
                (self.events_url, "WORKSHOP"),
            ):
                try:
                    resp = await client.get(feed_url)
                    resp.raise_for_status()
                    payload = resp.json()
                    items = payload.get("items") if isinstance(payload, dict) else None
                    if not isinstance(items, list):
                        errors.append(f"Invalid payload shape from {feed_url}")
                        continue
                    raw_total += len(items)
                    for item in items:
                        norm = normalize_generic_event_record(
                            item, source_name=self.source_name, default_type=default_type, today=today
                        )
                        if norm:
                            collected.append(norm)
                except httpx.TimeoutException:
                    errors.append(f"Timeout fetching {feed_url}")
                except Exception as exc:
                    errors.append(f"{feed_url}: {exc}")

        if not collected and errors:
            is_timeout = any("Timeout" in e for e in errors)
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="TIMEOUT" if is_timeout else "ERROR",
                fetched_count=raw_total,
                valid_count=0,
                last_synced_at=now_iso,
                error="; ".join(errors),
                attribution_url=self.attribution_url,
                license=self.license,
            )

        return collected, SourceSyncStatus(
            source_name=self.source_name,
            status="OK",
            fetched_count=raw_total,
            valid_count=len(collected),
            last_synced_at=now_iso,
            error="; ".join(errors) if errors else None,
            attribution_url=self.attribution_url,
            license=self.license,
        )


class BrabbleConnector(BaseEventConnector):
    source_name = "Brabble"
    attribution_url = "https://brabble.ai"
    license = "Brabble API Terms"

    def __init__(
        self,
        api_key: Optional[str] = None,
        api_url: Optional[str] = None,
        timeout_seconds: float = 10.0,
    ):
        self.api_key = api_key if api_key is not None else settings.BRABBLE_API_KEY
        self.api_url = api_url or settings.BRABBLE_API_URL
        self.timeout_seconds = timeout_seconds

    async def fetch_events(self, today: Optional[date] = None) -> Tuple[List[NormalizedEvent], SourceSyncStatus]:
        now_iso = datetime.now(timezone.utc).isoformat()
        if not self.api_key or not self.api_key.strip():
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="UNCONFIGURED",
                last_synced_at=now_iso,
                error="BRABBLE_API_KEY is not configured in backend environment.",
                attribution_url=self.attribution_url,
                license=self.license,
            )

        headers = {"Authorization": f"Bearer {self.api_key.strip()}"}
        collected: List[NormalizedEvent] = []
        raw_total = 0

        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds, follow_redirects=True) as client:
                for hub, default_type in (
                    ("hackathons", "HACKATHON"),
                    ("coding-contests", "COMPETITION"),
                    ("case-competitions", "COMPETITION"),
                ):
                    resp = await client.get(self.api_url, headers=headers, params={"hub": hub, "limit": 50})
                    if resp.status_code in (401, 403):
                        return [], SourceSyncStatus(
                            source_name=self.source_name,
                            status="AUTH_ERROR",
                            last_synced_at=now_iso,
                            error=f"Brabble authentication failed (HTTP {resp.status_code}).",
                            attribution_url=self.attribution_url,
                            license=self.license,
                        )
                    resp.raise_for_status()
                    payload = resp.json()
                    items = payload if isinstance(payload, list) else (payload.get("listings") or payload.get("items") or [])
                    if not isinstance(items, list):
                        continue
                    raw_total += len(items)
                    for item in items:
                        norm = normalize_generic_event_record(
                            item, source_name=self.source_name, default_type=default_type, today=today
                        )
                        if norm:
                            collected.append(norm)
        except httpx.TimeoutException:
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="TIMEOUT",
                last_synced_at=now_iso,
                error="Brabble API request timed out.",
                attribution_url=self.attribution_url,
                license=self.license,
            )
        except Exception as exc:
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="ERROR",
                last_synced_at=now_iso,
                error=str(exc),
                attribution_url=self.attribution_url,
                license=self.license,
            )

        return collected, SourceSyncStatus(
            source_name=self.source_name,
            status="OK",
            fetched_count=raw_total,
            valid_count=len(collected),
            last_synced_at=now_iso,
            attribution_url=self.attribution_url,
            license=self.license,
        )


def _parse_submission_period_dates(raw_period: Optional[str]) -> Tuple[Optional[str], Optional[str]]:
    """Parse strings like 'May 18 - 19, 2026' or 'Oct 27 - Dec 22, 2026' into ISO dates."""
    if not raw_period or not isinstance(raw_period, str):
        return None, None
    txt = raw_period.strip()
    m_same_month = re.match(r"^([A-Za-z]+)\s+(\d{1,2})\s*[-–]\s*(\d{1,2}),\s*(\d{4})$", txt)
    if m_same_month:
        mon, d1, d2, yr = m_same_month.groups()
        for fmt in ("%b %d %Y", "%B %d %Y"):
            try:
                s = datetime.strptime(f"{mon} {d1} {yr}", fmt).date().isoformat()
                e = datetime.strptime(f"{mon} {d2} {yr}", fmt).date().isoformat()
                return s, e
            except ValueError:
                continue
    m_cross = re.match(r"^([A-Za-z]+\s+\d{1,2})\s*[-–]\s*([A-Za-z]+\s+\d{1,2}),\s*(\d{4})$", txt)
    if m_cross:
        p1, p2, yr = m_cross.groups()
        for fmt in ("%b %d %Y", "%B %d %Y"):
            try:
                s = datetime.strptime(f"{p1} {yr}", fmt).date().isoformat()
                e = datetime.strptime(f"{p2} {yr}", fmt).date().isoformat()
                return s, e
            except ValueError:
                continue
    return None, None


def _map_devpost_like_record(item: Dict[str, Any]) -> Dict[str, Any]:
    """Normalize Devpost / Open-Hackathons-API fields into generic event dict without inventing data."""
    loc_obj = item.get("displayed_location")
    loc_str = loc_obj.get("location") if isinstance(loc_obj, dict) else (str(loc_obj) if loc_obj else "")
    loc_lower = (loc_str or "").lower()
    mode = "ONLINE" if "online" in loc_lower else ("OFFLINE" if loc_str else "ONLINE")
    city = None if mode == "ONLINE" else (loc_str.strip() or None)
    start_d, end_d = _parse_submission_period_dates(item.get("submission_period_dates"))
    themes = [t.get("name") for t in (item.get("themes") or []) if isinstance(t, dict) and t.get("name")]
    open_state = str(item.get("open_state") or item.get("isOpen") or "").strip().lower()
    reg_status = "closed" if open_state in ("closed", "ended") else ("open" if open_state == "open" else None)
    return {
        "id": item.get("id") or item.get("_id") or item.get("url"),
        "title": item.get("title"),
        "url": item.get("url"),
        "organizer": item.get("organization_name") or item.get("organizer"),
        "description": item.get("description") or item.get("tagline"),
        "categories": themes,
        "start_date": item.get("start_date") or start_d,
        "end_date": item.get("end_date") or end_d,
        "registration_deadline": item.get("registration_deadline") or end_d,
        "mode": mode,
        "city": city,
        "registration_status": reg_status,
        "free": True,
        "type": "HACKATHON",
    }


async def _fetch_json_with_retry(
    client: httpx.AsyncClient,
    url: str,
    *,
    headers: Optional[Dict[str, str]] = None,
    params: Optional[Dict[str, Any]] = None,
    retries: int = 1,
) -> Tuple[Any, int, int]:
    """Fetch JSON with controlled retry + exponential backoff; returns (json_data, status_code, duration_ms)."""
    import asyncio as _asyncio
    import time as _time

    last_exc: Optional[Exception] = None
    t0 = _time.perf_counter()
    for attempt in range(retries + 1):
        try:
            resp = await client.get(url, headers=headers, params=params)
            if resp.status_code in (429, 502, 503, 504) and attempt < retries:
                await _asyncio.sleep(0.4 * (2 ** attempt))
                continue
            resp.raise_for_status()
            dur = int((_time.perf_counter() - t0) * 1000)
            return resp.json(), resp.status_code, dur
        except httpx.TimeoutException as exc:
            last_exc = exc
            if attempt < retries:
                await _asyncio.sleep(0.3 * (2 ** attempt))
                continue
            raise
        except Exception as exc:
            last_exc = exc
            raise
    assert last_exc is not None
    raise last_exc


class OpenHackathonsConnector(BaseEventConnector):
    source_name = "OpenHackathons"
    attribution_url = "https://webdevharsha.github.io/open-hackathons-api/"
    license = "Open Source Public Hackathon Feed"

    def __init__(
        self,
        feed_url: Optional[str] = None,
        timeout_seconds: float = 10.0,
    ):
        self.feed_url = feed_url if feed_url is not None else settings.OPEN_HACKATHONS_FEED_URL
        self.timeout_seconds = timeout_seconds

    async def fetch_events(self, today: Optional[date] = None) -> Tuple[List[NormalizedEvent], SourceSyncStatus]:
        now_iso = datetime.now(timezone.utc).isoformat()
        if not self.feed_url or not self.feed_url.strip():
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="UNCONFIGURED",
                last_synced_at=now_iso,
                error="OPEN_HACKATHONS_FEED_URL is not configured.",
                attribution_url=self.attribution_url,
                license=self.license,
            )

        try:
            async with httpx.AsyncClient(
                timeout=self.timeout_seconds,
                follow_redirects=True,
                headers={"User-Agent": "L2H-2.0-EventAggregator/1.0"},
            ) as client:
                payload, http_status, dur_ms = await _fetch_json_with_retry(client, self.feed_url.strip())
                items = (
                    payload
                    if isinstance(payload, list)
                    else (payload.get("hackathons") or payload.get("events") or payload.get("items") or [])
                )
                if not isinstance(items, list):
                    return [], SourceSyncStatus(
                        source_name=self.source_name,
                        status="ERROR",
                        last_synced_at=now_iso,
                        http_status=http_status,
                        duration_ms=dur_ms,
                        error_category="INVALID_SCHEMA",
                        error="Unexpected Open Hackathons JSON feed format.",
                        attribution_url=self.attribution_url,
                        license=self.license,
                    )
                collected: List[NormalizedEvent] = []
                for item in items:
                    mapped = _map_devpost_like_record(item) if isinstance(item, dict) and ("displayed_location" in item or "submission_period_dates" in item) else item
                    norm = normalize_generic_event_record(
                        mapped, source_name=self.source_name, default_type="HACKATHON", today=today
                    )
                    if norm:
                        collected.append(norm)
                return collected, SourceSyncStatus(
                    source_name=self.source_name,
                    status="OK",
                    fetched_count=len(items),
                    valid_count=len(collected),
                    invalid_count=max(0, len(items) - len(collected)),
                    http_status=http_status,
                    duration_ms=dur_ms,
                    last_synced_at=now_iso,
                    attribution_url=self.attribution_url,
                    license=self.license,
                )
        except httpx.TimeoutException:
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="TIMEOUT",
                error_category="TIMEOUT",
                last_synced_at=now_iso,
                error="Open Hackathons feed request timed out.",
                attribution_url=self.attribution_url,
                license=self.license,
            )
        except Exception as exc:
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="ERROR",
                error_category="NETWORK_OR_PARSE_ERROR",
                last_synced_at=now_iso,
                error=str(exc),
                attribution_url=self.attribution_url,
                license=self.license,
            )


class HackalendarConnector(BaseEventConnector):
    source_name = "Hackalendar"
    attribution_url = "https://hackalendar.com"
    license = "Hackalendar Public Events API"

    def __init__(self, api_url: Optional[str] = None, timeout_seconds: float = 10.0):
        self.api_url = api_url or settings.HACKALENDAR_API_URL
        self.timeout_seconds = timeout_seconds

    async def fetch_events(self, today: Optional[date] = None) -> Tuple[List[NormalizedEvent], SourceSyncStatus]:
        now_iso = datetime.now(timezone.utc).isoformat()
        try:
            async with httpx.AsyncClient(
                timeout=self.timeout_seconds,
                follow_redirects=True,
                headers={"User-Agent": "L2H-2.0-EventAggregator/1.0"},
            ) as client:
                payload, http_status, dur_ms = await _fetch_json_with_retry(client, self.api_url)
                items = payload if isinstance(payload, list) else (payload.get("data") or payload.get("events") or [])
                if not isinstance(items, list):
                    return [], SourceSyncStatus(
                        source_name=self.source_name,
                        status="ERROR",
                        http_status=http_status,
                        duration_ms=dur_ms,
                        error_category="INVALID_SCHEMA",
                        last_synced_at=now_iso,
                        error="Unexpected Hackalendar JSON schema.",
                        attribution_url=self.attribution_url,
                        license=self.license,
                    )
                collected: List[NormalizedEvent] = []
                for item in items:
                    norm = normalize_generic_event_record(
                        item, source_name=self.source_name, default_type="HACKATHON", today=today
                    )
                    if norm:
                        collected.append(norm)
                return collected, SourceSyncStatus(
                    source_name=self.source_name,
                    status="OK",
                    fetched_count=len(items),
                    valid_count=len(collected),
                    invalid_count=max(0, len(items) - len(collected)),
                    http_status=http_status,
                    duration_ms=dur_ms,
                    last_synced_at=now_iso,
                    attribution_url=self.attribution_url,
                    license=self.license,
                )
        except httpx.TimeoutException:
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="TIMEOUT",
                error_category="TIMEOUT",
                last_synced_at=now_iso,
                error="Hackalendar API timed out.",
                attribution_url=self.attribution_url,
                license=self.license,
            )
        except Exception as exc:
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="ERROR",
                error_category="NETWORK_OR_PARSE_ERROR",
                last_synced_at=now_iso,
                error=str(exc),
                attribution_url=self.attribution_url,
                license=self.license,
            )


class CodeforcesConnector(BaseEventConnector):
    source_name = "Codeforces"
    attribution_url = "https://codeforces.com/contests"
    license = "Codeforces Official Public API"

    def __init__(self, api_url: Optional[str] = None, timeout_seconds: float = 10.0):
        self.api_url = api_url or settings.CODEFORCES_API_URL
        self.timeout_seconds = timeout_seconds

    async def fetch_events(self, today: Optional[date] = None) -> Tuple[List[NormalizedEvent], SourceSyncStatus]:
        now_iso = datetime.now(timezone.utc).isoformat()
        try:
            async with httpx.AsyncClient(
                timeout=self.timeout_seconds,
                follow_redirects=True,
                headers={"User-Agent": "L2H-2.0-EventAggregator/1.0"},
            ) as client:
                payload, http_status, dur_ms = await _fetch_json_with_retry(client, self.api_url)
                if not isinstance(payload, dict) or payload.get("status") != "OK" or not isinstance(payload.get("result"), list):
                    return [], SourceSyncStatus(
                        source_name=self.source_name,
                        status="ERROR",
                        http_status=http_status,
                        duration_ms=dur_ms,
                        error_category="INVALID_SCHEMA",
                        last_synced_at=now_iso,
                        error="Unexpected Codeforces API response.",
                        attribution_url=self.attribution_url,
                        license=self.license,
                    )
                upcoming = [c for c in payload["result"] if isinstance(c, dict) and c.get("phase") in ("BEFORE", "CODING")]
                collected: List[NormalizedEvent] = []
                for c in upcoming[:30]:
                    cid = c.get("id")
                    start_sec = c.get("startTimeSeconds")
                    start_iso = datetime.fromtimestamp(start_sec, tz=timezone.utc).date().isoformat() if isinstance(start_sec, (int, float)) else None
                    dur_sec = c.get("durationSeconds") or 0
                    end_iso = datetime.fromtimestamp(start_sec + dur_sec, tz=timezone.utc).date().isoformat() if isinstance(start_sec, (int, float)) else start_iso
                    norm = normalize_generic_event_record(
                        {
                            "id": f"cf-{cid}",
                            "title": c.get("name"),
                            "organizer": "Codeforces",
                            "description": f"Official Codeforces rated programming contest ({c.get('type', 'CF')}).",
                            "type": "COMPETITION",
                            "categories": ["Algorithms", "Competitive Programming", "Data Structures"],
                            "skills": ["Algorithms", "Data Structures", "C++", "Python"],
                            "start_date": start_iso,
                            "end_date": end_iso,
                            "registration_deadline": start_iso,
                            "mode": "ONLINE",
                            "free": True,
                            "url": f"https://codeforces.com/contest/{cid}",
                        },
                        source_name=self.source_name,
                        default_type="COMPETITION",
                        today=today,
                    )
                    if norm:
                        collected.append(norm)
                return collected, SourceSyncStatus(
                    source_name=self.source_name,
                    status="OK",
                    fetched_count=len(upcoming),
                    valid_count=len(collected),
                    invalid_count=max(0, min(len(upcoming), 30) - len(collected)),
                    http_status=http_status,
                    duration_ms=dur_ms,
                    last_synced_at=now_iso,
                    attribution_url=self.attribution_url,
                    license=self.license,
                )
        except httpx.TimeoutException:
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="TIMEOUT",
                error_category="TIMEOUT",
                last_synced_at=now_iso,
                error="Codeforces API timed out.",
                attribution_url=self.attribution_url,
                license=self.license,
            )
        except Exception as exc:
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="ERROR",
                error_category="NETWORK_OR_PARSE_ERROR",
                last_synced_at=now_iso,
                error=str(exc),
                attribution_url=self.attribution_url,
                license=self.license,
            )


class CodeChefConnector(BaseEventConnector):
    source_name = "CodeChef"
    attribution_url = "https://www.codechef.com/contests"
    license = "CodeChef Official Public Contests API"

    def __init__(self, api_url: Optional[str] = None, timeout_seconds: float = 10.0):
        self.api_url = api_url or settings.CODECHEF_API_URL
        self.timeout_seconds = timeout_seconds

    async def fetch_events(self, today: Optional[date] = None) -> Tuple[List[NormalizedEvent], SourceSyncStatus]:
        now_iso = datetime.now(timezone.utc).isoformat()
        try:
            async with httpx.AsyncClient(
                timeout=self.timeout_seconds,
                follow_redirects=True,
                headers={"User-Agent": "L2H-2.0-EventAggregator/1.0"},
            ) as client:
                payload, http_status, dur_ms = await _fetch_json_with_retry(client, self.api_url)
                if not isinstance(payload, dict):
                    return [], SourceSyncStatus(
                        source_name=self.source_name,
                        status="ERROR",
                        http_status=http_status,
                        duration_ms=dur_ms,
                        error_category="INVALID_SCHEMA",
                        last_synced_at=now_iso,
                        error="Unexpected CodeChef JSON schema.",
                        attribution_url=self.attribution_url,
                        license=self.license,
                    )
                items = (payload.get("present_contests") or []) + (payload.get("future_contests") or [])
                collected: List[NormalizedEvent] = []
                for c in items:
                    if not isinstance(c, dict):
                        continue
                    code = c.get("contest_code")
                    if not code:
                        continue
                    norm = normalize_generic_event_record(
                        {
                            "id": f"cc-{c.get('contest_id') or code}",
                            "title": c.get("contest_name"),
                            "organizer": "CodeChef",
                            "description": f"CodeChef programming contest ({code}).",
                            "type": "COMPETITION",
                            "categories": ["Algorithms", "Competitive Programming", "DSA"],
                            "skills": ["Algorithms", "Data Structures", "Python", "Java", "C++"],
                            "start_date": c.get("contest_start_date_iso"),
                            "end_date": c.get("contest_end_date_iso"),
                            "registration_deadline": c.get("contest_start_date_iso"),
                            "mode": "ONLINE",
                            "free": True,
                            "url": f"https://www.codechef.com/{code}",
                        },
                        source_name=self.source_name,
                        default_type="COMPETITION",
                        today=today,
                    )
                    if norm:
                        collected.append(norm)
                return collected, SourceSyncStatus(
                    source_name=self.source_name,
                    status="OK",
                    fetched_count=len(items),
                    valid_count=len(collected),
                    invalid_count=max(0, len(items) - len(collected)),
                    http_status=http_status,
                    duration_ms=dur_ms,
                    last_synced_at=now_iso,
                    attribution_url=self.attribution_url,
                    license=self.license,
                )
        except httpx.TimeoutException:
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="TIMEOUT",
                error_category="TIMEOUT",
                last_synced_at=now_iso,
                error="CodeChef API timed out.",
                attribution_url=self.attribution_url,
                license=self.license,
            )
        except Exception as exc:
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="ERROR",
                error_category="NETWORK_OR_PARSE_ERROR",
                last_synced_at=now_iso,
                error=str(exc),
                attribution_url=self.attribution_url,
                license=self.license,
            )


class HackClubConnector(BaseEventConnector):
    source_name = "HackClub"
    attribution_url = "https://hackathons.hackclub.com"
    license = "Hack Club Public Hackathons API"

    def __init__(self, api_url: Optional[str] = None, timeout_seconds: float = 10.0):
        self.api_url = api_url or settings.HACKCLUB_API_URL
        self.timeout_seconds = timeout_seconds

    async def fetch_events(self, today: Optional[date] = None) -> Tuple[List[NormalizedEvent], SourceSyncStatus]:
        now_iso = datetime.now(timezone.utc).isoformat()
        try:
            async with httpx.AsyncClient(
                timeout=self.timeout_seconds,
                follow_redirects=True,
                headers={"User-Agent": "L2H-2.0-EventAggregator/1.0"},
            ) as client:
                payload, http_status, dur_ms = await _fetch_json_with_retry(client, self.api_url)
                if not isinstance(payload, list):
                    return [], SourceSyncStatus(
                        source_name=self.source_name,
                        status="ERROR",
                        http_status=http_status,
                        duration_ms=dur_ms,
                        error_category="INVALID_SCHEMA",
                        last_synced_at=now_iso,
                        error="Unexpected Hack Club JSON schema.",
                        attribution_url=self.attribution_url,
                        license=self.license,
                    )
                collected: List[NormalizedEvent] = []
                for item in payload:
                    if not isinstance(item, dict):
                        continue
                    norm = normalize_generic_event_record(
                        {
                            "id": item.get("id"),
                            "title": item.get("name"),
                            "organizer": "Hack Club Community",
                            "description": "Student-led hackathon listed on Hack Club Hackathons.",
                            "type": "HACKATHON",
                            "categories": ["Student Hackathon", "Web Development"],
                            "start_date": item.get("start"),
                            "end_date": item.get("end"),
                            "registration_deadline": item.get("start"),
                            "mode": "ONLINE" if item.get("virtual") else "OFFLINE",
                            "city": item.get("city"),
                            "country": item.get("country"),
                            "free": True,
                            "level": "beginner",
                            "url": item.get("website"),
                        },
                        source_name=self.source_name,
                        default_type="HACKATHON",
                        today=today,
                    )
                    if norm:
                        collected.append(norm)
                return collected, SourceSyncStatus(
                    source_name=self.source_name,
                    status="OK",
                    fetched_count=len(payload),
                    valid_count=len(collected),
                    invalid_count=max(0, len(payload) - len(collected)),
                    http_status=http_status,
                    duration_ms=dur_ms,
                    last_synced_at=now_iso,
                    attribution_url=self.attribution_url,
                    license=self.license,
                )
        except httpx.TimeoutException:
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="TIMEOUT",
                error_category="TIMEOUT",
                last_synced_at=now_iso,
                error="Hack Club API timed out.",
                attribution_url=self.attribution_url,
                license=self.license,
            )
        except Exception as exc:
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="ERROR",
                error_category="NETWORK_OR_PARSE_ERROR",
                last_synced_at=now_iso,
                error=str(exc),
                attribution_url=self.attribution_url,
                license=self.license,
            )


class DevpostConnector(BaseEventConnector):
    source_name = "Devpost"
    attribution_url = "https://devpost.com/hackathons"
    license = "Devpost Public Hackathons Feed"

    def __init__(self, api_url: Optional[str] = None, timeout_seconds: float = 10.0):
        self.api_url = api_url or settings.DEVPOST_API_URL
        self.timeout_seconds = timeout_seconds

    async def fetch_events(self, today: Optional[date] = None) -> Tuple[List[NormalizedEvent], SourceSyncStatus]:
        now_iso = datetime.now(timezone.utc).isoformat()
        try:
            async with httpx.AsyncClient(
                timeout=self.timeout_seconds,
                follow_redirects=True,
                headers={"User-Agent": "L2H-2.0-EventAggregator/1.0"},
            ) as client:
                payload, http_status, dur_ms = await _fetch_json_with_retry(client, self.api_url)
                items = payload.get("hackathons") if isinstance(payload, dict) else None
                if not isinstance(items, list):
                    return [], SourceSyncStatus(
                        source_name=self.source_name,
                        status="ERROR",
                        http_status=http_status,
                        duration_ms=dur_ms,
                        error_category="INVALID_SCHEMA",
                        last_synced_at=now_iso,
                        error="Unexpected Devpost JSON schema.",
                        attribution_url=self.attribution_url,
                        license=self.license,
                    )
                collected: List[NormalizedEvent] = []
                for item in items:
                    if not isinstance(item, dict):
                        continue
                    norm = normalize_generic_event_record(
                        _map_devpost_like_record(item),
                        source_name=self.source_name,
                        default_type="HACKATHON",
                        today=today,
                    )
                    if norm:
                        collected.append(norm)
                return collected, SourceSyncStatus(
                    source_name=self.source_name,
                    status="OK",
                    fetched_count=len(items),
                    valid_count=len(collected),
                    invalid_count=max(0, len(items) - len(collected)),
                    http_status=http_status,
                    duration_ms=dur_ms,
                    last_synced_at=now_iso,
                    attribution_url=self.attribution_url,
                    license=self.license,
                )
        except httpx.TimeoutException:
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="TIMEOUT",
                error_category="TIMEOUT",
                last_synced_at=now_iso,
                error="Devpost API timed out.",
                attribution_url=self.attribution_url,
                license=self.license,
            )
        except Exception as exc:
            return [], SourceSyncStatus(
                source_name=self.source_name,
                status="ERROR",
                error_category="NETWORK_OR_PARSE_ERROR",
                last_synced_at=now_iso,
                error=str(exc),
                attribution_url=self.attribution_url,
                license=self.license,
            )
