import { describe, expect, it } from "vitest";
import cases from "../fixtures/routing-cases.json";
import { DEFAULT_ROUTING, evaluate } from "../src";

describe("evaluate (shared cases, also run by the Python worker)", () => {
  it.each(cases)("routes '$utterance' to $target", ({ utterance, target, ruleId }) => {
    const result = evaluate(DEFAULT_ROUTING, utterance);
    expect(result.target).toBe(target);
    expect(result.ruleId).toBe(ruleId);
  });

  it("ignores disabled rules", () => {
    const config = { ...DEFAULT_ROUTING, rules: DEFAULT_ROUTING.rules.map((r) => ({ ...r, enabled: false })) };
    expect(evaluate(config, "where is my order").ruleId).toBeNull();
  });
});
