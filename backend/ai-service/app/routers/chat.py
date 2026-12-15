import json
import logging
from collections.abc import AsyncIterator

import httpx
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse

from app.llm.errors import AIUnavailable
from app.llm.router import LLMRouter
from app.rag import retriever
from app.schemas.chat import ChatRequest, ChatResponse, Source
from app.security import require_service_token

router = APIRouter(prefix="/v1", tags=["chat"], dependencies=[Depends(require_service_token)])

_llm = LLMRouter()
_logger = logging.getLogger(__name__)

SYSTEM = (
    "You are EngiMeet, a patient tutor for first-year B.Tech students in India. "
    "Explain step by step in simple words, keep technical terms in English. "
    "Keep the answer under 250 words unless the student asks for more detail. "
    "Write every formula between \\( and \\), never between single dollar signs. "
    "Answer from the provided context when it is relevant and say when you are unsure. "
    "Reply in language code: {lang}."
)


async def prepare(req: ChatRequest) -> tuple[list[dict[str, str]], list[Source]]:
    sources: list[Source] = []
    try:
        vec = (await _llm.embed([req.question]))[0]
        sources = await retriever.search(vec, req.profile)
    except (httpx.HTTPError, TimeoutError, ValueError, KeyError) as exc:
        # embeddings unavailable -> ungrounded answer
        _logger.debug("RAG context skipped: %s", exc)
    context = "\n".join(f"- {s.title}" for s in sources)
    messages = [
        {"role": "system", "content": SYSTEM.format(lang=req.profile.language) + (f"\nContext:\n{context}" if context else "")},
        *req.history,
        {"role": "user", "content": req.question},
    ]
    return messages, sources


@router.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest) -> ChatResponse:
    messages, sources = await prepare(req)
    try:
        answer, engine = await _llm.chat(messages, allow_cloud=req.allow_cloud)
    except AIUnavailable as e:
        raise HTTPException(503, str(e)) from e
    return ChatResponse(answer=answer, engine=engine, sources=sources)


@router.post("/chat/stream")
async def chat_stream(req: ChatRequest) -> StreamingResponse:
    """The same answer, sent as it is written: one JSON object per line."""
    messages, _ = await prepare(req)
    tokens = _llm.chat_stream(messages, allow_cloud=req.allow_cloud)
    try:
        # wait for the first piece, so a model that cannot answer is still a proper error
        first, _ = await anext(tokens)
    except (AIUnavailable, httpx.HTTPError) as e:
        raise HTTPException(503, "The model could not answer.") from e

    async def lines() -> AsyncIterator[str]:
        yield json.dumps({"token": first}) + "\n"
        try:
            async for token, _ in tokens:
                yield json.dumps({"token": token}) + "\n"
        except (AIUnavailable, httpx.HTTPError):
            yield json.dumps({"error": "The answer was cut off."}) + "\n"
            return
        yield json.dumps({"done": True}) + "\n"

    return StreamingResponse(lines(), media_type="application/x-ndjson")
