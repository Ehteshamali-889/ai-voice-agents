# Free-tier limits (checked December 2026; verify before relying on them)

| Service | Free allowance | Source |
|---|---|---|
| LiveKit Cloud (Build) | 1,000 agent session minutes, 1 agent deployment, 5 concurrent sessions; agents sleep when idle (10-20 s cold start) | [pricing](https://livekit.com/pricing), [quotas](https://docs.livekit.io/deploy/admin/quotas-and-limits/) |
| Upstash Redis | 256 MB, 500K commands per month | [pricing](https://upstash.com/pricing/redis) |
| Vercel Hobby | Non-commercial use only | [vercel.com](https://vercel.com/pricing) |
| Groq | Low per-model request limits | [rate limits](https://console.groq.com/docs/rate-limits) |
| Gemini API | Limits are not published as a fixed table; free-tier data may be used by Google | [AI Studio](https://aistudio.google.com) |

The demo protects these with `CALLS_PER_IP`, `CALLS_PER_DAY` and `MAX_CALL_SECONDS`. The call page shows visitors how much of each limit is used (`GET /api/usage`); set `MAX_CALL_SECONDS` on the web app too if you change it.
