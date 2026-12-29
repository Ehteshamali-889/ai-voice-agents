"""Full agent conversations in text, with a scripted model instead of a real one."""

import json
from datetime import date, timedelta

from livekit.agents import AgentSession, llm, utils

from agent_worker.adapters.rules_llm import RuleLLM
from agent_worker.agents import IntakeAgent, OrderStatusAgent, ReceptionistAgent
from agent_worker.farewell import GOODBYE


def calls(tool, **arguments):
    return "", [llm.FunctionToolCall(name=tool, arguments=json.dumps(arguments),
                                     call_id=utils.shortuuid("call_"))]


def scripted(config, first):
    """Makes the given tool call on user input, then repeats the tool output."""

    def reply(chat_ctx):
        last = chat_ctx.items[-1]
        if last.type == "function_call_output":
            return last.output, []
        if last.type == "message" and last.role == "user":
            return first
        return "Okay.", []

    return RuleLLM(config, script=reply)


async def talk(model, state, agent, text):
    async with model, AgentSession(llm=model, userdata=state) as session:
        await session.start(agent)
        await session.run(user_input=text)
        return session.current_agent, session.history.items


def outputs(items):
    return " ".join(i.output for i in items if i.type == "function_call_output")


async def test_receptionist_hands_off_to_order_status(config, state, sink):
    agent, _ = await talk(RuleLLM(config), state, ReceptionistAgent(), "where is my order")
    assert isinstance(agent, OrderStatusAgent)
    assert sink.events[0].data["target"] == "order_status"


async def test_receptionist_hands_off_to_intake(config, state):
    agent, _ = await talk(RuleLLM(config), state, ReceptionistAgent(), "I want to book an appointment")
    assert isinstance(agent, IntakeAgent)


async def test_receptionist_warm_transfer(config, state, sink):
    await talk(RuleLLM(config), state, ReceptionistAgent(), "I want a real person")
    assert "transfer.requested" in sink.types()


async def test_order_lookup(config, state, sink):
    _, items = await talk(RuleLLM(config), state, OrderStatusAgent(), "ORD 1001")
    assert "ORD-1001 is shipped" in outputs(items)
    assert "transfer.requested" not in sink.types()


async def test_delayed_order_escalates(config, state, sink):
    await talk(RuleLLM(config), state, OrderStatusAgent(), "ORD 1003")
    assert sink.types().count("transfer.requested") == 1


async def test_intake_books_and_masks_phone(config, state, sink):
    day = date.today() + timedelta(days=1)
    while day.weekday() >= 5:
        day += timedelta(days=1)
    model = scripted(config, calls("book_appointment", name="Sam Lee", phone="5550102000",
                                   day=day.isoformat(), at="10:00"))
    _, items = await talk(model, state, IntakeAgent(), "book me in")
    assert "Booked for Sam Lee" in outputs(items)
    submitted = next(e for e in sink.events if e.type == "intake.submitted")
    assert submitted.data["phone"] == "***000"


async def test_intake_logs_support_issue(config, state, sink):
    model = scripted(config, calls("submit_issue", name="Sam Lee", phone="5550102000",
                                   description="Router keeps restarting"))
    await talk(model, state, IntakeAgent(), "my router is broken")
    assert "intake.submitted" in sink.types()


async def test_intake_rejects_bad_slot(config, state, sink):
    model = scripted(config, calls("book_appointment", name="Sam", phone="1", day="soon", at="10"))
    await talk(model, state, IntakeAgent(), "book me in")
    assert "intake.submitted" not in sink.types()


async def test_reference_given_up_front_is_answered_without_asking_again(config, state, sink):
    _, items = await talk(RuleLLM(config), state, ReceptionistAgent(), "where is my order 1001")
    spoken = " ".join(i.text_content or "" for i in items if i.type == "message")
    assert "ORD-1001 is shipped" in spoken
    assert "What is the reference number" not in spoken
    assert "lookup.performed" in sink.types()


async def test_specialist_moves_the_caller_straight_to_the_right_desk(config, state, sink):
    agent, _ = await talk(RuleLLM(config), state, OrderStatusAgent(), "my router is not working")
    assert isinstance(agent, IntakeAgent)
    assert "transfer.requested" not in sink.types()


async def test_unclear_request_is_never_answered_with_internal_instructions(config, state):
    _, items = await talk(RuleLLM(config), state, ReceptionistAgent(), "purple monkeys")
    spoken = " ".join(i.text_content for i in items if i.type == "message" and i.role == "assistant")
    assert "Intent is unclear" not in spoken + outputs(items)
    assert "could you tell me a little more" in spoken


async def test_goodbye_is_answered_at_every_desk_without_a_model(config, state, sink):
    for desk in (ReceptionistAgent(), IntakeAgent(), OrderStatusAgent()):
        _, items = await talk(RuleLLM(config), state, desk, "Thanks, bye bye")
        assert items[-1].text_content == GOODBYE
    assert "transfer.requested" not in sink.types()


async def test_the_next_desk_remembers_why_the_caller_rang(config, state):
    agent, _ = await talk(RuleLLM(config), state, ReceptionistAgent(), "my router is not working")
    assert isinstance(agent, IntakeAgent)
    heard = [i.text_content for i in agent.chat_ctx.items if i.type == "message" and i.role == "user"]
    assert "my router is not working" in heard
    assert "my router is not working" in agent.instructions
