import { AccessToken, RoomAgentDispatch, RoomConfiguration } from "livekit-server-sdk";
import { agentName, requireEnv } from "./env";

export interface JoinInfo {
  url: string;
  token: string;
  room: string;
  identity: string;
}

const suffix = () => crypto.randomUUID().replaceAll("-", "").slice(0, 12);

/** Callers get a fresh random room with the agent dispatched into it. Operators join an existing one. */
export async function mintToken(role: "caller" | "operator", existingRoom?: string): Promise<JoinInfo> {
  const url = requireEnv("LIVEKIT_URL");
  const room = role === "operator" && existingRoom ? existingRoom : `call-${suffix()}`;
  const identity = `${role}-${suffix()}`;
  const token = new AccessToken(requireEnv("LIVEKIT_API_KEY"), requireEnv("LIVEKIT_API_SECRET", 32), {
    identity,
    ttl: "10m",
  });
  token.addGrant({ roomJoin: true, room, canPublish: true, canSubscribe: true, canPublishData: true });
  if (role === "caller") {
    token.roomConfig = new RoomConfiguration({
      maxParticipants: 3,
      emptyTimeout: 60,
      agents: [new RoomAgentDispatch({ agentName: agentName() })],
    });
  }
  return { url, token: await token.toJwt(), room, identity };
}
