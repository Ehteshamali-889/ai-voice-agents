"""Shared state and tools for all agents."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field

from livekit.agents import Agent, RunContext, function_tool

from ..events import CallEvent, EventSink
from ..routing.router import Router
from ..telephony.transfer import TransferService

STYLE = (
    "You are on a live phone call. Reply in one or two short spoken sentences, no lists, "
    "no markdown, no emojis. Never invent order, ticket or booking details: use your tools."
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

    def __init__(self, instructions: str) -> None:
        super().__init__(instructions=f"{instructions}\n\n{STYLE}")

    async def on_enter(self) -> None:
        show = self.session.userdata.show
        if show:
            await show({"desk": self.name})
        if self.greeting:
            self.session.say(self.greeting)

    @function_tool()
    async def transfer_to_human(self, context: RunContext[CallState], reason: str, summary: str) -> str:
        """Hand the call to a human colleague.

        Args:
            reason: Short reason for the transfer.
            summary: What the caller told you so far, in one or two sentences.
        """
        return await context.userdata.transfer.request(reason, summary, self.name)

    @function_tool()
    async def back_to_front_desk(self, context: RunContext[CallState]) -> Agent | str | tuple[Agent, str]:
        """Use when the caller now wants something this desk does not handle."""
        if self.name == "receptionist":
            return "You are already at the front desk."
        from .receptionist import ReceptionistAgent  # imported here to avoid a cycle

        await context.userdata.emit("call.routed", self.name, target="receptionist", reason="new request")
        return ReceptionistAgent(returning=True), "Back to the front desk."
