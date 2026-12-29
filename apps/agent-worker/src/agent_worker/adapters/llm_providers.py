"""All real providers speak the OpenAI API, so one client covers Ollama, Gemini and Groq."""

from __future__ import annotations

import logging

from livekit.agents import llm
from livekit.plugins import openai

from ..config import Settings
from ..routing.rules import RoutingConfig
from .rules_llm import RuleLLM
from .stt_groq import GROQ_BASE_URL

logger = logging.getLogger("agent_worker.llm")
GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai/"


def provider_params(settings: Settings, name: str) -> dict[str, str] | None:
    """Connection parameters, or None when the provider has no API key configured."""
    if name == "ollama":
        return {"model": settings.ollama_model, "base_url": settings.ollama_base_url, "api_key": "ollama"}
    if name == "gemini" and settings.gemini_api_key:
        return {"model": settings.gemini_model, "base_url": GEMINI_BASE_URL,
                "api_key": settings.gemini_api_key}
    if name == "groq" and settings.groq_api_key:
        return {"model": settings.groq_model, "base_url": GROQ_BASE_URL, "api_key": settings.groq_api_key}
    return None


def build_llm(settings: Settings, config: RoutingConfig) -> llm.LLM:
    chain: list[llm.LLM] = []
    for name in settings.llm_chain:
        if name == "rules":
            chain.append(RuleLLM(config))
        elif params := provider_params(settings, name):
            chain.append(openai.LLM(**params, max_retries=0))
        else:
            logger.warning("LLM provider %s skipped: no API key", name)
    if not chain:
        raise RuntimeError("No usable LLM provider. Set an API key or add 'rules' to LLM_CHAIN.")
    return chain[0] if len(chain) == 1 else llm.FallbackAdapter(chain, attempt_timeout=8.0)
