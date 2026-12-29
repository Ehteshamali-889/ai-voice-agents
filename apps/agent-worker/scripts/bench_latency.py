"""Times each local stage once, so you can size a host before deploying."""

from __future__ import annotations

import time

import numpy as np

from agent_worker.adapters.factory import load_stt_engine, load_tts_engine
from agent_worker.config import Settings


def timed(label: str, fn):
    start = time.perf_counter()
    result = fn()
    print(f"{label:<22}{time.perf_counter() - start:6.2f}s")
    return result


def main() -> None:
    settings = Settings.from_env()
    stt = timed("load STT", lambda: load_stt_engine(settings))
    tts = timed("load TTS", lambda: load_tts_engine(settings))
    assert stt and tts, "benchmark needs local providers"
    text = "Your order has shipped and arrives in two days."
    audio = timed("synthesize sentence", lambda: tts.synthesize(text))
    seconds = audio.size / tts.sample_rate
    pcm = audio.astype(np.float32) / 32768.0
    at_16k = np.interp(np.linspace(0, pcm.size - 1, int(seconds * 16000)), np.arange(pcm.size), pcm)
    heard = timed("transcribe sentence", lambda: stt.transcribe(at_16k.astype(np.float32)))
    print(f"audio length          {seconds:6.2f}s\nheard: {heard}")


if __name__ == "__main__":
    main()
