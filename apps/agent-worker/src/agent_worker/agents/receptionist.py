from __future__ import annotations

from livekit.agents import Agent, RunContext, function_tool

from ..routing.rules import Intent
from .base import BaseAgent, CallState
from .intake import IntakeAgent
from .order_status import OrderStatusAgent


class ReceptionistAgent(BaseAgent):
    name = "receptionist"
    greeting = "Hello, you have reached the front desk. How can I help you today?"

    def __init__(self, returning: bool = False) -> None:
        super().__init__(
            "You are the receptionist. Find out why the caller is calling, then call route_call. "
            "Use intent 'unknown' if you cannot tell. If the caller asks what you can do, do "
            "not route: say you can check an order or ticket, book an appointment, log a support "
            "problem, or connect them to a person."
        )

        if returning:
            self.greeting = "Sure. What else can I help you with?"

    @function_tool()
    async def route_call(
        self, context: RunContext[CallState], intent: Intent, utterance: str
    ) -> Agent | str | tuple[Agent, str]:
        """Route the caller to the right place.

        Args:
            intent: The caller's intent.
            utterance: The caller's request in their own words.
        """
        state = context.userdata
        decision = state.router.decide(intent, utterance)
        await state.emit(
            "call.routed", self.name,
            target=decision.target, ruleId=decision.rule_id, reason=decision.reason,
        )
        if decision.needs_clarification:
            return "Intent is unclear. Ask one short question to find out what the caller needs."
        if decision.target == "intake":
            return IntakeAgent(), "Transferring to intake."
        if decision.target == "order_status":
            return OrderStatusAgent(utterance), "Transferring to order status."
        return await state.transfer.request(decision.reason, f"Caller said: {utterance}", self.name)
