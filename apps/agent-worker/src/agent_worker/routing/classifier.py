"""Keyword intent classifier, used when the LLM is unsure or unavailable."""

from __future__ import annotations

from .rules import RoutingConfig, evaluate


def classify(config: RoutingConfig, utterance: str) -> str:
    result = evaluate(config, utterance)
    if result.rule_id is None:
        return "unknown"
    return next(r.intent for r in config.rules if r.id == result.rule_id)
