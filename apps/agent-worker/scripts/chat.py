"""Talk to the agents in text, without any audio or LiveKit server."""

from __future__ import annotations

import asyncio
import uuid

from dotenv import load_dotenv
from livekit.agents import AgentSession

from agent_worker.adapters.llm_providers import build_llm
from agent_worker.agents import CallState, ReceptionistAgent
from agent_worker.config import Settings
from agent_worker.events import MemorySink
from agent_worker.routing.router import Router
from agent_worker.routing.rules import load_default_config
from agent_worker.telephony.transfer import TransferService


async def main() -> None:
    load_dotenv()
    settings, config = Settings.from_env(), load_default_config()
    call_id, sink = f"text-{uuid.uuid4().hex[:8]}", MemorySink()
    state = CallState(call_id, sink, Router(config), TransferService(call_id, sink))
    async with build_llm(settings, config) as model, AgentSession(llm=model, userdata=state) as session:
        await session.start(ReceptionistAgent())
        print("Type a message, or 'quit'.")
        while (line := (await asyncio.to_thread(input, "you> ")).strip()) != "quit":
            if not line:
                continue
            result = await session.run(user_input=line)
            for event in result.events:
                if event.type == "message" and event.item.role == "assistant":
                    print("agent>", event.item.text_content)
                elif event.type == "function_call":
                    print("  [tool]", event.item.name, event.item.arguments)


if __name__ == "__main__":
    asyncio.run(main())
