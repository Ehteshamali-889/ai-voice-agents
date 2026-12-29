import type { Line } from "@/lib/useRoom";

export function TranscriptView({ lines }: { lines: Line[] }) {
  if (lines.length === 0) return <p className="muted">The transcript appears here.</p>;
  return (
    <ul className="transcript" aria-live="polite">
      {lines.map((line) => (
        <li key={line.id} className={line.speaker}>
          <strong>{{ you: "You", agent: "Agent", other: "Other side" }[line.speaker]}</strong>
          <span>{line.text}</span>
        </li>
      ))}
    </ul>
  );
}
