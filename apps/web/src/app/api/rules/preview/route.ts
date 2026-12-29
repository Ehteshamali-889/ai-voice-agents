import { evaluate } from "@voice/shared";
import { readRouting } from "@/lib/data";
import { fail, handle, json, readJson } from "@/lib/http";

export const POST = handle(async (request) => {
  const body = (await readJson(request, 2_000)) as { utterance?: unknown } | undefined;
  if (typeof body?.utterance !== "string" || body.utterance.length > 500) return fail(400, "Send an utterance.");
  return json(evaluate(await readRouting(), body.utterance));
});
