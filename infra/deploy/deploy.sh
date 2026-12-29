#!/usr/bin/env bash
# Build and (re)start the self-hosted stack on the VPS. Run from the repository root.
set -euo pipefail
test -f infra/.env.prod || { echo "Create infra/.env.prod first (see docs/deployment.md)" >&2; exit 1; }
docker compose --env-file infra/.env.prod -f infra/docker-compose.prod.yml up -d --build --remove-orphans
docker compose --env-file infra/.env.prod -f infra/docker-compose.prod.yml ps
