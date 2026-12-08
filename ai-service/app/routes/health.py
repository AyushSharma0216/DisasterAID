from fastapi import APIRouter
from ..config import settings
from ..services import clip_classifier

router = APIRouter()

@router.get("/health")
def health():
    return {
        "ok": True,
        "service": "disasteraid-ai",
        "modelVersion": settings.model_version,
        "image_classifier": clip_classifier.available(),
        "summariser": "anthropic" if settings.anthropic_key else "template",
    }
