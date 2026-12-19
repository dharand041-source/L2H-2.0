# Job Source Integration & JD Requirement Extraction

## 1. Strict R3 / R2 Architecture Boundary

- **R3 Owns:** External source integration (`AdzunaJobAdapter`, `RemotiveJobAdapter`), scheduled fetching, deduplication, job persistence, availability status updates, and application tracking (`apps/api/app/domains/jobs.py` / catalog feeds).
- **R2 Consumes:** R2 reads standardized R3 records (`R3_STANDARD_RECORDS` + optional live R3 adapter fetch via `fetch_r3_standardized_jobs`) and performs JD requirement extraction and matching without creating a duplicate job-ingestion database or background pipeline.

## 2. Standardized Common Job Schema (`apps/api/app/r2/job_integration.py`)

Each record exposes:
- `job_id`, `source_id`, `source_name`
- `company_name`, `job_title`, `description`
- `employment_type` (`FULL_TIME`, `INTERNSHIP`, etc.)
- `experience_level`, `fresher_eligible`
- `location`, `country`, `work_mode` (`Remote`, `Hybrid`, `Onsite`)
- `required_skills`, `preferred_skills`, `related_skills`
- `salary_information`, `compensation_status` (`PAID`, `UNPAID`, `NOT_DISCLOSED`)
- `duration_months` (only populated when explicitly supplied; never invented)
- `posted_at`, `last_verified_at`, `original_application_url`, `availability_status`

## 3. Jobs & Internships Filters (`apps/web/src/components/opportunities/opportunity-filter-bar.tsx`)

Both `/app/opportunities` and `/app/opportunities/internships` display source name, last-verified timestamp, real compensation or `"Compensation not disclosed"`, and direct application links, with filters for:
- Region (`India`, `International`, or `All`)
- Work Mode (`Remote`, `Hybrid`, `Onsite`)
- Compensation (`Paid`, `Unpaid`, `Not Disclosed`)
- Fresher Eligible (`0-1 YOE`)
- Internship Duration (`1-3 Months`, `4-6 Months`, `6+ Months`)
- Career Role Track (all 10 R2 roles)

## 4. Job Description Extraction (`extract_job_requirements`)

Parses explicit and contextual sections (`Required` / `Must Have` vs `Preferred` / `Nice to Have` / `Bonus`), deduplicates requirements, generates related skills from the canonical taxonomy, and sets `has_sufficient_data = False` if neither required nor preferred skills can be reliably extracted.
