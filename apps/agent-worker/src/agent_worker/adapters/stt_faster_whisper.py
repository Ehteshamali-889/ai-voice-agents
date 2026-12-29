from __future__ import annotations

from pathlib import Path

import numpy as np


class FasterWhisperSTT:
    def __init__(self, model: str, models_dir: Path) -> None:
        from faster_whisper import WhisperModel

        self._model = WhisperModel(
            model, device="cpu", compute_type="int8", download_root=str(models_dir / "whisper")
        )

    def transcribe(self, audio: np.ndarray) -> str:
        segments, _ = self._model.transcribe(audio, language="en", beam_size=1, vad_filter=False,
                                             hotwords="order ticket ORD TCK book appointment router")
        return " ".join(s.text.strip() for s in segments).strip()
