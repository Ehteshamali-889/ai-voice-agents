"""Call events sent to the web app for the call log."""

from __future__ import annotations

import logging
from datetime import UTC, datetime
from typing import Protocol

import httpx
from pydantic import BaseModel, Field

from .routing.rules import RoutingConfig, load_default_config

logger = logging.getLogger("agent_worker.events")


class CallEvent(BaseModel):
    callId: str
    type: str
    at: str = Field(default_factory=lambda: datetime.now(UTC).isoformat())
    agent: str | None = None
    data: dict[str, str | int | float | bool | None] = Field(default_factory=dict)


class EventSink(Protocol):
    async def emit(self, event: CallEvent) -> None: ...


class LogSink:
    async def emit(self, event: CallEvent) -> None:
        logger.info("call event %s %s", event.type, event.callId)


class MemorySink:
    def __init__(self) -> None:
        self.events: list[CallEvent] = []

    async def emit(self, event: CallEvent) -> None:
        self.events.append(event)

    def types(self) -> list[str]:
        return [e.type for e in self.events]


class WebClient:
    """Reads routing rules from, and posts events to, the web app. Never raises into a call."""

    def __init__(self, base_url: str, secret: str, client: httpx.AsyncClient | None = None) -> None:
        self._client = client or httpx.AsyncClient(timeout=5.0)
        self._base = base_url.rstrip("/")
        self._headers = {"Authorization": f"Bearer {secret}"}

    async def emit(self, event: CallEvent) -> None:
        try:
            response = await self._client.post(
                f"{self._base}/api/worker/events",
                json=event.model_dump(exclude_none=True),
                headers=self._headers,
            )
            response.raise_for_status()
        except httpx.HTTPError as error:
            logger.warning("could not deliver %s: %s", event.type, error)

    async def routing_config(self) -> RoutingConfig:
        try:
            response = await self._client.get(f"{self._base}/api/worker/config", headers=self._headers)
            response.raise_for_status()
            return RoutingConfig.model_validate(response.json())
        except (httpx.HTTPError, ValueError) as error:
            logger.warning("using built-in routing rules: %s", error)
            return load_default_config()

    async def close(self) -> None:
        await self._client.aclose()
