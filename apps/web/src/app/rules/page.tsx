"use client";
import type { RoutingConfig } from "@voice/shared";
import { useState, type FormEvent } from "react";
import { RuleEditor } from "@/components/RuleEditor";
import { api, useApi } from "@/lib/useApi";

export default function RulesPage() {
  const rules = useApi<RoutingConfig>("/api/rules");
  const auth = useApi<{ admin: boolean }>("/api/auth");
  const [utterance, setUtterance] = useState("");
  const [result, setResult] = useState<string | null>(null);

  async function preview(event: FormEvent) {
    event.preventDefault();
    try {
      const r = await api<{ target: string; ruleId: string | null }>("/api/rules/preview", {
        method: "POST",
        body: JSON.stringify({ utterance }),
      });
      setResult(`Goes to ${r.target} (${r.ruleId ? `rule ${r.ruleId}` : "fallback"})`);
    } catch (reason) {
      setResult((reason as Error).message);
    }
  }

  const save = async (config: RoutingConfig) => {
    await api("/api/rules", { method: "PUT", body: JSON.stringify(config) });
  };

  return (
    <>
      <h1>Routing rules</h1>
      <form className="row" onSubmit={preview}>
        <input aria-label="Test sentence" value={utterance} onChange={(e) => setUtterance(e.target.value)}
          placeholder="Test a sentence against the keyword rules" maxLength={500} />
        <button type="submit">Test</button>
      </form>
      {result && <p role="status">{result}</p>}
      {rules.error && <p role="alert">{rules.error}</p>}
      {auth.data && !auth.data.admin && <p className="muted">Read only. The administrator can edit.</p>}
      {rules.data && auth.data && (
        <RuleEditor initial={rules.data} readOnly={!auth.data.admin} onSave={save} />
      )}
    </>
  );
}
