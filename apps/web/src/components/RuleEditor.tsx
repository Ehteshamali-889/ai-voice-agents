"use client";
import { routingConfigSchema, targetSchema, type RoutingConfig, type RoutingRule } from "@voice/shared";
import { useState } from "react";

interface Props {
  initial: RoutingConfig;
  readOnly: boolean;
  onSave(config: RoutingConfig): Promise<void>;
}

const INTENTS = ["appointment", "support", "order_status", "human", "unknown"] as const;

export function RuleEditor({ initial, readOnly, onSave }: Props) {
  const [rules, setRules] = useState(initial.rules.map((r) => ({ ...r, text: r.keywords.join(", ") })));
  const [message, setMessage] = useState<string | null>(null);

  const update = (index: number, patch: Partial<RoutingRule & { text: string }>) =>
    setRules((all) => all.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  async function save() {
    const parsed = routingConfigSchema.safeParse({
      ...initial,
      rules: rules.map(({ text, ...rule }) => ({
        ...rule,
        keywords: text.split(",").map((k) => k.trim()).filter(Boolean),
      })),
    });
    if (!parsed.success) {
      setMessage(parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
      return;
    }
    try {
      await onSave(parsed.data);
      setMessage("Saved. New calls use these rules.");
    } catch (reason) {
      setMessage((reason as Error).message);
    }
  }

  const add = () =>
    setRules((all) => [
      ...all,
      { id: `rule-${Date.now().toString(36)}`, name: "New rule", intent: "support", keywords: [], text: "",
        target: "intake", priority: 10, enabled: true },
    ]);

  return (
    <fieldset disabled={readOnly}>
      {rules.map((rule, i) => (
        <div className="card rule" key={rule.id}>
          <label>Name<input value={rule.name} onChange={(e) => update(i, { name: e.target.value })} /></label>
          <label>Keywords<input value={rule.text} onChange={(e) => update(i, { text: e.target.value })} /></label>
          <label>Intent
            <select value={rule.intent} onChange={(e) => update(i, { intent: e.target.value as RoutingRule["intent"] })}>
              {INTENTS.map((v) => <option key={v}>{v}</option>)}
            </select>
          </label>
          <label>Sends to
            <select value={rule.target} onChange={(e) => update(i, { target: e.target.value as RoutingRule["target"] })}>
              {targetSchema.options.map((v) => <option key={v}>{v}</option>)}
            </select>
          </label>
          <label>Priority
            <input type="number" min={0} max={100} value={rule.priority}
              onChange={(e) => update(i, { priority: Number(e.target.value) })} />
          </label>
          <label className="inline">
            <input type="checkbox" checked={rule.enabled} onChange={(e) => update(i, { enabled: e.target.checked })} />
            Enabled
          </label>
          {!readOnly && (
            <button type="button" className="danger" onClick={() => setRules((all) => all.filter((_, j) => j !== i))}>
              Remove
            </button>
          )}
        </div>
      ))}
      {!readOnly && (
        <div className="row">
          <button type="button" onClick={add}>Add rule</button>
          <button type="button" onClick={() => void save()}>Save rules</button>
        </div>
      )}
      {message && <p role="status">{message}</p>}
    </fieldset>
  );
}
