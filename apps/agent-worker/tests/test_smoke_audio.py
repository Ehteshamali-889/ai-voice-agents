"""Audio in, routed decision, audio out. Mock engines by default."""

import os
from pathlib import Path

import numpy as np
import pytest
from livekit import rtc

from agent_worker.adapters.bridge import frames_to_audio
from agent_worker.adapters.factory import load_stt_engine, load_tts_engine
from agent_worker.config import Settings
from agent_worker.routing.rules import evaluate


def round_trip(settings, config):
    stt, tts = load_stt_engine(settings), load_tts_engine(settings)
    spoken = tts.synthesize("Where is my order?")
    frame = rtc.AudioFrame(spoken.tobytes(), tts.sample_rate, 1, spoken.size)
    heard = stt.transcribe(frames_to_audio([frame]))
    assert evaluate(config, heard).target == "order_status"
    assert np.abs(tts.synthesize("It has shipped.")).max() > 0


def test_mock_audio_round_trip(config):
    round_trip(Settings.from_env({"STT_PROVIDER": "mock", "TTS_PROVIDER": "mock"}), config)


@pytest.mark.models
@pytest.mark.skipif(os.environ.get("RUN_MODEL_TESTS") != "1", reason="set RUN_MODEL_TESTS=1")
def test_real_models_round_trip(config):
    models = os.environ.get("MODELS_DIR", str(Path(__file__).parents[1] / "models"))
    round_trip(Settings.from_env({"MODELS_DIR": models}), config)
