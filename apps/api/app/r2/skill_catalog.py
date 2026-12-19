"""
R2 Skill Extraction & Normalisation Engine (Modules B & C).

Maintains a single canonical skill vocabulary with ESCO-aligned categories,
strict alias normalisation, false-positive prevention, related-skill links,
and provenance metadata (`supporting_text`, `evidence_location`).
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple


@dataclass(frozen=True)
class CanonicalSkillSpec:
    skill_id: str
    canonical_name: str
    category: str
    esco_label: str
    aliases: Tuple[str, ...]
    related_skills: Tuple[str, ...]
    case_sensitive_aliases: Tuple[str, ...] = ()


# Canonical skill catalog aligned with migration 010/011 and ESCO terminology
CANONICAL_SKILL_SPECS: List[CanonicalSkillSpec] = [
    # Programming Languages
    CanonicalSkillSpec(
        "python", "Python", "programming_language", "Python programming",
        ("python", "python programming", "python3", "py"),
        ("fastapi", "django", "flask", "pandas", "scikit-learn"),
    ),
    CanonicalSkillSpec(
        "javascript", "JavaScript", "programming_language", "JavaScript",
        ("javascript", "js", "ecmascript", "es6", "es6+"),
        ("typescript", "react", "node.js", "html", "css"),
    ),
    CanonicalSkillSpec(
        "typescript", "TypeScript", "programming_language", "TypeScript",
        ("typescript", "ts"),
        ("javascript", "react", "next.js", "node.js"),
    ),
    CanonicalSkillSpec(
        "sql", "SQL", "database", "SQL",
        ("sql", "structured query language", "sql & relational dbs", "t-sql", "pl/sql"),
        ("postgresql", "mysql", "sqlite", "data-cleaning", "data-visualization"),
    ),
    CanonicalSkillSpec(
        "java", "Java", "programming_language", "Java",
        ("java", "core java", "java ee", "jdk"),
        ("spring-boot", "rest-api", "microservices", "junit"),
    ),
    CanonicalSkillSpec(
        "c++", "C++", "programming_language", "C++",
        ("c++", "cpp"),
        ("linux", "system-design"),
    ),
    CanonicalSkillSpec(
        "go", "Go", "programming_language", "Go (programming language)",
        ("golang",),
        ("docker", "kubernetes", "microservices", "rest-api"),
        case_sensitive_aliases=("Go",),
    ),
    CanonicalSkillSpec(
        "r-lang", "R", "programming_language", "R (programming language)",
        ("r programming", "rstudio"),
        ("statistics", "data-visualization", "data-cleaning"),
        case_sensitive_aliases=("R",),
    ),
    # Web Development & Frameworks
    CanonicalSkillSpec(
        "html", "HTML", "web_development", "HTML",
        ("html", "html5", "semantic html"),
        ("css", "javascript", "responsive-design", "accessibility"),
    ),
    CanonicalSkillSpec(
        "css", "CSS", "web_development", "CSS",
        ("css", "css3", "sass", "scss"),
        ("html", "tailwind-css", "responsive-design"),
    ),
    CanonicalSkillSpec(
        "tailwind-css", "Tailwind CSS", "framework", "Tailwind CSS",
        ("tailwind", "tailwind css", "tailwindcss"),
        ("css", "html", "responsive-design", "react"),
    ),
    CanonicalSkillSpec(
        "react", "React", "framework", "React",
        ("react", "reactjs", "react.js", "react hooks"),
        ("javascript", "typescript", "next.js", "redux"),
    ),
    CanonicalSkillSpec(
        "next.js", "Next.js", "framework", "Next.js",
        ("next.js", "nextjs"),
        ("react", "typescript", "node.js", "rest-api"),
    ),
    CanonicalSkillSpec(
        "redux", "Redux", "library", "Redux",
        ("redux", "redux toolkit", "zustand"),
        ("react", "typescript", "javascript"),
    ),
    CanonicalSkillSpec(
        "responsive-design", "Responsive Design", "web_development", "Responsive web design",
        ("responsive design", "responsive web design", "mobile-first"),
        ("css", "html", "tailwind-css", "accessibility"),
    ),
    CanonicalSkillSpec(
        "accessibility", "Web Accessibility", "web_development", "Web accessibility",
        ("web accessibility", "wcag", "a11y", "aria"),
        ("html", "responsive-design", "react"),
    ),
    CanonicalSkillSpec(
        "node.js", "Node.js", "framework", "Node.js",
        ("node.js", "nodejs", "node js", "express", "express.js"),
        ("javascript", "typescript", "rest-api", "postgresql"),
    ),
    CanonicalSkillSpec(
        "fastapi", "FastAPI", "framework", "FastAPI",
        ("fastapi", "fast-api"),
        ("python", "rest-api", "pydantic", "postgresql"),
    ),
    CanonicalSkillSpec(
        "django", "Django", "framework", "Django",
        ("django", "django rest framework", "drf"),
        ("python", "rest-api", "postgresql"),
    ),
    CanonicalSkillSpec(
        "flask", "Flask", "framework", "Flask",
        ("flask",),
        ("python", "rest-api"),
    ),
    CanonicalSkillSpec(
        "spring-boot", "Spring Boot", "framework", "Spring Boot",
        ("spring boot", "spring"),
        ("java", "rest-api", "microservices"),
    ),
    CanonicalSkillSpec(
        "rest-api", "REST API", "software_engineering", "RESTful web services",
        ("rest api", "rest apis", "restful api", "restful apis", "rest", "openapi", "swagger"),
        ("fastapi", "node.js", "graphql", "authentication"),
    ),
    CanonicalSkillSpec(
        "graphql", "GraphQL", "software_engineering", "GraphQL",
        ("graphql",),
        ("rest-api", "typescript", "node.js"),
    ),
    # Databases
    CanonicalSkillSpec(
        "postgresql", "PostgreSQL", "database", "PostgreSQL",
        ("postgresql", "postgresql database", "postgres", "psql", "pgvector"),
        ("sql", "mysql", "redis", "fastapi"),
    ),
    CanonicalSkillSpec(
        "mysql", "MySQL", "database", "MySQL",
        ("mysql",),
        ("sql", "postgresql"),
    ),
    CanonicalSkillSpec(
        "mongodb", "MongoDB", "database", "MongoDB",
        ("mongodb", "mongo", "nosql"),
        ("node.js", "postgresql", "redis"),
    ),
    CanonicalSkillSpec(
        "redis", "Redis", "database", "Redis",
        ("redis", "caching"),
        ("postgresql", "docker", "fastapi", "node.js"),
    ),
    # Cloud & DevOps
    CanonicalSkillSpec(
        "aws", "AWS", "cloud_platform", "Amazon Web Services",
        ("aws", "amazon web services", "ec2", "s3", "aws lambda"),
        ("docker", "kubernetes", "terraform", "linux", "gcp", "azure"),
    ),
    CanonicalSkillSpec(
        "azure", "Azure", "cloud_platform", "Microsoft Azure",
        ("azure", "microsoft azure"),
        ("aws", "gcp", "docker", "kubernetes"),
    ),
    CanonicalSkillSpec(
        "gcp", "GCP", "cloud_platform", "Google Cloud Platform",
        ("gcp", "google cloud", "google cloud platform"),
        ("aws", "azure", "docker", "kubernetes"),
    ),
    CanonicalSkillSpec(
        "docker", "Docker", "devops", "Docker",
        ("docker", "docker & deployment", "containerization", "containers"),
        ("kubernetes", "linux", "ci-cd", "aws"),
    ),
    CanonicalSkillSpec(
        "kubernetes", "Kubernetes", "devops", "Kubernetes",
        ("kubernetes", "k8s"),
        ("docker", "aws", "terraform", "linux", "ci-cd"),
    ),
    CanonicalSkillSpec(
        "terraform", "Terraform", "devops", "Terraform / Infrastructure as Code",
        ("terraform", "infrastructure as code", "iac"),
        ("aws", "kubernetes", "docker", "ci-cd"),
    ),
    CanonicalSkillSpec(
        "linux", "Linux", "devops", "Linux administration",
        ("linux", "ubuntu", "bash", "shell scripting"),
        ("docker", "aws", "ci-cd", "git"),
    ),
    CanonicalSkillSpec(
        "ci-cd", "CI/CD", "devops", "Continuous Integration / Deployment",
        ("ci/cd", "cicd", "ci cd", "github actions", "jenkins", "gitlab ci"),
        ("docker", "git", "pytest", "kubernetes"),
    ),
    # Machine Learning, AI & Data Science
    CanonicalSkillSpec(
        "machine-learning", "Machine Learning", "machine_learning", "Machine learning",
        ("machine learning", "ml", "supervised learning", "unsupervised learning"),
        ("scikit-learn", "python", "deep-learning", "statistics", "model-deployment"),
    ),
    CanonicalSkillSpec(
        "deep-learning", "Deep Learning", "machine_learning", "Deep learning",
        ("deep learning", "neural networks", "dl"),
        ("pytorch", "tensorflow", "machine-learning", "nlp"),
    ),
    CanonicalSkillSpec(
        "pytorch", "PyTorch", "library", "PyTorch",
        ("pytorch", "torch"),
        ("deep-learning", "machine-learning", "python", "tensorflow"),
    ),
    CanonicalSkillSpec(
        "tensorflow", "TensorFlow", "library", "TensorFlow",
        ("tensorflow", "keras"),
        ("deep-learning", "machine-learning", "python", "pytorch"),
    ),
    CanonicalSkillSpec(
        "scikit-learn", "Scikit-Learn", "library", "scikit-learn",
        ("scikit-learn", "scikit learn", "sklearn"),
        ("machine-learning", "python", "pandas", "numpy"),
    ),
    CanonicalSkillSpec(
        "nlp", "NLP", "machine_learning", "Natural language processing",
        ("nlp", "natural language processing", "spacy", "text processing"),
        ("machine-learning", "python", "prompt-engineering", "embeddings"),
    ),
    CanonicalSkillSpec(
        "prompt-engineering", "Prompt Engineering", "machine_learning", "Large language models & prompting",
        ("prompt engineering", "llm", "llms", "large language models", "generative ai"),
        ("nlp", "embeddings", "python", "fastapi"),
    ),
    CanonicalSkillSpec(
        "embeddings", "Embeddings & RAG", "machine_learning", "Vector embeddings and retrieval",
        ("embeddings", "rag", "retrieval augmented generation", "vector search", "langchain"),
        ("nlp", "prompt-engineering", "postgresql", "python"),
    ),
    CanonicalSkillSpec(
        "model-deployment", "Model Deployment", "machine_learning", "MLOps & model serving",
        ("model deployment", "mlops", "model serving", "inference api"),
        ("docker", "fastapi", "aws", "machine-learning"),
    ),
    # Data Science & Analytics
    CanonicalSkillSpec(
        "pandas", "Pandas", "data_science", "Pandas",
        ("pandas",),
        ("python", "numpy", "data-cleaning", "sql"),
    ),
    CanonicalSkillSpec(
        "numpy", "NumPy", "data_science", "NumPy",
        ("numpy",),
        ("python", "pandas", "scikit-learn", "statistics"),
    ),
    CanonicalSkillSpec(
        "data-cleaning", "Data Cleaning", "data_science", "Data preparation & ETL",
        ("data cleaning", "data wrangling", "etl", "eda", "exploratory data analysis", "feature engineering"),
        ("pandas", "sql", "python", "data-engineering"),
    ),
    CanonicalSkillSpec(
        "statistics", "Statistics", "data_analytics", "Applied statistics",
        ("statistics", "statistical analysis", "a/b testing", "hypothesis testing", "probability"),
        ("python", "pandas", "sql", "machine-learning"),
    ),
    CanonicalSkillSpec(
        "data-visualization", "Data Visualization", "data_analytics", "Data visualisation",
        ("data visualization", "data visualisation", "power bi", "tableau", "matplotlib", "seaborn"),
        ("sql", "pandas", "statistics", "excel"),
    ),
    CanonicalSkillSpec(
        "excel", "Excel", "data_analytics", "Microsoft Excel",
        ("excel", "microsoft excel", "spreadsheets"),
        ("sql", "data-visualization", "statistics"),
    ),
    CanonicalSkillSpec(
        "data-engineering", "Data Engineering", "data_science", "Data pipelines & warehousing",
        ("data engineering", "data pipelines", "spark", "pyspark", "airflow", "dbt", "snowflake", "bigquery"),
        ("python", "sql", "aws", "data-cleaning", "postgresql"),
    ),
    # Software Engineering, Testing, Security & Developer Tools
    CanonicalSkillSpec(
        "git", "Git", "developer_tool", "Git version control",
        ("git", "github", "gitlab", "git & github", "version control"),
        ("ci-cd", "linux"),
    ),
    CanonicalSkillSpec(
        "authentication", "Authentication & Security", "software_engineering", "Application authentication",
        ("authentication", "oauth", "oauth 2.0", "jwt", "rbac", "row-level security", "rls"),
        ("rest-api", "postgresql", "fastapi", "next.js"),
    ),
    CanonicalSkillSpec(
        "pytest", "Pytest", "software_engineering", "Python automated testing",
        ("pytest", "unit testing", "unittest"),
        ("python", "fastapi", "ci-cd", "test-automation"),
    ),
    CanonicalSkillSpec(
        "test-automation", "Test Automation", "software_engineering", "Automated software testing",
        ("test automation", "playwright", "jest", "selenium", "cypress", "integration testing"),
        ("pytest", "javascript", "typescript", "ci-cd"),
    ),
    CanonicalSkillSpec(
        "system-design", "System Design", "software_engineering", "Distributed system architecture",
        ("system design", "microservices", "distributed systems", "architecture"),
        ("docker", "redis", "postgresql", "rest-api"),
    ),
    CanonicalSkillSpec(
        "agile", "Agile Collaboration", "soft_skill", "Agile software development",
        ("agile", "scrum"),
        ("git", "ci-cd"),
    ),
    CanonicalSkillSpec(
        "communication", "Technical Communication", "soft_skill", "Communication & documentation",
        ("technical communication", "stakeholder communication", "documentation"),
        ("agile",),
    ),
]

SKILL_BY_ID: Dict[str, CanonicalSkillSpec] = {s.skill_id: s for s in CANONICAL_SKILL_SPECS}
ALIAS_TO_SKILL_ID: Dict[str, str] = {}
CASE_SENSITIVE_ALIAS_TO_SKILL_ID: Dict[str, str] = {}

for _spec in CANONICAL_SKILL_SPECS:
    ALIAS_TO_SKILL_ID[_spec.skill_id] = _spec.skill_id
    ALIAS_TO_SKILL_ID[_spec.canonical_name.lower()] = _spec.skill_id
    for _al in _spec.aliases:
        ALIAS_TO_SKILL_ID[_al.lower()] = _spec.skill_id
    for _cs in _spec.case_sensitive_aliases:
        CASE_SENSITIVE_ALIAS_TO_SKILL_ID[_cs] = _spec.skill_id


def normalize_skill_token(raw_skill: str) -> Optional[CanonicalSkillSpec]:
    """Normalize a raw skill name or alias to its canonical specification."""
    if not raw_skill:
        return None
    cleaned = raw_skill.strip()
    if cleaned in CASE_SENSITIVE_ALIAS_TO_SKILL_ID:
        return SKILL_BY_ID[CASE_SENSITIVE_ALIAS_TO_SKILL_ID[cleaned]]
    lower = re.sub(r"\s+", " ", cleaned.lower())
    lower_no_db = re.sub(r"\s+database$", "", lower).strip()
    for candidate in (lower, lower.replace(" ", "-"), lower_no_db):
        if candidate in ALIAS_TO_SKILL_ID:
            return SKILL_BY_ID[ALIAS_TO_SKILL_ID[candidate]]
    return None


def get_related_skill_ids(skill_id: str) -> Tuple[str, ...]:
    spec = SKILL_BY_ID.get(skill_id)
    return spec.related_skills if spec else ()


def _compile_pattern(term: str, case_sensitive: bool = False) -> re.Pattern:
    escaped = re.escape(term)
    flags = 0 if case_sensitive else re.IGNORECASE
    # Allow +, #, . inside skill identifiers like C++, Node.js, Next.js
    return re.compile(rf"(?<![A-Za-z0-9_]){escaped}(?![A-Za-z0-9_])", flags)


_COMPILED_PATTERNS: List[Tuple[re.Pattern, CanonicalSkillSpec, str, str]] = []
for _spec in CANONICAL_SKILL_SPECS:
    seen_terms = set()
    # Do not add lowercase canonical name as case-insensitive when case-sensitive aliases are declared
    terms = list(_spec.aliases) + ([] if _spec.case_sensitive_aliases else [_spec.canonical_name.lower()])
    for _al in terms:
        if _al in seen_terms:
            continue
        seen_terms.add(_al)
        method = "EXACT_LEXICON_MATCH" if _al == _spec.canonical_name.lower() else "ALIAS_NORMALIZATION"
        _COMPILED_PATTERNS.append((_compile_pattern(_al, False), _spec, method, _al))
    for _cs in _spec.case_sensitive_aliases:
        _COMPILED_PATTERNS.append((_compile_pattern(_cs, True), _spec, "EXACT_LEXICON_MATCH", _cs))


_SECTION_HEADER_RE = re.compile(
    r"^\s*(SUMMARY|PROFILE|OBJECTIVE|SKILLS|TECHNICAL SKILLS|COMPETENCIES|WORK EXPERIENCE|EXPERIENCE|EMPLOYMENT|PROJECTS|EDUCATION|CERTIFICATIONS)\b",
    re.IGNORECASE,
)


def _detect_line_sections(lines: List[str]) -> List[str]:
    current = "HEADER"
    sections: List[str] = []
    for line in lines:
        m = _SECTION_HEADER_RE.match(line)
        if m and len(line.strip()) < 45:
            current = m.group(1).upper()
        sections.append(current)
    return sections


def extract_skills_with_provenance(
    text: str,
    source_type: str = "RESUME",
) -> List[Dict[str, object]]:
    """
    Extract and normalize skills from text, preserving canonical IDs,
    original matched text, confidence, supporting snippet, and line location.
    """
    if not text or not text.strip():
        return []

    lines = text.splitlines()
    line_sections = _detect_line_sections(lines)

    # Optional spaCy PhraseMatcher enrichment when spaCy is available in runtime
    spacy_hits: set[str] = set()
    try:
        import spacy  # type: ignore
        from spacy.matcher import PhraseMatcher  # type: ignore

        nlp = spacy.blank("en")
        matcher = PhraseMatcher(nlp.vocab, attr="LOWER")
        for spec in CANONICAL_SKILL_SPECS:
            matcher.add(spec.skill_id, [nlp.make_doc(a) for a in spec.aliases if len(a) > 2])
        doc = nlp(text[:100_000])
        for match_id, _start, _end in matcher(doc):
            spacy_hits.add(nlp.vocab.strings[match_id])
    except Exception:
        pass

    found_by_id: Dict[str, Dict[str, object]] = {}

    for line_idx, line in enumerate(lines, start=1):
        stripped = line.strip()
        if not stripped:
            continue
        section_name = line_sections[line_idx - 1]
        for pattern, spec, method, _alias in _COMPILED_PATTERNS:
            match = pattern.search(stripped)
            if not match:
                continue

            original_text = match.group(0)
            # Guard against false-positive 'rest' inside English prose unless technical context
            if original_text.lower() == "rest" and not re.search(
                r"\b(api|apis|http|fastapi|node|backend|endpoint|services)\b",
                stripped,
                re.IGNORECASE,
            ):
                continue

            # Guard against single-letter 'R' in middle of non-technical prose
            if spec.skill_id == "r-lang" and original_text == "R" and not re.search(
                r"\b(python|sql|data|stats|statistics|rstudio|pandas|tableau|power\s*bi)\b",
                stripped,
                re.IGNORECASE,
            ):
                continue

            confidence = 0.96 if method == "EXACT_LEXICON_MATCH" else 0.90
            if spec.skill_id in spacy_hits:
                method = "SPACY_PHRASE_MATCHER" if method == "EXACT_LEXICON_MATCH" else method
                confidence = min(0.99, confidence + 0.02)

            existing = found_by_id.get(spec.skill_id)
            if existing is None or float(existing["confidence"]) < confidence:
                found_by_id[spec.skill_id] = {
                    "skill_id": spec.skill_id,
                    "canonical_name": spec.canonical_name,
                    "original_text": original_text,
                    "category": spec.category,
                    "esco_label": spec.esco_label,
                    "source_type": source_type,
                    "extraction_method": method,
                    "confidence": round(confidence, 2),
                    "supporting_text": stripped[:180],
                    "evidence_location": f"{section_name} (line {line_idx})",
                    "related_skills": list(spec.related_skills),
                }

    return sorted(found_by_id.values(), key=lambda x: (-float(x["confidence"]), str(x["canonical_name"])))
