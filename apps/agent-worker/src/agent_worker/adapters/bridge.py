"""Wraps the local engines as LiveKit STT/TTS, running inference off the event loop."""

from __future__ import annotations

import asyncio

import numpy as np
from livekit import rtc
from livekit.agents import APIConnectOptions, stt, tts, utils
from livekit.agents.types import DEFAULT_API_CONNECT_OPTIONS, NOT_GIVEN

from .base import STT_SAMPLE_RATE, SpeechToText, TextToSpeech


def frames_to_audio(buffer: utils.AudioBuffer) -> np.ndarray:
    """Merge LiveKit frames into mono float32 at 16 kHz."""
    frame = rtc.combine_audio_frames(buffer)
    samples = np.frombuffer(frame.data, dtype=np.int16).astype(np.float32) / 32768.0
    if frame.num_channels > 1:
        samples = samples.reshape(-1, frame.num_channels).mean(axis=1)
    if frame.sample_rate != STT_SAMPLE_RATE and samples.size:
        length = int(samples.size * STT_SAMPLE_RATE / frame.sample_rate)
        samples = np.interp(
            np.linspace(0, samples.size - 1, length), np.arange(samples.size), samples
        ).astype(np.float32)
    return samples


class LocalSTT(stt.STT):
    def __init__(self, engine: SpeechToText) -> None:
        super().__init__(capabilities=stt.STTCapabilities(streaming=False, interim_results=False))
        self._engine = engine

    async def _recognize_impl(
        self, buffer: utils.AudioBuffer, *, language=NOT_GIVEN, conn_options: APIConnectOptions
    ) -> stt.SpeechEvent:
        text = await asyncio.to_thread(self._engine.transcribe, frames_to_audio(buffer))
        return stt.SpeechEvent(
            type=stt.SpeechEventType.FINAL_TRANSCRIPT,
            alternatives=[stt.SpeechData(language="en", text=text)],
        )


class LocalTTS(tts.TTS):
    def __init__(self, engine: TextToSpeech) -> None:
        super().__init__(
            capabilities=tts.TTSCapabilities(streaming=False),
            sample_rate=engine.sample_rate,
            num_channels=1,
        )
        self.engine = engine

    def synthesize(
        self, text: str, *, conn_options: APIConnectOptions = DEFAULT_API_CONNECT_OPTIONS
    ) -> tts.ChunkedStream:
        return _LocalStream(tts=self, input_text=text, conn_options=conn_options)


class _LocalStream(tts.ChunkedStream):
    async def _run(self, output_emitter: tts.AudioEmitter) -> None:
        engine = self._tts.engine  # type: ignore[attr-defined]
        audio = await asyncio.to_thread(engine.synthesize, self.input_text)
        output_emitter.initialize(
            request_id=utils.shortuuid(),
            sample_rate=engine.sample_rate,
            num_channels=1,
            mime_type="audio/pcm",
        )
        output_emitter.push(audio.tobytes())
        output_emitter.flush()
