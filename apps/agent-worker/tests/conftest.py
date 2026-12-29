import pytest

from agent_worker.agents import CallState
from agent_worker.events import MemorySink
from agent_worker.routing.router import Router
from agent_worker.routing.rules import load_default_config
from agent_worker.telephony.transfer import TransferService


@pytest.fixture
def config():
    return load_default_config()


@pytest.fixture
def sink():
    return MemorySink()


@pytest.fixture
def state(config, sink):
    return CallState("call-test", sink, Router(config), TransferService("call-test", sink))
