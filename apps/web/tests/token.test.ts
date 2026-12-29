import { TokenVerifier } from "livekit-server-sdk";
import { describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/token/route";
import { GET as USAGE } from "@/app/api/usage/route";
import { adminHeaders, req, setupTestEnv } from "./helpers";

setupTestEnv();

describe("token route", () => {
  it("puts each caller in a fresh room with the agent dispatched", async () => {
    const a = await (await POST(req("POST", {}))).json();
    const b = await (await POST(req("POST", {}))).json();
    expect(a.room).toMatch(/^call-[a-z0-9]{12}$/);
    expect(a.room).not.toBe(b.room);
    const claims = await new TokenVerifier("APItest", "k".repeat(40)).verify(a.token);
    expect(claims.video?.room).toBe(a.room);
    expect(JSON.stringify(claims.roomConfig)).toContain("voice-agent");
  });

  it("ignores a room name chosen by an anonymous caller", async () => {
    const info = await (await POST(req("POST", { room: "call-aaaaaaaaaaaa" }))).json();
    expect(info.room).not.toBe("call-aaaaaaaaaaaa");
  });

  it("only lets the admin join as operator", async () => {
    const body = { role: "operator", room: "call-aaaaaaaaaaaa" };
    expect((await POST(req("POST", body))).status).toBe(401);
    const info = await (await POST(req("POST", body, adminHeaders()))).json();
    expect(info.identity).toMatch(/^operator-/);
    expect((await POST(req("POST", { role: "operator", room: "../x" }, adminHeaders()))).status).toBe(400);
  });

  it("limits calls per visitor and per day", async () => {
    vi.stubEnv("CALLS_PER_IP", "2");
    vi.stubEnv("CALLS_PER_DAY", "3");
    const from = (ip: string) => POST(req("POST", {}, { "x-real-ip": ip }));
    expect((await from("1.1.1.1")).status).toBe(200);
    expect((await from("1.1.1.1")).status).toBe(200);
    expect((await from("1.1.1.1")).status).toBe(429);
    expect((await from("2.2.2.2")).status).toBe(200);
    expect((await from("3.3.3.3")).status).toBe(429);
  });
});

describe("usage route", () => {
  it("reports limits and counts without spending a call", async () => {
    vi.stubEnv("CALLS_PER_IP", "2");
    const read = async () => (await USAGE(req("GET", undefined, { "x-real-ip": "9.9.9.9" }))).json();
    expect(await read()).toMatchObject({ visitor: { used: 0, limit: 2 }, today: { used: 0 }, total: 0 });
    for (let i = 0; i < 3; i++) await POST(req("POST", {}, { "x-real-ip": "9.9.9.9" }));
    await read();
    expect(await read()).toMatchObject({
      visitor: { used: 2, limit: 2 }, today: { used: 2 }, total: 2, maxCallSeconds: 300,
    });
  });
});
