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
