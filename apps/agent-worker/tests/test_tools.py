from datetime import date

import pytest

from agent_worker.tools.lookup import lookup, normalize_reference
from agent_worker.tools.validation import mask_phone, validate_slot

TODAY = date(2026, 12, 29)  # Tuesday


def check(day="2026-12-30", at="10:00", name="Sam Lee", phone="+1 555 010 2000"):
    return validate_slot(name, phone, day, at, today=TODAY)


def test_valid_slot():
    assert check().ok


@pytest.mark.parametrize("kwargs,error", [
    ({"day": "2026-12-01"}, "past"),
    ({"day": "2027-01-02"}, "weekends"),
    ({"day": "tomorrow"}, "YYYY-MM-DD"),
    ({"at": "18:00"}, "between"),
    ({"at": "noon"}, "HH:MM"),
    ({"name": ""}, "name"),
    ({"phone": "12"}, "phone"),
])
def test_invalid_slots(kwargs, error):
    result = check(**kwargs)
    assert not result.ok
    assert error in " ".join(result.errors)


def test_phone_is_masked():
    assert mask_phone("+1 555 010 2000") == "***000"


@pytest.mark.parametrize("raw", ["ORD-1001", "o r d 1 0 0 1", "order 1001", "it is ORD 1001 thanks",
                                 "1, 0, 0, 1.", "one zero zero one", "O R D dash 1001", "or D Bash. 1 0 0 1"])
def test_spoken_references(raw):
    assert normalize_reference(raw) == "ORD-1001"


def test_unknown_reference():
    assert lookup("ORD-9999") is None
    assert lookup("banana") is None


@pytest.mark.parametrize("raw", ["9999", "100", "10012", "1001 or 1002", "ticket 9999"])
def test_digits_alone_must_match_exactly_one_record(raw):
    assert lookup(raw) is None
