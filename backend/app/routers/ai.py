from fastapi import APIRouter, Depends
from ..auth import get_current_user
from ..models import User
from ..schemas import AIGenerateRequest
from ..services.ai_assistant import run_ai_task
from ..services.translations import COMMON_PHRASE_TRANSLATIONS, SUPPORTED_LANGUAGES

router = APIRouter(prefix="/api/ai", tags=["AI Assistant"])


@router.post("/assist")
async def ai_assist(payload: AIGenerateRequest, current_user: User = Depends(get_current_user)):
    return await run_ai_task(
        task=payload.task,
        keywords=payload.keywords or "",
        text=payload.text or "",
        emotion=payload.emotion or "",
        context=payload.context or "",
        language=payload.language,
    )


@router.get("/languages")
def get_languages():
    return {
        "languages": SUPPORTED_LANGUAGES,
        "translations": COMMON_PHRASE_TRANSLATIONS,
        "isl_separation_note": "Indian Sign Language (ISL) is an independent visual language and is not a word-for-word translation of English, Kannada, Hindi, Tamil, Telugu, or Malayalam.",
    }
