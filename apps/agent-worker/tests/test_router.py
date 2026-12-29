from agent_worker.routing.router import Router


def test_model_intent_picks_the_target(config):
    assert Router(config).decide("appointment", "I want to see someone on Friday").target == "intake"


def test_explicit_human_request_beats_the_model(config):
    decision = Router(config).decide("order_status", "let me speak to a manager about my order")
    assert decision.target == "human"


def test_keywords_rescue_unknown_intent(config):
    assert Router(config).decide("unknown", "where is my parcel delivery").target == "order_status"


def test_clarifies_then_falls_back_to_a_person(config):
    router = Router(config)
    decisions = [router.decide("unknown", "hmm") for _ in range(3)]
    assert [d.target for d in decisions] == ["receptionist", "receptionist", "human"]
