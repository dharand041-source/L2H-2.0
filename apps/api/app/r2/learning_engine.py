"""
R2 Personalized Learning Recommendation Engine (Module J).

Maps missing canonical skills to actual curated learning resources, enforces
prerequisite ordering, prevents duplicate recommendations, and integrates
with the existing learning-path progress without inventing fake URLs.
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional, Set

from app.r2.skill_catalog import SKILL_BY_ID

VERIFIED_RESOURCES_BY_SKILL: Dict[str, Dict[str, Any]] = {
    "python": {
        "title": "Harvard CS50P: Introduction to Programming with Python",
        "provider": "Harvard CS50",
        "url": "https://cs50.harvard.edu/python/",
        "is_free": True,
        "estimated_hours": 12,
        "step_action": "Master Python functions, data structures, exceptions, and unit tests.",
    },
    "javascript": {
        "title": "MDN Web Docs: JavaScript Guide & Async Programming",
        "provider": "MDN Web Docs",
        "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide",
        "is_free": True,
        "estimated_hours": 10,
        "step_action": "Study closures, promises, async/await, and array transformations.",
    },
    "typescript": {
        "title": "TypeScript Official Handbook",
        "provider": "TypeScript Docs",
        "url": "https://www.typescriptlang.org/docs/handbook/intro.html",
        "is_free": True,
        "estimated_hours": 6,
        "step_action": "Practice strict interfaces, union types, generics, and type narrowing.",
    },
    "react": {
        "title": "React Official Documentation: Learn React",
        "provider": "React Docs",
        "url": "https://react.dev/learn",
        "is_free": True,
        "estimated_hours": 10,
        "step_action": "Build stateful components, custom hooks, and controlled forms.",
    },
    "next.js": {
        "title": "Next.js App Router Foundations",
        "provider": "Next.js Docs",
        "url": "https://nextjs.org/learn",
        "is_free": True,
        "estimated_hours": 8,
        "step_action": "Learn Server/Client Components, App Router handlers, and data fetching.",
    },
    "html": {
        "title": "MDN Learn HTML: Structuring the Web",
        "provider": "MDN Web Docs",
        "url": "https://developer.mozilla.org/en-US/docs/Learn/HTML",
        "is_free": True,
        "estimated_hours": 4,
        "step_action": "Use semantic landmarks, accessible forms, and document structure.",
    },
    "css": {
        "title": "MDN Learn CSS: Flexbox, Grid & Responsive Styling",
        "provider": "MDN Web Docs",
        "url": "https://developer.mozilla.org/en-US/docs/Learn/CSS",
        "is_free": True,
        "estimated_hours": 6,
        "step_action": "Build responsive Flexbox and CSS Grid layouts cleanly.",
    },
    "tailwind-css": {
        "title": "Tailwind CSS Official Documentation",
        "provider": "Tailwind Docs",
        "url": "https://tailwindcss.com/docs/utility-first",
        "is_free": True,
        "estimated_hours": 4,
        "step_action": "Apply utility classes, responsive breakpoints, and design tokens.",
    },
    "responsive-design": {
        "title": "freeCodeCamp Responsive Web Design Certification",
        "provider": "freeCodeCamp",
        "url": "https://www.freecodecamp.org/learn/2022/responsive-web-design/",
        "is_free": True,
        "estimated_hours": 8,
        "step_action": "Design mobile-first layouts across viewports.",
    },
    "accessibility": {
        "title": "web.dev Learn Accessibility",
        "provider": "web.dev",
        "url": "https://web.dev/learn/accessibility/",
        "is_free": True,
        "estimated_hours": 5,
        "step_action": "Audit keyboard focus, ARIA attributes, and color contrast.",
    },
    "node.js": {
        "title": "freeCodeCamp Back End Development and APIs",
        "provider": "freeCodeCamp",
        "url": "https://www.freecodecamp.org/learn/back-end-development-and-apis/",
        "is_free": True,
        "estimated_hours": 10,
        "step_action": "Build Express/Node REST APIs with middleware and validation.",
    },
    "fastapi": {
        "title": "FastAPI Official User Guide",
        "provider": "FastAPI Docs",
        "url": "https://fastapi.tiangolo.com/tutorial/",
        "is_free": True,
        "estimated_hours": 6,
        "step_action": "Create typed Pydantic endpoints, dependency injection, and OpenAPI docs.",
    },
    "rest-api": {
        "title": "MDN HTTP & RESTful API Design Principles",
        "provider": "MDN Web Docs",
        "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP",
        "is_free": True,
        "estimated_hours": 4,
        "step_action": "Design resource routes, status codes, pagination, and error contracts.",
    },
    "sql": {
        "title": "SQLBolt: Interactive SQL Queries & Joins",
        "provider": "SQLBolt",
        "url": "https://sqlbolt.com/",
        "is_free": True,
        "estimated_hours": 5,
        "step_action": "Practice SELECT, JOIN, GROUP BY, HAVING, and window aggregations.",
    },
    "postgresql": {
        "title": "PostgreSQL Official Tutorial & Indexing Guide",
        "provider": "PostgreSQL Docs",
        "url": "https://www.postgresql.org/docs/current/tutorial.html",
        "is_free": True,
        "estimated_hours": 6,
        "step_action": "Design normalized relational schemas, indexes, and RLS policies.",
    },
    "docker": {
        "title": "Docker Official Get Started Guide",
        "provider": "Docker Docs",
        "url": "https://docs.docker.com/get-started/",
        "is_free": True,
        "estimated_hours": 6,
        "step_action": "Containerize a Python/Node service with a multi-stage Dockerfile and Compose.",
    },
    "kubernetes": {
        "title": "Kubernetes Official Basics Tutorial",
        "provider": "Kubernetes Docs",
        "url": "https://kubernetes.io/docs/tutorials/kubernetes-basics/",
        "is_free": True,
        "estimated_hours": 8,
        "step_action": "Deploy pods, services, health probes, and rolling updates.",
    },
    "aws": {
        "title": "AWS Skill Builder: Cloud Essentials",
        "provider": "AWS Skill Builder",
        "url": "https://explore.skillbuilder.aws/learn",
        "is_free": True,
        "estimated_hours": 8,
        "step_action": "Learn IAM, S3, compute containers, and managed RDS fundamentals.",
    },
    "linux": {
        "title": "The Linux Command Line (Free Edition)",
        "provider": "LinuxCommand.org",
        "url": "https://linuxcommand.org/tlcl.php",
        "is_free": True,
        "estimated_hours": 6,
        "step_action": "Practice shell navigation, permissions, processes, and systemd/logs.",
    },
    "ci-cd": {
        "title": "GitHub Actions Official Quickstart",
        "provider": "GitHub Docs",
        "url": "https://docs.github.com/en/actions/quickstart",
        "is_free": True,
        "estimated_hours": 4,
        "step_action": "Automate lint, typecheck, and pytest workflows on pull requests.",
    },
    "git": {
        "title": "Pro Git Official Book",
        "provider": "Git SCM",
        "url": "https://git-scm.com/book/en/v2",
        "is_free": True,
        "estimated_hours": 4,
        "step_action": "Practice branching, rebasing, resolving merge conflicts, and clean commits.",
    },
    "machine-learning": {
        "title": "Kaggle Learn: Intro to Machine Learning",
        "provider": "Kaggle",
        "url": "https://www.kaggle.com/learn/intro-to-machine-learning",
        "is_free": True,
        "estimated_hours": 8,
        "step_action": "Train, validate, and evaluate supervised ML models avoiding data leakage.",
    },
    "scikit-learn": {
        "title": "Scikit-Learn Official User Guide",
        "provider": "Scikit-Learn Docs",
        "url": "https://scikit-learn.org/stable/user_guide.html",
        "is_free": True,
        "estimated_hours": 7,
        "step_action": "Build preprocessing Pipelines, cross-validation, and confusion matrices.",
    },
    "pytorch": {
        "title": "PyTorch Official Tutorials: Learn the Basics",
        "provider": "PyTorch Docs",
        "url": "https://pytorch.org/tutorials/beginner/basics/intro.html",
        "is_free": True,
        "estimated_hours": 10,
        "step_action": "Implement tensors, datasets, autograd, and training loops.",
    },
    "nlp": {
        "title": "Hugging Face NLP Course (Open Access)",
        "provider": "Hugging Face",
        "url": "https://huggingface.co/learn/nlp-course/chapter1/1",
        "is_free": True,
        "estimated_hours": 8,
        "step_action": "Master tokenization, sequence classification, and text similarity.",
    },
    "model-deployment": {
        "title": "FastAPI + Docker ML Model Serving Blueprint",
        "provider": "FastAPI Docs",
        "url": "https://fastapi.tiangolo.com/deployment/docker/",
        "is_free": True,
        "estimated_hours": 5,
        "step_action": "Wrap a trained model in a typed FastAPI endpoint inside a Docker container.",
    },
    "pandas": {
        "title": "freeCodeCamp Data Analysis with Python",
        "provider": "freeCodeCamp",
        "url": "https://www.freecodecamp.org/learn/data-analysis-with-python/",
        "is_free": True,
        "estimated_hours": 8,
        "step_action": "Perform DataFrame filtering, grouping, joins, and missing-value imputation.",
    },
    "numpy": {
        "title": "NumPy Quickstart Tutorial",
        "provider": "NumPy Docs",
        "url": "https://numpy.org/doc/stable/user/quickstart.html",
        "is_free": True,
        "estimated_hours": 4,
        "step_action": "Practice vectorized array operations and broadcasting.",
    },
    "data-cleaning": {
        "title": "Kaggle Learn: Data Cleaning",
        "provider": "Kaggle",
        "url": "https://www.kaggle.com/learn/data-cleaning",
        "is_free": True,
        "estimated_hours": 4,
        "step_action": "Handle nulls, date parsing, encoding, and outlier hygiene.",
    },
    "statistics": {
        "title": "MIT OCW: Introduction to Probability and Statistics",
        "provider": "MIT OpenCourseWare",
        "url": "https://ocw.mit.edu/",
        "is_free": True,
        "estimated_hours": 10,
        "step_action": "Study distributions, hypothesis testing, confidence intervals, and A/B tests.",
    },
    "data-visualization": {
        "title": "Kaggle Learn: Data Visualization",
        "provider": "Kaggle",
        "url": "https://www.kaggle.com/learn/data-visualization",
        "is_free": True,
        "estimated_hours": 4,
        "step_action": "Choose appropriate charts and communicate KPIs clearly.",
    },
    "data-engineering": {
        "title": "PostgreSQL + Python ETL Foundations",
        "provider": "PostgreSQL Docs",
        "url": "https://www.postgresql.org/docs/current/tutorial.html",
        "is_free": True,
        "estimated_hours": 8,
        "step_action": "Build idempotent batch ingestion pipelines with schema validation.",
    },
    "pytest": {
        "title": "Pytest Official Getting Started Guide",
        "provider": "Pytest Docs",
        "url": "https://docs.pytest.org/en/stable/getting-started.html",
        "is_free": True,
        "estimated_hours": 4,
        "step_action": "Write fixtures, parametrized unit tests, and FastAPI TestClient checks.",
    },
    "authentication": {
        "title": "OWASP Authentication Cheat Sheet",
        "provider": "OWASP",
        "url": "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html",
        "is_free": True,
        "estimated_hours": 4,
        "step_action": "Implement PKCE OAuth, RBAC, and Row-Level Security cleanly.",
    },
    "system-design": {
        "title": "MDN Web Architecture & Caching Overview",
        "provider": "MDN Web Docs",
        "url": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching",
        "is_free": True,
        "estimated_hours": 6,
        "step_action": "Reason about caching, indexing, queues, and fault tolerance.",
    },
}

PREREQUISITES_MAP: Dict[str, List[str]] = {
    "fastapi": ["python", "rest-api"],
    "django": ["python", "sql"],
    "react": ["javascript", "html", "css"],
    "next.js": ["react", "typescript"],
    "typescript": ["javascript"],
    "postgresql": ["sql"],
    "kubernetes": ["docker", "linux"],
    "model-deployment": ["docker", "fastapi", "machine-learning"],
    "scikit-learn": ["python", "pandas"],
    "pytorch": ["python", "machine-learning"],
    "nlp": ["python", "machine-learning"],
    "data-cleaning": ["python", "pandas"],
    "data-engineering": ["python", "sql"],
}


def get_learning_resource_for_skill(skill_id: str) -> Optional[Dict[str, Any]]:
    return VERIFIED_RESOURCES_BY_SKILL.get(skill_id)


def build_personalized_learning_steps(
    missing_required_skills: List[str],
    missing_preferred_skills: List[str],
    learner_skill_ids: Set[str],
    existing_step_ids: Optional[Set[str]] = None,
    completed_step_ids: Optional[Set[str]] = None,
) -> Dict[str, Any]:
    """
    Generate ordered, deduplicated learning steps from missing skills,
    pulling unmet prerequisites before dependent topics and linking real URLs.
    """
    existing_ids = set(existing_step_ids or set())
    completed_ids = set(completed_step_ids or set())
    ordered_queue: List[Dict[str, str]] = []
    seen_skills: Set[str] = set()

    def _enqueue(sid: str, priority: str, reason_tag: str) -> None:
        if sid in seen_skills or sid in learner_skill_ids:
            return
        # Enqueue unmet prerequisites first
        for prereq in PREREQUISITES_MAP.get(sid, []):
            if prereq not in learner_skill_ids and prereq not in seen_skills:
                _enqueue(prereq, priority, f"Prerequisite for {SKILL_BY_ID[sid].canonical_name if sid in SKILL_BY_ID else sid}")
        seen_skills.add(sid)
        ordered_queue.append({"skill_id": sid, "priority": priority, "reason": reason_tag})

    for sid in missing_required_skills:
        _enqueue(sid, "CRITICAL", "Missing required job skill")
    for sid in missing_preferred_skills:
        _enqueue(sid, "RECOMMENDED", "Missing preferred job skill")

    steps: List[Dict[str, Any]] = []
    skipped_duplicates: List[str] = []

    for idx, item in enumerate(ordered_queue, start=1):
        sid = item["skill_id"]
        step_id = f"r2-step-{sid}"
        if step_id in existing_ids:
            skipped_duplicates.append(step_id)
            continue

        spec = SKILL_BY_ID.get(sid)
        skill_name = spec.canonical_name if spec else sid
        resource = get_learning_resource_for_skill(sid)

        if resource:
            steps.append({
                "step_number": len(steps) + 1,
                "step_id": step_id,
                "skill_id": sid,
                "skill_name": skill_name,
                "priority": item["priority"],
                "reason": item["reason"],
                "title": f"Learn {skill_name}: {resource['title']}",
                "action": resource["step_action"],
                "resource_title": resource["title"],
                "resource_provider": resource["provider"],
                "resource_url": resource["url"],
                "resource_status": "AVAILABLE",
                "is_free": resource["is_free"],
                "estimated_hours": resource["estimated_hours"],
                "is_completed": step_id in completed_ids,
            })
        else:
            steps.append({
                "step_number": len(steps) + 1,
                "step_id": step_id,
                "skill_id": sid,
                "skill_name": skill_name,
                "priority": item["priority"],
                "reason": item["reason"],
                "title": f"Learn {skill_name} Fundamentals",
                "action": f"Study core concepts and build a verifiable sample deliverable for {skill_name}.",
                "resource_title": None,
                "resource_provider": None,
                "resource_url": None,
                "resource_status": "RESOURCE_NEEDED",
                "is_free": None,
                "estimated_hours": None,
                "is_completed": step_id in completed_ids,
                "recommendation_note": f"No verified resource is cataloged for '{skill_name}' yet; add an official documentation link to the resource catalog.",
            })

    return {
        "steps": steps,
        "total_new_steps": len(steps),
        "skipped_duplicate_step_ids": skipped_duplicates,
        "total_estimated_hours": sum(s["estimated_hours"] for s in steps if s.get("estimated_hours")),
    }
