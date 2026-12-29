"use client";
import { Room, RoomEvent, Track } from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./useApi";
import type { JoinInfo } from "./livekit";

export interface Line {
  id: string;
  speaker: "you" | "agent" | "other";
  text: string;
}

export type RoomStatus = "idle" | "connecting" | "live" | "ended";

/** Connects to a LiveKit room, plays remote audio and collects the live transcript. */
export function useRoom() {
  const roomRef = useRef<Room | null>(null);
  const [status, setStatus] = useState<RoomStatus>("idle");
  const [lines, setLines] = useState<Line[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [agentPresent, setAgentPresent] = useState(false);
  const [micOn, setMicOn] = useState(false);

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
      try {
        const info = await api<JoinInfo>("/api/token", { method: "POST", body: JSON.stringify(body) });
        const room = new Room();
        roomRef.current = room;
        room.on(RoomEvent.TrackSubscribed, (track) => {
          if (track.kind === Track.Kind.Audio) document.body.appendChild(track.attach());
        });
        room.on(RoomEvent.TrackUnsubscribed, (track) => track.detach().forEach((el) => el.remove()));
        room.on(RoomEvent.ParticipantConnected, (p) => {
          if (p.isAgent) setAgentPresent(true);
        });
        room.on(RoomEvent.ParticipantDisconnected, (p) => {
          if (p.isAgent) setAgentPresent(false);
        });
        room.on(RoomEvent.Disconnected, () => {
          setStatus("ended");
          setAgentPresent(false);
          setMicOn(false);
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
        setAgentPresent([...room.remoteParticipants.values()].some((p) => p.isAgent));
        try {
          await room.localParticipant.setMicrophoneEnabled(true);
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
      await participant.setMicrophoneEnabled(!micOn);
      setMicOn(!micOn);
    } catch {
      setError("Microphone is blocked.");
    }
  }, [micOn]);

  useEffect(() => () => void leave(), [leave]);

  return { status, lines, error, agentPresent, micOn, join, leave, sendText, toggleMic };
}
