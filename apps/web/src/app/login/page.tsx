"use client";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/useApi";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      await api("/api/auth", { method: "POST", body: JSON.stringify({ password }) });
      setPassword("");
      setMessage("Signed in.");
    } catch (reason) {
      setMessage((reason as Error).message);
    }
  }

  return (
    <>
      <h1>Administrator sign in</h1>
      <form className="row" onSubmit={submit}>
        <input type="password" aria-label="Password" autoComplete="current-password" value={password}
          onChange={(e) => setPassword(e.target.value)} />
        <button type="submit">Sign in</button>
      </form>
      {message && <p role="status">{message}</p>}
    </>
  );
}
