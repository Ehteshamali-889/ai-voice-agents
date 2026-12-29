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


def normalize_reference(raw: str) -> str | None:
    """Accepts speech-style input such as 'o r d 1 0 0 1' or 'ticket TCK 2001'."""
    compact = re.sub(r"[^A-Z0-9]", "", raw.upper())
    match = re.search(r"(ORD|ORDER|TCK|TICKET)(\d{4})", compact)
    if not match:
        return None
    prefix = "ORD" if match.group(1).startswith("ORD") else "TCK"
    return f"{prefix}-{match.group(2)}"


def lookup(raw: str) -> Record | None:
    reference = normalize_reference(raw)
    return RECORDS.get(reference) if reference else None
