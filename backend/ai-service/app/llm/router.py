"""Local-first LLM routing (TDD 5.3).

Order: local Ollama -> (only if local is unhealthy / times out / queue too long /
task needs a large model, AND cloud is allowed and enabled) cloud LLM.
Voice audio is never routed here and never sent to the cloud.
"""
import asyncio
import json
from collections.abc import AsyncIterator
from typing import Any

import httpx

from app.config import Settings, get_settings
from app.llm.errors import AIUnavailable


def _no_thinking(model: str) -> dict[str, bool]:
    """qwen3 models write out their reasoning first by default, which is far too slow on a CPU."""
    return {"think": False} if model.startswith("qwen3") else {}


class LLMRouter:
    def __init__(self, settings: Settings | None = None) -> None:
        self.s = settings or get_settings()
        self._inflight = 0  # local queue depth proxy for this replica

    # ---- health ----
    async def local_healthy(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=2) as c:
                return (await c.get(f"{self.s.ollama_url}/api/tags")).status_code == 200
        except httpx.HTTPError:
            return False

    # ---- public API ----
    async def chat(
        self,
        messages: list[dict[str, str]],
        *,
        task: str = "chat",
        allow_cloud: bool = True,
        needs_large_model: bool = False,
        json_mode: bool = False,
    ) -> tuple[str, str]:
        """Return (text, engine) where engine is 'local' or 'cloud'."""
        use_local = not needs_large_model and self._inflight < self.s.max_local_queue
        if use_local and await self.local_healthy():
            self._inflight += 1
            try:
                text = await asyncio.wait_for(
                    self._ollama_chat(self.s.local_models[task], messages, json_mode),
                    timeout=self.s.local_timeout_s * 8,
                )
                return text, "local"
            except (TimeoutError, httpx.HTTPError):
                pass  # fall through to the cloud
            finally:
                self._inflight -= 1
        if allow_cloud and self.s.cloud_enabled and self.s.cloud_base_url:
            return await self._cloud_chat(messages, json_mode), "cloud"
        raise AIUnavailable("Local model busy. Please try again in a minute.")

    async def chat_stream(
        self, messages: list[dict[str, str]], *, task: str = "chat", allow_cloud: bool = True
    ) -> AsyncIterator[tuple[str, str]]:
        """Yield (token, engine). Uses the cloud only if the local model gives no first token in time."""
        use_cloud = bool(allow_cloud and self.s.cloud_enabled and self.s.cloud_base_url)
        if self._inflight < self.s.max_local_queue and await self.local_healthy():
            self._inflight += 1
            started = False
            try:
                gen = self._ollama_stream(self.s.local_models[task], messages)
                # with no cloud to turn to, giving up early would only lose the answer
                budget = self.s.local_timeout_s * (1 if use_cloud else 8)
                first = await asyncio.wait_for(anext(gen), timeout=budget)
                started = True
                yield first, "local"
                async for tok in gen:
                    yield tok, "local"
                return
            except (TimeoutError, httpx.HTTPError, StopAsyncIteration) as e:
                if started:  # half an answer is already on screen, so do not start a second one
                    raise AIUnavailable("The answer was cut off.") from e
            finally:
                self._inflight -= 1
        if use_cloud:
            text = await self._cloud_chat(messages, False)  # simple non-streaming fallback
            yield text, "cloud"
            return
        raise AIUnavailable("Local model busy. Please try again in a minute.")

    async def embed(self, texts: list[str]) -> list[list[float]]:
        """Embeddings have no cloud fallback by design: caller queues and retries."""
        async with httpx.AsyncClient(timeout=30) as c:
            r = await c.post(
                f"{self.s.ollama_url}/api/embed", json={"model": self.s.local_model_embed, "input": texts}
            )
            r.raise_for_status()
            return r.json()["embeddings"]

    # ---- engines ----
    async def _ollama_chat(self, model: str, messages: list[dict[str, str]], json_mode: bool) -> str:
        payload: dict[str, Any] = {"model": model, "messages": messages, "stream": False}
        if json_mode:
            payload["format"] = "json"
        payload.update(_no_thinking(model))
        async with httpx.AsyncClient(timeout=None) as c:
            r = await c.post(f"{self.s.ollama_url}/api/chat", json=payload)
            r.raise_for_status()
            return r.json()["message"]["content"]

    async def _ollama_stream(self, model: str, messages: list[dict[str, str]]) -> AsyncIterator[str]:
        payload = {"model": model, "messages": messages, "stream": True, **_no_thinking(model)}
        async with (
            httpx.AsyncClient(timeout=None) as c,
            c.stream("POST", f"{self.s.ollama_url}/api/chat", json=payload) as r,
        ):
                r.raise_for_status()
                async for line in r.aiter_lines():
                    if not line:
                        continue
                    chunk = json.loads(line)
                    if tok := chunk.get("message", {}).get("content"):
                        yield tok
                    if chunk.get("done"):
                        break

    async def _cloud_chat(self, messages: list[dict[str, str]], json_mode: bool) -> str:
        """Any OpenAI-compatible endpoint, configured by env."""
        payload: dict[str, Any] = {"model": self.s.cloud_model, "messages": messages}
        if json_mode:
            payload["response_format"] = {"type": "json_object"}
        async with httpx.AsyncClient(timeout=60) as c:
            r = await c.post(
                f"{self.s.cloud_base_url.rstrip('/')}/chat/completions",
                headers={"authorization": f"Bearer {self.s.cloud_api_key}"},
                json=payload,
            )
            r.raise_for_status()
            return r.json()["choices"][0]["message"]["content"]


router = LLMRouter  # re-exported for dependency injection
