import { z } from "zod";

export const callEventTypeSchema = z.enum([
  "call.started",
  "call.routed",
  "transcript",
  "intake.submitted",
  "lookup.performed",
  "transfer.requested",
  "transfer.completed",
  "transfer.failed",
  "call.ended",
]);

export const callEventSchema = z.object({
  callId: z.string().min(1).max(100),
  type: callEventTypeSchema,
  at: z.iso.datetime({ offset: true }),
  agent: z.string().max(40).optional(),
  data: z.record(z.string(), z.union([z.string().max(2000), z.number(), z.boolean(), z.null()])),
});

export type CallEventType = z.infer<typeof callEventTypeSchema>;
export type CallEvent = z.infer<typeof callEventSchema>;
