"""Builds the STT and TTS selected by the environment."""

from __future__ import annotations

from livekit.agents import inference, stt, tts

from ..config import Settings
from .base import SpeechToText, TextToSpeech
from .bridge import LocalSTT, LocalTTS


def load_stt_engine(settings: Settings) -> SpeechToText | None:
    """Local engines only; None for hosted providers."""
    if settings.stt_provider == "faster_whisper":
        from .stt_faster_whisper import FasterWhisperSTT

        return FasterWhisperSTT(settings.whisper_model, settings.models_dir)
    if settings.stt_provider == "whisper_cpp":
        from .stt_whisper_cpp import WhisperCppSTT

        return WhisperCppSTT(settings.whisper_cpp_url)
    if settings.stt_provider == "mock":
        from .mock import MockSTT

        return MockSTT()
    return None


def load_tts_engine(settings: Settings) -> TextToSpeech | None:
    if settings.tts_provider == "kokoro":
        from .tts_kokoro import KokoroTTS

        return KokoroTTS(settings.models_dir, settings.kokoro_voice)
    if settings.tts_provider == "piper":
        from .tts_piper import PiperTTS

        return PiperTTS(settings.models_dir, settings.piper_voice)
    if settings.tts_provider == "mock":
        from .mock import MockTTS

        return MockTTS()
    return None


def build_stt(settings: Settings, engine: SpeechToText | None = None) -> stt.STT:
    if settings.stt_provider == "groq":
        from .stt_groq import groq_stt

        return groq_stt(settings.groq_api_key, settings.groq_stt_model)
    if settings.stt_provider == "livekit":
        return inference.STT(model=settings.livekit_stt_model, language="en")
    loaded = engine or load_stt_engine(settings)
    assert loaded is not None
    return LocalSTT(loaded)


def build_tts(settings: Settings, engine: TextToSpeech | None = None) -> tts.TTS:
    if settings.tts_provider == "livekit":
        return inference.TTS(model=settings.livekit_tts_model)
    loaded = engine or load_tts_engine(settings)
    assert loaded is not None
    return LocalTTS(loaded)
