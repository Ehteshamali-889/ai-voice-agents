import { DEFAULT_ROUTING } from "@voice/shared";
import { describe, expect, it } from "vitest";
import { POST as preview } from "@/app/api/rules/preview/route";
import { GET, PUT } from "@/app/api/rules/route";
import { GET as workerConfig } from "@/app/api/worker/config/route";
import { adminHeaders, req, setupTestEnv, workerHeaders } from "./helpers";

setupTestEnv();
const changed = { ...DEFAULT_ROUTING, fallbackTarget: "intake" };

describe("routing rules API", () => {
  it("serves the defaults publicly", async () => {
    expect(await (await GET(req("GET"))).json()).toEqual(DEFAULT_ROUTING);
  });

  it("requires the admin to save", async () => {
    expect((await PUT(req("PUT", changed))).status).toBe(401);
  });

  it("saves valid rules and hands them to the worker", async () => {
    expect((await PUT(req("PUT", changed, adminHeaders()))).status).toBe(200);
    const seen = await (await workerConfig(req("GET", undefined, workerHeaders))).json();
    expect(seen.fallbackTarget).toBe("intake");
  });

  it("rejects invalid rules", async () => {
    expect((await PUT(req("PUT", { version: 2 }, adminHeaders()))).status).toBe(400);
  });

  it("hides the worker config without the secret", async () => {
    expect((await workerConfig(req("GET"))).status).toBe(401);
  });

  it("previews a sentence", async () => {
    const result = await (await preview(req("POST", { utterance: "where is my order" }))).json();
    expect(result.target).toBe("order_status");
  });
});
