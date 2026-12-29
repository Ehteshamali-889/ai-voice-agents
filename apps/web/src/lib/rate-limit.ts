import { intEnv } from "./env";
import { getStore } from "./store";

export function clientIp(request: Request): string {
  return (
    request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local"
  );
}

/** Fixed window counter. Returns false once `limit` is exceeded. */
export async function allow(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  return (await getStore().incr(`rate:${key}`, windowSeconds)) <= limit;
}

export const limits = () => ({
  perVisitor: intEnv("CALLS_PER_IP", 5),
  windowMinutes: 10,
  perDay: intEnv("CALLS_PER_DAY", 40),
  maxCallSeconds: intEnv("MAX_CALL_SECONDS", 300),
});

const TEN_YEARS = 10 * 365 * 86_400;

export async function countCall(): Promise<void> {
  await getStore().incr("calls:total", TEN_YEARS);
}

export interface Usage {
  visitor: { used: number; limit: number; windowMinutes: number };
  today: { used: number; limit: number };
  total: number;
  maxCallSeconds: number;
}

/** Read-only view of the counters. Rejected attempts also count, so cap at the limit. */
export async function usage(ip: string): Promise<Usage> {
  const store = getStore();
  const { perVisitor, windowMinutes, perDay, maxCallSeconds } = limits();
  const [visitor, today, total] = await Promise.all([
    store.count(`rate:ip:${ip}`),
    store.count("rate:day"),
    store.count("calls:total"),
  ]);
  return {
    visitor: { used: Math.min(visitor, perVisitor), limit: perVisitor, windowMinutes },
    today: { used: Math.min(today, perDay), limit: perDay },
    total,
    maxCallSeconds,
  };
}
