import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { GET as health } from "@/app/api/health/route";
import { FileStore, setStore, UpstashStore } from "@/lib/store";
import { req, setupTestEnv } from "./helpers";

setupTestEnv();

describe("stores", () => {
  it("persists to a file", async () => {
    const path = join(mkdtempSync(join(tmpdir(), "store-")), "data.json");
    const first = new FileStore(path);
    await first.set("a", "1");
    await first.push("list", "x", 2);
    await first.push("list", "y", 2);
    await first.push("list", "z", 2);
    const second = new FileStore(path);
    expect(await second.get("a")).toBe("1");
    expect(await second.list("list")).toEqual(["y", "z"]);
    expect(await second.incr("n", 60)).toBe(1);
    expect(await second.incr("n", 60)).toBe(2);
  });

  it("speaks the Upstash pipeline protocol", async () => {
    const sent: unknown[] = [];
    const fetcher = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      sent.push([String(url), JSON.parse(String(init?.body))]);
      return Response.json([{ result: "OK" }, { result: 3 }]);
    });
    const store = new UpstashStore("https://db.upstash.io/", "t", fetcher as typeof fetch);
    expect(await store.incr("k", 60)).toBe(3);
    expect(sent[0]).toEqual(["https://db.upstash.io/pipeline", [["SET", "k", 0, "EX", 60, "NX"], ["INCR", "k"]]]);
  });

  it("reports health without leaking values", async () => {
    expect((await health(req("GET"))).status).toBe(200);
    vi.stubEnv("LIVEKIT_API_SECRET", "");
    const response = await health(req("GET"));
    expect(response.status).toBe(503);
    expect((await response.json()).missing).toEqual(["LIVEKIT_API_SECRET"]);
    setStore(undefined);
  });
});
