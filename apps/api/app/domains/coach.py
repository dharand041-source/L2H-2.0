from fastapi import APIRouter, Header
from pydantic import BaseModel
from typing import List, Optional
from app.providers.ai import get_configured_ai_provider
from app.core.i18n import get_ai_language_instruction, resolve_request_locale, t_backend

router = APIRouter(prefix="/coach", tags=["AI Career Coach"])


class CoachMessageRequest(BaseModel):
    message: str
    target_role: Optional[str] = None
    readiness_score: Optional[float] = None
    weak_skills: List[str] = []
    locale: Optional[str] = None


@router.get("/status")
async def coach_status():
    provider = get_configured_ai_provider()
    return {
        "configured": provider is not None,
        "provider": provider.provider_name if provider else "UNCONFIGURED",
    }


@router.post("/chat")
async def coach_chat(
    payload: CoachMessageRequest,
    x_l2h_locale: Optional[str] = Header(default=None),
    accept_language: Optional[str] = Header(default=None),
):
    locale = resolve_request_locale(payload.locale, x_l2h_locale, accept_language)
    provider = get_configured_ai_provider()
    if not provider:
        return {
            "configured": False,
            "ai_powered": False,
            "provider": "UNCONFIGURED",
            "locale": locale,
            "reply": t_backend("coach_unconfigured", locale),
        }

    lang_instruction = get_ai_language_instruction(locale)
    system_prompt = (
        f"You are the Learn2Hire AI Career Coach. Target role: {payload.target_role or 'General'}. "
        f"Readiness: {payload.readiness_score if payload.readiness_score is not None else 'Not assessed'}. "
        f"Weak skills: {', '.join(payload.weak_skills[:6]) or 'None specified'}. "
        f"Be concise, honest, and recommend free learning resources. {lang_instruction}"
    )
    reply = await provider.chat_coach(system_prompt, payload.message)
    return {
        "configured": True,
        "ai_powered": True,
        "provider": provider.provider_name,
        "locale": locale,
        "reply": reply,
    }
