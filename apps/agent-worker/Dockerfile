# Long-lived voice worker. Deploy to LiveKit Cloud or any persistent container host.
FROM python:3.12-slim-bookworm

ENV PYTHONUNBUFFERED=1 UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy \
    MODELS_DIR=/app/models HF_HUB_DISABLE_TELEMETRY=1 PATH="/app/.venv/bin:$PATH"

RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates libgomp1 \
    && rm -rf /var/lib/apt/lists/* \
    && pip install --no-cache-dir uv \
    && useradd --system --uid 10001 --create-home app

WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY src ./src
COPY scripts ./scripts
RUN uv sync --frozen --no-dev && python scripts/download_models.py && chown -R app:app /app

USER app
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s CMD ["python", "-m", "agent_worker.health"]
CMD ["python", "-m", "agent_worker.main", "start"]
