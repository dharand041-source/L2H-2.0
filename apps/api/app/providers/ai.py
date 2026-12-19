"""
AI provider interface and deterministic skill-gap utilities for the FastAPI backend.

Defines `AIProvider` so LLM vendors stay decoupled from domain endpoints, plus
`compute_deterministic_skill_gaps()` which calculates skill gaps honestly from recorded
levels (`L0`–`L5`) without inventing proficiency data.
"""

from abc import abstractmethod
from typing import List, Dict, Any, Optional
from uuid import UUID
import json
import httpx
from app.providers.base import BaseProvider
from app.core.config import settings
from app.core.i18n import get_ai_language_instruction, normalize_locale, t_backend
from app.schemas.domain_schemas import (
    DifficultyLevel,
    EligibilityReport,
    EligibilityFactor,
    SkillGapRead,
)


class AIProvider(BaseProvider):
    """Core intelligence provider interface, decoupled from underlying LLM vendors."""

    @abstractmethod
    async def analyze_skill_gaps(
        self,
        user_skills: List[Dict[str, Any]],
        required_skills: List[Dict[str, Any]],
    ) -> List[SkillGapRead]:
        """Weighted gap analysis between candidate skills and target role requirements."""
        pass

    @abstractmethod
    async def generate_question_variation(
        self,
        skill_name: str,
        difficulty: DifficultyLevel,
        concept: str,
        excluded_prompts: List[str],
    ) -> Optional[Dict[str, Any]]:
        """Generate a validated question variant ensuring non-repetition."""
        pass

    @abstractmethod
    async def evaluate_interview_response(
        self,
        question_text: str,
        candidate_answer: str,
        target_role: str,
        level: DifficultyLevel,
    ) -> Dict[str, Any]:
        """Multi-factor interview answer evaluation across correctness, communication, and structure."""
        pass

    @abstractmethod
    async def match_job_eligibility(
        self,
        user_profile: Dict[str, Any],
        job_spec: Dict[str, Any],
    ) -> EligibilityReport:
        """Deterministic requirement verification with explainable match factors."""
        pass


def _level_num(lvl: str) -> int:
    try:
        return int(str(lvl).upper().replace("L", ""))
    except Exception:
        return 0


def compute_deterministic_skill_gaps(
    user_skills: List[Dict[str, Any]],
    required_skills: List[Dict[str, Any]],
    locale: Optional[str] = "en",
) -> List[SkillGapRead]:
    """Compute quantitative skill gaps without fabricating mastery."""
    loc = normalize_locale(locale)
    user_map = {str(s.get("name", "")).lower().strip(): s for s in user_skills}
    gaps: List[SkillGapRead] = []
    for idx, req in enumerate(required_skills):
        name = str(req.get("name", f"Skill {idx + 1}"))
        req_lvl = str(req.get("required_level", "L3"))
        cur = user_map.get(name.lower().strip(), {})
        cur_lvl = str(cur.get("current_level", "L0"))
        diff = max(0, _level_num(req_lvl) - _level_num(cur_lvl))
        priority = (
            "CRITICAL" if diff >= 2 else ("HIGH" if diff == 1 else "SATISFIED")
        )
        gaps.append(
            SkillGapRead(
                skill_id=UUID(req.get("skill_id") or f"40000000-0000-0000-0000-{idx+1:012d}"),
                skill_name=name,
                required_level=DifficultyLevel(req_lvl if req_lvl in DifficultyLevel.__members__ else "L3"),
                current_level=DifficultyLevel(cur_lvl if cur_lvl in DifficultyLevel.__members__ else "L0"),
                gap_steps=diff,
                priority=priority,
                recommended_action=(
                    t_backend("gap_action", loc, skill=name, level=req_lvl)
                    if diff > 0
                    else t_backend("maintain_action", loc, skill=name, level=cur_lvl)
                ),
            )
        )
    return gaps


class GeminiAIAdapter(AIProvider):
    """Production Google Gemini REST adapter using server-side GEMINI_API_KEY."""

    def __init__(self, api_key: str, model: str = "gemini-2.0-flash"):
        self.api_key = api_key
        self.model = model

    @property
    def provider_name(self) -> str:
        return "GEMINI"

    async def health_check(self) -> bool:
        return bool(self.api_key)

    async def _generate_text(self, system_prompt: str, user_prompt: str) -> str:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.model}:generateContent?key={self.api_key}"
        )
        payload = {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": {"temperature": 0.4, "maxOutputTokens": 900},
        }
        async with httpx.AsyncClient(timeout=15.0) as client:
            res = await client.post(url, json=payload)
            res.raise_for_status()
            data = res.json()
            parts = (
                data.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [])
            )
            return "".join(p.get("text", "") for p in parts).strip()

    async def chat_coach(self, system_prompt: str, user_prompt: str) -> str:
        return await self._generate_text(system_prompt, user_prompt)

    async def analyze_skill_gaps(
        self,
        user_skills: List[Dict[str, Any]],
        required_skills: List[Dict[str, Any]],
    ) -> List[SkillGapRead]:
        return compute_deterministic_skill_gaps(user_skills, required_skills)

    async def generate_question_variation(
        self,
        skill_name: str,
        difficulty: DifficultyLevel,
        concept: str,
        excluded_prompts: List[str],
        locale: Optional[str] = "en",
    ) -> Optional[Dict[str, Any]]:
        lang_instruction = get_ai_language_instruction(locale)
        prompt = (
            f"Generate 1 original multiple-choice assessment question as strict JSON with keys "
            f"prompt, options (4 items), correct_answer, explanation for skill '{skill_name}', "
            f"concept '{concept}', difficulty '{difficulty.value}'. Avoid: {excluded_prompts[:5]}. "
            f"{lang_instruction}"
        )
        raw = await self._generate_text("Return valid JSON only without markdown fences.", prompt)
        try:
            return json.loads(raw)
        except Exception:
            return None

    async def evaluate_interview_response(
        self,
        question_text: str,
        candidate_answer: str,
        target_role: str,
        level: DifficultyLevel,
        locale: Optional[str] = "en",
    ) -> Dict[str, Any]:
        loc = normalize_locale(locale)
        lang_instruction = get_ai_language_instruction(loc)
        sys_prompt = (
            "Evaluate the candidate interview answer strictly and fairly. Return JSON with keys: "
            "technical_correctness_score (0-100), communication_score (0-100), "
            "problem_solving_score (0-100), structural_clarity_score (0-100), overall_score (0-100), "
            "strengths (string[]), areas_for_improvement (string[]), detailed_report (string). "
            f"{lang_instruction}"
        )
        user_prompt = (
            f"Target Role: {target_role}\nDifficulty: {level.value}\n"
            f"Question: {question_text}\nCandidate Answer: {candidate_answer}"
        )
        raw = await self._generate_text(sys_prompt, user_prompt)
        try:
            parsed = json.loads(raw.strip().removeprefix("```json").removesuffix("```").strip())
            parsed["disclaimer"] = t_backend("interview_disclaimer", loc)
            parsed["ai_powered"] = True
            parsed["locale"] = loc
            return parsed
        except Exception:
            return {
                "overall_score": 0.0,
                "detailed_report": raw,
                "ai_powered": True,
                "locale": loc,
                "disclaimer": t_backend("interview_disclaimer", loc),
            }

    async def match_job_eligibility(
        self,
        user_profile: Dict[str, Any],
        job_spec: Dict[str, Any],
    ) -> EligibilityReport:
        return compute_deterministic_eligibility(user_profile, job_spec)


def compute_deterministic_eligibility(
    user_profile: Dict[str, Any],
    job_spec: Dict[str, Any],
    locale: Optional[str] = "en",
) -> EligibilityReport:
    loc = normalize_locale(locale)
    user_skills = {str(s).lower().strip() for s in user_profile.get("skills", [])}
    req_skills = [str(s) for s in job_spec.get("required_skills", [])]
    matched = [s for s in req_skills if s.lower().strip() in user_skills]
    missing = [s for s in req_skills if s.lower().strip() not in user_skills]
    ratio = (len(matched) / len(req_skills) * 100.0) if req_skills else 0.0
    status = "ELIGIBLE" if ratio >= 80 else ("POSSIBLY_ELIGIBLE" if ratio >= 50 else "REQUIREMENTS_MISSING")
    return EligibilityReport(
        opportunity_id=UUID(str(job_spec.get("id") or "80000000-0000-0000-0000-000000000001")),
        user_id=UUID(str(user_profile.get("id") or "00000000-0000-0000-0000-000000000002")),
        status=status,
        match_score=round(ratio, 1),
        matched_skills=matched,
        missing_skills=missing,
        explainable_factors=[
            EligibilityFactor(
                factor="Required Skills Coverage",
                verdict="STRONG" if ratio >= 80 else ("PARTIAL" if ratio >= 40 else "MISSING"),
                notes=t_backend("eligibility_notes", loc, matched=len(matched), total=len(req_skills)),
            )
        ],
    )


def get_configured_ai_provider() -> Optional[GeminiAIAdapter]:
    if settings.GEMINI_API_KEY:
        return GeminiAIAdapter(api_key=settings.GEMINI_API_KEY)
    return None


class MockAIAdapter(AIProvider):
    """Deterministic adapter for CI/CD unit tests without external API keys."""

    @property
    def provider_name(self) -> str:
        return "MOCK_AI"

    async def health_check(self) -> bool:
        return True

    async def analyze_skill_gaps(
        self,
        user_skills: List[Dict[str, Any]],
        required_skills: List[Dict[str, Any]],
    ) -> List[SkillGapRead]:
        return compute_deterministic_skill_gaps(user_skills, required_skills)

    async def generate_question_variation(
        self,
        skill_name: str,
        difficulty: DifficultyLevel,
        concept: str,
        excluded_prompts: List[str],
    ) -> Optional[Dict[str, Any]]:
        return None

    async def evaluate_interview_response(
        self,
        question_text: str,
        candidate_answer: str,
        target_role: str,
        level: DifficultyLevel,
        locale: Optional[str] = "en",
    ) -> Dict[str, Any]:
        loc = normalize_locale(locale)
        return {
            "technical_correctness_score": 85.0,
            "communication_score": 80.0,
            "problem_solving_score": 88.0,
            "structural_clarity_score": 82.0,
            "overall_score": 84.0,
            "strengths": [
                t_backend("mock_strength_1", loc),
                t_backend("mock_strength_2", loc),
            ],
            "areas_for_improvement": [t_backend("mock_improve_1", loc)],
            "detailed_report": t_backend("mock_report", loc),
            "locale": loc,
            "disclaimer": t_backend("interview_disclaimer", loc),
        }

    async def match_job_eligibility(
        self,
        user_profile: Dict[str, Any],
        job_spec: Dict[str, Any],
    ) -> EligibilityReport:
        return compute_deterministic_eligibility(user_profile, job_spec)
