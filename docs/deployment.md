# Deployment

## A. Free hosted demo (no server, no card)
You need accounts on GitHub, [LiveKit Cloud](https://cloud.livekit.io), [Vercel](https://vercel.com),
[Upstash](https://upstash.com) and [Google AI Studio](https://aistudio.google.com). Never commit keys.

1. **Push** this repository to GitHub.
2. **LiveKit Cloud:** create a project; copy its URL, API key and API secret.
3. **Upstash:** create a Redis database; copy the REST URL and REST token.
4. **Gemini:** create an API key. (Optional backup: a Groq key.)
5. **Vercel:** import the repository, set *Root Directory* to `apps/web`, and add
   `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `ADMIN_PASSWORD`, `SESSION_SECRET`,
   `WORKER_SHARED_SECRET`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.
   Deploy, then open `/api/health`: it should say `ok`.
6. **Worker:** install the [LiveKit CLI](https://docs.livekit.io/home/cli/), then create
   `apps/agent-worker/.env.cloud` (ignored by git and by the Docker build):

   ```
   WEB_BASE_URL=https://your-app.vercel.app
   WORKER_SHARED_SECRET=<same value as on Vercel>
   GEMINI_API_KEY=<key>
   LLM_CHAIN=gemini,groq,rules
   ```

   ```bash
   cd apps/agent-worker
   lk cloud auth
   lk agent create --secrets-file=.env.cloud
   lk agent logs
   ```
   LiveKit injects `LIVEKIT_URL`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET` itself.
   Later releases: `lk agent deploy`.
7. Open the site, choose **Try a call** and allow the microphone.

**If replies are slow**, the free instance is too small for local speech models. Change them without
code changes: `lk agent update-secrets --secrets "STT_PROVIDER=livekit" --secrets "TTS_PROVIDER=livekit"`
(uses LiveKit inference credits), or `STT_PROVIDER=groq` with `GROQ_API_KEY`.

## B. Local development
Without Docker, using your LiveKit Cloud project. Put the LiveKit and Upstash values in
`apps/web/.env.local` and the Gemini key in `apps/agent-worker/.env.cloud`, then:

```bash
pnpm install
node scripts/setup-local.mjs        # generates the app secrets and the worker's .env
cd apps/agent-worker && uv sync && uv run python scripts/download_models.py && cd ../..
pnpm dev                            # website on http://localhost:3000 plus the worker
```

For a fully offline setup, fill both files from `.env.example` and start
`docker compose -f infra/docker-compose.yml up -d` (local LiveKit and Ollama).

## C. Your own VPS
Point a DNS name at the server, create `infra/.env.prod` (`DOMAIN`, LiveKit key and secret you generate,
and the worker variables), open TCP 80/443/7881 and UDP 50000-60000, then run `infra/deploy/deploy.sh`.
Set the web app's `LIVEKIT_URL` to `wss://<DOMAIN>`.

## Phone calls (optional, not free)
The browser demo needs no phone number. For PSTN, attach a number or SIP trunk (LiveKit Cloud dashboard,
or `livekit-sip` with `infra/sip.yaml`), apply `infra/sip/*.json`, and set `SIP_OUTBOUND_TRUNK_ID` and
`OPERATOR_PHONE` to have transfers dial an operator.
