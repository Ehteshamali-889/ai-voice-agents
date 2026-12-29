"use client";
import { useEffect, useRef } from "react";
import type { Line } from "@/lib/useRoom";

export function TranscriptView({ lines }: { lines: Line[] }) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [lines]);

  if (lines.length === 0) return <p className="muted empty">The conversation is written out here.</p>;
  return (
    <ul className="transcript" aria-live="polite" ref={list} tabIndex={0} aria-label="Transcript">
      {lines.map((line) => (
        <li key={line.id} className={line.speaker}>
          <strong>{{ you: "You", agent: "Agent", other: "Other side" }[line.speaker]}</strong>
          <span>{line.text}</span>
        </li>
      ))}
    </ul>
  );
}
