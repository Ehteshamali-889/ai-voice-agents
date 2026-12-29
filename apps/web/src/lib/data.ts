/** Routing rules and call logs on top of the store. */
import {
  callEventSchema,
  DEFAULT_ROUTING,
  routingConfigSchema,
  type CallEvent,
  type RoutingConfig,
} from "@voice/shared";
import { getStore } from "./store";

const RULES_KEY = "routing";
const CALLS_KEY = "calls";
const RETENTION_SECONDS = 7 * 24 * 3600;
const MAX_CALLS = 50;
const MAX_EVENTS = 200;

export async function readRouting(): Promise<RoutingConfig> {
  const raw = await getStore().get(RULES_KEY);
  if (!raw) return DEFAULT_ROUTING;
  const parsed = routingConfigSchema.safeParse(JSON.parse(raw));
  return parsed.success ? parsed.data : DEFAULT_ROUTING;
}

export async function writeRouting(config: RoutingConfig): Promise<void> {
  await getStore().set(RULES_KEY, JSON.stringify(config));
}

export async function appendEvent(event: CallEvent): Promise<void> {
  const store = getStore();
  if ((await store.incr(`seen:${event.callId}`, RETENTION_SECONDS)) === 1) {
    await store.push(CALLS_KEY, event.callId, MAX_CALLS, RETENTION_SECONDS);
  }
  await store.push(`events:${event.callId}`, JSON.stringify(event), MAX_EVENTS, RETENTION_SECONDS);
}

export interface CallRecord {
  callId: string;
  events: CallEvent[];
}

export async function recentCalls(): Promise<CallRecord[]> {
  const store = getStore();
  const ids = (await store.list(CALLS_KEY)).reverse();
  const calls = await Promise.all(
    ids.map(async (callId) => ({
      callId,
      events: (await store.list(`events:${callId}`)).flatMap((raw) => {
        const parsed = callEventSchema.safeParse(JSON.parse(raw));
        return parsed.success ? [parsed.data] : [];
      }),
    })),
  );
  return calls.filter((c) => c.events.length > 0);
}
