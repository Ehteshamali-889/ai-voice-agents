"""Optional Piper engine (GPL-3.0). Install with: uv sync --extra piper"""

from __future__ import annotations

from pathlib import Path

import numpy as np


class PiperTTS:
    def __init__(self, models_dir: Path, voice: str) -> None:
        try:
            from piper import PiperVoice
        except ImportError as error:
            raise RuntimeError("Piper is optional: run `uv sync --extra piper`") from error
        path = models_dir / "piper" / f"{voice}.onnx"
        if not path.exists():
            raise FileNotFoundError(f"Missing {path}. Download the voice and its .json next to it.")
        self._voice = PiperVoice.load(str(path))
        self.sample_rate: int = self._voice.config.sample_rate

    def synthesize(self, text: str) -> np.ndarray:
        chunks = [c.audio_int16_array for c in self._voice.synthesize(text)]
        return np.concatenate(chunks) if chunks else np.zeros(0, dtype=np.int16)
