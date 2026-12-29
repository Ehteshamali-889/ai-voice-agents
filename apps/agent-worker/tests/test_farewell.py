import pytest

from agent_worker.farewell import is_farewell


@pytest.mark.parametrize("text", [
    "Thanks Bye Bye", "bye", "Goodbye.", "OK, that's all, thank you", "No thanks", "please end the call",
])
def test_farewells(text):
    assert is_farewell(text)


@pytest.mark.parametrize("text", [
    "", "thanks", "don't hang up", "bye the way where is my order", "that is not all",
    "Where is order 1001?", "no thanks I want a person",
])
def test_not_farewells(text):
    assert not is_farewell(text)
