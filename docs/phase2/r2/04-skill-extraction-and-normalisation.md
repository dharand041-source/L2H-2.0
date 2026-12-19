# Skill Extraction and Normalisation Engine

## 1. Standard Canonical Vocabulary (`apps/api/app/r2/skill_catalog.py`)

R2 defines **58 canonical technical skills** across **13 categories**, aligned with standard industry & ESCO labels (`programming_language`, `frontend`, `backend`, `fullstack`, `database`, `cloud`, `devops`, `machine_learning`, `data_science`, `data_analytics`, `testing`, `cs_fundamentals`, `developer_tools`).

### Alias Normalisation Examples

| Raw Text Variant | Normalized `skill_id` | Canonical Name |
|---|---|---|
| `ML`, `Machine Learning` | `machine-learning` | `Machine Learning` |
| `Python Programming`, `Python3` | `python` | `Python` |
| `Natural Language Processing`, `NLP` | `nlp` | `NLP` |
| `PostgreSQL Database`, `Postgres` | `postgresql` | `PostgreSQL` |
| `JS`, `ES6` | `javascript` | `JavaScript` |
| `DL`, `Neural Networks` | `deep-learning` | `Deep Learning` |

### False-Positive Guards

- Short tokens (`go`, `r`, `c`) require case-sensitive / standalone token boundaries (`Go` / `Golang` / `R language`), preventing words like `"to go"` or `"or"` from spuriously matching programming languages.
- Ambiguous similarity words are never merged blindly; each canonical skill explicitly lists curated aliases and distinct `related_skills`.
- Provenance preserved per skill (`skill_id`, `canonical_name`, `original_text`, `category`, `source_type`, `extraction_method`, `confidence`, `supporting_text`, `evidence_location`, `is_confirmed`).
- Learners can confirm, edit/add, or delete extracted skills in `/app/resume` and persist via `PUT /api/r2/learner/skills`. Extraction does not assert competency verification.

## 2. Mermaid Skill Extraction Pipeline

```mermaid
flowchart LR
    T["Input Document\n(Resume Text or Job Description)"] --> L["Line & Section Splitter\n(SUMMARY / SKILLS / EXPERIENCE / PROJECTS)"]
    L --> SP{"Optional spaCy PhraseMatcher Hook"}
    L --> RX["Boundary-Safe Lexicon & Alias Matcher\n(Case-Sensitive Guards for Go / R)"]
    SP --> N["Canonical Normaliser\n(skill_id + ESCO label)"]
    RX --> N
    N --> P["Attach Provenance\n(original_text, confidence,\nsupporting_text, line location)"]
    P --> R{"Learner Review UI"}
    R -->|"Confirm / Add / Remove"| DB["Persistent Learner Skill Profile\n(PUT /api/r2/learner/skills)"]
```
