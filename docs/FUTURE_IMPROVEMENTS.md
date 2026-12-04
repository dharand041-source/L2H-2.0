# Future Improvements Roadmap

Ideas for upcoming releases as Learn2Hire 2.0 grows for larger teams and universities:

1. **Server-Side PDF & DOCX Resume Parser:** Extract structured sections directly from binary `.pdf` and `.docx` uploads inside FastAPI so students do not have to paste plain text.
2. **Remote Multi-Language Code Sandbox:** Wire an isolated remote runner (`CODE_EXECUTION_SANDBOX_URL`) to enable sandboxed Python, Java, and C++ compilation alongside the browser JavaScript Web Worker.
3. **Full Database Sync for Secondary Trackers:** Sync saved opportunities, practice logs, and coach conversations automatically from `localStorage` into PostgreSQL tables added in migration `008` for seamless multi-device continuity.
4. **Cohort & Mentor Review Tools:** Expand `/app/admin` so verified mentors or placement coordinators can review student project submissions and leave structured rubric comments.
5. **Email Digest Reminders:** Optional weekly study reminders and application follow-up nudges using user preferences already stored in Settings.
