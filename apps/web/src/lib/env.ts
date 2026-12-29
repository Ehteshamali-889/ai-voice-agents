/** Server-only configuration, read at request time so tests and deploys can change it. */
export class ConfigError extends Error {}

export function requireEnv(name: string, minLength = 1): string {
  const value = process.env[name]?.trim() ?? "";
  if (value.length < minLength) {
    throw new ConfigError(`${name} is not set (needs at least ${minLength} characters)`);
  }
  return value;
}

export function intEnv(name: string, fallback: number): number {
  const value = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export const agentName = () => process.env.AGENT_NAME?.trim() || "voice-agent";
