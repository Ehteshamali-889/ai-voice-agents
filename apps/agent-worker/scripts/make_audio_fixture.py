"""Writes a spoken test WAV with the configured TTS: python scripts/make_audio_fixture.py out.wav"""

from __future__ import annotations

import sys

import numpy as np

from agent_worker.adapters.factory import load_tts_engine
from agent_worker.adapters.stt_whisper_cpp import to_wav
from agent_worker.config import Settings


def main() -> None:
    engine = load_tts_engine(Settings.from_env())
    assert engine is not None, "choose a local TTS_PROVIDER"
    audio = engine.synthesize("Where is my order?").astype(np.float32) / 32768.0
    with open(sys.argv[1] if len(sys.argv) > 1 else "fixture.wav", "wb") as file:
        file.write(to_wav(audio, engine.sample_rate))


if __name__ == "__main__":
    main()
