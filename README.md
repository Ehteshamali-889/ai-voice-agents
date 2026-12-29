# Voice Agents

[![web](../../actions/workflows/web.yml/badge.svg)](../../actions/workflows/web.yml)
[![worker](../../actions/workflows/worker.yml/badge.svg)](../../actions/workflows/worker.yml)

Real-time AI phone agents with intent routing and warm transfer, built on open-source speech models and
free tiers. Talk to them in the browser, or connect a SIP number.

- **Receptionist** classifies the request and routes it, or hands over to a person.
- **Appointment / support intake** captures details and validates them with a tool.
- **Order / ticket status** looks up mock records and escalates problems.

## Layout
| Path | What |
|---|---|
| `apps/web` | Next.js: call UI, token minting, routing rule editor, operator desk, call logs |
| `apps/agent-worker` | Python LiveKit Agents worker: STT/LLM/TTS adapters, agents, router |
| `packages/shared` | Zod + JSON schemas for rules, agent configs and call events; rule evaluator |
| `infra` | Local and VPS compose files, proxy notes, SIP and host configs |
| `.github/workflows` | Separate pipelines for web and worker |

## Why the voice worker is not on Vercel or Cloudflare serverless
A voice agent is a long-lived process, not a request handler:
- It registers with LiveKit and **waits** for calls, then stays connected for the whole call.
  Serverless functions are started by a request and stopped at a maximum duration, including
  on platforms that now support WebSockets.
- It keeps speech models **loaded in memory**. Reloading them per invocation would add seconds to
  every turn, and they depend on native libraries and hundreds of megabytes of files.
- It streams audio continuously and needs steady CPU between network events.

So the web app (short requests) runs on Vercel, and the worker runs as a container on LiveKit Cloud,
a VPS, Render or Fly.

## Quick start
Requirements: Node 22, pnpm 10, [uv](https://docs.astral.sh/uv/), Docker.
See [local development](docs/deployment.md#b-local-development) and the
[free hosted deployment](docs/deployment.md#a-free-hosted-demo-no-server-no-card).

Chat with the agents in text, without audio or LiveKit:
```bash
cd apps/agent-worker && uv sync && LLM_CHAIN=rules uv run python scripts/chat.py
```

## Testing
```bash
pnpm check                      # lint, type check, unit tests, build (web, shared, worker)
pnpm --filter @voice/web e2e    # browser smoke test (needs Chrome; run after build)
cd apps/agent-worker && RUN_MODEL_TESTS=1 uv run pytest -m models   # real speech models
```

## Health checks
- Web: `GET /api/health` lists missing settings (names only) and storage status.
- Worker: HTTP on port 8081, used by the container `HEALTHCHECK`.

## Security and privacy
Admin pages use a signed HttpOnly cookie; the worker API uses a shared secret; callers get a random
room and a short-lived token; public calls are rate limited and time limited. Phone numbers are masked
in logs and logs expire after 7 days. This is a demo with mock data: do not use real personal data.

## Known limits
- One admin account; no user management.
- Speech is configured for English.
- Small CPU instances make local speech models slow; see [deployment](docs/deployment.md) to switch providers.
- SIP and phone dial-out are wired but need a paid number or trunk to verify.

## Docs
[Architecture](docs/architecture.md) · [Deployment](docs/deployment.md) ·
[Free-tier limits](docs/free-tier-limits.md) · [Demo script](docs/demo-script.md)

## License
MIT. Third-party models and libraries keep their own licenses: Kokoro weights are Apache-2.0 (its
phonemizer uses GPL espeak-ng), and the optional Piper engine is GPL-3.0.
