import { isAdmin } from "@/lib/auth";
import { fail, handle, json, readJson } from "@/lib/http";
import { mintToken } from "@/lib/livekit";
import { allow, clientIp, countCall, limits } from "@/lib/rate-limit";

export const POST = handle(async (request) => {
  const body = (await readJson(request)) as { role?: unknown; room?: unknown } | undefined;
  if (body?.role === "operator") {
    if (!isAdmin(request)) return fail(401, "Sign in to join as operator.");
    if (typeof body.room !== "string" || !/^call-[a-z0-9]{12}$/.test(body.room)) return fail(400, "Bad room.");
    return json(await mintToken("operator", body.room));
  }
  if (!(await allow(`ip:${clientIp(request)}`, limits().perVisitor, limits().windowMinutes * 60))) {
    return fail(429, "You have started several calls. Please wait a few minutes.");
  }
  if (!(await allow("day", limits().perDay, 86_400))) {
    return fail(429, "The free demo has used today's call allowance. Please try again tomorrow.");
  }
  const info = await mintToken("caller");
  await countCall();
  return json(info);
});
