"""Client for the whisper.cpp example server (POST /inference)."""

from __future__ import annotations

import io
import wave

import httpx
import numpy as np

from .base import STT_SAMPLE_RATE, to_int16


def to_wav(audio: np.ndarray, sample_rate: int) -> bytes:
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(sample_rate)
        wav.writeframes(to_int16(audio).tobytes())
    return buffer.getvalue()


class WhisperCppSTT:
    def __init__(self, url: str, client: httpx.Client | None = None) -> None:
        self._url = url.rstrip("/") + "/inference"
        self._client = client or httpx.Client(timeout=30.0)

    def transcribe(self, audio: np.ndarray) -> str:
        response = self._client.post(
            self._url,
            files={"file": ("audio.wav", to_wav(audio, STT_SAMPLE_RATE), "audio/wav")},
            data={"response_format": "json"},
        )
        response.raise_for_status()
        return str(response.json().get("text", "")).strip()
