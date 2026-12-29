"""Deterministic engines for tests and offline smoke runs."""

from __future__ import annotations

import numpy as np


class MockSTT:
    def __init__(self, transcript: str = "where is my order") -> None:
        self.transcript = transcript

    def transcribe(self, audio: np.ndarray) -> str:
        return self.transcript if np.abs(audio).max(initial=0.0) > 0.01 else ""


class MockTTS:
    sample_rate = 24_000

    def synthesize(self, text: str) -> np.ndarray:
        samples = int(self.sample_rate * min(0.05 * len(text.split()), 3.0))
        t = np.arange(samples) / self.sample_rate
        return (np.sin(2 * np.pi * 440 * t) * 8000).astype(np.int16)
