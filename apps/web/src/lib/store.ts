/**
 * Minimal key/list store. Upstash Redis in production (works from serverless),
 * a JSON file for local development, memory for tests.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export interface Store {
  readonly kind: "upstash" | "file" | "memory";
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  /** Increment a counter that expires ttlSeconds after it is first created. */
  incr(key: string, ttlSeconds: number): Promise<number>;
  /** Current value of a counter, 0 if missing or expired. */
  count(key: string): Promise<number>;
  /** Append to a list, keep the newest `max` entries, refresh its expiry. */
  push(key: string, value: string, max: number, ttlSeconds: number): Promise<void>;
  list(key: string): Promise<string[]>;
}

interface Data {
  values: Record<string, string>;
  counters: Record<string, { n: number; expires: number }>;
  lists: Record<string, string[]>;
}

export class MemoryStore implements Store {
  readonly kind: Store["kind"] = "memory";
  protected data: Data = { values: {}, counters: {}, lists: {} };

  protected save(): void {}

  async get(key: string) {
    return this.data.values[key] ?? null;
  }
  async set(key: string, value: string) {
    this.data.values[key] = value;
    this.save();
  }
  async incr(key: string, ttlSeconds: number) {
    const now = Date.now();
    const current = this.data.counters[key];
    const next =
      current && current.expires > now ? { ...current, n: current.n + 1 } : { n: 1, expires: now + ttlSeconds * 1000 };
    this.data.counters[key] = next;
    this.save();
    return next.n;
  }
  async count(key: string) {
    const current = this.data.counters[key];
    return current && current.expires > Date.now() ? current.n : 0;
  }
  async push(key: string, value: string, max: number) {
    this.data.lists[key] = [...(this.data.lists[key] ?? []), value].slice(-max);
    this.save();
  }
  async list(key: string) {
    return [...(this.data.lists[key] ?? [])];
  }
}

export class FileStore extends MemoryStore {
  override readonly kind = "file";
  constructor(private readonly path: string) {
    super();
    if (existsSync(path)) this.data = JSON.parse(readFileSync(path, "utf8")) as Data;
  }
  protected override save() {
    mkdirSync(dirname(this.path), { recursive: true });
    writeFileSync(this.path, JSON.stringify(this.data));
  }
}

type Command = (string | number)[];

export class UpstashStore implements Store {
  readonly kind = "upstash";
  constructor(
    private readonly url: string,
    private readonly token: string,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  private async pipeline(commands: Command[]): Promise<unknown[]> {
    const response = await this.fetcher(`${this.url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}` },
      body: JSON.stringify(commands),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Upstash request failed with ${response.status}`);
    const results = (await response.json()) as { result?: unknown; error?: string }[];
    return results.map((r) => {
      if (r.error) throw new Error(`Upstash: ${r.error}`);
      return r.result;
    });
  }

  async get(key: string) {
    const [value] = await this.pipeline([["GET", key]]);
    return (value as string | null) ?? null;
  }
  async set(key: string, value: string) {
    await this.pipeline([["SET", key, value]]);
  }
  async incr(key: string, ttlSeconds: number) {
    const [, count] = await this.pipeline([
      ["SET", key, 0, "EX", ttlSeconds, "NX"],
      ["INCR", key],
    ]);
    return Number(count);
  }
  async count(key: string) {
    return Number((await this.get(key)) ?? 0);
  }
  async push(key: string, value: string, max: number, ttlSeconds: number) {
    await this.pipeline([
      ["RPUSH", key, value],
      ["LTRIM", key, -max, -1],
      ["EXPIRE", key, ttlSeconds],
    ]);
  }
  async list(key: string) {
    const [values] = await this.pipeline([["LRANGE", key, 0, -1]]);
    return (values as string[] | null) ?? [];
  }
}

const globalStore = globalThis as { __voiceStore?: Store };

export function createStore(): Store {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return new UpstashStore(url, token);
  // Serverless filesystems are read-only: keep the demo alive, /api/health reports it.
  if (process.env.VERCEL) return new MemoryStore();
  return new FileStore(process.env.STORE_FILE || ".data/store.json");
}

export function getStore(): Store {
  return (globalStore.__voiceStore ??= createStore());
}

export function setStore(store: Store | undefined): void {
  globalStore.__voiceStore = store;
}
