import { callEventSchema } from "@voice/shared";
import { isWorker } from "@/lib/auth";
import { appendEvent } from "@/lib/data";
import { fail, handle, json, readJson } from "@/lib/http";

export const POST = handle(async (request) => {
  if (!isWorker(request)) return fail(401, "Unauthorized.");
  const parsed = callEventSchema.safeParse(await readJson(request));
  if (!parsed.success) return fail(400, "Invalid event.");
  await appendEvent(parsed.data);
  return json({ ok: true }, 202);
});
