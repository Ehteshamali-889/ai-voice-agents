import io
import wave

import httpx
import numpy as np
import pytest
from livekit import rtc
from livekit.agents import llm

from agent_worker.adapters.bridge import LocalSTT, LocalTTS, frames_to_audio
from agent_worker.adapters.factory import build_stt, build_tts
from agent_worker.adapters.llm_providers import build_llm, provider_params
from agent_worker.adapters.mock import MockSTT, MockTTS
from agent_worker.adapters.rules_llm import APOLOGY, RuleLLM
from agent_worker.adapters.stt_whisper_cpp import WhisperCppSTT
from agent_worker.config import Settings


def frame(value: int, rate: int = 48_000, channels: int = 2, samples: int = 480) -> rtc.AudioFrame:
    data = np.full(samples * channels, value, dtype=np.int16).tobytes()
    return rtc.AudioFrame(data, rate, channels, samples)


def test_frames_are_downmixed_and_resampled_to_16k():
    audio = frames_to_audio([frame(16384), frame(16384)])
    assert audio.dtype == np.float32
    assert audio.size == 320
    assert audio.mean() == pytest.approx(0.5)


async def test_local_stt_returns_final_transcript():
    event = await LocalSTT(MockSTT("hello")).recognize([frame(8000)])
    assert event.alternatives[0].text == "hello"


async def test_local_tts_streams_pcm():
    engine = MockTTS()
    async with LocalTTS(engine).synthesize("hello there") as stream:
        frames = [event.frame async for event in stream]
    pcm = np.concatenate([np.frombuffer(f.data, dtype=np.int16) for f in frames])
    expected = engine.synthesize("hello there")
    np.testing.assert_array_equal(pcm[: expected.size], expected)
    assert pcm.size - expected.size <= engine.sample_rate // 100  # trailing frame marker


def test_whisper_cpp_posts_a_wav():
    def handler(request: httpx.Request) -> httpx.Response:
        body = request.read()
        start = body.index(b"RIFF")
        with wave.open(io.BytesIO(body[start:]), "rb") as wav:
            assert (wav.getframerate(), wav.getnchannels()) == (16_000, 1)
        return httpx.Response(200, json={"text": " where is my order "})

    client = httpx.Client(transport=httpx.MockTransport(handler))
    assert WhisperCppSTT("http://stt", client).transcribe(np.zeros(160, np.float32)) == "where is my order"


def test_factory_builds_mock_providers():
    s = Settings.from_env({"STT_PROVIDER": "mock", "TTS_PROVIDER": "mock"})
    assert isinstance(build_stt(s), LocalSTT)
    assert isinstance(build_tts(s), LocalTTS)


def test_factory_builds_groq_stt():
    s = Settings.from_env({"STT_PROVIDER": "groq", "GROQ_API_KEY": "test-key"})
    assert build_stt(s).model == "whisper-large-v3-turbo"


def test_providers_without_a_key_are_skipped(config):
    s = Settings.from_env({"LLM_CHAIN": "gemini,rules"})
    assert provider_params(s, "gemini") is None
    assert isinstance(build_llm(s, config), RuleLLM)
    with pytest.raises(RuntimeError):
        build_llm(Settings.from_env({"LLM_CHAIN": "gemini"}), config)


def test_fallback_chain_is_built(config):
    s = Settings.from_env({"LLM_CHAIN": "gemini,groq,rules", "GEMINI_API_KEY": "a", "GROQ_API_KEY": "b"})
    assert isinstance(build_llm(s, config), llm.FallbackAdapter)


async def test_dead_model_falls_back_to_rules(config):
    dead = RuleLLM(config, script=lambda _: (_ for _ in ()).throw(RuntimeError("rate limited")))
    chain = llm.FallbackAdapter([dead, RuleLLM(config)], attempt_timeout=2.0, max_retry_per_llm=0)
    ctx = llm.ChatContext.empty()
    ctx.add_message(role="user", content="hello")
    text = "".join([c.delta.content or "" async for c in chain.chat(chat_ctx=ctx) if c.delta])
    assert text == APOLOGY
