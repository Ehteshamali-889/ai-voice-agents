from __future__ import annotations

from livekit.agents import RunContext, function_tool

from ..tools.lookup import lookup, normalize_reference
from .base import BaseAgent, CallState

MAX_MISSES = 2


class OrderStatusAgent(BaseAgent):
    name = "order_status"
    greeting = "I can check an order or a ticket. What is the reference number?"

    def __init__(self) -> None:
        super().__init__(
            "You check order and ticket status with lookup_reference. References look like "
            "ORD-1001 or TCK-2001."
        )
        self.misses = 0

    @function_tool()
    async def lookup_reference(self, context: RunContext[CallState], reference: str) -> str:
        """Look up an order or ticket.

        Args:
            reference: The reference the caller said, for example ORD-1001.
        """
        record = lookup(reference)
        await context.userdata.emit(
            "lookup.performed", self.name,
            reference=normalize_reference(reference) or reference[:40], found=record is not None,
        )
        if record is None:
            self.misses += 1
            if self.misses >= MAX_MISSES:
                return await context.userdata.transfer.request(
                    "reference not found", f"Caller gave {reference[:40]}", self.name
                )
            return "No record found. Ask the caller to repeat the reference."
        message = f"{record.reference} is {record.status}. {record.detail}"
        if record.escalate:
            handover = await context.userdata.transfer.request(
                f"{record.reference} is {record.status}", record.detail, self.name
            )
            return f"{message} {handover}"
        return message
