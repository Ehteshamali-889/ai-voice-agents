import { isWorker } from "@/lib/auth";
import { readRouting } from "@/lib/data";
import { fail, handle, json } from "@/lib/http";

export const GET = handle(async (request) => {
  if (!isWorker(request)) return fail(401, "Unauthorized.");
  return json(await readRouting());
});
