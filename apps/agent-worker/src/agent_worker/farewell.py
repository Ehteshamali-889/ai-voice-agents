"""Spots a caller saying goodbye, so the call can end without asking a model."""

from __future__ import annotations

import re

GOODBYE = "Thank you for calling. Goodbye!"

_BYE = re.compile(
    r"\b(bye|goodbye|hang up|end (the |this )?call|that's all|that is all|that's it|nothing else)\b"
    r"|^no,? (thanks|thank you)$"
)
# A sentence that also asks for something is not a goodbye.
_STILL_BUSY = re.compile(
    r"\b(order|ticket|book|appointment|router|human|person|not|don't|before|but|where|check)\b"
)
MAX_WORDS = 8


def is_farewell(text: str) -> bool:
    words = re.sub(r"[^a-z' ]+", " ", text.lower().replace("’", "'")).split()
    said = " ".join(words)
    return 0 < len(words) <= MAX_WORDS and bool(_BYE.search(said)) and not _STILL_BUSY.search(said)
