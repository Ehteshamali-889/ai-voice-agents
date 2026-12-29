"use client";
import { AdminGate } from "@/components/AdminGate";
import { CallLogTable } from "@/components/CallLogTable";
import type { CallRecord } from "@/lib/data";
import { useApi } from "@/lib/useApi";

function Logs() {
  const { data, error } = useApi<{ calls: CallRecord[] }>("/api/logs", 10_000);
  if (error) return <p role="alert">{error}</p>;
  return data ? <CallLogTable calls={data.calls} /> : <p className="muted">Loading…</p>;
}

export default function LogsPage() {
  return (
    <>
      <h1>Call logs</h1>
      <AdminGate><Logs /></AdminGate>
    </>
  );
}
