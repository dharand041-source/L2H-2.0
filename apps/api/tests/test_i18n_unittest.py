import asyncio
import os
import sys
import tempfile
import unittest
from pathlib import Path
from uuid import UUID

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

_TMP_DB = Path(tempfile.gettempdir()) / f"l2h_i18n_test_{os.getpid()}.db"
os.environ["L2H_R2_DB_PATH"] = str(_TMP_DB)
os.environ.setdefault("L2H_REQUIRE_AUTH", "0")

from fastapi.testclient import TestClient

from app.core.i18n import (
    DEFAULT_LOCALE,
    SUPPORTED_LOCALES,
    get_ai_language_instruction,
    normalize_locale,
    resolve_request_locale,
    t_backend,
)
from app.main import app
from app.providers.ai import MockAIAdapter, compute_deterministic_eligibility, compute_deterministic_skill_gaps
from app.schemas.domain_schemas import DifficultyLevel


class TestFastApiMultilingualSupport(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_locale_validation_and_resolution(self):
        self.assertEqual(SUPPORTED_LOCALES, ("en", "te", "hi"))
        self.assertEqual(DEFAULT_LOCALE, "en")
        self.assertEqual(normalize_locale("te-IN,te;q=0.9"), "te")
        self.assertEqual(normalize_locale("hi_IN"), "hi")
        self.assertEqual(normalize_locale("fr"), "en")
        self.assertEqual(normalize_locale(None), "en")

        self.assertEqual(resolve_request_locale("te", "hi", "en"), "te")
        self.assertEqual(resolve_request_locale(None, "hi", "en"), "hi")
        self.assertEqual(resolve_request_locale(None, None, "te-IN,te;q=0.9"), "te")
        self.assertEqual(resolve_request_locale("es", None, None), "en")

    def test_ai_language_instructions_preserve_schema_contract(self):
        te_inst = get_ai_language_instruction("te")
        hi_inst = get_ai_language_instruction("hi")
        en_inst = get_ai_language_instruction("invalid")
        self.assertIn("Telugu", te_inst)
        self.assertIn("existing API response schema", te_inst)
        self.assertIn("Hindi", hi_inst)
        self.assertIn("English", en_inst)

    def test_deterministic_helpers_localize_without_mutating_schema(self):
        user_skills = [{"name": "Python", "current_level": "L1"}]
        req_skills = [{"name": "Python", "required_level": "L3"}]
        te_gaps = compute_deterministic_skill_gaps(user_skills, req_skills, locale="te")
        hi_gaps = compute_deterministic_skill_gaps(user_skills, req_skills, locale="hi")

        self.assertEqual(len(te_gaps), 1)
        self.assertEqual(te_gaps[0].skill_name, "Python")
        self.assertEqual(te_gaps[0].gap_steps, 2)
        self.assertIn("Python", te_gaps[0].recommended_action)
        self.assertNotEqual(te_gaps[0].recommended_action, hi_gaps[0].recommended_action)

        elig_te = compute_deterministic_eligibility(
            {"skills": ["JavaScript", "SQL"]},
            {"id": str(UUID("80000000-0000-0000-0000-000000000001")), "required_skills": ["JavaScript", "React", "SQL"]},
            locale="te",
        )
        self.assertEqual(elig_te.matched_skills, ["JavaScript", "SQL"])
        self.assertIn("3", elig_te.explainable_factors[0].notes)

    def test_skills_analysis_endpoint_respects_locale_headers(self):
        payload = {
            "user_id": "00000000-0000-0000-0000-000000000002",
            "target_role_id": "50000000-0000-0000-0000-000000000001",
            "target_role_name": "Full Stack Developer",
            "user_skills": [{"name": "Python", "current_level": "L1"}],
            "required_skills": [{"name": "Python", "required_level": "L3"}],
        }
        res_te = self.client.post("/api/v1/skills/analysis", json=payload, headers={"X-L2H-Locale": "te"})
        res_hi = self.client.post("/api/v1/skills/analysis", json=payload, headers={"X-L2H-Locale": "hi"})
        res_bad = self.client.post("/api/v1/skills/analysis", json=payload, headers={"X-L2H-Locale": "ja"})

        self.assertEqual(res_te.status_code, 200)
        self.assertEqual(res_hi.status_code, 200)
        self.assertEqual(res_bad.status_code, 200)
        self.assertEqual(res_bad.json()["gaps"][0]["recommended_action"], t_backend("gap_action", "en", skill="Python", level="L3"))
        self.assertEqual(res_te.json()["gaps"][0]["recommended_action"], t_backend("gap_action", "te", skill="Python", level="L3"))
        self.assertEqual(res_hi.json()["gaps"][0]["recommended_action"], t_backend("gap_action", "hi", skill="Python", level="L3"))

    def test_learning_profile_and_interview_locale_endpoints(self):
        res_te = self.client.get(
            "/api/v1/learning/recommendations?role_slug=python-developer",
            headers={"X-L2H-Locale": "te"},
        )
        self.assertEqual(res_te.status_code, 200)
        body_te = res_te.json()
        self.assertEqual(body_te["locale"], "te")
        self.assertGreater(len(body_te["recommendations"]), 0)

        prof_hi = self.client.get("/api/v1/profile/unified", headers={"X-L2H-Locale": "hi"})
        self.assertEqual(prof_hi.status_code, 200)
        self.assertEqual(prof_hi.json()["locale"], "hi")
        self.assertTrue(prof_hi.json()["next_action"]["title"])

        eval_te = self.client.post(
            "/api/v1/interview/evaluate",
            headers={"X-L2H-Locale": "te"},
            json={
                "role_slug": "python-developer",
                "interview_type": "FULL_MOCK",
                "stage_level": "Full Mock",
                "answers": [
                    {
                        "question_id": "int-beg-1",
                        "prompt": "Explain list vs dict",
                        "answer_text": "Lists keep index order while dictionaries provide O(1) hash key-value lookup for mutable collections.",
                    }
                ],
            },
        )
        self.assertEqual(eval_te.status_code, 200)
        self.assertEqual(eval_te.json()["locale"], "te")
        self.assertIn("ఇంటర్వ్యూ", eval_te.json()["feedback_summary"])

    def test_mock_ai_adapter_interview_locale(self):
        adapter = MockAIAdapter()
        eval_hi = asyncio.run(
            adapter.evaluate_interview_response(
                "Explain REST APIs", "Stateless HTTP endpoints.", "Backend Developer", DifficultyLevel.L2, locale="hi"
            )
        )
        self.assertEqual(eval_hi["locale"], "hi")
        self.assertEqual(eval_hi["disclaimer"], t_backend("interview_disclaimer", "hi"))


if __name__ == "__main__":
    unittest.main()
