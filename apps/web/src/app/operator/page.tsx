"use client";
import { AdminGate } from "@/components/AdminGate";
import { TranscriptView } from "@/components/TranscriptView";
import { isAwaitingOperator } from "@/lib/calls";
import type { CallRecord } from "@/lib/data";
import { useApi } from "@/lib/useApi";
import { useRoom } from "@/lib/useRoom";

function Desk() {
  const { data } = useApi<{ calls: CallRecord[] }>("/api/logs", 5_000);
  const room = useRoom();
  const waiting = data?.calls.filter((c) => isAwaitingOperator(c.events)) ?? [];

  if (room.status === "live") {
    return (
      <section className="card">
        <div className="row">
          <button className="danger" onClick={() => void room.leave()}>Leave call</button>
          <button onClick={() => void room.toggleMic()}>{room.micOn ? "Mute" : "Unmute"}</button>
        </div>
        {room.error && <p role="alert">{room.error}</p>}
        <TranscriptView lines={room.lines} />
      </section>
    );
  }
  if (waiting.length === 0) return <p className="muted">No callers are waiting.</p>;
  return (
    <>
      {room.error && <p role="alert">{room.error}</p>}
      {waiting.map((call) => {
        const request = [...call.events].reverse().find((e) => e.type === "transfer.requested");
        return (
          <section className="card" key={call.callId}>
            <strong>{call.callId}</strong>
            <p>{String(request?.data.reason ?? "")}: {String(request?.data.summary ?? "")}</p>
            <button onClick={() => void room.join({ role: "operator", room: call.callId })}>Join call</button>
          </section>
        );
      })}
    </>
  );
}

export default function OperatorPage() {
  return (
    <>
      <h1>Operator desk</h1>
      <AdminGate><Desk /></AdminGate>
    </>
  );
}
