import json
from pathlib import Path

import httpx

from agent_worker.events import CallEvent, WebClient

SHARED = Path(__file__).parents[3] / "packages" / "shared"


def client(handler):
    return WebClient("https://web.test", "s3cret", httpx.AsyncClient(transport=httpx.MockTransport(handler)))


def test_shared_event_fixtures_parse():
    for raw in json.loads((SHARED / "fixtures" / "events.json").read_text()):
        CallEvent.model_validate(raw)


def test_event_fields_and_types_match_schema():
    schema = json.loads((SHARED / "schemas" / "call-event.schema.json").read_text())
    assert set(CallEvent.model_fields) == set(schema["properties"])
    emitted = {"call.started", "call.routed", "transcript", "intake.submitted", "lookup.performed",
               "transfer.requested", "transfer.completed", "transfer.failed", "call.ended"}
    assert emitted == set(schema["properties"]["type"]["enum"])


async def test_events_are_posted_with_the_secret():
    seen = []

    def handler(request):
        seen.append((request.url.path, request.headers["authorization"], json.loads(request.content)))
        return httpx.Response(202)

    await client(handler).emit(CallEvent(callId="c1", type="call.started"))
    path, auth, body = seen[0]
    assert (path, auth) == ("/api/worker/events", "Bearer s3cret")
    assert "agent" not in body


async def test_web_outage_never_breaks_a_call(config):
    web = client(lambda _: httpx.Response(500))
    await web.emit(CallEvent(callId="c1", type="call.ended"))
    assert await web.routing_config() == config


async def test_rules_are_read_from_the_web_app(config):
    data = config.model_dump()
    data["fallbackTarget"] = "intake"
    loaded = await client(lambda _: httpx.Response(200, json=data)).routing_config()
    assert loaded.fallbackTarget == "intake"
