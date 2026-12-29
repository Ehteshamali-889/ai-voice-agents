"""Worker entrypoint: `python -m agent_worker.main dev|start`."""

from __future__ import annotations

import asyncio
import contextlib
import logging

from dotenv import load_dotenv
from livekit import api, rtc
from livekit.agents import AgentServer, AgentSession, JobContext, JobProcess, cli
from livekit.plugins import silero

from .adapters.factory import build_stt, build_tts, load_stt_engine, load_tts_engine
from .adapters.llm_providers import build_llm
from .agents import CallState, ReceptionistAgent
from .config import Settings
from .events import CallEvent, LogSink, ScreenSink, WebClient
from .farewell import GOODBYE
from .routing.router import Router
from .routing.rules import load_default_config
from .telephony.transfer import TransferService, is_operator

load_dotenv()
logger = logging.getLogger("agent_worker")
settings = Settings.from_env()


def prewarm(proc: JobProcess) -> None:
    # Wait longer than the default before ending a turn, so spelled-out numbers stay together.
    proc.userdata["vad"] = silero.VAD.load(min_silence_duration=settings.end_of_turn_silence)
    proc.userdata["stt_engine"] = load_stt_engine(settings)
    proc.userdata["tts_engine"] = load_tts_engine(settings)


server = AgentServer(
    setup_fnc=prewarm,
    num_idle_processes=settings.idle_processes,
    initialize_process_timeout=90.0,
    port=8081,
)


def sip_dialer(ctx: JobContext):
    if not (settings.sip_outbound_trunk_id and settings.operator_phone):
        return None

    async def dial(room: str) -> None:
        await ctx.api.sip.create_sip_participant(
            api.CreateSIPParticipantRequest(
                sip_trunk_id=settings.sip_outbound_trunk_id,
                sip_call_to=settings.operator_phone,
                room_name=room,
                participant_identity="operator-phone",
            )
        )

    return dial


@server.rtc_session(agent_name=settings.agent_name)
async def entrypoint(ctx: JobContext) -> None:
    web = (
        WebClient(settings.web_base_url, settings.worker_secret) if settings.web_base_url else None
    )
    sink = web or LogSink()
    config = await web.routing_config() if web else load_default_config()
    call_id = ctx.room.name
    async def show(attributes: dict[str, str]) -> None:
        try:
            await ctx.room.local_participant.set_attributes(attributes)
        except Exception as error:  # the screen is a convenience, never fail a call over it
            logger.debug("could not update the caller's screen: %s", error)

    sink = ScreenSink(sink, show)

    async def announce(text: str) -> None:
        with contextlib.suppress(RuntimeError):  # the session may already be closed
            await session.say(text)

    transfer = TransferService(
        call_id, sink, sip_dialer(ctx), settings.transfer_wait_seconds, announce
    )
    state = CallState(call_id, sink, Router(config), transfer, show=show)

    session: AgentSession[CallState] = AgentSession(
        userdata=state,
        vad=ctx.proc.userdata["vad"],
        stt=build_stt(settings, ctx.proc.userdata["stt_engine"]),
        llm=build_llm(settings, config),
        tts=build_tts(settings, ctx.proc.userdata["tts_engine"]),
        turn_handling={
            "endpointing": {"min_delay": settings.end_of_turn_silence, "max_delay": 4.0},
            # Guessing a reply before the turn ends costs extra requests on free model tiers.
            "preemptive_generation": {"enabled": False},
        },
    )
    background: set[asyncio.Task] = set()

    def spawn(coro) -> None:
        task = asyncio.create_task(coro)
        background.add(task)
        task.add_done_callback(background.discard)

    async def end_call() -> None:
        await asyncio.sleep(1)  # let the goodbye finish playing in the browser
        await ctx.delete_room()

    @session.on("conversation_item_added")
    def on_item(event) -> None:
        item = event.item
        if getattr(item, "type", None) == "message" and item.text_content:
            spawn(state.emit("transcript", "session", role=item.role, text=item.text_content[:2000]))
            # Added after it was spoken. An interrupted goodbye keeps the call open.
            if item.role == "assistant" and item.text_content == GOODBYE and not item.interrupted:
                spawn(end_call())

    async def hand_over(identity: str) -> None:
        briefing = await state.transfer.operator_joined(identity)
        if briefing is None:
            return
        await session.say(briefing, allow_interruptions=False)
        ctx.shutdown(reason="transferred to operator")  # the agent leaves, the humans stay

    @ctx.room.on("participant_connected")
    def on_participant(participant: rtc.RemoteParticipant) -> None:
        if is_operator(participant.identity):
            spawn(hand_over(participant.identity))

    @ctx.room.on("participant_disconnected")
    def on_left(_: rtc.RemoteParticipant) -> None:
        if not ctx.room.remote_participants:  # do not burn agent minutes in an empty room
            ctx.shutdown(reason="everyone left")

    limiter: asyncio.Task | None = None

    async def on_shutdown() -> None:
        if limiter:
            limiter.cancel()
        transfer.close()
        await asyncio.gather(*background, return_exceptions=True)
        await sink.emit(CallEvent(callId=call_id, type="call.ended"))
        if web:
            await web.close()

    ctx.add_shutdown_callback(on_shutdown)
    await session.start(agent=ReceptionistAgent(), room=ctx.room)
    await ctx.connect()
    await state.emit("call.started", "receptionist")

    async def limit_call() -> None:  # protects the free-tier minutes on a public demo
        await asyncio.sleep(settings.max_call_seconds)
        with contextlib.suppress(RuntimeError):  # the session may already be closed
            await session.say("This demo call has reached its time limit. Goodbye.")
        await ctx.delete_room()

    limiter = asyncio.create_task(limit_call())


if __name__ == "__main__":
    cli.run_app(server)
