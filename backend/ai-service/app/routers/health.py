from typing import Annotated

from fastapi import APIRouter, Depends

from app.llm.router import LLMRouter

router = APIRouter(tags=["health"])


@router.get("/health")
async def health(llm: Annotated[LLMRouter, Depends(LLMRouter)]) -> dict:
    """Model and queue status for monitoring (unauthenticated, private network only)."""
    return {"status": "ok", "ollama": await llm.local_healthy()}
