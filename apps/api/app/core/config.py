from pathlib import Path
from typing import List, Optional

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

_API_DIR = Path(__file__).resolve().parents[2]
_REPO_ROOT = _API_DIR.parent.parent if len(_API_DIR.parents) >= 2 else _API_DIR


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        case_sensitive=True,
        env_file=(
            str(_API_DIR / ".env"),
            str(_REPO_ROOT / ".env"),
            str(_REPO_ROOT / ".env.local"),
            str(_REPO_ROOT / "apps" / "web" / ".env.local"),
        ),
        extra="ignore",
        populate_by_name=True,
    )

    PROJECT_NAME: str = "Learn-2-Hire API"
    VERSION: str = "2.0.0"
    API_V1_PREFIX: str = "/api/v1"
    ENVIRONMENT: str = Field(
        default="development",
        validation_alias=AliasChoices("ENVIRONMENT", "NODE_ENV"),
    )

    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://learn2hire.vercel.app",
    ]

    # Database
    DATABASE_URL: Optional[str] = None
    DIRECT_URL: Optional[str] = None

    # Supabase
    SUPABASE_URL: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"),
    )
    SUPABASE_PUBLISHABLE_KEY: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    )
    SUPABASE_ANON_KEY: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("SUPABASE_ANON_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    )
    SUPABASE_SERVICE_ROLE_KEY: Optional[str] = None
    SUPABASE_JWT_SECRET: Optional[str] = None

    # Security & Rate Limiting (R4)
    L2H_REQUIRE_AUTH: bool = False
    L2H_RESUME_SIGNING_SECRET: Optional[str] = None
    RATE_LIMIT_MAX_REQUESTS_PER_MINUTE: int = 120

    # Job Sync & Authorized Board Feeds (R3)
    JOB_SYNC_SECRET: Optional[str] = None
    GREENHOUSE_BOARD_TOKENS: Optional[str] = None
    LEVER_SITE_SLUGS: Optional[str] = None

    # Redis
    REDIS_URL: Optional[str] = "redis://localhost:6379/0"

    # Providers
    AI_PROVIDER_DEFAULT: str = "gemini"
    GEMINI_API_KEY: Optional[str] = None
    OPENAI_API_KEY: Optional[str] = None
    GROQ_API_KEY: Optional[str] = None

    # External Job Providers
    ADZUNA_APP_ID: Optional[str] = None
    ADZUNA_APP_KEY: Optional[str] = None
    ADZUNA_COUNTRY: str = "in"

    # External Event Providers (Verified Free Public Feeds + Optional Authenticated Providers)
    TECHSNAP_HACKATHONS_URL: str = "https://techsnap.in/hackathons/feed.json"
    TECHSNAP_EVENTS_URL: str = "https://techsnap.in/events/feed.json"
    BRABBLE_API_KEY: Optional[str] = None
    BRABBLE_API_URL: str = "https://brabble.ai/api/listings"
    OPEN_HACKATHONS_FEED_URL: Optional[str] = "https://webdevharsha.github.io/open-hackathons-api/data.json"
    HACKALENDAR_API_URL: str = "https://hackalendar.com/api/events"
    CODEFORCES_API_URL: str = "https://codeforces.com/api/contest.list?gym=false"
    CODECHEF_API_URL: str = "https://www.codechef.com/api/list/contests/all"
    HACKCLUB_API_URL: str = "https://hackathons.hackclub.com/api/events/upcoming"
    DEVPOST_API_URL: str = "https://devpost.com/api/hackathons"


settings = Settings()
