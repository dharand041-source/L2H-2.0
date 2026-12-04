from fastapi import APIRouter, Query
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from app.schemas.domain_schemas import CareerRoleRead, CareerTrack

router = APIRouter(prefix="/careers", tags=["Careers"])

CAREER_CATALOG_DATA = [
    {
        "id": UUID("50000000-0000-0000-0000-000000000001"),
        "category_id": UUID("30000000-0000-0000-0000-000000000001"),
        "name": "Full Stack Developer",
        "slug": "full-stack-developer",
        "description": "Builds end-to-end web applications combining reactive frontends, resilient backend APIs, and relational databases.",
        "track": CareerTrack.TECHNICAL,
        "industry": "Information Technology / Software",
        "average_salary_usd": 105000.0,
        "market_demand": "VERY_HIGH",
        "tasks": ["Design RESTful APIs", "Build responsive React/Next.js interfaces", "Write SQL queries and schemas", "Deploy cloud containers"],
        "education_requirements": ["Bachelor in CS or proven portfolio"],
        "source": "ESCO",
    },
    {
        "id": UUID("50000000-0000-0000-0000-000000000002"),
        "category_id": UUID("30000000-0000-0000-0000-000000000002"),
        "name": "Associate Product Manager",
        "slug": "associate-product-manager",
        "description": "Owns product discovery, requirement specifications, user research, and cross-functional sprint prioritization.",
        "track": CareerTrack.HYBRID,
        "industry": "Technology / SaaS",
        "average_salary_usd": 92000.0,
        "market_demand": "HIGH",
        "tasks": ["Write product requirement documents", "Analyze funnel metrics", "Prioritize engineering roadmaps"],
        "education_requirements": ["Bachelor degree or product portfolio"],
        "source": "ONET",
    },
    {
        "id": UUID("50000000-0000-0000-0000-000000000003"),
        "category_id": UUID("30000000-0000-0000-0000-000000000004"),
        "name": "Digital Marketing Specialist",
        "slug": "digital-marketing-specialist",
        "description": "Develops and executes multi-channel organic and paid growth strategies across SEO, content, and conversion analytics.",
        "track": CareerTrack.NON_TECHNICAL,
        "industry": "Digital Agency / E-Commerce",
        "average_salary_usd": 68000.0,
        "market_demand": "HIGH",
        "tasks": ["Execute SEO keyword research", "Optimize landing page conversion rates", "Manage organic editorial calendars"],
        "education_requirements": ["Bachelor in Marketing or proven campaign results"],
        "source": "ESCO",
    },
    {
        "id": UUID("50000000-0000-0000-0000-000000000004"),
        "category_id": UUID("30000000-0000-0000-0000-000000000001"),
        "name": "Machine Learning Engineer",
        "slug": "machine-learning-engineer",
        "description": "Designs, trains, evaluates, and deploys production machine learning pipelines and inference services.",
        "track": CareerTrack.TECHNICAL,
        "industry": "AI / Data Platforms",
        "average_salary_usd": 124000.0,
        "market_demand": "VERY_HIGH",
        "tasks": ["Build feature pipelines", "Train & evaluate ML models", "Deploy model inference APIs"],
        "education_requirements": ["CS / Math / Engineering degree or ML portfolio"],
        "source": "ONET",
    },
    {
        "id": UUID("50000000-0000-0000-0000-000000000005"),
        "category_id": UUID("30000000-0000-0000-0000-000000000003"),
        "name": "Data Analyst",
        "slug": "data-analyst",
        "description": "Transforms structured datasets into actionable executive dashboards, SQL analyses, and business insights.",
        "track": CareerTrack.HYBRID,
        "industry": "Analytics / Finance / SaaS",
        "average_salary_usd": 78000.0,
        "market_demand": "VERY_HIGH",
        "tasks": ["Write analytical SQL queries", "Clean datasets in Python/Excel", "Build KPI dashboards"],
        "education_requirements": ["Quantitative degree or analytics portfolio"],
        "source": "ONET",
    },
]


@router.get("", response_model=List[CareerRoleRead])
async def list_career_roles(
    track: Optional[CareerTrack] = None,
    category_id: Optional[UUID] = None,
    q: Optional[str] = None,
    limit: int = Query(default=20, le=100),
):
    """List career roles filtered by track, category, or search query."""
    now = datetime.utcnow()
    items = CAREER_CATALOG_DATA
    if track:
        items = [r for r in items if r["track"] == track]
    if category_id:
        items = [r for r in items if r["category_id"] == category_id]
    if q:
        ql = q.lower().strip()
        items = [
            r
            for r in items
            if ql in r["name"].lower() or ql in r["description"].lower() or ql in r["industry"].lower()
        ]
    return [CareerRoleRead(**r, created_at=now, updated_at=now) for r in items[:limit]]
