"""Warm transfer that works on self-hosted LiveKit and LiveKit Cloud.

The caller stays in the room, an operator joins it (browser, or SIP dial-out), the agent
reads a short summary and then leaves. No server-side MoveParticipant is needed.
"""

from __future__ import annotations

import logging
from collections.abc import Awaitable, Callable
from dataclasses import dataclass

from ..events import CallEvent, EventSink

logger = logging.getLogger("agent_worker.transfer")

OPERATOR_PREFIX = "operator-"
Dialer = Callable[[str], Awaitable[None]]


def is_operator(identity: str) -> bool:
    return identity.startswith(OPERATOR_PREFIX)


@dataclass
class PendingTransfer:
    reason: str
    summary: str


class TransferService:
    def __init__(self, call_id: str, sink: EventSink, dialer: Dialer | None = None) -> None:
        self.call_id = call_id
        self.sink = sink
        self.dialer = dialer
        self.pending: PendingTransfer | None = None
        self.completed = False

    async def request(self, reason: str, summary: str, agent: str) -> str:
        """Returns what the agent should tell the caller."""
        if self.pending or self.completed:
            return "A transfer is already in progress. Please hold."
        self.pending = PendingTransfer(reason[:300], summary[:1000])
        await self.sink.emit(
            CallEvent(
                callId=self.call_id,
                type="transfer.requested",
                agent=agent,
                data={"reason": self.pending.reason, "summary": self.pending.summary, "mode": "warm"},
            )
        )
        if self.dialer:
            try:
                await self.dialer(self.call_id)
            except Exception as error:  # a failed dial must not end the call
                logger.warning("operator dial-out failed: %s", error)
                await self.sink.emit(CallEvent(callId=self.call_id, type="transfer.failed", data={}))
                return "I could not reach the phone line. I have logged your request for a callback."
        return "I am connecting you to a colleague. Please hold."

    async def operator_joined(self, identity: str) -> str | None:
        """Returns the briefing to speak, or None if there is nothing to hand over."""
        if not is_operator(identity) or self.pending is None:
            return None
        briefing = f"Handing over. Reason: {self.pending.reason}. {self.pending.summary}"
        self.pending, self.completed = None, True
        await self.sink.emit(
            CallEvent(callId=self.call_id, type="transfer.completed", data={"operator": identity})
        )
        return briefing
