from __future__ import annotations

from livekit.plugins import openai

GROQ_BASE_URL = "https://api.groq.com/openai/v1"


def groq_stt(api_key: str, model: str) -> openai.STT:
    return openai.STT(model=model, api_key=api_key, base_url=GROQ_BASE_URL, language="en")
