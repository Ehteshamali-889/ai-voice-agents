from __future__ import annotations

from livekit.agents import Agent, RunContext, function_tool, llm

from ..routing.rules import Intent
from .base import BaseAgent, CallState
from .routing import route


class ReceptionistAgent(BaseAgent):
    name = "receptionist"
    greeting = "Hello, you have reached the front desk. How can I help you today?"

    def __init__(self, returning: bool = False, chat_ctx: llm.ChatContext | None = None) -> None:
        super().__init__(
            "You are the receptionist. Find out why the caller is calling, then call route_call. "
            "Use intent 'unknown' if you cannot tell. If the caller asks what you can do, do "
            "not route: say you can check an order or ticket, book an appointment, log a support "
            "problem, or connect them to a person.",
            chat_ctx,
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
        return await route(self, context.userdata, intent, utterance)
