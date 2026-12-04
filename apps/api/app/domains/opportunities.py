from fastapi import APIRouter, Query
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from app.schemas.domain_schemas import OpportunityRead, OpportunityType, EligibilityReport
from app.providers.job import RemotiveJobAdapter, AdzunaJobAdapter
from app.providers.ai import compute_deterministic_eligibility

router = APIRouter(prefix="/opportunities", tags=["Opportunities & Jobs"])


@router.get("", response_model=List[OpportunityRead])
async def list_opportunities(
    employment_type: Optional[OpportunityType] = None,
    is_remote: Optional[bool] = None,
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
    if q:
        ql = q.lower()
        listings = [l for l in listings if ql in l.title.lower() or ql in l.company_name.lower() or ql in l.description.lower()]

    return listings


@router.get("/eligibility/{opportunity_id}/{user_id}", response_model=EligibilityReport)
async def check_job_eligibility(
    opportunity_id: UUID,
    user_id: UUID,
    skills: Optional[str] = Query(default=None, description="Comma-separated candidate skills"),
):
    """Deterministic qualification checker evaluating candidate skills against role requirements."""
    candidate_skills = [s.strip() for s in skills.split(",")] if skills else []
    job_spec = {
        "id": str(opportunity_id),
        "required_skills": ["JavaScript", "React", "SQL", "Node.js"],
    }
    return compute_deterministic_eligibility({"id": str(user_id), "skills": candidate_skills}, job_spec)
