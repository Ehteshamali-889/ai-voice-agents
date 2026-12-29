/** Pure helpers shared by the server and the browser. */
import type { CallEvent } from "@voice/shared";

export function isAwaitingOperator(events: CallEvent[]): boolean {
  const last = [...events].reverse().find((e) => e.type.startsWith("transfer.") || e.type === "call.ended");
  return last?.type === "transfer.requested";
}
