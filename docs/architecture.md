# Architecture

```mermaid
flowchart LR
  B[Browser] -- HTTPS --> W[apps/web on Vercel]
  B -- WebRTC audio and text --> L[LiveKit Cloud]
  P[Phone via SIP, optional] --> L
  L <--> A[agent-worker container]
  W -- REST --> R[(Upstash Redis)]
  A -- rules and call events, bearer secret --> W
  A -- LLM --> G[Gemini, then Groq, then keyword rules]
```

## One call, step by step
1. The browser asks `POST /api/token`. The web app rate limits it, creates a random room and
   signs a 10 minute token that also dispatches the agent.
2. The worker joins, reads the routing rules from the web app and greets the caller.
3. Audio goes VAD -> speech-to-text -> LLM with tools -> text-to-speech. Typed messages skip the first two.
4. The receptionist calls `route_call`. The router combines the model's intent with keyword rules:
   an explicit request for a person always wins, and unclear requests get up to two questions.
5. Intake validates slots; order status looks up mock records and escalates delayed or urgent ones.
6. Warm transfer: the call shows up on `/operator`, the operator joins the same room, the agent
   reads a summary and leaves. With a SIP trunk configured it can also dial a phone.

## Design choices
- **Rules are data.** The same JSON is evaluated by TypeScript (preview) and Python (live call);
  shared fixtures keep them identical.
- **The worker is stateless.** Rules and logs live behind the web API, so it can scale to zero.
- **A call never fails because logging failed.** Web outages are logged and built-in rules used.
- **Providers are env variables.** STT: faster-whisper, whisper.cpp, Groq, LiveKit Inference.
  TTS: Kokoro, Piper, LiveKit Inference. LLM: Ollama, Gemini, Groq, keyword rules.
