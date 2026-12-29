from __future__ import annotations

from livekit.agents import RunContext, function_tool, llm

from ..tools.lookup import lookup, normalize_reference
from .base import CallState
from .routing import SpecialistAgent

MAX_MISSES = 2


class OrderStatusAgent(SpecialistAgent):
    name = "order_status"
    greeting = "I can check an order or a ticket. What is the reference number?"

    def __init__(self, request: str = "", chat_ctx: llm.ChatContext | None = None) -> None:
        super().__init__(
            "You check order and ticket status with lookup_reference. References look like "
            "ORD-1001 or TCK-2001. Speech recognition may mishear the letters or split the "
            "reference over several turns: call the tool as soon as you have four digits.",
            chat_ctx,
        )
        self.misses = 0
        # If the caller already gave the reference, answer at once instead of asking again.
        self.pending = normalize_reference(request)
        if self.pending:
            self.greeting = ""

    async def on_enter(self) -> None:
        if self.pending:
            if self.session.userdata.show:
                await self.session.userdata.show({"desk": self.name})
            self.session.say(await self.check(self.session.userdata, self.pending))
            return
        await super().on_enter()

    @function_tool()
    async def lookup_reference(self, context: RunContext[CallState], reference: str) -> str:
        """Look up an order or ticket.

        Args:
            reference: The reference the caller said, for example ORD-1001 or just 1001.
        """
        return await self.check(context.userdata, reference)

    async def check(self, state: CallState, reference: str) -> str:
        record = lookup(reference)
        await state.emit(
            "lookup.performed", self.name,
            reference=normalize_reference(reference) or reference[:40], found=record is not None,
        )
        if record is None:
            self.misses += 1
            if self.misses >= MAX_MISSES:
                return await state.transfer.request(
                    "reference not found", f"Caller gave {reference[:40]}", self.name
                )
            return "I could not find that record. Please repeat the reference number."
        message = f"{record.reference} is {record.status}. {record.detail}"
        if record.escalate:
            handover = await state.transfer.request(
                f"{record.reference} is {record.status}", record.detail, self.name
            )
            return f"{message} {handover}"
        return message
