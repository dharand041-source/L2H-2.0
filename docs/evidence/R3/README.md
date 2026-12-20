# R3 Evidence — Live Jobs, Events & Application Tracking (7 Marks)

- **Source Code**: `apps/api/app/services/r3_sync.py`, `apps/api/app/domains/r3.py`, `apps/api/app/services/event_connectors.py`, `apps/api/app/services/event_service.py`, `apps/api/app/domains/events.py`, `apps/web/src/lib/events/fallback-aggregator.ts`
- **Routes & Endpoints**: `/[locale]/app/opportunities/jobs`, `/[locale]/app/applications`, `/[locale]/app/events`, `GET /api/v1/r3/opportunities`, `GET /api/v1/events`, `GET/POST /api/v1/applications`
- **Automated Tests**: `apps/api/tests/test_r3_live_and_matching.py`, `apps/api/tests/test_events_unittest.py`, `apps/web/tests/components/events-page.test.tsx`, `apps/web/tests/e2e/app-flows-and-events.spec.ts`
- **Screenshots**: `docs/screenshots/events-en.png`
- **Verified Behavior**: Live Remotive/Adzuna job sync + deduplication, persistent application status tracking, and 7 verified free public event feeds (`Techsnap`, `OpenHackathons`, `Hackalendar`, `Codeforces`, `CodeChef`, `HackClub`, `Devpost`) with graceful fallback.
