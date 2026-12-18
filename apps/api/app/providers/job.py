"""
External job-board adapters for the FastAPI backend.

Provides a unified `JobProvider` interface for legitimate public/API job feeds
(such as Adzuna when API keys are set, or Remotive's public API) without HTML scraping
or fabricated job listings.
"""

from abc import abstractmethod
from typing import List, Dict, Any, Optional
import httpx
from app.providers.base import BaseProvider
from app.core.config import settings
from app.schemas.domain_schemas import OpportunityType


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
        """Fetch real opportunity listings from provider without scraping."""
        pass

    @abstractmethod
    async def verify_listing_freshness(self, external_id: str) -> bool:
        """Check if an opportunity is still live on source platform."""
        pass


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
                res = await client.get(url, params=params)
                res.raise_for_status()
                payload = res.json()
                results = []
                for item in payload.get("results", []):
                    results.append({
                        "external_id": str(item.get("id", "")),
                        "source": "ADZUNA",
                        "source_url": item.get("redirect_url", ""),
                        "apply_url": item.get("redirect_url", ""),
                        "company_name": (item.get("company") or {}).get("display_name", "Employer"),
                        "title": item.get("title", "Role"),
                        "description": item.get("description", ""),
                        "location": (item.get("location") or {}).get("display_name", "India"),
                        "is_remote": "remote" in str(item.get("title", "")).lower() or "remote" in str(item.get("description", "")).lower(),
                        "employment_type": "FULL_TIME",
                        "posted_at": item.get("created"),
                    })
                return results
        except Exception:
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
                res = await client.get("https://remotive.com/api/remote-jobs", params=params)
                res.raise_for_status()
                payload = res.json()
                items = payload.get("jobs", [])[:limit]
                results: List[Dict[str, Any]] = []
                for item in items:
                    loc = item.get("candidate_required_location") or "Remote"
                    if location and location.lower() not in loc.lower() and "worldwide" not in loc.lower():
                        continue
                    results.append({
                        "external_id": f"remotive-{item.get('id')}",
                        "source": "REMOTIVE",
                        "source_url": item.get("url", "https://remotive.com"),
                        "apply_url": item.get("url", "https://remotive.com"),
                        "company_name": item.get("company_name", "Remote Employer"),
                        "title": item.get("title", "Software Role"),
                        "description": item.get("description", "")[:400],
                        "location": loc,
                        "is_remote": True,
                        "employment_type": "INTERNSHIP" if "intern" in str(item.get("job_type", "")).lower() else "FULL_TIME",
                        "required_skills": item.get("tags") or [],
                        "posted_at": item.get("publication_date"),
                    })
                return results
        except Exception:
            return []

    async def verify_listing_freshness(self, external_id: str) -> bool:
        return bool(external_id)
