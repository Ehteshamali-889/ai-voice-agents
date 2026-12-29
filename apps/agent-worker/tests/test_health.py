import httpx

from agent_worker.health import check


def client(status):
    return httpx.Client(transport=httpx.MockTransport(lambda _: httpx.Response(status)))


def test_health():
    assert check("http://worker/", client(200))
    assert not check("http://worker/", client(503))


def test_unreachable_is_unhealthy():
    assert not check("http://127.0.0.1:1/")
