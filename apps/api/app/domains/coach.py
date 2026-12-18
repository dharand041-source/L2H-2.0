from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional
from app.providers.ai import get_configured_ai_provider

router = APIRouter(prefix="/coach", tags=["AI Career Coach"])


class CoachMessageRequest(BaseModel):
    message: str
    target_role: Optional[str] = None
    readiness_score: Optional[float] = None
    weak_skills: List[str] = []


@router.get("/status")
async def coach_status():
    provider = get_configured_ai_provider()
    return {
        "configured": provider is not None,
        "provider": provider.provider_name if provider else "UNCONFIGURED",
    }


@router.post("/chat")
async def coach_chat(payload: CoachMessageRequest):
    provider = get_configured_ai_provider()
    if not provider:
        return {
            "configured": False,
            "ai_powered": False,
            "provider": "UNCONFIGURED",
            "reply": "No AI provider key (GEMINI_API_KEY) is configured on the FastAPI server.",
        }

    system_prompt = (
        f"You are the Learn2Hire AI Career Coach. Target role: {payload.target_role or 'General'}. "
        f"Readiness: {payload.readiness_score if payload.readiness_score is not None else 'Not assessed'}. "
        f"Weak skills: {', '.join(payload.weak_skills[:6]) or 'None specified'}. "
        "Be concise, honest, and recommend free learning resources."
    )
    reply = await provider.chat_coach(system_prompt, payload.message)
    return {
        "configured": True,
        "ai_powered": True,
        "provider": provider.provider_name,
        "reply": reply,
    }
