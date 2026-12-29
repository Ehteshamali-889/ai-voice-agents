import { handle, json } from "@/lib/http";
import { getStore } from "@/lib/store";

const REQUIRED = [
  "LIVEKIT_URL",
  "LIVEKIT_API_KEY",
  "LIVEKIT_API_SECRET",
  "ADMIN_PASSWORD",
  "SESSION_SECRET",
  "WORKER_SHARED_SECRET",
];

export const dynamic = "force-dynamic";

/** Reports which settings are missing (names only, never values). */
export const GET = handle(async () => {
  const missing = REQUIRED.filter((name) => !process.env[name]);
  const store = getStore();
  let storeOk = true;
  try {
    await store.get("health");
  } catch {
    storeOk = false;
  }
  const persistent = !(process.env.VERCEL && store.kind === "memory");
  const ok = missing.length === 0 && storeOk && persistent;
  return json({ status: ok ? "ok" : "degraded", missing, store: { kind: store.kind, ok: storeOk, persistent } }, ok ? 200 : 503);
});
