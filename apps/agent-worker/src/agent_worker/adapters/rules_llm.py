"""A tiny keyword 'LLM'. Last link of the fallback chain so calls still route when every
real model is rate limited, and the offline provider for smoke tests."""

from __future__ import annotations

import json
from collections.abc import Callable

from livekit.agents import APIConnectOptions, llm, utils
from livekit.agents.types import DEFAULT_API_CONNECT_OPTIONS

from ..routing.classifier import classify
from ..routing.rules import RoutingConfig
from ..tools.lookup import normalize_reference

APOLOGY = (
    "Sorry, my assistant service is busy right now. I can connect you to a colleague "
    "if you say 'human', or please try again in a minute."
)
Reply = tuple[str, list[llm.FunctionToolCall]]


def _call(name: str, **arguments: str) -> llm.FunctionToolCall:
    return llm.FunctionToolCall(
        name=name, arguments=json.dumps(arguments), call_id=utils.shortuuid("call_")
    )


class RuleLLM(llm.LLM):
    def __init__(self, config: RoutingConfig, script: Callable[[llm.ChatContext], Reply] | None = None):
        super().__init__()
        self.config = config
        self._script = script

    @property
    def model(self) -> str:
        return "keyword-rules"

    def reply(self, chat_ctx: llm.ChatContext, tools: list[llm.Tool]) -> Reply:
        if self._script:
            return self._script(chat_ctx)
        items = chat_ctx.items
        if items and items[-1].type == "function_call_output":
            return items[-1].output, []
        said = next(
            (i.text_content or "" for i in reversed(items) if i.type == "message" and i.role == "user"), ""
        )
        names = {t.info.name for t in tools if isinstance(t, llm.FunctionTool)}
        intent = classify(self.config, said)
        if "route_call" in names:
            return "", [_call("route_call", intent=intent, utterance=said)]
        if "lookup_reference" in names and normalize_reference(said):
            return "", [_call("lookup_reference", reference=said)]
        if "change_desk" in names and intent in ("appointment", "support", "order_status"):
            return "", [_call("change_desk", intent=intent, utterance=said)]
        if "transfer_to_human" in names and intent == "human":
            return "", [_call("transfer_to_human", reason="caller asked", summary=said)]
        return APOLOGY, []

    def chat(
        self,
        *,
        chat_ctx: llm.ChatContext,
        tools: list[llm.Tool] | None = None,
        conn_options: APIConnectOptions = DEFAULT_API_CONNECT_OPTIONS,
        **_: object,
    ) -> llm.LLMStream:
        return _RuleStream(self, chat_ctx=chat_ctx, tools=tools or [], conn_options=conn_options)


class _RuleStream(llm.LLMStream):
    async def _run(self) -> None:
        text, calls = self._llm.reply(self._chat_ctx, self._tools)  # type: ignore[attr-defined]
        self._event_ch.send_nowait(
            llm.ChatChunk(
                id=utils.shortuuid("chunk_"),
                delta=llm.ChoiceDelta(role="assistant", content=text or None, tool_calls=calls),
            )
        )
