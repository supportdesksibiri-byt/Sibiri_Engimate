import json

import httpx
import pytest

from app.config import Settings
from app.llm.errors import AIUnavailable
from app.llm.router import LLMRouter
from app.routers import chat

HEADERS = {"authorization": "Bearer test-token"}


class FakeLLM:
    def __init__(self, tokens, fails=False):
        self.tokens, self.fails = tokens, fails

    async def embed(self, texts):
        raise httpx.ConnectError("no embeddings")

    async def chat_stream(self, messages, **_):
        for t in self.tokens:
            yield t, "local"
        if self.fails:
            raise AIUnavailable("stopped")


async def ask(monkeypatch, llm):
    from app.main import app

    monkeypatch.setattr(chat, "_llm", llm)
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://t") as c:
        return await c.post("/v1/chat/stream", json={"question": "hi"}, headers=HEADERS)


def lines(response):
    return [json.loads(line) for line in response.text.splitlines()]


async def test_sends_pieces_then_done(monkeypatch):
    r = await ask(monkeypatch, FakeLLM(["Hel", "lo\nthere"]))
    assert lines(r) == [{"token": "Hel"}, {"token": "lo\nthere"}, {"done": True}]


async def test_error_before_first_piece_is_503(monkeypatch):
    assert (await ask(monkeypatch, FakeLLM([], fails=True))).status_code == 503


async def test_says_when_the_answer_is_cut_off(monkeypatch):
    r = await ask(monkeypatch, FakeLLM(["Half"], fails=True))
    assert [next(iter(x)) for x in lines(r)] == ["token", "error"]


async def test_no_second_answer_after_a_broken_one(monkeypatch):
    llm = LLMRouter(Settings(service_token="x", cloud_enabled=True, cloud_base_url="http://cloud"))

    async def healthy():
        return True

    async def broken(model, messages):
        yield "Half"
        raise httpx.ReadError("gone")

    monkeypatch.setattr(llm, "local_healthy", healthy)
    monkeypatch.setattr(llm, "_ollama_stream", broken)
    got = []
    with pytest.raises(AIUnavailable):
        async for token, _ in llm.chat_stream([]):
            got.append(token)
    assert got == ["Half"]
