"""Mock order and ticket backend."""

from __future__ import annotations

import re
from dataclasses import dataclass


@dataclass(frozen=True)
class Record:
    reference: str
    status: str
    detail: str
    escalate: bool = False


RECORDS = {
    r.reference: r
    for r in (
        Record("ORD-1001", "shipped", "Arrives in 2 days."),
        Record("ORD-1002", "processing", "Leaves the warehouse tomorrow."),
        Record("ORD-1003", "delayed", "Held by the carrier for more than 5 days.", escalate=True),
        Record("TCK-2001", "open", "An engineer is working on it."),
        Record("TCK-2002", "urgent", "Service outage reported, waiting for an owner.", escalate=True),
    )
}


DIGIT_WORDS = {"ZERO": "0", "OH": "0", "ONE": "1", "TWO": "2", "THREE": "3", "FOUR": "4",
               "FIVE": "5", "SIX": "6", "SEVEN": "7", "EIGHT": "8", "NINE": "9"}


def normalize_reference(raw: str) -> str | None:
    """Accepts speech-style input: 'o r d 1 0 0 1', 'ticket TCK 2001', 'one zero zero one'.

    Speech recognition often loses the letters, so four digits alone are accepted when they
    belong to exactly one known record.
    """
    words = re.findall(r"[A-Z]+|\d+", raw.upper())
    compact = "".join(DIGIT_WORDS.get(word, word) for word in words)
    match = re.search(r"(ORD|ORDER|TCK|TICKET)(?:NUMBER|DASH)?(\d{4})(?!\d)", compact)
    if match:
        prefix = "ORD" if match.group(1).startswith("ORD") else "TCK"
        return f"{prefix}-{match.group(2)}"
    digits = re.findall(r"(?<!\d)\d{4}(?!\d)", compact)
    if len(digits) != 1:
        return None
    known = [reference for reference in RECORDS if reference.endswith(digits[0])]
    return known[0] if len(known) == 1 else None


def lookup(raw: str) -> Record | None:
    reference = normalize_reference(raw)
    return RECORDS.get(reference) if reference else None
