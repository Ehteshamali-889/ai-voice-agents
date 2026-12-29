import asyncio

from agent_worker.events import ScreenSink
from agent_worker.telephony.transfer import TransferService


async def test_operator_gets_a_briefing_once(sink):
    service = TransferService("c1", sink)
    await service.request("billing", "Charged twice", "intake")
    assert "already in progress" in await service.request("again", "x", "intake")
    assert await service.operator_joined("caller-abc") is None
    assert "Charged twice" in await service.operator_joined("operator-1")
    assert await service.operator_joined("operator-2") is None
    assert sink.types() == ["transfer.requested", "transfer.completed"]


async def test_sip_dialer_is_called(sink):
    rooms = []

    async def dial(room):
        rooms.append(room)

    await TransferService("c1", sink, dial).request("r", "s", "receptionist")
    assert rooms == ["c1"]


async def test_failed_dial_does_not_crash_the_call(sink):
    async def dial(_):
        raise ConnectionError("trunk down")

    message = await TransferService("c1", sink, dial).request("r", "s", "receptionist")
    assert "callback" in message
    assert sink.types()[-1] == "transfer.failed"


async def test_caller_is_released_when_nobody_joins(sink):
    said = []

    async def announce(text):
        said.append(text)

    service = TransferService("c1", sink, wait_seconds=0.01, announce=announce)
    await service.request("billing", "Charged twice", "intake")
    await asyncio.sleep(0.05)
    assert "no colleague is free" in said[0]
    assert sink.types() == ["transfer.requested", "transfer.failed"]
    assert await service.operator_joined("operator-1") is None
    assert "connecting" in await service.request("billing", "again", "intake")
    service.close()


async def test_operator_joining_cancels_the_timeout(sink):
    service = TransferService("c1", sink, wait_seconds=0.01)
    await service.request("billing", "x", "intake")
    await service.operator_joined("operator-1")
    await asyncio.sleep(0.03)
    assert sink.types() == ["transfer.requested", "transfer.completed"]


async def test_screen_follows_the_transfer(sink):
    shown = []

    async def show(attributes):
        shown.append(attributes["transfer"])

    service = TransferService("c1", ScreenSink(sink, show))
    await service.request("r", "s", "receptionist")
    await service.operator_joined("operator-1")
    assert shown == ["waiting", "joined"]
    assert sink.types() == ["transfer.requested", "transfer.completed"]
