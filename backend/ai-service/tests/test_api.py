import pytest
from httpx import ASGITransport, AsyncClient

from app.llm.errors import AIUnavailable
from app.llm.router import LLMRouter
from app.main import app


@pytest.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://t") as c:
        yield c


async def test_health_is_open(client):
    r = await client.get("/health")
    assert r.status_code == 200


async def test_requires_service_token(client):
    assert (await client.post("/v1/chat", json={"question": "hi"})).status_code == 401
    r = await client.post("/v1/chat", json={"question": "hi"}, headers={"authorization": "Bearer wrong"})
    assert r.status_code == 401


async def test_unknown_endpoint_is_404(client):
    r = await client.post("/v1/ocr", headers={"authorization": "Bearer test-token"})
    assert r.status_code == 404


async def test_router_raises_when_local_down_and_cloud_off(monkeypatch):
    llm = LLMRouter()

    async def down() -> bool:
        return False

    monkeypatch.setattr(llm, "local_healthy", down)
    with pytest.raises(AIUnavailable):
        await llm.chat([{"role": "user", "content": "hi"}])


async def test_router_never_uses_cloud_when_disallowed(monkeypatch):
    llm = LLMRouter()
    llm.s.cloud_enabled, llm.s.cloud_base_url = True, "http://cloud"

    async def down() -> bool:
        return False

    monkeypatch.setattr(llm, "local_healthy", down)
    with pytest.raises(AIUnavailable):
        await llm.chat([{"role": "user", "content": "hi"}], allow_cloud=False)
