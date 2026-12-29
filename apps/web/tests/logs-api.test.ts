import events from "../../../packages/shared/fixtures/events.json";
import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/logs/route";
import { POST } from "@/app/api/worker/events/route";
import { isAwaitingOperator } from "@/lib/calls";
import { adminHeaders, req, setupTestEnv, workerHeaders } from "./helpers";

setupTestEnv();

describe("call events and logs", () => {
  it("accepts worker events and shows them to the admin only", async () => {
    for (const event of events) expect((await POST(req("POST", event, workerHeaders))).status).toBe(202);
    expect((await GET(req("GET"))).status).toBe(401);
    const { calls } = await (await GET(req("GET", undefined, adminHeaders()))).json();
    expect(calls).toHaveLength(1);
    expect(calls[0].events).toHaveLength(events.length);
    expect(isAwaitingOperator(calls[0].events)).toBe(true);
  });

  it("rejects unauthenticated and malformed events", async () => {
    expect((await POST(req("POST", events[0]))).status).toBe(401);
    expect((await POST(req("POST", { callId: "x" }, workerHeaders))).status).toBe(400);
  });

  it("stops waiting once the call ends", () => {
    const ended = [...events, { ...events[0], type: "call.ended" }] as Parameters<typeof isAwaitingOperator>[0];
    expect(isAwaitingOperator(ended)).toBe(false);
  });
});
