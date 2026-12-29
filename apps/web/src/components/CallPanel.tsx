"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRoom } from "@/lib/useRoom";
import { SayThis } from "./SayThis";
import { Switchboard } from "./Switchboard";
import { TranscriptView } from "./TranscriptView";
import { clock, UsageMeter } from "./UsageMeter";
import { VoiceMeter } from "./VoiceMeter";

/** Seconds since `since`, ticking while the call is live. */
function useElapsed(since: number | null, running: boolean) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (since === null || !running) return;
    const tick = () => setSeconds(Math.floor((Date.now() - since) / 1000));
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [since, running]);
  return seconds;
}

export function CallPanel() {
  const room = useRoom();
  const { status, lines, error, agentPresent, micOn, agent } = room;
  const [draft, setDraft] = useState("");
  const [hearing, setHearing] = useState(false);
  const onVoice = useCallback((heard: boolean) => setHearing(heard), []);
  const live = status === "live";
  const elapsed = useElapsed(room.startedAt, live);
  const agentTalking = live && agent.state === "speaking";

  let headline = "Ready when you are";
  let hint = "Your browser will ask to use the microphone.";
  if (status === "connecting") [headline, hint] = ["Connecting", "Setting up your line."];
  else if (status === "ended") [headline, hint] = ["Call ended", "Start a new call to try another request."];
  else if (live && !agentPresent && agent.transfer !== "joined")
    [headline, hint] = ["Waiting for the agent", "A sleeping free server can take 20 seconds."];
  else if (agentTalking) [headline, hint] = ["Agent is speaking", "You can interrupt at any time."];
  else if (live && hearing) [headline, hint] = ["Hearing you", "Pause for a second when you finish."];
  else if (live && agent.state === "thinking") [headline, hint] = ["Thinking", "Working out a reply."];
  else if (live && agent.transfer === "waiting")
    [headline, hint] = ["On hold for a person", "If nobody joins, the agent comes back to you."];
  else if (live && !micOn) [headline, hint] = ["Your microphone is muted", "Unmute to speak, or type below."];
  else if (live) [headline, hint] = ["Listening", "Speak now, or type below."];

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    await room.sendText(text);
  }

  const desk = !live ? null : agent.transfer === "waiting" || agent.transfer === "joined" ? "human" : agent.desk;

  return (
    <div className="console">
      <section className="phone" aria-label="Call">
        <Switchboard active={desk} />
        <div className="stage">
          <div className="now">
            <p role="status">{headline}</p>
            <p className="muted">{hint}</p>
          </div>
          {live && (
            <p className="timer" aria-label="Call length">
              {clock(elapsed)}
            </p>
          )}
          <VoiceMeter
            track={agentTalking ? room.agentTrack : room.micTrack}
            source={!live ? "off" : agentTalking ? "agent" : micOn ? "you" : "off"}
            onVoice={agentTalking ? undefined : onVoice}
          />
          <div className="row">
            {live ? (
              <>
                <button className="danger" onClick={() => void room.leave()}>
                  End call
                </button>
                <button className="quiet" onClick={() => void room.toggleMic()}>
                  {micOn ? "Mute" : "Unmute"}
                </button>
              </>
            ) : (
              <button onClick={() => void room.join()} disabled={status === "connecting"}>
                {status === "connecting" ? "Connecting…" : "Start call"}
              </button>
            )}
          </div>
          {error && <p role="alert">{error}</p>}
        </div>
        <TranscriptView lines={lines} />
        {live && (
          <form className="row" onSubmit={submit}>
            <input aria-label="Type a message" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={500}
              placeholder="Type instead of speaking" />
            <button type="submit">Send</button>
          </form>
        )}
      </section>
      <aside>
        <UsageMeter version={status} />
        <SayThis onPick={live ? (text) => void room.sendText(text) : null} />
      </aside>
    </div>
  );
}
