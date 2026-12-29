"""Sends the caller to the right desk. Used by the receptionist and by every specialist."""

from __future__ import annotations

from livekit.agents import Agent, RunContext, function_tool, llm

from ..routing.rules import Intent
from .base import BaseAgent, CallState

CLARIFY = "Sorry, could you tell me a little more about what you need?"


async def route(agent: BaseAgent, state: CallState, intent: str, utterance: str):
    # Imported here because the desks import this module.
    from .intake import IntakeAgent
    from .order_status import OrderStatusAgent
    from .receptionist import ReceptionistAgent

    decision = state.router.decide(intent, utterance)
    await state.emit(
        "call.routed", agent.name,
        target=decision.target, ruleId=decision.rule_id, reason=decision.reason,
    )
    if decision.target == agent.name:
        return CLARIFY if decision.needs_clarification else "I can help with that here. Tell me more."
    # A new desk starts with an empty memory unless the conversation is handed over.
    history = agent.chat_ctx.copy(exclude_instructions=True, exclude_function_call=True)
    if decision.target == "receptionist":
        return ReceptionistAgent(returning=True, chat_ctx=history), "Back to the front desk."
    if decision.target == "intake":
        return IntakeAgent(utterance, chat_ctx=history), "Transferring to intake."
    if decision.target == "order_status":
        return OrderStatusAgent(utterance, chat_ctx=history), "Transferring to order status."
    return await state.transfer.request(decision.reason, f"Caller said: {utterance}", agent.name)


class SpecialistAgent(BaseAgent):
    def __init__(self, instructions: str, chat_ctx: llm.ChatContext | None = None) -> None:
        super().__init__(
            f"{instructions} If the caller asks for something your desk does not handle, call "
            "change_desk. Use transfer_to_human only when they ask for a person or you cannot help.",
            chat_ctx,
        )

    @function_tool()
    async def change_desk(
        self, context: RunContext[CallState], intent: Intent, utterance: str
    ) -> Agent | str | tuple[Agent, str]:
        """Move the caller to the desk that handles their new request.

        Args:
            intent: The caller's new intent.
            utterance: The new request in the caller's own words.
        """
        return await route(self, context.userdata, intent, utterance)
