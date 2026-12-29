"""Mock validation for intake slots. Replace with a real calendar/CRM call."""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from datetime import date, time

OPENING, CLOSING = time(9, 0), time(17, 0)


@dataclass(frozen=True)
class ValidationResult:
    ok: bool
    errors: list[str] = field(default_factory=list)


def validate_contact(name: str, phone: str) -> list[str]:
    errors = []
    if len(name.strip()) < 2:
        errors.append("name is missing")
    if not 7 <= len(re.sub(r"\D", "", phone)) <= 15:
        errors.append("phone number must have 7 to 15 digits")
    return errors


def validate_slot(name: str, phone: str, day: str, at: str, today: date | None = None) -> ValidationResult:
    """day is YYYY-MM-DD and at is HH:MM (24 hour)."""
    today = today or date.today()
    errors = validate_contact(name, phone)
    try:
        parsed_day = date.fromisoformat(day)
        if parsed_day < today:
            errors.append("date is in the past")
        elif parsed_day.weekday() >= 5:
            errors.append("we are closed at weekends")
    except ValueError:
        errors.append("date must be YYYY-MM-DD")
    try:
        parsed_time = time.fromisoformat(at)
        if not OPENING <= parsed_time < CLOSING:
            errors.append("time must be between 09:00 and 17:00")
    except ValueError:
        errors.append("time must be HH:MM")
    return ValidationResult(not errors, errors)


def mask_phone(phone: str) -> str:
    digits = re.sub(r"\D", "", phone)
    return f"***{digits[-3:]}" if len(digits) >= 3 else "***"
