import { routingConfigSchema } from "@voice/shared";
import { isAdmin } from "@/lib/auth";
import { readRouting, writeRouting } from "@/lib/data";
import { fail, handle, json, readJson } from "@/lib/http";

export const GET = handle(async () => json(await readRouting()));

export const PUT = handle(async (request) => {
  if (!isAdmin(request)) return fail(401, "Sign in to edit the rules.");
  const parsed = routingConfigSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return json({ error: "Invalid rules.", issues: parsed.error.issues.map((i) => i.message) }, 400);
  }
  await writeRouting(parsed.data);
  return json(parsed.data);
});
