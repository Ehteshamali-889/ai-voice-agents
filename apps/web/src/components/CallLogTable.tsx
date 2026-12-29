import type { CallRecord } from "@/lib/data";
import { isAwaitingOperator } from "@/lib/calls";

export function CallLogTable({ calls }: { calls: CallRecord[] }) {
  if (calls.length === 0) return <p className="muted">No calls yet.</p>;
  return (
    <>
      {calls.map((call) => (
        <details className="card" key={call.callId}>
          <summary>
            {call.callId} · {new Date(call.events[0]!.at).toLocaleString()} · {call.events.length} events
            {isAwaitingOperator(call.events) && <strong> · waiting for operator</strong>}
          </summary>
          <table>
            <thead>
              <tr><th>Time</th><th>Event</th><th>Agent</th><th>Details</th></tr>
            </thead>
            <tbody>
              {call.events.map((event, i) => (
                <tr key={i}>
                  <td>{new Date(event.at).toLocaleTimeString()}</td>
                  <td>{event.type}</td>
                  <td>{event.agent}</td>
                  <td>{Object.entries(event.data).map(([k, v]) => `${k}: ${String(v)}`).join(" · ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      ))}
    </>
  );
}
