from __future__ import annotations

from datetime import date

from livekit.agents import RunContext, ToolError, function_tool, llm

from ..tools.validation import mask_phone, validate_contact, validate_slot
from .base import CallState
from .routing import SpecialistAgent

MAX_FAILURES = 3


class IntakeAgent(SpecialistAgent):
    name = "intake"
    greeting = "I can book an appointment or log a support issue. What would you like?"

    def __init__(self, request: str = "", chat_ctx: llm.ChatContext | None = None) -> None:
        # Kept in the instructions too, so the reason for the call is never lost.
        said = ""
        if request:
            said = f' The caller already said: "{request[:300]}". Do not ask why they called.'
        super().__init__(
            f"You collect appointment bookings and support issues. Today is {date.today():%A %Y-%m-%d}. "
            "For an appointment collect name, phone, date and time, then call book_appointment. "
            "For a problem collect name, phone and a description, then call submit_issue. "
            "Ask for one missing detail at a time. Repeat the name back so the caller can correct it."
            f"{said}",
            chat_ctx,
        )
        self.failures = 0
        if request:  # they already said why, so do not ask again
            self.greeting = "I can help with that. What is your name?"

    async def _fail(self, context: RunContext[CallState], errors: list[str]) -> str:
        self.failures += 1
        if self.failures >= MAX_FAILURES:
            return await context.userdata.transfer.request(
                "validation failed repeatedly", "; ".join(errors), self.name
            )
        raise ToolError("I could not save that: " + "; ".join(errors) + ". Could you correct it?")

    @function_tool()
    async def book_appointment(
        self, context: RunContext[CallState], name: str, phone: str, day: str, at: str
    ) -> str:
        """Validate and book an appointment.

        Args:
            name: Caller's name.
            phone: Caller's phone number.
            day: Date as YYYY-MM-DD.
            at: Time as HH:MM, 24 hour clock.
        """
        result = validate_slot(name, phone, day, at)
        if not result.ok:
            return await self._fail(context, result.errors)
        await context.userdata.emit(
            "intake.submitted", self.name, kind="appointment", name=name, phone=mask_phone(phone),
            day=day, time=at,
        )
        return f"Booked for {name} on {day} at {at}."

    @function_tool()
    async def submit_issue(
        self, context: RunContext[CallState], name: str, phone: str, description: str
    ) -> str:
        """Log a support issue.

        Args:
            name: Caller's name.
            phone: Caller's phone number.
            description: The problem in the caller's words.
        """
        errors = validate_contact(name, phone)
        if len(description.strip()) < 5:
            errors.append("description is too short")
        if errors:
            return await self._fail(context, errors)
        await context.userdata.emit(
            "intake.submitted", self.name, kind="support", name=name, phone=mask_phone(phone),
            description=description[:500],
        )
        return "The issue is logged. A colleague will follow up."
