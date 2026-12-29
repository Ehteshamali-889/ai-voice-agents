from __future__ import annotations

from pathlib import Path

import numpy as np

from .base import to_int16

MODEL_FILE = "kokoro-v1.0.int8.onnx"
VOICES_FILE = "voices-v1.0.bin"


class KokoroTTS:
    sample_rate = 24_000

    def __init__(self, models_dir: Path, voice: str) -> None:
        from kokoro_onnx import Kokoro

        root = models_dir / "kokoro"
        if not (root / MODEL_FILE).exists():
            raise FileNotFoundError(f"Missing {root / MODEL_FILE}. Run scripts/download_models.py")
        self._engine = Kokoro(str(root / MODEL_FILE), str(root / VOICES_FILE))
        self._voice = voice

    def synthesize(self, text: str) -> np.ndarray:
        audio, rate = self._engine.create(text, voice=self._voice, speed=1.0, lang="en-us")
        assert rate == self.sample_rate
        return to_int16(audio)
