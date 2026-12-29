import pytest

from agent_worker.config import ConfigError, Settings


def test_defaults_are_local_and_free():
    s = Settings.from_env({})
    assert (s.stt_provider, s.tts_provider, s.llm_chain) == ("faster_whisper", "kokoro", ("ollama", "rules"))


def test_env_swaps_providers():
    s = Settings.from_env({"STT_PROVIDER": "groq", "TTS_PROVIDER": "piper", "LLM_CHAIN": "gemini, groq"})
    assert (s.stt_provider, s.tts_provider, s.llm_chain) == ("groq", "piper", ("gemini", "groq"))


@pytest.mark.parametrize("env", [{"STT_PROVIDER": "x"}, {"TTS_PROVIDER": "x"}, {"LLM_CHAIN": "x"},
                                 {"WEB_BASE_URL": "https://example.test"}])
def test_bad_config_fails_fast(env):
    with pytest.raises(ConfigError):
        Settings.from_env(env)


def test_env_example_is_valid():
    from pathlib import Path

    example = Path(__file__).parents[3] / ".env.example"
    pairs = (line.split("=", 1) for line in example.read_text().splitlines()
             if "=" in line and not line.startswith("#"))
    Settings.from_env({k: v for k, v in pairs})
