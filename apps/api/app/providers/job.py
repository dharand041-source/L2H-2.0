"""
External authorized job-board adapters for the FastAPI backend (R3).

Supports:
- Greenhouse Public Job Board API (`boards-api.greenhouse.io/v1/boards/{board_token}/jobs?content=true`)
- Lever Public Postings API (`api.lever.co/v0/postings/{site}?mode=json`)
- Remotive Public API (`remotive.com/api/remote-jobs`)
- Adzuna Jobs API (`api.adzuna.com/v1/api/jobs/{country}/search/1`) when credentials are set

Never scrapes HTML job portals in violation of terms and never fabricates listings.
"""

from __future__ import annotations

import asyncio
import html
import logging
import re
from abc import abstractmethod
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import httpx

from app.core.config import settings
from app.providers.base import BaseProvider
from app.schemas.domain_schemas import OpportunityType

logger = logging.getLogger(__name__)

# Verified default public ATS boards (used only if custom env tokens are omitted; failures are logged & tolerated)
DEFAULT_GREENHOUSE_BOARDS = ["gitlab", "stripe", "figma", "netlify"]
DEFAULT_LEVER_SITES = ["spotify", "palantir"]

_HTML_TAG_RE = re.compile(r"<[^>]+>")
_INTERN_RE = re.compile(r"\b(?:intern|internship|co-?op|summer analyst|apprentice)\b", re.IGNORECASE)
_CONTRACT_RE = re.compile(r"\b(?:contract|contractor|freelance|consultant)\b", re.IGNORECASE)
_PART_TIME_RE = re.compile(r"\b(?:part[-\s]?time)\b", re.IGNORECASE)
_EXP_RE = re.compile(
    r"(\b\d+\s*(?:\+|-\s*\d+)?\s*(?:years?|yrs?)\b(?:\s+of\s+experience)?|"
    r"\bfresher[s]?\b|\bentry[-\s]?level\b|\bnew grad(?:uate)?\b|\bjunior\b|\bsenior\b)",
    re.IGNORECASE,
)
_EDU_RE = re.compile(
    r"(\b(?:bachelor(?:'s)?|master(?:'s)?|b\.?\s?tech|m\.?\s?tech|b\.?\s?e\.?|b\.?\s?s\.?|m\.?\s?s\.?|mca|bca|computer science|engineering degree)\b[^.\n;]{0,70})",
    re.IGNORECASE,
)


def strip_html_text(raw: Optional[str], max_len: int = 2400) -> str:
    if not raw:
        return ""
    unescaped = html.unescape(raw)
    cleaned = _HTML_TAG_RE.sub(" ", unescaped)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned[:max_len]


def classify_employment_type(title: str, raw_type: Optional[str] = None, tags: Optional[List[str]] = None) -> str:
    hay_type = f"{raw_type or ''} {' '.join(tags or [])}"
    if _INTERN_RE.search(title) or _INTERN_RE.search(hay_type):
        return "INTERNSHIP"
    if _CONTRACT_RE.search(title) or _CONTRACT_RE.search(hay_type):
        return "CONTRACT"
    if _PART_TIME_RE.search(title) or _PART_TIME_RE.search(hay_type):
        return "PART_TIME"
    return "FULL_TIME"


def infer_work_mode(title: str, location: str, description: str, explicit_remote: Optional[bool] = None) -> str:
    hay = f"{title} {location} {description[:500]}".lower()
    if "hybrid" in hay:
        return "Hybrid"
    if explicit_remote or "remote" in hay or "work from home" in hay:
        return "Remote"
    if location and location.strip():
        return "Onsite"
    return "Not specified"


def extract_job_metadata(title: str, location: str, description: str, explicit_remote: Optional[bool] = None) -> Dict[str, Optional[str]]:
    exp_m = _EXP_RE.search(f"{title} {description[:1200]}")
    edu_m = _EDU_RE.search(description[:1600])
    return {
        "work_mode": infer_work_mode(title, location, description, explicit_remote=explicit_remote),
        "experience_requirements": re.sub(r"\s+", " ", exp_m.group(1)).strip() if exp_m else None,
        "education_requirements": re.sub(r"\s+", " ", edu_m.group(1)).strip() if edu_m else None,
    }


async def _http_get_json(
    client: httpx.AsyncClient,
    url: str,
    *,
    params: Optional[Dict[str, Any]] = None,
    max_attempts: int = 2,
) -> Any:
    last_exc: Optional[Exception] = None
    for attempt in range(max_attempts):
        try:
            resp = await client.get(url, params=params)
            if resp.status_code in (429, 500, 502, 503, 504) and attempt + 1 < max_attempts:
                await asyncio.sleep(0.35 * (attempt + 1))
                continue
            resp.raise_for_status()
            return resp.json()
        except Exception as exc:
            last_exc = exc
            if attempt + 1 < max_attempts:
                await asyncio.sleep(0.25 * (attempt + 1))
    if last_exc:
        raise last_exc
    return None


class JobProvider(BaseProvider):
    """Abstract interface for legitimate external job APIs and public feeds."""

    @abstractmethod
    async def fetch_opportunities(
        self,
        keywords: Optional[str] = None,
        location: Optional[str] = None,
        employment_type: Optional[OpportunityType] = None,
        is_remote: Optional[bool] = None,
        limit: int = 25,
    ) -> List[Dict[str, Any]]:
        pass

    @abstractmethod
    async def verify_listing_freshness(self, external_id: str) -> bool:
        pass


class GreenhouseJobAdapter(JobProvider):
    """Official Greenhouse public Job Board API adapter."""

    def __init__(self, board_tokens: Optional[List[str]] = None):
        env_tokens = (settings.GREENHOUSE_BOARD_TOKENS or "").strip()
        if board_tokens is not None:
            self.board_tokens = [t.strip() for t in board_tokens if t.strip()]
        elif env_tokens:
            self.board_tokens = [t.strip() for t in env_tokens.split(",") if t.strip()]
        else:
            self.board_tokens = list(DEFAULT_GREENHOUSE_BOARDS)

    @property
    def provider_name(self) -> str:
        return "GREENHOUSE"

    async def health_check(self) -> bool:
        return len(self.board_tokens) > 0

    async def fetch_opportunities(
        self,
        keywords: Optional[str] = None,
        location: Optional[str] = None,
        employment_type: Optional[OpportunityType] = None,
        is_remote: Optional[bool] = None,
        limit: int = 25,
    ) -> List[Dict[str, Any]]:
        results: List[Dict[str, Any]] = []
        per_board_cap = max(5, limit // max(len(self.board_tokens), 1) + 3)

        async with httpx.AsyncClient(timeout=4.5) as client:
            async def _fetch_board(token: str):
                url = f"https://boards-api.greenhouse.io/v1/boards/{token}/jobs"
                try:
                    return token, await _http_get_json(client, url, params={"content": "true"}, max_attempts=1)
                except Exception as exc:
                    logger.warning("Greenhouse board '%s' unavailable: %s", token, exc)
                    return token, None

            board_responses = await asyncio.gather(*(_fetch_board(t) for t in self.board_tokens))

            for token, payload in board_responses:
                if not payload:
                    continue

                jobs = payload.get("jobs", []) if isinstance(payload, dict) else []
                added_for_board = 0
                company_display = token.replace("-", " ").title()

                for item in jobs:
                    title = str(item.get("title") or "").strip()
                    abs_url = str(item.get("absolute_url") or "").strip()
                    if not title or not abs_url:
                        continue

                    loc = str((item.get("location") or {}).get("name") or "").strip()
                    desc_text = strip_html_text(item.get("content"))
                    emp_type = classify_employment_type(title)

                    if employment_type and emp_type != employment_type.value:
                        continue
                    if keywords and keywords.lower() not in f"{title} {desc_text}".lower():
                        continue
                    if location and location.lower() not in loc.lower():
                        continue

                    meta = extract_job_metadata(title, loc, desc_text)
                    if is_remote is True and meta["work_mode"] != "Remote":
                        continue

                    results.append({
                        "external_id": f"gh-{token}-{item.get('id')}",
                        "source": "GREENHOUSE",
                        "source_name": f"Greenhouse ({company_display})",
                        "source_url": abs_url,
                        "apply_url": abs_url,
                        "company_name": company_display,
                        "title": title,
                        "description": desc_text,
                        "location": loc or "Location unspecified",
                        "is_remote": meta["work_mode"] == "Remote",
                        "work_mode": meta["work_mode"],
                        "employment_type": emp_type,
                        "experience_requirements": meta["experience_requirements"],
                        "education_requirements": meta["education_requirements"],
                        "salary_information": None,
                        "posted_at": item.get("updated_at") or item.get("first_published"),
                    })
                    added_for_board += 1
                    if len(results) >= limit or added_for_board >= per_board_cap:
                        break
                if len(results) >= limit:
                    break
        return results

    async def verify_listing_freshness(self, external_id: str) -> bool:
        return bool(external_id)


class LeverJobAdapter(JobProvider):
    """Official Lever public Postings API adapter."""

    def __init__(self, site_slugs: Optional[List[str]] = None):
        env_sites = (settings.LEVER_SITE_SLUGS or "").strip()
        if site_slugs is not None:
            self.site_slugs = [s.strip() for s in site_slugs if s.strip()]
        elif env_sites:
            self.site_slugs = [s.strip() for s in env_sites.split(",") if s.strip()]
        else:
            self.site_slugs = list(DEFAULT_LEVER_SITES)

    @property
    def provider_name(self) -> str:
        return "LEVER"

    async def health_check(self) -> bool:
        return len(self.site_slugs) > 0

    async def fetch_opportunities(
        self,
        keywords: Optional[str] = None,
        location: Optional[str] = None,
        employment_type: Optional[OpportunityType] = None,
        is_remote: Optional[bool] = None,
        limit: int = 25,
    ) -> List[Dict[str, Any]]:
        results: List[Dict[str, Any]] = []
        per_site_cap = max(5, limit // max(len(self.site_slugs), 1) + 3)

        async with httpx.AsyncClient(timeout=4.5) as client:
            async def _fetch_site(site: str):
                url = f"https://api.lever.co/v0/postings/{site}"
                try:
                    return site, await _http_get_json(client, url, params={"mode": "json"}, max_attempts=1)
                except Exception as exc:
                    logger.warning("Lever site '%s' unavailable: %s", site, exc)
                    return site, None

            site_responses = await asyncio.gather(*(_fetch_site(s) for s in self.site_slugs))

            for site, postings in site_responses:
                if not postings:
                    continue

                if not isinstance(postings, list):
                    continue

                company_display = site.replace("-", " ").title()
                added_for_site = 0
                for item in postings:
                    title = str(item.get("text") or "").strip()
                    hosted_url = str(item.get("hostedUrl") or item.get("applyUrl") or "").strip()
                    if not title or not hosted_url:
                        continue

                    cats = item.get("categories") or {}
                    loc = str(cats.get("location") or "").strip()
                    commitment = str(cats.get("commitment") or "")
                    desc_text = strip_html_text(item.get("descriptionPlain") or item.get("description"))
                    emp_type = classify_employment_type(title, commitment)

                    if employment_type and emp_type != employment_type.value:
                        continue
                    if keywords and keywords.lower() not in f"{title} {desc_text}".lower():
                        continue
                    if location and location.lower() not in loc.lower():
                        continue

                    workplace_type = str(item.get("workplaceType") or "").lower()
                    explicit_remote = workplace_type == "remote"
                    meta = extract_job_metadata(title, loc, desc_text, explicit_remote=explicit_remote)
                    if is_remote is True and meta["work_mode"] != "Remote":
                        continue

                    created_ms = item.get("createdAt")
                    posted_iso = (
                        datetime.fromtimestamp(created_ms / 1000.0, tz=timezone.utc).isoformat()
                        if isinstance(created_ms, (int, float))
                        else None
                    )

                    results.append({
                        "external_id": f"lever-{site}-{item.get('id')}",
                        "source": "LEVER",
                        "source_name": f"Lever ({company_display})",
                        "source_url": hosted_url,
                        "apply_url": hosted_url,
                        "company_name": company_display,
                        "title": title,
                        "description": desc_text,
                        "location": loc or "Location unspecified",
                        "is_remote": meta["work_mode"] == "Remote",
                        "work_mode": "Hybrid" if workplace_type == "hybrid" else meta["work_mode"],
                        "employment_type": emp_type,
                        "experience_requirements": meta["experience_requirements"],
                        "education_requirements": meta["education_requirements"],
                        "salary_information": None,
                        "posted_at": posted_iso,
                    })
                    added_for_site += 1
                    if len(results) >= limit or added_for_site >= per_site_cap:
                        break
                if len(results) >= limit:
                    break
        return results

    async def verify_listing_freshness(self, external_id: str) -> bool:
        return bool(external_id)


class AdzunaJobAdapter(JobProvider):
    def __init__(self, app_id: Optional[str] = None, app_key: Optional[str] = None, country: str = "in"):
        self.app_id = app_id or settings.ADZUNA_APP_ID
        self.app_key = app_key or settings.ADZUNA_APP_KEY
        self.country = country or settings.ADZUNA_COUNTRY

    @property
    def provider_name(self) -> str:
        return "ADZUNA"

    async def health_check(self) -> bool:
        return bool(self.app_id and self.app_key)

    async def fetch_opportunities(
        self,
        keywords: Optional[str] = None,
        location: Optional[str] = None,
        employment_type: Optional[OpportunityType] = None,
        is_remote: Optional[bool] = None,
        limit: int = 25,
    ) -> List[Dict[str, Any]]:
        if not (self.app_id and self.app_key):
            return []

        params: Dict[str, Any] = {
            "app_id": self.app_id,
            "app_key": self.app_key,
            "results_per_page": min(limit, 50),
        }
        if keywords:
            params["what"] = keywords
        if location:
            params["where"] = location

        url = f"https://api.adzuna.com/v1/api/jobs/{self.country}/search/1"
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                payload = await _http_get_json(client, url, params=params)
                results = []
                for item in payload.get("results", []):
                    title = str(item.get("title") or "").strip()
                    redirect_url = str(item.get("redirect_url") or "").strip()
                    if not title or not redirect_url:
                        continue
                    loc = str((item.get("location") or {}).get("display_name") or "").strip()
                    desc = strip_html_text(item.get("description"))
                    emp_type = classify_employment_type(title, item.get("contract_type") or item.get("contract_time"))
                    if employment_type and emp_type != employment_type.value:
                        continue

                    meta = extract_job_metadata(title, loc, desc)
                    sal_min = item.get("salary_min")
                    sal_max = item.get("salary_max")
                    sal_str = (
                        f"{int(sal_min):,} - {int(sal_max):,}"
                        if sal_min and sal_max
                        else (f"From {int(sal_min):,}" if sal_min else None)
                    )
                    results.append({
                        "external_id": f"adzuna-{item.get('id')}",
                        "source": "ADZUNA",
                        "source_name": f"Adzuna ({self.country.upper()})",
                        "source_url": redirect_url,
                        "apply_url": redirect_url,
                        "company_name": (item.get("company") or {}).get("display_name") or "Undisclosed Employer",
                        "title": title,
                        "description": desc,
                        "location": loc or self.country.upper(),
                        "is_remote": meta["work_mode"] == "Remote",
                        "work_mode": meta["work_mode"],
                        "employment_type": emp_type,
                        "experience_requirements": meta["experience_requirements"],
                        "education_requirements": meta["education_requirements"],
                        "salary_information": sal_str,
                        "posted_at": item.get("created"),
                    })
                return results
        except Exception as exc:
            logger.warning("Adzuna adapter failed: %s", exc)
            return []

    async def verify_listing_freshness(self, external_id: str) -> bool:
        return bool(external_id)


class RemotiveJobAdapter(JobProvider):
    @property
    def provider_name(self) -> str:
        return "REMOTIVE"

    async def health_check(self) -> bool:
        return True

    async def fetch_opportunities(
        self,
        keywords: Optional[str] = None,
        location: Optional[str] = None,
        employment_type: Optional[OpportunityType] = None,
        is_remote: Optional[bool] = None,
        limit: int = 25,
    ) -> List[Dict[str, Any]]:
        params: Dict[str, Any] = {"limit": min(limit, 50)}
        if keywords:
            params["search"] = keywords

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                payload = await _http_get_json(client, "https://remotive.com/api/remote-jobs", params=params)
                items = payload.get("jobs", [])[:limit] if isinstance(payload, dict) else []
                results: List[Dict[str, Any]] = []
                for item in items:
                    title = str(item.get("title") or "").strip()
                    job_url = str(item.get("url") or "").strip()
                    if not title or not job_url:
                        continue
                    loc = str(item.get("candidate_required_location") or "Worldwide Remote").strip()
                    if location and location.lower() not in loc.lower() and "worldwide" not in loc.lower():
                        continue
                    desc = strip_html_text(item.get("description"))
                    emp_type = classify_employment_type(title, item.get("job_type"), item.get("tags") or [])
                    if employment_type and emp_type != employment_type.value:
                        continue
                    meta = extract_job_metadata(title, loc, desc, explicit_remote=True)
                    results.append({
                        "external_id": f"remotive-{item.get('id')}",
                        "source": "REMOTIVE",
                        "source_name": "Remotive Public API",
                        "source_url": job_url,
                        "apply_url": job_url,
                        "company_name": item.get("company_name") or "Remote Employer",
                        "title": title,
                        "description": desc,
                        "location": loc,
                        "is_remote": True,
                        "work_mode": "Remote",
                        "employment_type": emp_type,
                        "experience_requirements": meta["experience_requirements"],
                        "education_requirements": meta["education_requirements"],
                        "salary_information": str(item.get("salary") or "").strip() or None,
                        "required_skills": item.get("tags") or [],
                        "posted_at": item.get("publication_date"),
                    })
                return results
        except Exception as exc:
            logger.warning("Remotive adapter failed: %s", exc)
            return []

    async def verify_listing_freshness(self, external_id: str) -> bool:
        return bool(external_id)
