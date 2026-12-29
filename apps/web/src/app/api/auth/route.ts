import { checkPassword, createSession, isAdmin, sessionCookie } from "@/lib/auth";
import { fail, handle, json, readJson } from "@/lib/http";
import { allow, clientIp } from "@/lib/rate-limit";

export const GET = handle(async (request) => json({ admin: isAdmin(request) }));

export const POST = handle(async (request) => {
  if (!(await allow(`login:${clientIp(request)}`, 8, 900))) return fail(429, "Too many attempts. Try later.");
  const body = (await readJson(request)) as { password?: unknown } | undefined;
  if (typeof body?.password !== "string" || !checkPassword(body.password)) return fail(401, "Wrong password.");
  return json({ admin: true }, 200, { "Set-Cookie": sessionCookie(createSession()) });
});

export const DELETE = handle(async () => json({ admin: false }, 200, { "Set-Cookie": sessionCookie("", 0) }));
