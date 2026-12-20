# Learn-2-Hire 2.0 — Minimal Manual Final Checklist

Only items that genuinely require human action after all automated verification (`npm run verify:phase2`) passed:

1. **Confirm Audible Telugu (`te-IN`) & Hindi (`hi-IN`) Speech Playback**
   - **Why manual**: Automated Vitest checks verify control flow (`en-IN` / `te-IN` / `hi-IN` mapping, `voiceschanged`, no English fallback), not physical speaker audio.
   - **Where**: `http://localhost:3000/te/app/interview/mock` and `http://localhost:3000/hi/app/interview/mock`
   - **Steps**: Select Telugu → click speaker button → listen; switch to Hindi → repeat. (On Windows, ensure Telugu/Hindi voices are installed in **Settings → Time & language → Speech**.)
   - **Expected**: Native Telugu/Hindi audio plays (or localized unavailable notice appears if OS voice pack is missing).
   - **Evidence**: Short screen/audio recording (`docs/evidence/R5/voice-output-demo.mp4`).
   - **Status**: `[ ]` | **Est. Time**: 3 min

2. **Confirm Live Remote Supabase Persistence (Learner / Recruiter / Admin)**
   - **Why manual**: Playwright E2E uses local `mock-supabase` (`127.0.0.1:54321`) so live Supabase data is never modified automatically.
   - **Where**: `http://localhost:3000/en/auth/login` + Supabase Dashboard → SQL Editor (`COMPLETE_SUPABASE_REPAIR.sql` if not already applied)
   - **Steps**: Sign in with synthetic learner, recruiter, and admin test accounts; verify profile save reload persistence, R1 badge persistence, R3 application status persistence, recruiter skill filter, and `/app/admin` audit logs.
   - **Expected**: All records persist across browser refresh and sign-out/sign-in.
   - **Evidence**: Screenshots in `docs/evidence/R4/`.
   - **Status**: `[ ]` | **Est. Time**: 5 min

3. **Confirm Independent Human-Labelling Provenance for 50-Pair Dataset**
   - **Why manual**: `apps/api/eval/resume_job_pairs_50.csv` was pre-authored prior to this pass.
   - **Where**: `datasets/evaluation/labelled-pairs.csv`
   - **Steps**: Confirm with the project team that the 26 `GOOD FIT` / 24 `POOR FIT` labels were independently reviewed by humans.
   - **Status**: `[ ]` | **Est. Time**: 2 min

4. **Confirm Clean-Machine Startup (or Docker on Docker-Enabled Host)**
   - **Why manual**: `docker` is not installed on this Windows host, and testing a fresh `git clone` into an empty directory requires a clean target environment.
   - **Steps**: Clone into a fresh folder → configure `apps/web/.env.local` → run `npm install` + `npm run start:phase2` (or `docker compose up --build`).
   - **Status**: `[ ]` | **Est. Time**: 5 min

5. **Record 3-Minute Demonstration Video & Push Final Git Tag**
   - **Why manual**: Requires human narration/recording (`DEMO.md`) and explicit approval before `git commit` / `git push` / `git tag phase2-final`.
   - **Status**: `[ ]` | **Est. Time**: 5 min
