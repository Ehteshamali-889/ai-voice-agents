import { writeFileSync } from "node:fs";
import { z } from "zod";
import { agentConfigSchema, callEventSchema, routingConfigSchema } from "../src";

export const SCHEMAS = {
  "routing-rule.schema.json": routingConfigSchema,
  "agent-config.schema.json": agentConfigSchema,
  "call-event.schema.json": callEventSchema,
} as const;

for (const [file, schema] of Object.entries(SCHEMAS)) {
  const json = JSON.stringify(z.toJSONSchema(schema), null, 2) + "\n";
  writeFileSync(new URL(`../schemas/${file}`, import.meta.url), json);
}
