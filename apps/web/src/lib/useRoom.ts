"use client";
import { Room, RoomEvent, Track, type LocalAudioTrack, type Participant, type RemoteAudioTrack } from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./useApi";
import type { JoinInfo } from "./livekit";

export interface Line {
  id: string;
  speaker: "you" | "agent" | "other";
  text: string;
}

export type RoomStatus = "idle" | "connecting" | "live" | "ended";

/** What the worker publishes about itself as participant attributes. */
export interface AgentInfo {
  state: "initializing" | "listening" | "thinking" | "speaking" | null;
  desk: string;
  transfer: "" | "waiting" | "joined" | "unanswered";
}

const NO_AGENT: AgentInfo = { state: null, desk: "receptionist", transfer: "" };

/** Connects to a LiveKit room, plays remote audio and collects the live transcript. */
export function useRoom() {
  const roomRef = useRef<Room | null>(null);
  const [status, setStatus] = useState<RoomStatus>("idle");
  const [lines, setLines] = useState<Line[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [agentPresent, setAgentPresent] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [agent, setAgent] = useState<AgentInfo>(NO_AGENT);
  const [micTrack, setMicTrack] = useState<LocalAudioTrack | null>(null);
  const [agentTrack, setAgentTrack] = useState<RemoteAudioTrack | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);

  const upsert = useCallback((line: Line) => {
    setLines((all) => {
      const index = all.findIndex((l) => l.id === line.id);
      return index === -1 ? [...all, line] : all.map((l, i) => (i === index ? line : l));
    });
  }, []);

  const leave = useCallback(async () => {
    await roomRef.current?.disconnect();
    roomRef.current = null;
  }, []);

  const join = useCallback(
    async (body: { role?: "operator"; room?: string } = {}) => {
      setStatus("connecting");
      setError(null);
      setLines([]);
      setAgent(NO_AGENT);
      setStartedAt(null);
      try {
        const info = await api<JoinInfo>("/api/token", { method: "POST", body: JSON.stringify(body) });
        const room = new Room();
        roomRef.current = room;
        const readAgent = (p: Participant) => {
          if (!p.isAgent) return;
          setAgent({
            state: (p.attributes["lk.agent.state"] as AgentInfo["state"]) ?? null,
            desk: p.attributes.desk || "receptionist",
            transfer: (p.attributes.transfer as AgentInfo["transfer"]) || "",
          });
        };
        room.on(RoomEvent.ParticipantAttributesChanged, (_, p) => readAgent(p));
        room.on(RoomEvent.TrackSubscribed, (track, _, p) => {
          if (track.kind !== Track.Kind.Audio) return;
          document.body.appendChild(track.attach());
          if (p.isAgent) setAgentTrack(track as RemoteAudioTrack);
        });
        room.on(RoomEvent.TrackUnsubscribed, (track) => track.detach().forEach((el) => el.remove()));
        room.on(RoomEvent.ParticipantConnected, (p) => {
          if (p.isAgent) setAgentPresent(true);
          readAgent(p);
        });
        room.on(RoomEvent.ParticipantDisconnected, (p) => {
          if (p.isAgent) setAgentPresent(false);
        });
        room.on(RoomEvent.Disconnected, () => {
          setStatus("ended");
          setAgentPresent(false);
          setMicOn(false);
          setMicTrack(null);
          setAgentTrack(null);
        });
        room.registerTextStreamHandler("lk.transcription", async (reader, participant) => {
          const id = reader.info.attributes?.["lk.segment_id"] ?? reader.info.id;
          const isAgent = room.remoteParticipants.get(participant.identity)?.isAgent;
          const speaker = participant.identity === info.identity ? "you" : isAgent ? "agent" : "other";
          let text = "";
          for await (const chunk of reader) {
            text += chunk;
            upsert({ id, speaker, text });
          }
        });
        await room.connect(info.url, info.token);
        setStatus("live");
        setStartedAt(Date.now());
        room.remoteParticipants.forEach(readAgent);
        setAgentPresent([...room.remoteParticipants.values()].some((p) => p.isAgent));
        try {
          const publication = await room.localParticipant.setMicrophoneEnabled(true);
          setMicTrack((publication?.audioTrack as LocalAudioTrack | undefined) ?? null);
          setMicOn(true);
        } catch {
          setError("Microphone is blocked. You can still type your messages below.");
        }
      } catch (reason) {
        setError((reason as Error).message);
        setStatus("idle");
        await leave();
      }
    },
    [leave, upsert],
  );

  const sendText = useCallback(
    async (text: string) => {
      await roomRef.current?.localParticipant.sendText(text, { topic: "lk.chat" });
      upsert({ id: crypto.randomUUID(), speaker: "you", text });
    },
    [upsert],
  );

  const toggleMic = useCallback(async () => {
    const participant = roomRef.current?.localParticipant;
    if (!participant) return;
    try {
      const publication = await participant.setMicrophoneEnabled(!micOn);
      if (publication?.audioTrack) setMicTrack(publication.audioTrack as LocalAudioTrack);
      setMicOn(!micOn);
    } catch {
      setError("Microphone is blocked.");
    }
  }, [micOn]);

  useEffect(() => () => void leave(), [leave]);

  return { status, lines, error, agentPresent, micOn, agent, micTrack, agentTrack, startedAt, join, leave, sendText, toggleMic };
}
