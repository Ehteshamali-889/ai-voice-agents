"""Routing rule models and evaluation. Mirrors packages/shared/src/evaluate.ts."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

Intent = Literal["appointment", "support", "order_status", "human", "unknown"]
Target = Literal["receptionist", "intake", "order_status", "human"]


class RoutingRule(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(pattern=r"^[a-z0-9-]{1,40}$")
    name: str = Field(min_length=1, max_length=80)
    intent: Intent
    keywords: list[str] = Field(max_length=40)
    target: Target
    priority: int = Field(ge=0, le=100)
    enabled: bool


class RoutingConfig(BaseModel):
    model_config = ConfigDict(extra="forbid")

    version: Literal[1]
    rules: list[RoutingRule] = Field(max_length=50)
    fallbackTarget: Target
    maxClarifications: int = Field(ge=0, le=5)

    @model_validator(mode="after")
    def _unique_ids(self) -> RoutingConfig:
        if len({r.id for r in self.rules}) != len(self.rules):
            raise ValueError("rule ids must be unique")
        return self


@dataclass(frozen=True)
class Evaluation:
    target: str
    rule_id: str | None
    matched: tuple[str, ...]


def normalize(text: str) -> str:
    return re.sub(r"[\W_]+", " ", text.lower()).strip()


def evaluate(config: RoutingConfig, utterance: str) -> Evaluation:
    """Highest priority wins, then most keyword matches, then lowest id."""
    haystack = f" {normalize(utterance)} "
    hits = []
    for rule in config.rules:
        if not rule.enabled:
            continue
        matched = tuple(k for k in rule.keywords if normalize(k) and f" {normalize(k)} " in haystack)
        if matched:
            hits.append((rule, matched))
    if not hits:
        return Evaluation(config.fallbackTarget, None, ())
    rule, matched = min(hits, key=lambda h: (-h[0].priority, -len(h[1]), h[0].id))
    return Evaluation(rule.target, rule.id, matched)


def load_default_config() -> RoutingConfig:
    path = Path(__file__).with_name("default_rules.json")
    return RoutingConfig.model_validate(json.loads(path.read_text(encoding="utf-8")))
