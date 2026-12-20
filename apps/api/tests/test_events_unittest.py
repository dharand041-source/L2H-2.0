import asyncio
import os
import sys
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import AsyncMock, patch

import httpx

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

_TMP_DB = Path(tempfile.gettempdir()) / f"l2h_events_test_{os.getpid()}.db"
os.environ["L2H_R2_DB_PATH"] = str(_TMP_DB)
os.environ.setdefault("L2H_REQUIRE_AUTH", "0")

from fastapi.testclient import TestClient

from app.main import app
from app.services.event_connectors import (
    BaseEventConnector,
    BrabbleConnector,
    CodeChefConnector,
    CodeforcesConnector,
    DevpostConnector,
    HackalendarConnector,
    HackClubConnector,
    NormalizedEvent,
    OpenHackathonsConnector,
    SourceSyncStatus,
    TechsnapConnector,
    deduplicate_events,
    normalize_generic_event_record,
)
from app.services.event_recommender import (
    ROLE_EVENT_PROFILES,
    infer_event_roles_and_skills,
    score_event_for_role,
)
from app.services.event_service import EventAggregationService, event_service

TODAY = date(2026, 12, 20)
FUTURE = (TODAY + timedelta(days=15)).isoformat()
FUTURE_SOON = (TODAY + timedelta(days=3)).isoformat()
PAST = (TODAY - timedelta(days=5)).isoformat()


def _make_sample_event(
    event_id: str,
    title: str,
    description: str,
    source_name: str = "Techsnap",
    url: str = "https://example.org/event",
    skills: list[str] | None = None,
    categories: list[str] | None = None,
    event_type: str = "HACKATHON",
    start_date: str = FUTURE,
) -> NormalizedEvent:
    ev = NormalizedEvent(
        event_id=event_id,
        title=title,
        description=description,
        organizer="L2H Test Org",
        event_type=event_type,
        categories=categories or [],
        required_skills=skills or [],
        start_date=start_date,
        end_date=start_date,
        registration_deadline=start_date,
        event_mode="ONLINE",
        is_free=True,
        registration_url=url,
        source_name=source_name,
        source_event_id=event_id,
        source_references=[{"source_name": source_name, "source_event_id": event_id, "url": url}],
        status="UPCOMING",
    )
    roles, enriched_skills = infer_event_roles_and_skills(ev)
    ev.related_roles = roles
    ev.required_skills = enriched_skills
    return ev


class _MockConnector(BaseEventConnector):
    def __init__(self, source_name: str, events: list[NormalizedEvent], status: str = "OK", error: str | None = None):
        self.source_name = source_name
        self._events = events
        self._status = status
        self._error = error

    async def fetch_events(self, today=None):
        if self._status == "RAISE":
            raise RuntimeError("Simulated connector crash")
        return self._events, SourceSyncStatus(
            source_name=self.source_name,
            status=self._status,
            fetched_count=len(self._events),
            valid_count=len(self._events) if self._status == "OK" else 0,
            last_synced_at="2026-12-20T00:00:00Z",
            error=self._error,
        )


class TestEventsNormalizationAndDeduplication(unittest.TestCase):
    def test_normalization_handles_quality_edge_cases(self):
        # Expired event is excluded
        expired = normalize_generic_event_record(
            {"title": "Old Hackathon", "apply_url": "https://example.com/old", "start_date": PAST},
            source_name="Techsnap",
            today=TODAY,
        )
        self.assertIsNone(expired)

        # Invalid URL is rejected
        bad_url = normalize_generic_event_record(
            {"title": "No URL Hack", "apply_url": "ftp://invalid-link", "start_date": FUTURE},
            source_name="Techsnap",
            today=TODAY,
        )
        self.assertIsNone(bad_url)

        # Missing title rejected
        no_title = normalize_generic_event_record(
            {"title": " ", "apply_url": "https://example.com/x", "start_date": FUTURE},
            source_name="Techsnap",
            today=TODAY,
        )
        self.assertIsNone(no_title)

        # Registration closed marked properly when deadline < today while start_date >= today
        closed = normalize_generic_event_record(
            {
                "title": "Closed Registration Hack",
                "apply_url": "https://example.com/closed",
                "start_date": FUTURE,
                "application_deadline": PAST,
            },
            source_name="Techsnap",
            today=TODAY,
        )
        self.assertIsNotNone(closed)
        assert closed is not None
        self.assertEqual(closed.status, "REGISTRATION_CLOSED")

        # Missing description, skills, location, and bad date format do not crash
        sparse = normalize_generic_event_record(
            {
                "title": "Sparse Open Event",
                "apply_url": "https://example.com/sparse",
                "start_date": "not-a-date",
                "skills": None,
                "city": None,
            },
            source_name="Techsnap",
            today=TODAY,
        )
        self.assertIsNotNone(sparse)
        assert sparse is not None
        self.assertIsNone(sparse.start_date)
        self.assertEqual(sparse.required_skills, [])
        self.assertEqual(sparse.event_mode, "ONLINE")

    def test_deduplication_merges_cross_provider_duplicates_and_keeps_distinct(self):
        ev1 = _make_sample_event(
            "ts-1",
            "Global AI Hackathon 2026",
            "Build LLM and Python apps",
            source_name="Techsnap",
            url="https://techsnap.in/hackathons/global-ai",
        )
        ev2 = _make_sample_event(
            "br-1",
            "Global AI Hackathon 2026",
            "Build LLM and Python apps with teams",
            source_name="Brabble",
            url="https://devpost.com/global-ai-2026",
        )
        ev3 = _make_sample_event(
            "br-2",
            "National Cybersecurity CTF 2026",
            "Network security & vulnerability challenge",
            source_name="Brabble",
            url="https://ctf.example.org/2026",
        )
        deduped = deduplicate_events([ev1, ev2, ev3])
        self.assertEqual(len(deduped), 2)
        ai_evt = deduped[0]
        self.assertEqual(len(ai_evt.source_references), 2)
        # Direct organizer/devpost link preferred over aggregator link
        self.assertEqual(ai_evt.registration_url, "https://devpost.com/global-ai-2026")


class TestAll17RolesRecommendationEngine(unittest.TestCase):
    ROLE_TEST_CASES = {
        "data-analyst": ("SQL & BI Analytics Hackathon", "Build Power BI dashboards, SQL queries, and pandas data analytics."),
        "machine-learning-engineer": ("Deep Learning & PyTorch Challenge", "Train Scikit-Learn and PyTorch machine learning models."),
        "genai-automation-specialist": ("GenAI Agentic RAG Hackathon", "Build LLM agents with LangChain, Gemini, and prompt engineering."),
        "full-stack-developer": ("Full-Stack Web App Sprint", "Ship React, JavaScript, Node.js, FastAPI, and PostgreSQL web apps."),
        "frontend-developer": ("React & Next.js UI Hackathon", "Build accessible TypeScript and Tailwind frontend interfaces."),
        "backend-developer": ("Distributed Backend API Challenge", "Build scalable FastAPI, Python, REST API, Docker, and PostgreSQL microservices."),
        "devops-platform-engineer": ("Cloud Kubernetes & CI/CD Workshop", "Deploy containers with Docker, Kubernetes, Terraform, and AWS."),
        "ui-ux-designer": ("Product Design & Figma Designathon", "Create Figma wireframes, prototypes, and user research flows."),
        "graphic-brand-designer": ("Brand Identity & Visual Design Jam", "Design typography, illustration, and graphic brand systems in Illustrator."),
        "content-creator-video-editor": ("Creator Storytelling & Video Editing Fest", "Produce reels, storytelling scripts, and Premiere Pro video edits."),
        "technical-product-manager": ("APM Product Ideathon & PRD Sprint", "Define product roadmaps, PRDs, A/B testing, and MVP pitches."),
        "digital-marketing-specialist": ("Growth & SEO Digital Marketing Case", "Run SEO, SEM, Google Analytics, and performance marketing campaigns."),
        "business-product-analyst": ("Business Strategy & Product KPI Case", "Analyze product KPIs, SQL metrics, and business case studies."),
        "growth-operations-associate": ("Startup Growth & Operations Challenge", "Scale CRM automation, operations processes, and startup growth."),
        "cybersecurity-architect": ("National Cybersecurity CTF", "Solve network security, penetration testing, OWASP, and SOC threat detection."),
        "qa-automation-tester": ("Playwright & QA Test Automation Bash", "Write Playwright, Selenium, Pytest, and API testing suites."),
        "iot-embedded-engineer": ("Embedded IoT & Robotics Hackathon", "Program ESP32, Arduino, MQTT sensors, and embedded firmware."),
    }

    def test_all_17_roles_rank_relevant_events_above_irrelevant(self):
        self.assertEqual(len(self.ROLE_TEST_CASES), 17)
        self.assertTrue(set(self.ROLE_TEST_CASES.keys()).issubset(set(ROLE_EVENT_PROFILES.keys())))

        unrelated = _make_sample_event(
            "unrelated-pottery",
            "Traditional Pottery & Clay Workshop",
            "Hands-on ceramic wheel throwing and kiln firing techniques.",
            skills=[],
            categories=["crafts"],
        )

        for role_slug, (title, desc) in self.ROLE_TEST_CASES.items():
            relevant = _make_sample_event(f"rel-{role_slug}", title, desc)
            rel_score = score_event_for_role(relevant, role_slug=role_slug, locale="en")
            irr_score = score_event_for_role(unrelated, role_slug=role_slug, locale="en")
            self.assertGreater(
                rel_score.score,
                irr_score.score,
                f"Role {role_slug} failed to rank relevant event higher ({rel_score.score} vs {irr_score.score})",
            )
            self.assertTrue(rel_score.is_recommended, f"Role {role_slug} should recommend relevant event")
            self.assertFalse(irr_score.is_recommended, f"Role {role_slug} should NOT recommend unrelated event")
            self.assertIn(ROLE_EVENT_PROFILES[role_slug]["title"], rel_score.explanation)

            # Verify Telugu & Hindi explanations also work cleanly
            te_score = score_event_for_role(relevant, role_slug=role_slug, locale="te")
            hi_score = score_event_for_role(relevant, role_slug=role_slug, locale="hi")
            self.assertNotEqual(te_score.explanation, rel_score.explanation)
            self.assertNotEqual(hi_score.explanation, rel_score.explanation)


class TestConnectorsAndFailureResilience(unittest.TestCase):
    def test_techsnap_brabble_and_open_hackathons_connectors_with_mocked_http(self):
        techsnap_payload = {
            "items": [
                {
                    "title": "React Web Sprint",
                    "apply_url": "https://reactsprint.dev",
                    "start_date": FUTURE,
                    "mode": "online",
                    "free": True,
                    "organiser": "React Guild",
                }
            ]
        }
        brabble_payload = {
            "listings": [
                {
                    "title": "Cybersecurity CTF Finals",
                    "url": "https://brabble.ai/ctf-finals",
                    "start_date": FUTURE,
                    "mode": "online",
                    "free": True,
                }
            ]
        }
        oh_payload = {
            "events": [
                {
                    "title": "GPU & AI Science Hackathon",
                    "url": "https://www.openhackathons.org/gpu-ai",
                    "start_date": FUTURE,
                    "mode": "online",
                    "free": True,
                }
            ]
        }

        def make_client_factory(data_obj, status_code=200):
            class _FakeResp:
                def __init__(self):
                    self.status_code = status_code

                def raise_for_status(self):
                    if self.status_code >= 400:
                        raise httpx.HTTPStatusError("err", request=None, response=None)

                def json(self):
                    return data_obj

            class _FakeAsyncClient:
                def __init__(self, *a, **kw):
                    pass

                async def __aenter__(self):
                    return self

                async def __aexit__(self, *a):
                    return False

                async def get(self, *a, **kw):
                    return _FakeResp()

            return _FakeAsyncClient

        with patch("app.services.event_connectors.httpx.AsyncClient", make_client_factory(techsnap_payload)):
            ev_ts, st_ts = asyncio.run(TechsnapConnector().fetch_events(today=TODAY))
            self.assertEqual(st_ts.status, "OK")
            self.assertEqual(len(ev_ts), 2)

        with patch("app.services.event_connectors.httpx.AsyncClient", make_client_factory(brabble_payload)):
            ev_br, st_br = asyncio.run(BrabbleConnector(api_key="brbl_test").fetch_events(today=TODAY))
            self.assertEqual(st_br.status, "OK")
            self.assertEqual(len(ev_br), 3)

        with patch("app.services.event_connectors.httpx.AsyncClient", make_client_factory(brabble_payload, status_code=401)):
            ev_auth, st_auth = asyncio.run(BrabbleConnector(api_key="bad_key").fetch_events(today=TODAY))
            self.assertEqual(st_auth.status, "AUTH_ERROR")
            self.assertEqual(ev_auth, [])

        with patch("app.services.event_connectors.httpx.AsyncClient", make_client_factory(oh_payload)):
            ev_oh, st_oh = asyncio.run(OpenHackathonsConnector(feed_url="https://example.org/oh.json").fetch_events(today=TODAY))
            self.assertEqual(st_oh.status, "OK")
            self.assertEqual(len(ev_oh), 1)

    def test_timeout_invalid_json_one_source_down_and_all_sources_down(self):
        class _TimeoutClient:
            def __init__(self, *a, **kw):
                pass

            async def __aenter__(self):
                return self

            async def __aexit__(self, *a):
                return False

            async def get(self, *a, **kw):
                raise httpx.TimeoutException("Timed out")

        with patch("app.services.event_connectors.httpx.AsyncClient", _TimeoutClient):
            ev_t, st_t = asyncio.run(TechsnapConnector().fetch_events(today=TODAY))
            self.assertEqual(st_t.status, "TIMEOUT")
            self.assertEqual(ev_t, [])

        # One source fails, another succeeds -> service continues working
        ok_ev = _make_sample_event("ok-1", "Backend Python Hackathon", "FastAPI and SQL sprint", start_date=FUTURE_SOON)
        svc = EventAggregationService(
            connectors=[
                _MockConnector("Techsnap", [ok_ev], status="OK"),
                _MockConnector("Brabble", [], status="RAISE"),
                _MockConnector("OpenHackathons", [], status="TIMEOUT", error="Timed out"),
            ]
        )
        res = asyncio.run(svc.query_events(role_id="backend-developer", today=TODAY))
        self.assertEqual(res["total"], 1)
        self.assertEqual(res["events"][0]["title"], "Backend Python Hackathon")

        # If Techsnap subsequently fails, cached event is preserved with using_cached=True
        svc.connectors[0] = _MockConnector("Techsnap", [], status="ERROR", error="Upstream 503")
        cached_res = asyncio.run(svc.query_events(role_id="backend-developer", today=TODAY))
        self.assertEqual(cached_res["total"], 1)
        asyncio.run(svc.refresh_if_needed(force_refresh=True, today=TODAY))
        ts_status = next(s for s in svc.get_source_statuses() if s["source_name"] == "Techsnap")
        self.assertTrue(ts_status["using_cached"])

        # All sources unavailable -> empty list, no crash
        down_svc = EventAggregationService(
            connectors=[
                _MockConnector("Techsnap", [], status="ERROR", error="Down"),
                _MockConnector("Brabble", [], status="UNCONFIGURED", error="Missing key"),
            ]
        )
        down_res = asyncio.run(down_svc.query_events(role_id="full-stack-developer", today=TODAY))
        self.assertEqual(down_res["total"], 0)
        self.assertEqual(down_res["events"], [])


class TestEventsFastApiEndpoints(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_events_endpoints_end_to_end_with_mocked_connectors(self):
        sample_hack = _make_sample_event(
            "h1",
            "Full-Stack React & Python Hackathon",
            "Build web apps with React, JavaScript, FastAPI, and PostgreSQL.",
            event_type="HACKATHON",
            start_date=FUTURE_SOON,
            url="https://example.org/h1",
        )
        sample_work = _make_sample_event(
            "w1",
            "SQL & Data Analytics Workshop",
            "Hands-on SQL and pandas workshop.",
            event_type="WORKSHOP",
            start_date=FUTURE,
            url="https://example.org/w1",
        )
        sample_comp = _make_sample_event(
            "c1",
            "Cybersecurity CTF Competition",
            "Network security and penetration testing competition.",
            event_type="COMPETITION",
            start_date=FUTURE,
            url="https://example.org/c1",
        )
        event_service.connectors = [
            _MockConnector("Techsnap", [sample_hack, sample_work, sample_comp], status="OK"),
        ]
        event_service.clear_cache()

        res_all = self.client.get("/api/v1/events?role_id=full-stack-developer", headers={"X-L2H-Locale": "te"})
        self.assertEqual(res_all.status_code, 200)
        data_all = res_all.json()
        self.assertEqual(data_all["total"], 3)
        self.assertEqual(data_all["locale"], "te")
        self.assertEqual(data_all["events"][0]["event_id"], "h1")

        res_hack = self.client.get("/api/v1/events/hackathons")
        self.assertEqual(res_hack.status_code, 200)
        self.assertEqual(res_hack.json()["total"], 1)

        res_work = self.client.get("/api/v1/events/workshops")
        self.assertEqual(res_work.status_code, 200)
        self.assertEqual(res_work.json()["total"], 1)

        res_comp = self.client.get("/api/v1/events/competitions")
        self.assertEqual(res_comp.status_code, 200)
        self.assertEqual(res_comp.json()["total"], 1)

        res_rec = self.client.get("/api/v1/events/recommended?role_id=cybersecurity-architect")
        self.assertEqual(res_rec.status_code, 200)
        self.assertEqual(res_rec.json()["events"][0]["event_id"], "c1")

        res_filters = self.client.get("/api/v1/events/filters")
        self.assertEqual(res_filters.status_code, 200)
        self.assertEqual(len(res_filters.json()["roles"]), 17)

        res_sources = self.client.get("/api/v1/events/sources/status")
        self.assertEqual(res_sources.status_code, 200)
        self.assertEqual(res_sources.json()["sources"][0]["status"], "OK")

        res_detail = self.client.get("/api/v1/events/h1")
        self.assertEqual(res_detail.status_code, 200)
        self.assertEqual(res_detail.json()["title"], "Full-Stack React & Python Hackathon")

        res_404 = self.client.get("/api/v1/events/non-existent-id")
        self.assertEqual(res_404.status_code, 404)

    def test_additional_free_connectors_with_mocked_http(self):
        async def _fake_get(url: str, **kwargs):
            if "hackalendar" in url:
                return _FakeResponse(
                    200,
                    {
                        "data": [
                            {
                                "id": "hk-1",
                                "name": "EU AI Builders Hackathon",
                                "url": "https://hackalendar.com/e/eu-ai",
                                "start_date": FUTURE,
                                "end_date": FUTURE,
                                "mode": "online",
                            }
                        ]
                    },
                )
            if "codeforces.com" in url:
                return _FakeResponse(
                    200,
                    {
                        "status": "OK",
                        "result": [
                            {
                                "id": 9999,
                                "name": "Codeforces Round 999",
                                "type": "CF",
                                "phase": "BEFORE",
                                "durationSeconds": 7200,
                                "startTimeSeconds": int(
                                    (date.today() + timedelta(days=5)).strftime("%s")
                                )
                                if sys.platform != "win32"
                                else 1893456000,
                            }
                        ],
                    },
                )
            if "codechef.com" in url:
                return _FakeResponse(
                    200,
                    {
                        "present_contests": [],
                        "future_contests": [
                            {
                                "contest_id": "cc-1",
                                "contest_code": "START200",
                                "contest_name": "Starters 200",
                                "contest_start_date_iso": f"{FUTURE}T20:00:00+05:30",
                                "contest_end_date_iso": f"{FUTURE}T22:00:00+05:30",
                            }
                        ],
                    },
                )
            if "hackclub.com" in url:
                return _FakeResponse(
                    200,
                    [
                        {
                            "id": "hc-1",
                            "name": "Student Web Hack",
                            "website": "https://hackclub.com/events/hc-1",
                            "start": f"{FUTURE}T10:00:00Z",
                            "end": f"{FUTURE}T18:00:00Z",
                            "virtual": True,
                        }
                    ],
                )
            if "devpost.com" in url:
                return _FakeResponse(
                    200,
                    {
                        "hackathons": [
                            {
                                "id": 77,
                                "title": "Global GenAI Devpost",
                                "url": "https://global-genai.devpost.com/",
                                "displayed_location": {"location": "Online"},
                                "open_state": "open",
                                "submission_period_dates": "Dec 20 - Dec 30, 2026",
                                "themes": [{"name": "AI"}],
                            }
                        ]
                    },
                )
            return _FakeResponse(404, {})

        class _FakeResponse:
            def __init__(self, status_code: int, payload):
                self.status_code = status_code
                self._payload = payload

            def json(self):
                return self._payload

            def raise_for_status(self):
                if self.status_code >= 400:
                    raise httpx.HTTPStatusError(
                        f"HTTP {self.status_code}",
                        request=httpx.Request("GET", "https://example.org"),
                        response=httpx.Response(self.status_code),
                    )

        class _FakeAsyncClient:
            def __init__(self, *args, **kwargs):
                pass

            async def __aenter__(self):
                return self

            async def __aexit__(self, exc_type, exc, tb):
                return False

            async def get(self, url, **kwargs):
                return await _fake_get(url, **kwargs)

        with patch("app.services.event_connectors.httpx.AsyncClient", _FakeAsyncClient):
            for conn, expected_type in (
                (HackalendarConnector(), "HACKATHON"),
                (CodeforcesConnector(), "COMPETITION"),
                (CodeChefConnector(), "COMPETITION"),
                (HackClubConnector(), "HACKATHON"),
                (DevpostConnector(), "HACKATHON"),
            ):
                evs, st = asyncio.run(conn.fetch_events(today=TODAY))
                self.assertEqual(st.status, "OK", msg=conn.source_name)
                self.assertEqual(st.http_status, 200, msg=conn.source_name)
                self.assertGreaterEqual(len(evs), 1, msg=conn.source_name)
                self.assertEqual(evs[0].event_type, expected_type, msg=conn.source_name)


if __name__ == "__main__":
    unittest.main()
