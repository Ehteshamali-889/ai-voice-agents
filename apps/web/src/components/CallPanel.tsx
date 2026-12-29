"use client";
import { useState, type FormEvent } from "react";
import { useRoom } from "@/lib/useRoom";
import { TranscriptView } from "./TranscriptView";

export function CallPanel() {
  const { status, lines, error, agentPresent, micOn, join, leave, sendText, toggleMic } = useRoom();
  const [draft, setDraft] = useState("");
  const live = status === "live";

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    await sendText(text);
  }

  return (
    <section className="card">
      <div className="row">
        {live ? (
          <>
            <button className="danger" onClick={() => void leave()}>
              End call
            </button>
            <button onClick={() => void toggleMic()}>{micOn ? "Mute" : "Unmute"}</button>
          </>
        ) : (
          <button onClick={() => void join()} disabled={status === "connecting"}>
            {status === "connecting" ? "Connecting…" : "Start call"}
          </button>
        )}
        <span role="status" className="muted">
          {live
            ? agentPresent
              ? "Connected to the agent"
              : "Waiting for the agent (the free tier can take 20 seconds to wake)"
            : status === "ended"
              ? "Call ended"
              : ""}
        </span>
      </div>
      {error && <p role="alert">{error}</p>}
      <TranscriptView lines={lines} />
      {live && (
        <form className="row" onSubmit={submit}>
          <input aria-label="Type a message" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={500}
            placeholder="Or type here, e.g. Where is my order ORD-1001?" />
          <button type="submit">Send</button>
        </form>
      )}
    </section>
  );
}
