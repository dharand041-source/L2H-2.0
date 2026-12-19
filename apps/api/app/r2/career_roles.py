"""
R2 Career Role Intelligence (Module E).

Backend configuration for the 10 canonical Phase-2 R2 career roles with
required, preferred, and related canonical skills, importance weights,
job categories, suggested learning resources, search, and role comparison.
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from app.r2.skill_catalog import SKILL_BY_ID


R2_CAREER_ROLES: List[Dict[str, Any]] = [
    {
        "role_slug": "ai-ml-engineer",
        "role_title": "AI / ML Engineer",
        "description": "Designs, trains, evaluates, and deploys machine learning, NLP, and LLM-powered production systems.",
        "required_skills": ["python", "machine-learning", "scikit-learn", "sql", "docker"],
        "preferred_skills": ["pytorch", "nlp", "fastapi", "aws", "model-deployment"],
        "related_skills": ["pandas", "numpy", "statistics", "prompt-engineering", "embeddings", "git"],
        "skill_importance": {
            "python": 1.0,
            "machine-learning": 1.0,
            "scikit-learn": 0.9,
            "sql": 0.85,
            "docker": 0.8,
        },
        "job_categories": ["AI & Machine Learning", "Applied AI", "MLOps"],
        "suggested_resources": [
            {"title": "Scikit-Learn Official User Guide", "url": "https://scikit-learn.org/stable/user_guide.html", "provider": "Scikit-Learn Docs", "skill_id": "scikit-learn"},
            {"title": "Docker Get Started Guide", "url": "https://docs.docker.com/get-started/", "provider": "Docker Docs", "skill_id": "docker"},
            {"title": "AWS Cloud Practitioner Essentials", "url": "https://explore.skillbuilder.aws/learn", "provider": "AWS Skill Builder", "skill_id": "aws"},
        ],
    },
    {
        "role_slug": "data-analyst",
        "role_title": "Data Analyst",
        "description": "Transforms structured business and product datasets into SQL queries, KPI dashboards, and statistical insights.",
        "required_skills": ["sql", "python", "pandas", "data-cleaning", "data-visualization", "statistics"],
        "preferred_skills": ["excel", "postgresql", "git"],
        "related_skills": ["numpy", "machine-learning", "communication"],
        "skill_importance": {
            "sql": 1.0,
            "python": 0.9,
            "pandas": 0.9,
            "data-cleaning": 0.85,
            "data-visualization": 0.85,
            "statistics": 0.85,
        },
        "job_categories": ["Data Analytics", "Business Intelligence", "Product Analytics"],
        "suggested_resources": [
            {"title": "SQLBolt Interactive SQL Lessons", "url": "https://sqlbolt.com/", "provider": "SQLBolt", "skill_id": "sql"},
            {"title": "freeCodeCamp Data Analysis with Python", "url": "https://www.freecodecamp.org/learn/data-analysis-with-python/", "provider": "freeCodeCamp", "skill_id": "pandas"},
        ],
    },
    {
        "role_slug": "python-developer",
        "role_title": "Python Developer",
        "description": "Builds backend services, automation pipelines, APIs, and data-processing scripts in Python.",
        "required_skills": ["python", "rest-api", "sql", "git", "pytest"],
        "preferred_skills": ["fastapi", "postgresql", "docker", "linux"],
        "related_skills": ["django", "flask", "redis", "ci-cd", "aws"],
        "skill_importance": {
            "python": 1.0,
            "rest-api": 0.9,
            "sql": 0.85,
            "git": 0.85,
            "pytest": 0.8,
        },
        "job_categories": ["Python Engineering", "Backend Services", "Automation"],
        "suggested_resources": [
            {"title": "FastAPI Official Tutorial", "url": "https://fastapi.tiangolo.com/tutorial/", "provider": "FastAPI Docs", "skill_id": "fastapi"},
            {"title": "Pytest Getting Started", "url": "https://docs.pytest.org/en/stable/getting-started.html", "provider": "Pytest Docs", "skill_id": "pytest"},
        ],
    },
    {
        "role_slug": "data-scientist",
        "role_title": "Data Scientist",
        "description": "Applies statistical modeling, experimentation, feature engineering, and ML algorithms to solve analytical problems.",
        "required_skills": ["python", "sql", "pandas", "statistics", "machine-learning", "scikit-learn"],
        "preferred_skills": ["data-cleaning", "nlp", "data-visualization", "numpy"],
        "related_skills": ["pytorch", "tensorflow", "deep-learning", "aws"],
        "skill_importance": {
            "python": 1.0,
            "sql": 0.9,
            "pandas": 0.9,
            "statistics": 0.95,
            "machine-learning": 0.95,
            "scikit-learn": 0.9,
        },
        "job_categories": ["Data Science", "Predictive Modeling", "Experimentation"],
        "suggested_resources": [
            {"title": "Kaggle Learn Intro to Machine Learning", "url": "https://www.kaggle.com/learn/intro-to-machine-learning", "provider": "Kaggle", "skill_id": "machine-learning"},
            {"title": "MIT OCW Introduction to Probability and Statistics", "url": "https://ocw.mit.edu/", "provider": "MIT OpenCourseWare", "skill_id": "statistics"},
        ],
    },
    {
        "role_slug": "full-stack-developer",
        "role_title": "Full-Stack Developer",
        "description": "Delivers end-to-end web products combining TypeScript/React UIs, backend APIs, relational databases, and deployment.",
        "required_skills": ["javascript", "typescript", "react", "node.js", "sql", "rest-api", "git"],
        "preferred_skills": ["next.js", "postgresql", "docker", "tailwind-css", "authentication"],
        "related_skills": ["python", "fastapi", "ci-cd", "test-automation", "html", "css"],
        "skill_importance": {
            "javascript": 1.0,
            "typescript": 0.95,
            "react": 0.95,
            "node.js": 0.9,
            "sql": 0.85,
            "rest-api": 0.9,
            "git": 0.85,
        },
        "job_categories": ["Full-Stack Engineering", "Web Engineering", "Product Engineering"],
        "suggested_resources": [
            {"title": "MDN Web Docs JavaScript Guide", "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide", "provider": "MDN Web Docs", "skill_id": "javascript"},
            {"title": "React Official Learn Guide", "url": "https://react.dev/learn", "provider": "React Docs", "skill_id": "react"},
        ],
    },
    {
        "role_slug": "cloud-engineer",
        "role_title": "Cloud Engineer",
        "description": "Provisions, secures, automates, and monitors cloud infrastructure, containers, and CI/CD pipelines.",
        "required_skills": ["aws", "linux", "docker", "ci-cd", "git"],
        "preferred_skills": ["kubernetes", "terraform", "python", "authentication"],
        "related_skills": ["gcp", "azure", "sql", "rest-api", "system-design"],
        "skill_importance": {
            "aws": 1.0,
            "linux": 0.95,
            "docker": 0.95,
            "ci-cd": 0.9,
            "git": 0.85,
        },
        "job_categories": ["Cloud Engineering", "DevOps", "Site Reliability"],
        "suggested_resources": [
            {"title": "AWS Skill Builder Cloud Foundations", "url": "https://explore.skillbuilder.aws/learn", "provider": "AWS Skill Builder", "skill_id": "aws"},
            {"title": "Kubernetes Basics Tutorial", "url": "https://kubernetes.io/docs/tutorials/kubernetes-basics/", "provider": "Kubernetes Docs", "skill_id": "kubernetes"},
        ],
    },
    {
        "role_slug": "backend-developer",
        "role_title": "Backend Developer",
        "description": "Architects resilient REST/GraphQL APIs, authentication, caching, and PostgreSQL/SQL data models.",
        "required_skills": ["python", "fastapi", "rest-api", "sql", "postgresql", "git"],
        "preferred_skills": ["docker", "authentication", "pytest", "redis"],
        "related_skills": ["node.js", "django", "linux", "ci-cd", "system-design"],
        "skill_importance": {
            "python": 0.95,
            "fastapi": 0.9,
            "rest-api": 1.0,
            "sql": 0.95,
            "postgresql": 0.9,
            "git": 0.85,
        },
        "job_categories": ["Backend Engineering", "API Engineering", "Distributed Systems"],
        "suggested_resources": [
            {"title": "PostgreSQL Official Tutorial", "url": "https://www.postgresql.org/docs/current/tutorial.html", "provider": "PostgreSQL Docs", "skill_id": "postgresql"},
            {"title": "FastAPI Official Tutorial", "url": "https://fastapi.tiangolo.com/tutorial/", "provider": "FastAPI Docs", "skill_id": "fastapi"},
        ],
    },
    {
        "role_slug": "frontend-developer",
        "role_title": "Frontend Developer",
        "description": "Builds accessible, responsive, high-performance web applications with React, TypeScript, and modern CSS.",
        "required_skills": ["javascript", "typescript", "react", "html", "css", "rest-api", "git"],
        "preferred_skills": ["next.js", "tailwind-css", "responsive-design", "accessibility"],
        "related_skills": ["redux", "test-automation", "node.js"],
        "skill_importance": {
            "javascript": 1.0,
            "typescript": 0.95,
            "react": 1.0,
            "html": 0.9,
            "css": 0.9,
            "rest-api": 0.85,
            "git": 0.85,
        },
        "job_categories": ["Frontend Engineering", "UI Engineering", "Web Development"],
        "suggested_resources": [
            {"title": "MDN Learn Web Development", "url": "https://developer.mozilla.org/en-US/docs/Learn", "provider": "MDN Web Docs", "skill_id": "html"},
            {"title": "freeCodeCamp Responsive Web Design", "url": "https://www.freecodecamp.org/learn/2022/responsive-web-design/", "provider": "freeCodeCamp", "skill_id": "responsive-design"},
        ],
    },
    {
        "role_slug": "data-engineer",
        "role_title": "Data Engineer",
        "description": "Builds reliable batch and streaming ETL pipelines, data warehouses, and clean analytical schemas.",
        "required_skills": ["python", "sql", "postgresql", "data-cleaning", "data-engineering"],
        "preferred_skills": ["aws", "docker", "linux", "git"],
        "related_skills": ["pandas", "ci-cd", "pytest", "mongodb"],
        "skill_importance": {
            "python": 0.95,
            "sql": 1.0,
            "postgresql": 0.9,
            "data-cleaning": 0.9,
            "data-engineering": 1.0,
        },
        "job_categories": ["Data Engineering", "ETL & Pipelines", "Analytics Engineering"],
        "suggested_resources": [
            {"title": "SQLBolt Interactive SQL Lessons", "url": "https://sqlbolt.com/", "provider": "SQLBolt", "skill_id": "sql"},
            {"title": "PostgreSQL Documentation", "url": "https://www.postgresql.org/docs/", "provider": "PostgreSQL Docs", "skill_id": "postgresql"},
        ],
    },
    {
        "role_slug": "software-engineer",
        "role_title": "Software Engineer",
        "description": "Designs, tests, and maintains reliable software systems across algorithms, APIs, databases, and version control.",
        "required_skills": ["python", "javascript", "sql", "rest-api", "git", "system-design"],
        "preferred_skills": ["typescript", "docker", "pytest", "ci-cd"],
        "related_skills": ["java", "c++", "linux", "react", "postgresql"],
        "skill_importance": {
            "python": 0.9,
            "javascript": 0.9,
            "sql": 0.85,
            "rest-api": 0.9,
            "git": 0.9,
            "system-design": 0.85,
        },
        "job_categories": ["Software Engineering", "Systems Development", "Platform Engineering"],
        "suggested_resources": [
            {"title": "Harvard CS50x Computer Science", "url": "https://cs50.harvard.edu/x/", "provider": "Harvard CS50", "skill_id": "python"},
            {"title": "Git Pro Book", "url": "https://git-scm.com/book/en/v2", "provider": "Git Docs", "skill_id": "git"},
        ],
    },
]

ROLE_BY_SLUG: Dict[str, Dict[str, Any]] = {r["role_slug"]: r for r in R2_CAREER_ROLES}


def _enrich_role(role: Dict[str, Any]) -> Dict[str, Any]:
    def _labels(ids: List[str]) -> List[Dict[str, str]]:
        return [
            {
                "skill_id": sid,
                "canonical_name": SKILL_BY_ID[sid].canonical_name if sid in SKILL_BY_ID else sid,
                "category": SKILL_BY_ID[sid].category if sid in SKILL_BY_ID else "technical",
            }
            for sid in ids
        ]

    return {
        **role,
        "required_skill_details": _labels(role["required_skills"]),
        "preferred_skill_details": _labels(role["preferred_skills"]),
        "related_skill_details": _labels(role["related_skills"]),
    }


def list_career_roles(query: Optional[str] = None) -> List[Dict[str, Any]]:
    roles = R2_CAREER_ROLES
    if query and query.strip():
        q = query.strip().lower()
        roles = [
            r
            for r in roles
            if q in r["role_title"].lower()
            or q in r["description"].lower()
            or any(q in s for s in r["required_skills"])
            or any(q in s for s in r["preferred_skills"])
            or any(q in c.lower() for c in r["job_categories"])
        ]
    return [_enrich_role(r) for r in roles]


def get_career_role(role_slug: str) -> Optional[Dict[str, Any]]:
    key = (role_slug or "").strip().lower()
    role = ROLE_BY_SLUG.get(key)
    return _enrich_role(role) if role else None


def compare_career_roles(role_slug_a: str, role_slug_b: str) -> Optional[Dict[str, Any]]:
    a = get_career_role(role_slug_a)
    b = get_career_role(role_slug_b)
    if not a or not b:
        return None
    req_a = set(a["required_skills"])
    req_b = set(b["required_skills"])
    return {
        "role_a": a,
        "role_b": b,
        "shared_required_skills": sorted(req_a & req_b),
        "only_in_role_a": sorted(req_a - req_b),
        "only_in_role_b": sorted(req_b - req_a),
    }
