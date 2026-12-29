// Prepares the local settings files: `node scripts/setup-local.mjs` from the repository root.
// Reads what you already filled in, generates the app's own secrets, and never prints a value.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const WEB = "apps/web/.env.local";
const WORKER = "apps/agent-worker/.env";
const SOURCES = [".env", "apps/agent-worker/.env.cloud", WORKER, WEB]; // later files win

function read(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=(.*)$/);
    const value = match?.[2].trim().replace(/^(["'])(.*)\1$/, "$2");
    if (value && !/^(devkey|secretsecret|ws:\/\/localhost)/.test(value)) out[match[1]] = value;
  }
  return out;
}

const found = Object.assign({}, ...SOURCES.map(read));
const secret = () => randomBytes(32).toString("hex");
found.ADMIN_PASSWORD ??= randomBytes(12).toString("base64url");
found.SESSION_SECRET ??= secret();
found.WORKER_SHARED_SECRET ??= secret();

const write = (path, keys, fixed = {}) => {
  const values = { ...found, ...fixed };
  writeFileSync(path, keys.map((k) => `${k}=${values[k] ?? ""}`).join("\n") + "\n");
};
const livekit = ["LIVEKIT_URL", "LIVEKIT_API_KEY", "LIVEKIT_API_SECRET"];
const upstash = ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"];

const limits = ["CALLS_PER_IP", "CALLS_PER_DAY"];
const admin = ["ADMIN_PASSWORD", "SESSION_SECRET", "WORKER_SHARED_SECRET"];
write(WEB, [...livekit, ...upstash, ...admin, ...limits]);

const ai = ["GEMINI_API_KEY", "GROQ_API_KEY", "LLM_CHAIN", "STT_PROVIDER", "WHISPER_MODEL"];
write(WORKER, [...livekit, "WEB_BASE_URL", "WORKER_SHARED_SECRET", ...ai], {
  WEB_BASE_URL: "http://localhost:3000",
  LLM_CHAIN: "gemini,groq,rules",
  // A Groq key also gives much better speech recognition than the small local model.
  STT_PROVIDER: found.GROQ_API_KEY ? "groq" : (found.STT_PROVIDER ?? "faster_whisper"),
});

const missing = [...livekit, "GEMINI_API_KEY"].filter((k) => !found[k]);
console.log(missing.length ? `Still missing: ${missing.join(", ")}` : "Settings are ready.");
console.log(`Your admin password is ADMIN_PASSWORD in ${WEB}.`);
