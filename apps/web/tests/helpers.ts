import { afterEach, beforeEach, vi } from "vitest";
import { createSession } from "@/lib/auth";
import { MemoryStore, setStore } from "@/lib/store";

export const SECRET = "w".repeat(32);

export function setupTestEnv() {
  beforeEach(() => {
    setStore(new MemoryStore());
    vi.stubEnv("ADMIN_PASSWORD", "correct-horse-battery");
    vi.stubEnv("SESSION_SECRET", "s".repeat(32));
    vi.stubEnv("WORKER_SHARED_SECRET", SECRET);
    vi.stubEnv("LIVEKIT_URL", "wss://example.livekit.cloud");
    vi.stubEnv("LIVEKIT_API_KEY", "APItest");
    vi.stubEnv("LIVEKIT_API_SECRET", "k".repeat(40));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    setStore(undefined);
  });
}

export function req(method: string, body?: unknown, headers: Record<string, string> = {}) {
  return new Request("http://test.local/api", {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export const adminHeaders = () => ({ cookie: `admin_session=${createSession()}` });
export const workerHeaders = { authorization: `Bearer ${SECRET}` };
