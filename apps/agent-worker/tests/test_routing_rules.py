import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from agent_worker.routing.rules import RoutingConfig, evaluate, load_default_config

SHARED = Path(__file__).parents[3] / "packages" / "shared" / "fixtures"
CASES = json.loads((SHARED / "routing-cases.json").read_text())


@pytest.mark.parametrize("case", CASES, ids=lambda c: c["utterance"] or "(empty)")
def test_matches_typescript_evaluator(config, case):
    result = evaluate(config, case["utterance"])
    assert (result.target, result.rule_id) == (case["target"], case["ruleId"])


def test_bundled_default_rules_match_shared_package():
    shared = RoutingConfig.model_validate_json((SHARED / "default-rules.json").read_text())
    assert load_default_config() == shared


def test_duplicate_ids_rejected(config):
    data = config.model_dump()
    data["rules"] = [data["rules"][0]] * 2
    with pytest.raises(ValidationError):
        RoutingConfig.model_validate(data)


def test_disabled_rules_are_ignored(config):
    for rule in config.rules:
        rule.enabled = False
    assert evaluate(config, "where is my order").rule_id is None
