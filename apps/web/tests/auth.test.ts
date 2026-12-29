import { describe, expect, it, vi } from "vitest";
import { DELETE, GET, POST } from "@/app/api/auth/route";
import { createSession, verifySession } from "@/lib/auth";
import { adminHeaders, req, setupTestEnv } from "./helpers";

setupTestEnv();

describe("admin auth", () => {
  it("signs in with the right password and sets a strict cookie", async () => {
    const response = await POST(req("POST", { password: "correct-horse-battery" }));
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toMatch(/HttpOnly; SameSite=Strict/);
  });

  it("rejects a wrong password and limits attempts", async () => {
    for (let i = 0; i < 8; i++) expect((await POST(req("POST", { password: "nope" }))).status).toBe(401);
    expect((await POST(req("POST", { password: "correct-horse-battery" }))).status).toBe(429);
  });

  it("rejects expired and tampered sessions", () => {
    expect(verifySession(createSession(Date.now() - 9 * 3600_000))).toBe(false);
    expect(verifySession(createSession().replace(/.$/, "A").replace(/^./, "9"))).toBe(false);
    expect(verifySession(undefined)).toBe(false);
  });

  it("reports and clears the session", async () => {
    expect(await (await GET(req("GET", undefined, adminHeaders()))).json()).toEqual({ admin: true });
    expect((await DELETE(req("DELETE"))).headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("returns 503 when the server has no password configured", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await POST(req("POST", { password: "x" }))).status).toBe(503);
  });
});
