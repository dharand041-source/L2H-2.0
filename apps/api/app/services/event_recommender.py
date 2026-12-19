"""
Deterministic Role-Based Event Recommendation Engine.

Scoring Model (100% total):
  - Exact role match:          40%
  - Technical skill match:     35%
  - Category / theme match:    15%
  - Difficulty suitability:    10%

Reuses existing L2H 2.0 career role slugs (`careers-data.ts` + `r2/career_roles.py`)
without creating a duplicate role catalogue. Produces honest, evidence-backed
recommendation explanations in English (`en`), Telugu (`te`), and Hindi (`hi`).
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Set, Tuple

from app.core.i18n import normalize_locale
from app.r2.career_roles import get_career_role
from app.services.event_connectors import NormalizedEvent

# Canonical role definitions aligned 1:1 with `apps/web/src/lib/data/careers-data.ts`
# and `apps/api/app/r2/career_roles.py` (all 17+ existing roles).
ROLE_EVENT_PROFILES: Dict[str, Dict[str, Any]] = {
    "data-analyst": {
        "title": "Data Analyst / Business Intelligence Analyst",
        "aliases": ["data-engineer"],
        "skills": ["sql", "python", "pandas", "excel", "power bi", "tableau", "data analytics", "bi", "statistics", "data visualization", "postgresql"],
        "categories": ["data", "analytics", "business intelligence", "data-events", "sql", "visualization"],
        "role_keywords": ["data analyst", "business intelligence", "analytics", "data science", "sql", "dashboard"],
    },
    "machine-learning-engineer": {
        "title": "AI / Machine Learning Engineer",
        "aliases": ["ai-ml-engineer", "data-scientist", "ai-agentic-ai-engineer"],
        "skills": ["python", "machine learning", "deep learning", "pytorch", "tensorflow", "scikit-learn", "nlp", "computer vision", "mlops", "ai", "llm", "cuda", "gpu"],
        "categories": ["ai", "machine learning", "ai-events", "ml", "deep learning", "data science"],
        "role_keywords": ["machine learning", "ml", "artificial intelligence", "ai", "deep learning", "neural", "data science", "model"],
    },
    "genai-automation-specialist": {
        "title": "GenAI & Automation Specialist",
        "aliases": ["ai-agentic-ai-engineer"],
        "skills": ["llm", "genai", "generative ai", "rag", "langchain", "langgraph", "openai", "gemini", "prompt engineering", "python", "automation", "agents", "agentic ai", "n8n", "zapier"],
        "categories": ["genai", "genai-events", "ai-events", "ai", "automation", "agents", "llm"],
        "role_keywords": ["genai", "generative ai", "llm", "agentic", "ai agent", "rag", "prompt", "automation", "copilot", "gemini"],
    },
    "full-stack-developer": {
        "title": "Full-Stack Web Developer",
        "aliases": ["software-engineer"],
        "skills": ["react", "javascript", "typescript", "node.js", "nodejs", "next.js", "nextjs", "python", "fastapi", "rest api", "sql", "postgresql", "mongodb", "git", "github", "docker", "html", "css", "web"],
        "categories": ["web", "full-stack", "fullstack", "software", "web-dev", "cloud", "open source"],
        "role_keywords": ["full stack", "full-stack", "fullstack", "web application", "web app", "mvp", "saas", "software engineering"],
    },
    "frontend-developer": {
        "title": "Frontend / React Developer",
        "aliases": [],
        "skills": ["react", "next.js", "nextjs", "javascript", "typescript", "html", "css", "tailwind", "ui", "accessibility", "frontend", "redux", "vite"],
        "categories": ["frontend", "web", "ui", "javascript", "react"],
        "role_keywords": ["frontend", "front-end", "react", "ui engineering", "web interface", "javascript", "next.js"],
    },
    "backend-developer": {
        "title": "Backend / API Engineer",
        "aliases": ["python-developer"],
        "skills": ["python", "node.js", "nodejs", "fastapi", "django", "express", "java", "spring", "go", "golang", "rest api", "graphql", "sql", "postgresql", "redis", "docker", "microservices"],
        "categories": ["backend", "api", "systems", "databases", "cloud", "distributed"],
        "role_keywords": ["backend", "back-end", "api", "microservice", "server", "database", "distributed systems", "python"],
    },
    "devops-platform-engineer": {
        "title": "Cloud & DevOps Associate",
        "aliases": ["cloud-engineer"],
        "skills": ["docker", "kubernetes", "k8s", "aws", "azure", "gcp", "terraform", "ci/cd", "github actions", "linux", "bash", "prometheus", "devops", "cloud"],
        "categories": ["cloud", "devops", "infrastructure", "sre", "containers", "linux"],
        "role_keywords": ["devops", "cloud", "kubernetes", "docker", "sre", "platform engineering", "ci/cd", "infrastructure"],
    },
    "ui-ux-designer": {
        "title": "UI/UX & Product Designer",
        "aliases": [],
        "skills": ["figma", "ui/ux", "ux", "ui", "wireframing", "prototyping", "design thinking", "user research", "design systems", "usability"],
        "categories": ["design", "ui/ux", "ux", "product design", "designathon"],
        "role_keywords": ["ui/ux", "ux", "product design", "designathon", "figma", "prototype", "user experience", "ideathon"],
    },
    "graphic-brand-designer": {
        "title": "Graphic & Brand Designer",
        "aliases": [],
        "skills": ["figma", "illustrator", "photoshop", "canva", "branding", "typography", "visual design", "graphic design", "motion graphics"],
        "categories": ["design", "branding", "creative", "visual", "media"],
        "role_keywords": ["graphic design", "brand", "creative", "visual design", "poster", "branding", "illustration"],
    },
    "content-creator-video-editor": {
        "title": "Content Creator & Video Editor",
        "aliases": [],
        "skills": ["video editing", "premiere pro", "after effects", "storytelling", "content creation", "youtube", "reels", "copywriting", "media"],
        "categories": ["media", "content", "creator", "video", "storytelling", "creative"],
        "role_keywords": ["content creator", "video", "creator", "media", "storytelling", "podcast", "film"],
    },
    "technical-product-manager": {
        "title": "Associate Product Manager (APM)",
        "aliases": [],
        "skills": ["product management", "prd", "roadmapping", "user research", "agile", "scrum", "analytics", "a/b testing", "strategy", "pitch"],
        "categories": ["product", "startup", "ideathon", "case-competitions", "management", "entrepreneurship"],
        "role_keywords": ["product management", "product manager", "apm", "product", "ideathon", "startup", "mvp", "case study"],
    },
    "digital-marketing-specialist": {
        "title": "Digital Marketing Specialist",
        "aliases": [],
        "skills": ["seo", "sem", "social media", "google analytics", "content marketing", "performance marketing", "copywriting", "meta ads", "growth"],
        "categories": ["marketing", "growth", "digital marketing", "case-competitions", "business"],
        "role_keywords": ["digital marketing", "seo", "marketing", "brand campaign", "social media", "growth"],
    },
    "business-product-analyst": {
        "title": "Business / Product Analyst",
        "aliases": [],
        "skills": ["sql", "excel", "product analytics", "kpi", "tableau", "power bi", "business analysis", "case study", "strategy", "metrics"],
        "categories": ["business", "analytics", "product", "case-competitions", "strategy", "fintech"],
        "role_keywords": ["business analyst", "product analyst", "case competition", "case study", "business strategy", "analytics"],
    },
    "growth-operations-associate": {
        "title": "Growth & Operations Associate",
        "aliases": [],
        "skills": ["operations", "growth", "crm", "excel", "automation", "project management", "supply chain", "process optimization", "strategy"],
        "categories": ["operations", "growth", "startup", "business", "case-competitions", "entrepreneurship"],
        "role_keywords": ["operations", "growth", "startup", "case competition", "founder", "business", "scaling"],
    },
    "cybersecurity-architect": {
        "title": "Cybersecurity / SOC Analyst",
        "aliases": [],
        "skills": ["cybersecurity", "ctf", "capture the flag", "network security", "penetration testing", "pentest", "vulnerability", "soc", "siem", "linux", "owasp", "cryptography", "threat detection", "appsec"],
        "categories": ["cybersecurity", "security", "ctf", "infosec", "privacy"],
        "role_keywords": ["cybersecurity", "ctf", "capture the flag", "security", "infosec", "penetration", "vulnerability", "soc", "threat"],
    },
    "qa-automation-tester": {
        "title": "QA & Automation Testing Engineer",
        "aliases": [],
        "skills": ["selenium", "playwright", "cypress", "pytest", "jest", "api testing", "qa", "automation testing", "load testing", "ci/cd", "bug bounty"],
        "categories": ["testing", "qa", "automation", "software", "devtools"],
        "role_keywords": ["qa", "testing", "test automation", "playwright", "selenium", "quality", "bug bash"],
    },
    "iot-embedded-engineer": {
        "title": "IoT / Embedded Systems Engineer",
        "aliases": [],
        "skills": ["iot", "embedded", "c", "c++", "arduino", "raspberry pi", "esp32", "mqtt", "rtos", "hardware", "robotics", "sensors", "fpga"],
        "categories": ["iot", "hardware", "embedded", "robotics", "electronics"],
        "role_keywords": ["iot", "embedded", "hardware", "robotics", "sensors", "firmware", "edge computing", "drone"],
    },
}

# Build reverse alias lookup
_ALIAS_TO_CANONICAL: Dict[str, str] = {}
for _slug, _cfg in ROLE_EVENT_PROFILES.items():
    _ALIAS_TO_CANONICAL[_slug] = _slug
    for _alias in _cfg.get("aliases", []):
        _ALIAS_TO_CANONICAL[_alias] = _slug


def resolve_canonical_role_slug(role_slug: Optional[str]) -> Optional[str]:
    if not role_slug or not isinstance(role_slug, str):
        return None
    cleaned = role_slug.strip().lower()
    return _ALIAS_TO_CANONICAL.get(cleaned)


def _extract_matching_tokens(haystack: str, candidates: List[str]) -> List[str]:
    low = f" {haystack.lower()} "
    matched: List[str] = []
    for token in candidates:
        t = token.lower().strip()
        if not t:
            continue
        if len(t) <= 3:
            # Word-boundary match for short tokens like ai, ml, ui, ux, qa, c, go, bi, ctf
            if re.search(rf"(?<![a-z0-9]){re.escape(t)}(?![a-z0-9])", low):
                matched.append(token)
        else:
            if t in low:
                matched.append(token)
    return list(dict.fromkeys(matched))


def infer_event_roles_and_skills(event: NormalizedEvent) -> Tuple[List[str], List[str]]:
    """
    Analyze explicit tags + title + description to infer matching role slugs
    and detectable technical skills without inventing requirements.
    """
    haystack = " ".join(
        filter(
            None,
            [
                event.title,
                event.description or "",
                " ".join(event.categories),
                " ".join(event.required_skills),
            ],
        )
    )
    inferred_roles: List[str] = []
    inferred_skills: List[str] = list(event.required_skills)

    for slug, cfg in ROLE_EVENT_PROFILES.items():
        skill_hits = _extract_matching_tokens(haystack, cfg["skills"])
        cat_hits = _extract_matching_tokens(" ".join(event.categories + [event.title]), cfg["categories"])
        role_hits = _extract_matching_tokens(haystack, cfg["role_keywords"])
        if skill_hits or role_hits or (len(cat_hits) >= 1 and len(skill_hits) >= 1):
            inferred_roles.append(slug)
            for s in skill_hits:
                if s.lower() not in {x.lower() for x in inferred_skills}:
                    inferred_skills.append(s)

    return inferred_roles, inferred_skills


@dataclass
class EventMatchResult:
    score: int  # 0-100
    is_recommended: bool
    match_confidence: str  # "DIRECT" | "STRONG" | "POSSIBLE" | "LOW"
    matched_skills: List[str]
    matched_categories: List[str]
    matched_roles: List[str]
    explanation: str
    breakdown: Dict[str, int]


def _difficulty_suitability_score(
    event_level: Optional[str],
    learner_level: Optional[str],
) -> int:
    # 10 points max
    if not event_level:
        return 6  # Neutral evidence when upstream event does not specify difficulty
    lvl = (learner_level or "BEGINNER").upper()
    if "BEGINNER" in lvl or "STUDENT" in lvl or "ENTRY" in lvl or "L0" in lvl or "L1" in lvl:
        return 10 if event_level == "BEGINNER" else (7 if event_level == "INTERMEDIATE" else 3)
    if "PROF" in lvl or "ADV" in lvl or "L4" in lvl or "L5" in lvl:
        return 10 if event_level == "ADVANCED" else (8 if event_level == "INTERMEDIATE" else 6)
    return 10 if event_level == "INTERMEDIATE" else 7


def _build_explanation(
    locale: str,
    role_title: str,
    matched_skills: List[str],
    matched_categories: List[str],
    matched_role_keywords: List[str],
    confidence: str,
) -> str:
    loc = normalize_locale(locale)
    skills_txt = ", ".join(matched_skills[:3])
    cats_txt = ", ".join(matched_categories[:2])

    if loc == "te":
        if matched_skills:
            return f"మీ {role_title} లక్ష్యానికి సరిపోయే {skills_txt} నైపుణ్యాలను ఈ ఈవెంట్ కవర్ చేస్తున్నందున సిఫార్సు చేయబడింది."
        if matched_role_keywords or matched_categories:
            topic = cats_txt or matched_role_keywords[0]
            return f"ఈ ఈవెంట్ {topic} పై దృష్టి పెడుతుంది, ఇది మీ {role_title} కెరీర్ లక్ష్యానికి అనుగుణంగా ఉంది."
        if confidence == "POSSIBLE":
            return f"{role_title} కోసం సాంకేతిక ఆవిష్కరణ లేదా నైపుణ్య విస్తరణకు ఇది సాధ్యమైన అవకాశం."
        return f"{role_title} కెరీర్ మార్గానికి ప్రత్యక్ష ఆధారం కనుగొనబడలేదు."

    if loc == "hi":
        if matched_skills:
            return f"यह इवेंट {skills_txt} को कवर करता है, जो आपकी चुनी गई {role_title} भूमिका से मेल खाते हैं।"
        if matched_role_keywords or matched_categories:
            topic = cats_txt or matched_role_keywords[0]
            return f"यह इवेंट {topic} पर केंद्रित है, जो आपके {role_title} करियर लक्ष्य के अनुरूप है।"
        if confidence == "POSSIBLE":
            return f"{role_title} भूमिका के लिए कौशल विस्तार हेतु यह एक संभावित अवसर है।"
        return f"{role_title} भूमिका के लिए कोई प्रत्यक्ष मिलान साक्ष्य नहीं मिला।"

    if matched_skills:
        return f"Recommended because this event involves {skills_txt}, which match your {role_title} role."
    if matched_role_keywords or matched_categories:
        topic = cats_txt or matched_role_keywords[0]
        return f"Recommended because the event focuses on {topic}, aligned with your {role_title} goal."
    if confidence == "POSSIBLE":
        return f"Possible match for broadening general technical experience toward {role_title}."
    return f"No direct skill or domain evidence linking this event to {role_title}."


def score_event_for_role(
    event: NormalizedEvent,
    role_slug: Optional[str],
    learner_skills: Optional[List[str]] = None,
    learner_level: Optional[str] = None,
    locale: str = "en",
) -> EventMatchResult:
    canonical_slug = resolve_canonical_role_slug(role_slug) or "full-stack-developer"
    cfg = ROLE_EVENT_PROFILES[canonical_slug]
    r2_role = get_career_role(role_slug or canonical_slug) or {}
    role_title = cfg["title"]

    # Merge explicit R2 skills (if present) with role profile skills
    profile_skills = list(cfg["skills"])
    for sk in (r2_role.get("required_skills") or []) + (r2_role.get("preferred_skills") or []):
        pretty = sk.replace("-", " ")
        if pretty not in profile_skills:
            profile_skills.append(pretty)
    for sk in learner_skills or []:
        s_clean = str(sk).strip().lower()
        if s_clean and s_clean not in profile_skills:
            profile_skills.append(s_clean)

    haystack = " ".join(
        filter(
            None,
            [
                event.title,
                event.description or "",
                " ".join(event.categories),
                " ".join(event.required_skills),
            ],
        )
    )

    matched_role_kw = _extract_matching_tokens(haystack, cfg["role_keywords"])
    matched_skills = _extract_matching_tokens(haystack, profile_skills)
    matched_categories = _extract_matching_tokens(
        " ".join(event.categories + [event.title]),
        cfg["categories"],
    )

    # 1. Exact role match (40%)
    if canonical_slug in event.related_roles and matched_role_kw:
        role_score = 40
    elif matched_role_kw:
        role_score = 34 if len(matched_role_kw) >= 2 else 28
    elif canonical_slug in event.related_roles and matched_skills:
        role_score = 26
    else:
        role_score = 0

    # 2. Technical skill match (35%)
    if len(matched_skills) >= 3:
        skill_score = 35
    elif len(matched_skills) == 2:
        skill_score = 28
    elif len(matched_skills) == 1:
        skill_score = 18
    else:
        skill_score = 0

    # 3. Category match (15%)
    if len(matched_categories) >= 2:
        cat_score = 15
    elif len(matched_categories) == 1:
        cat_score = 10
    else:
        cat_score = 0

    # 4. Difficulty suitability (10%) — only awarded meaningfully when there is role/skill/category evidence
    has_evidence = (role_score + skill_score + cat_score) > 0
    diff_score = _difficulty_suitability_score(event.difficulty_level, learner_level) if has_evidence else 0

    total = min(100, role_score + skill_score + cat_score + diff_score)

    if total >= 65:
        confidence = "DIRECT"
    elif total >= 40:
        confidence = "STRONG"
    elif total >= 18:
        confidence = "POSSIBLE"
    else:
        confidence = "LOW"

    explanation = _build_explanation(
        locale=locale,
        role_title=role_title,
        matched_skills=matched_skills,
        matched_categories=matched_categories,
        matched_role_keywords=matched_role_kw,
        confidence=confidence,
    )

    return EventMatchResult(
        score=total,
        is_recommended=total >= 25,
        match_confidence=confidence,
        matched_skills=matched_skills,
        matched_categories=matched_categories,
        matched_roles=[canonical_slug] if has_evidence else list(event.related_roles),
        explanation=explanation,
        breakdown={
            "role_40": role_score,
            "skills_35": skill_score,
            "category_15": cat_score,
            "difficulty_10": diff_score,
        },
    )
