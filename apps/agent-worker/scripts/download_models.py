"""Downloads the local speech models into MODELS_DIR. Used by the Dockerfile."""

from __future__ import annotations

import os
import urllib.request
from pathlib import Path

RELEASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0"
FILES = ("kokoro-v1.0.int8.onnx", "voices-v1.0.bin")


def main() -> None:
    root = Path(os.environ.get("MODELS_DIR", "models"))
    target = root / "kokoro"
    target.mkdir(parents=True, exist_ok=True)
    for name in FILES:
        if not (target / name).exists():
            print(f"downloading {name}")
            urllib.request.urlretrieve(f"{RELEASE}/{name}", target / name)  # noqa: S310

    from faster_whisper import WhisperModel

    model = os.environ.get("WHISPER_MODEL", "base.en")
    print(f"downloading whisper {model}")
    WhisperModel(model, device="cpu", compute_type="int8", download_root=str(root / "whisper"))

    from livekit.plugins import silero

    silero.VAD.load()


if __name__ == "__main__":
    main()
