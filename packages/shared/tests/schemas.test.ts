import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import events from "../fixtures/events.json";
import { AGENTS, agentConfigSchema, callEventSchema, DEFAULT_ROUTING, routingConfigSchema } from "../src";

describe("schemas", () => {
  it("accepts the default routing config and agents", () => {
    expect(routingConfigSchema.safeParse(DEFAULT_ROUTING).success).toBe(true);
    for (const a of AGENTS) expect(agentConfigSchema.safeParse(a).success).toBe(true);
  });

  it("rejects duplicate rule ids", () => {
    const [first] = DEFAULT_ROUTING.rules;
    expect(routingConfigSchema.safeParse({ ...DEFAULT_ROUTING, rules: [first, first] }).success).toBe(false);
  });

  it("accepts event fixtures and rejects unknown types", () => {
    for (const e of events) expect(callEventSchema.safeParse(e).success).toBe(true);
    expect(callEventSchema.safeParse({ ...events[0], type: "nope" }).success).toBe(false);
  });

  it.each([
    ["routing-rule.schema.json", routingConfigSchema],
    ["agent-config.schema.json", agentConfigSchema],
    ["call-event.schema.json", callEventSchema],
  ] as const)("%s is up to date (run `pnpm --filter @voice/shared generate`)", (file, schema) => {
    const onDisk = JSON.parse(readFileSync(new URL(`../schemas/${file}`, import.meta.url), "utf8"));
    expect(onDisk).toEqual(JSON.parse(JSON.stringify(z.toJSONSchema(schema))));
  });
});
