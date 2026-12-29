"use client";
import { useEffect } from "react";
import type { Usage } from "@/lib/rate-limit";
import { useApi } from "@/lib/useApi";

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

function Count({ label, used, limit }: { label: string; used: number; limit: number }) {
  return (
    <div className="count">
      <dt>{label}</dt>
      <dd>
        {used} of {limit}
      </dd>
      <progress max={limit} value={used} aria-label={label} />
    </div>
  );
}

/** `version` changes when a call starts or ends, so the numbers refresh at once. */
export function UsageMeter({ version }: { version: string }) {
  const { data, reload } = useApi<Usage>("/api/usage", 15_000);
  useEffect(() => void reload(), [version, reload]);
  if (!data?.today) return null;
  return (
    <section aria-labelledby="limits">
      <h2 id="limits">Demo limits</h2>
      <dl>
        <Count label={`Your calls, per ${data.visitor.windowMinutes} minutes`} {...data.visitor} />
        <Count label="All visitors, per day" {...data.today} />
      </dl>
      <p className="muted">
        Each call lasts up to {clock(data.maxCallSeconds)}. {data.total} {data.total === 1 ? "call" : "calls"} made so far.
      </p>
    </section>
  );
}
