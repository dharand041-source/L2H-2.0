# Job Matching Evaluation Dataset

## Dataset Details
- **Total resume–job pairs**: 50 (`labelled-pairs.csv`, synchronized with `apps/api/eval/resume_job_pairs_50.csv`)
- **Good-fit examples**: 26
- **Poor-fit examples**: 24
- **Role coverage**: 8 career domains (`frontend`, `backend`, `data_ml`, `fullstack`, `data_analyst`, `ai_llm`, `qa_automation`, `devops`)

## Data Privacy
All resumes and candidate skill profiles are 100% synthetic. No real personal information or user resumes are included.

## Labelling Methodology & Classification Criteria
- Each pair contains synthetic `resume_skills`, `job_required_skills`, `job_preferred_skills`, and an independent `human_label` (`GOOD FIT` or `POOR FIT`).
- `GOOD FIT` reflects candidates possessing core required skills for the target role; `POOR FIT` reflects mismatched domain or insufficient core skill coverage.
- **Provenance Note**: The 50-pair CSV was pre-authored in `apps/api/eval/resume_job_pairs_50.csv` prior to this verification pass; external independent team sign-off on label authorship should be confirmed by the project team if required by the mentor.

## Prediction Methodology
- Uses the production R2 scoring function `match_learner_to_job()` (`60%` required + `20%` preferred + `20%` related skills with `0.35` related-skill partial credit).
- Classification threshold: `match_score >= 45` → `GOOD FIT`, `< 45` → `POOR FIT`.
- `evaluate_r2.py` does NOT pass `human_label` or `pair_id` into `match_learner_to_job()`.

## Evaluation Independence & Limitations
- No scoring weights or thresholds were tuned against `labelled-pairs.csv` during this verification pass.
- **Limitations**: The dataset is small (50 pairs) and synthetic, so achieving `100.0%` accuracy (`26` TP, `24` TN, `0` FP, `0` FN) on this dataset does not establish universal accuracy across all real-world resumes and job descriptions.

## Reproduction
```bash
npm run evaluate
```
