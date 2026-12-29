import type { RoutingConfig, RoutingRule, Target } from "./routing-rule";

export interface Evaluation {
  target: Target;
  ruleId: string | null;
  matched: string[];
}

/** Lowercase, replace punctuation with spaces, collapse whitespace. Mirrors rules.py. */
export function normalize(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function matchedKeywords(rule: RoutingRule, haystack: string): string[] {
  return rule.keywords.filter((k) => {
    const needle = normalize(k);
    return needle !== "" && haystack.includes(` ${needle} `);
  });
}

/** Highest priority wins, then most keyword matches, then lowest id. */
export function evaluate(config: RoutingConfig, utterance: string): Evaluation {
  const haystack = ` ${normalize(utterance)} `;
  const hits = config.rules
    .filter((r) => r.enabled)
    .map((rule) => ({ rule, matched: matchedKeywords(rule, haystack) }))
    .filter((h) => h.matched.length > 0)
    .sort(
      (a, b) =>
        b.rule.priority - a.rule.priority ||
        b.matched.length - a.matched.length ||
        (a.rule.id < b.rule.id ? -1 : 1),
    );
  const best = hits[0];
  if (!best) return { target: config.fallbackTarget, ruleId: null, matched: [] };
  return { target: best.rule.target, ruleId: best.rule.id, matched: best.matched };
}
