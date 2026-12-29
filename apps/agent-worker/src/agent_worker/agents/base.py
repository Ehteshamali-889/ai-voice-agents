"""Shared state and tools for all agents."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field

from livekit.agents import Agent, ModelSettings, RunContext, function_tool, llm

from ..events import CallEvent, EventSink
from ..farewell import GOODBYE, is_farewell
from ..routing.router import Router
from ..telephony.transfer import TransferService

STYLE = (
    "You are on a live phone call. Reply in one or two short spoken sentences, no lists, "
    "no markdown, no emojis. Never invent order, ticket or booking details: use your tools. "
    "This desk offers exactly four things: checking an order or ticket, booking an appointment, "
    "logging a support problem, and connecting to a person. Offer nothing else, and name all "
    "four if asked what you can do. Speech recognition makes mistakes: 'work an apartment' "
    "means 'book an appointment'. If a sentence makes no sense, ask the caller to repeat it."
)


@dataclass
class CallState:
    call_id: str
    sink: EventSink
    router: Router
    transfer: TransferService
    history: list[str] = field(default_factory=list)
    # Tells the caller's screen who they are talking to.
    show: Callable[[dict[str, str]], Awaitable[None]] | None = None

    async def emit(self, type_: str, agent: str, **data: str | int | float | bool | None) -> None:
        await self.sink.emit(CallEvent(callId=self.call_id, type=type_, agent=agent, data=data))


class BaseAgent(Agent):
    name = "base"
    greeting = ""

    def __init__(self, instructions: str, chat_ctx: llm.ChatContext | None = None) -> None:
        super().__init__(instructions=f"{instructions}\n\n{STYLE}", chat_ctx=chat_ctx)

    async def on_enter(self) -> None:
        show = self.session.userdata.show
        if show:
            await show({"desk": self.name})
        if self.greeting:
            self.session.say(self.greeting)

    async def llm_node(
        self, chat_ctx: llm.ChatContext, tools: list[llm.Tool], model_settings: ModelSettings
    ):
        last = chat_ctx.items[-1] if chat_ctx.items else None
        if last and last.type == "message" and last.role == "user" and is_farewell(last.text_content or ""):
            yield GOODBYE  # the worker ends the call once this has been spoken
            return
        async for chunk in Agent.default.llm_node(self, chat_ctx, tools, model_settings):
            yield chunk

    @function_tool()
    async def transfer_to_human(self, context: RunContext[CallState], reason: str, summary: str) -> str:
        """Hand the call to a human colleague.

        Args:
            reason: Short reason for the transfer.
            summary: What the caller told you so far, in one or two sentences.
        """
        return await context.userdata.transfer.request(reason, summary, self.name)
