import { ConfigError } from "./env";

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

export const fail = (status: number, error: string) => json({ error }, status);

export async function readJson(request: Request, maxBytes = 32_000): Promise<unknown> {
  const text = await request.text();
  if (text.length > maxBytes) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/** Turns configuration mistakes and outages into clean JSON errors without leaking details. */
export function handle(fn: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    try {
      return await fn(request);
    } catch (error) {
      console.error(error);
      return error instanceof ConfigError
        ? fail(503, "The server is not fully configured yet.")
        : fail(500, "Something went wrong.");
    }
  };
}
