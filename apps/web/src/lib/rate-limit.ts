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
