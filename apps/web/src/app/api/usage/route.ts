import { handle, json } from "@/lib/http";
import { clientIp, usage } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Limits and how much of them has been used. Numbers only, safe to show to anyone. */
export const GET = handle(async (request) => json(await usage(clientIp(request))));
