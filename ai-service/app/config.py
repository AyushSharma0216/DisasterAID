import os
from dataclasses import dataclass

@dataclass
class Settings:
    port: int = int(os.environ.get("PORT", 5057))
    api_key: str = os.environ.get("API_KEY", "dev-ai-service-key")
    model_version: str = "dai-text-v1"
    # CLIP is auto-detected at import time (see services.clip_classifier)
    anthropic_key: str = os.environ.get("ANTHROPIC_API_KEY", "")
    anthropic_model: str = os.environ.get("ANTHROPIC_MODEL", "claude-haiku-4-5")

settings = Settings()
