export * from "./routing-rule";
export * from "./agent-config";
export * from "./call-event";
export * from "./evaluate";
import defaults from "../fixtures/default-rules.json";
import { routingConfigSchema } from "./routing-rule";

export const DEFAULT_ROUTING = routingConfigSchema.parse(defaults);
