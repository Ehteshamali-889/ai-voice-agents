/** Single-admin session: signed, expiring, HttpOnly cookie. */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { requireEnv } from "./env";

export const COOKIE = "admin_session";
const TTL_SECONDS = 8 * 3600;

const digest = (value: string) => createHash("sha256").update(value).digest();
export const safeEqual = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

const sign = (payload: string) =>
  createHmac("sha256", requireEnv("SESSION_SECRET", 32)).update(payload).digest("base64url");

export function checkPassword(candidate: string): boolean {
  return safeEqual(candidate, requireEnv("ADMIN_PASSWORD", 12));
}

export function createSession(now = Date.now()): string {
  const expires = String(Math.floor(now / 1000) + TTL_SECONDS);
  return `${expires}.${sign(expires)}`;
}

export function verifySession(token: string | undefined, now = Date.now()): boolean {
  const [expires, signature] = (token ?? "").split(".");
  if (!expires || !signature) return false;
  return safeEqual(signature, sign(expires)) && Number(expires) * 1000 > now;
}

export function sessionCookie(value: string, maxAge = TTL_SECONDS): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

export function isAdmin(request: Request): boolean {
  const match = request.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  return verifySession(match?.[1]);
}

export function isWorker(request: Request): boolean {
  const header = request.headers.get("authorization") ?? "";
  return safeEqual(header, `Bearer ${requireEnv("WORKER_SHARED_SECRET", 32)}`);
}
