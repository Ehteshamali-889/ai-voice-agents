import pytest

from agent_worker.routing.classifier import classify


@pytest.mark.parametrize("text,intent", [
    ("where is my package", "order_status"),
    ("I need to reschedule", "appointment"),
    ("the app shows an error", "support"),
    ("give me a human", "human"),
    ("nice weather", "unknown"),
])
def test_classify(config, text, intent):
    assert classify(config, text) == intent
