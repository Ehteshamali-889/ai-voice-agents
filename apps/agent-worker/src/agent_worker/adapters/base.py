"""Provider-neutral speech interfaces. Implement these two to add an engine."""

from __future__ import annotations

from typing import Protocol

import numpy as np

STT_SAMPLE_RATE = 16_000


class SpeechToText(Protocol):
    def transcribe(self, audio: np.ndarray) -> str:
        """audio: mono float32 in [-1, 1] at 16 kHz."""
        ...


class TextToSpeech(Protocol):
    sample_rate: int

    def synthesize(self, text: str) -> np.ndarray:
        """Returns mono int16 samples at self.sample_rate."""
        ...


def to_int16(audio: np.ndarray) -> np.ndarray:
    return (np.clip(audio, -1.0, 1.0) * 32767).astype(np.int16)
