"""Turns an (LLM-classified intent, caller utterance) pair into a routing decision."""

from __future__ import annotations

from dataclasses import dataclass

from .rules import RoutingConfig, evaluate


@dataclass(frozen=True)
class Decision:
    target: str  # receptionist | intake | order_status | human
    rule_id: str | None
    reason: str

    @property
    def needs_clarification(self) -> bool:
        return self.target == "receptionist"


class Router:
    def __init__(self, config: RoutingConfig) -> None:
        self.config = config
        self.clarifications = 0

    def decide(self, intent: str, utterance: str) -> Decision:
        keyword = evaluate(self.config, utterance)
        keyword_rule = next((r for r in self.config.rules if r.id == keyword.rule_id), None)

        # An explicit request for a person always beats the model's guess.
        if keyword_rule is not None and keyword_rule.intent == "human":
            return Decision(keyword.target, keyword.rule_id, "caller asked for a person")

        matches = [r for r in self.config.rules if r.enabled and r.intent == intent]
        if matches:
            best = min(matches, key=lambda r: (-r.priority, r.id))
            return Decision(best.target, best.id, f"intent {intent}")

        if keyword_rule is not None:
            return Decision(keyword.target, keyword.rule_id, "keyword match")

        if self.clarifications < self.config.maxClarifications:
            self.clarifications += 1
            return Decision("receptionist", None, "intent unclear")
        return Decision(self.config.fallbackTarget, None, "intent still unclear")
