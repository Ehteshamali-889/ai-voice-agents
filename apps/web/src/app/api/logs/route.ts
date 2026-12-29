import { isAdmin } from "@/lib/auth";
import { recentCalls } from "@/lib/data";
import { fail, handle, json } from "@/lib/http";

export const GET = handle(async (request) => {
  if (!isAdmin(request)) return fail(401, "Sign in to see call logs.");
  return json({ calls: await recentCalls() });
});
