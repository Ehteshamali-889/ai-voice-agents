import { z } from "zod";

export const intentSchema = z.enum(["appointment", "support", "order_status", "human", "unknown"]);
export const targetSchema = z.enum(["receptionist", "intake", "order_status", "human"]);

export const routingRuleSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/, "lowercase letters, digits and dashes only"),
  name: z.string().min(1).max(80),
  intent: intentSchema,
  keywords: z.array(z.string().min(1).max(60)).max(40),
  target: targetSchema,
  priority: z.number().int().min(0).max(100),
  enabled: z.boolean(),
});

export const routingConfigSchema = z
  .object({
    version: z.literal(1),
    rules: z.array(routingRuleSchema).max(50),
    fallbackTarget: targetSchema,
    maxClarifications: z.number().int().min(0).max(5),
  })
  .refine((c) => new Set(c.rules.map((r) => r.id)).size === c.rules.length, {
    message: "rule ids must be unique",
    path: ["rules"],
  });

export type Intent = z.infer<typeof intentSchema>;
export type Target = z.infer<typeof targetSchema>;
export type RoutingRule = z.infer<typeof routingRuleSchema>;
export type RoutingConfig = z.infer<typeof routingConfigSchema>;
