"""Environment-driven settings. Every AI provider is swappable without code changes."""

from __future__ import annotations

import os
from collections.abc import Mapping
from dataclasses import dataclass, field
from pathlib import Path

STT_PROVIDERS = ("faster_whisper", "whisper_cpp", "groq", "livekit", "mock")
TTS_PROVIDERS = ("kokoro", "piper", "livekit", "mock")
LLM_PROVIDERS = ("ollama", "gemini", "groq", "rules")


class ConfigError(ValueError):
    pass


@dataclass(frozen=True)
class Settings:
    agent_name: str = "voice-agent"
    web_base_url: str = ""
    worker_secret: str = ""
    stt_provider: str = "faster_whisper"
    tts_provider: str = "kokoro"
    llm_chain: tuple[str, ...] = ("ollama", "rules")
    models_dir: Path = field(default_factory=lambda: Path("models"))
    whisper_model: str = "base.en"
    whisper_cpp_url: str = "http://localhost:8080"
    kokoro_voice: str = "af_heart"
    piper_voice: str = "en_US-lessac-medium"
    ollama_base_url: str = "http://localhost:11434/v1"
    ollama_model: str = "qwen3.5:4b"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-20b"
    groq_stt_model: str = "whisper-large-v3-turbo"
    livekit_stt_model: str = "deepgram/nova-3"
    livekit_tts_model: str = "cartesia/sonic-3"
    sip_outbound_trunk_id: str = ""
    operator_phone: str = ""
    idle_processes: int = 1
    max_call_seconds: int = 300
    end_of_turn_silence: float = 0.9
    transfer_wait_seconds: int = 30

    @classmethod
    def from_env(cls, env: Mapping[str, str] | None = None) -> Settings:
        env = os.environ if env is None else env
        defaults = cls()

        def get(name: str, default: str) -> str:
            return env.get(name, "").strip() or default

        settings = cls(
            agent_name=get("AGENT_NAME", defaults.agent_name),
            web_base_url=get("WEB_BASE_URL", "").rstrip("/"),
            worker_secret=get("WORKER_SHARED_SECRET", ""),
            stt_provider=get("STT_PROVIDER", defaults.stt_provider),
            tts_provider=get("TTS_PROVIDER", defaults.tts_provider),
            llm_chain=tuple(p.strip() for p in get("LLM_CHAIN", "ollama,rules").split(",") if p.strip()),
            models_dir=Path(get("MODELS_DIR", "models")),
            whisper_model=get("WHISPER_MODEL", defaults.whisper_model),
            whisper_cpp_url=get("WHISPER_CPP_URL", defaults.whisper_cpp_url),
            kokoro_voice=get("KOKORO_VOICE", defaults.kokoro_voice),
            piper_voice=get("PIPER_VOICE", defaults.piper_voice),
            ollama_base_url=get("OLLAMA_BASE_URL", defaults.ollama_base_url),
            ollama_model=get("OLLAMA_MODEL", defaults.ollama_model),
            gemini_api_key=get("GEMINI_API_KEY", ""),
            gemini_model=get("GEMINI_MODEL", defaults.gemini_model),
            groq_api_key=get("GROQ_API_KEY", ""),
            groq_model=get("GROQ_MODEL", defaults.groq_model),
            groq_stt_model=get("GROQ_STT_MODEL", defaults.groq_stt_model),
            livekit_stt_model=get("LIVEKIT_STT_MODEL", defaults.livekit_stt_model),
            livekit_tts_model=get("LIVEKIT_TTS_MODEL", defaults.livekit_tts_model),
            sip_outbound_trunk_id=get("SIP_OUTBOUND_TRUNK_ID", ""),
            operator_phone=get("OPERATOR_PHONE", ""),
            idle_processes=int(get("IDLE_PROCESSES", "1")),
            max_call_seconds=int(get("MAX_CALL_SECONDS", "300")),
            end_of_turn_silence=float(get("END_OF_TURN_SILENCE", "0.9")),
            transfer_wait_seconds=int(get("TRANSFER_WAIT_SECONDS", "30")),
        )
        settings.validate()
        return settings

    def validate(self) -> None:
        if self.stt_provider not in STT_PROVIDERS:
            raise ConfigError(f"STT_PROVIDER must be one of {STT_PROVIDERS}, got {self.stt_provider!r}")
        if self.tts_provider not in TTS_PROVIDERS:
            raise ConfigError(f"TTS_PROVIDER must be one of {TTS_PROVIDERS}, got {self.tts_provider!r}")
        unknown = [p for p in self.llm_chain if p not in LLM_PROVIDERS]
        if unknown or not self.llm_chain:
            raise ConfigError(f"LLM_CHAIN entries must be from {LLM_PROVIDERS}, got {self.llm_chain}")
        if self.web_base_url and not self.worker_secret:
            raise ConfigError("WORKER_SHARED_SECRET is required when WEB_BASE_URL is set")
