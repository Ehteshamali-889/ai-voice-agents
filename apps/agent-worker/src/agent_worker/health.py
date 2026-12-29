"""Container health check: the agent server answers on port 8081 once registered."""

from __future__ import annotations

import os
import sys

import httpx


def check(url: str, client: httpx.Client | None = None) -> bool:
    try:
        response = (client or httpx.Client(timeout=3.0)).get(url)
        return response.status_code == 200
    except httpx.HTTPError:
        return False


if __name__ == "__main__":
    sys.exit(0 if check(os.environ.get("HEALTH_URL", "http://127.0.0.1:8081/")) else 1)
