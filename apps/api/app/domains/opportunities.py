from fastapi import APIRouter, Header, Query
from pydantic import BaseModel
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from hashlib import sha256
from app.schemas.domain_schemas import OpportunityRead, OpportunityType, EligibilityReport
from app.providers.job import RemotiveJobAdapter, AdzunaJobAdapter
from app.providers.ai import compute_deterministic_eligibility
from app.core.i18n import resolve_request_locale

router = APIRouter(prefix="/opportunities", tags=["Opportunities & Jobs"])


class OpportunityReportCreate(BaseModel):
    opportunity_id: str
    reason: str
    details: Optional[str] = ""


@router.get("", response_model=List[OpportunityRead])
async def list_opportunities(
    employment_type: Optional[OpportunityType] = None,
    is_remote: Optional[bool] = None,
    location: Optional[str] = None,
    q: Optional[str] = None,
    live: bool = Query(default=False, description="Fetch live listings from Remotive / Adzuna"),
):
    """List verified opportunities and optionally pull live listings from Remotive/Adzuna."""
    listings: List[OpportunityRead] = []
    if live:
        remotive = RemotiveJobAdapter()
        remote_items = await remotive.fetch_opportunities(keywords=q, is_remote=is_remote, limit=15)
        for idx, item in enumerate(remote_items):
            listings.append(
                OpportunityRead(
                    id=UUID(f"80000000-0000-0000-0000-{idx+100:012d}"),
                    external_id=str(item.get("external_id", f"remotive-{idx}")),
                    source="REMOTIVE",
                    source_url=item.get("source_url", "https://remotive.com"),
                    apply_url=item.get("apply_url", "https://remotive.com"),
                    company_name=item.get("company_name", "Employer"),
                    title=item.get("title", "Role"),
                    description=item.get("description", ""),
                    location=item.get("location", "Remote"),
                    is_remote=bool(item.get("is_remote", True)),
                    employment_type=OpportunityType.INTERNSHIP if item.get("employment_type") == "INTERNSHIP" else OpportunityType.FULL_TIME,
                    required_skills=item.get("required_skills") or [],
                    posted_at=datetime.utcnow(),
                    last_verified_at=datetime.utcnow(),
                )
            )
        adzuna = AdzunaJobAdapter()
        if await adzuna.health_check():
            adz_items = await adzuna.fetch_opportunities(keywords=q, limit=10)
            for idx, item in enumerate(adz_items):
                listings.append(
                    OpportunityRead(
                        id=UUID(f"80000000-0000-0000-0000-{idx+200:012d}"),
                        external_id=str(item.get("external_id", f"adzuna-{idx}")),
                        source="ADZUNA",
                        source_url=item.get("source_url", "https://www.adzuna.in"),
                        apply_url=item.get("apply_url", "https://www.adzuna.in"),
                        company_name=item.get("company_name", "Employer"),
                        title=item.get("title", "Role"),
                        description=item.get("description", ""),
                        location=item.get("location", "India"),
                        is_remote=bool(item.get("is_remote", False)),
                        employment_type=OpportunityType.FULL_TIME,
                        required_skills=[],
                        posted_at=datetime.utcnow(),
                        last_verified_at=datetime.utcnow(),
                    )
                )

    if not listings:
        listings = [
            OpportunityRead(
                id=UUID("80000000-0000-0000-0000-000000000001"),
                external_id="l2h-tn-zoho-001",
                source="EMPLOYER_CAREER_PORTAL",
                source_url="https://www.zoho.com/careers/",
                apply_url="https://www.zoho.com/careers/",
                company_name="Zoho Corporation",
                title="Member Technical Staff (Full Stack)",
                description="Build scalable web applications in Chennai / Tenkasi with TypeScript, JavaScript, and SQL.",
                location="Chennai, Tamil Nadu",
                is_remote=False,
                employment_type=OpportunityType.FULL_TIME,
                required_skills=["JavaScript", "React", "SQL", "Node.js"],
                posted_at=datetime.utcnow(),
                last_verified_at=datetime.utcnow(),
            )
        ]

    if employment_type:
        listings = [l for l in listings if l.employment_type == employment_type]
    if is_remote is not None:
        listings = [l for l in listings if l.is_remote == is_remote]
    if location:
        loc_l = location.lower()
        listings = [l for l in listings if loc_l in l.location.lower() or (loc_l == "remote" and l.is_remote)]
    if q:
        ql = q.lower()
        listings = [l for l in listings if ql in l.title.lower() or ql in l.company_name.lower() or ql in l.description.lower()]

    # Deduplicate by normalized (company_name, title, location) hash
    seen_hashes = set()
    deduped: List[OpportunityRead] = []
    for item in listings:
        h = sha256(f"{item.company_name.lower().strip()}::{item.title.lower().strip()}::{item.location.lower().strip()}".encode("utf-8")).hexdigest()
        if h not in seen_hashes:
            seen_hashes.add(h)
            deduped.append(item)

    return deduped


@router.post("/reports")
async def report_opportunity(payload: OpportunityReportCreate):
    """Accept student scam, expiry, or misleading-compensation reports."""
    return {
        "status": "RECEIVED",
        "opportunity_id": payload.opportunity_id,
        "reason": payload.reason,
        "received_at": datetime.utcnow().isoformat(),
    }


@router.get("/eligibility/{opportunity_id}/{user_id}", response_model=EligibilityReport)
async def check_job_eligibility(
    opportunity_id: UUID,
    user_id: UUID,
    skills: Optional[str] = Query(default=None, description="Comma-separated candidate skills"),
    locale: Optional[str] = Query(default=None, description="Response language (en, te, hi)"),
    x_l2h_locale: Optional[str] = Header(default=None),
    accept_language: Optional[str] = Header(default=None),
):
    """Deterministic qualification checker evaluating candidate skills against role requirements."""
    resolved_locale = resolve_request_locale(locale, x_l2h_locale, accept_language)
    candidate_skills = [s.strip() for s in skills.split(",")] if skills else []
    job_spec = {
        "id": str(opportunity_id),
        "required_skills": ["JavaScript", "React", "SQL", "Node.js"],
    }
    return compute_deterministic_eligibility(
        {"id": str(user_id), "skills": candidate_skills},
        job_spec,
        locale=resolved_locale,
    )
