import { z } from "zod";
import { targetSchema } from "./routing-rule";

export const agentConfigSchema = z.object({
  id: targetSchema.exclude(["human"]),
  displayName: z.string().min(1),
  description: z.string().min(1),
  greeting: z.string().min(1),
});
export type AgentConfig = z.infer<typeof agentConfigSchema>;

export const AGENTS: readonly AgentConfig[] = [
  {
    id: "receptionist",
    displayName: "Receptionist",
    description: "Classifies what you need and routes the call.",
    greeting: "Hello, you have reached the front desk. How can I help you today?",
  },
  {
    id: "intake",
    displayName: "Appointment and support intake",
    description: "Books an appointment or records a support issue.",
    greeting: "I can book an appointment or log a support issue. What would you like?",
  },
  {
    id: "order_status",
    displayName: "Order and ticket status",
    description: "Looks up an order or ticket. Try ORD-1001, ORD-1003 or TCK-2001.",
    greeting: "I can check an order or a ticket. What is the reference number?",
  },
];
