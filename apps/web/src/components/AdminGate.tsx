"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useApi } from "@/lib/useApi";

export function AdminGate({ children }: { children: ReactNode }) {
  const { data, error } = useApi<{ admin: boolean }>("/api/auth");
  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;
  if (!data.admin) return <p>This page is for the administrator. <Link href="/login">Sign in</Link></p>;
  return <>{children}</>;
}
