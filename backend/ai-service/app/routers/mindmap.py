import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, ValidationError

from app.llm.errors import AIUnavailable
from app.llm.router import LLMRouter
from app.security import require_service_token

router = APIRouter(prefix="/v1", tags=["mindmap"], dependencies=[Depends(require_service_token)])

_llm = LLMRouter()

MAX_BRANCHES = 8
MAX_POINTS = 6

SYSTEM = (
    "You make study mind maps for B.Tech students in India. Reply with JSON only, in exactly this shape: "
    '{{"title": "...", "branches": [{{"title": "...", "points": ["...", "..."]}}]}}. '
    "Give 4 to 6 branches, each with 2 to 4 short points of a few words. Write in language code: {lang}."
)


class MindMapRequest(BaseModel):
    topic: str = Field(min_length=2, max_length=200)
    language: str = "en"
    allow_cloud: bool = True


class Branch(BaseModel):
    title: str
    points: list[str]


class MindMap(BaseModel):
    title: str
    branches: list[Branch]


def parse(text: str) -> MindMap | None:
    """Small models do not always follow the shape, so keep what is usable and reject the rest."""
    try:
        raw = MindMap.model_validate(json.loads(text))
    except (json.JSONDecodeError, ValidationError):
        return None
    branches = []
    for branch in raw.branches:
        points = [p.strip()[:160] for p in branch.points if p.strip()][:MAX_POINTS]
        if branch.title.strip() and points:
            branches.append(Branch(title=branch.title.strip()[:100], points=points))
    if len(branches) < 2:
        return None
    return MindMap(title=raw.title.strip()[:120], branches=branches[:MAX_BRANCHES])


@router.post("/mindmap", response_model=MindMap)
async def mindmap(req: MindMapRequest) -> MindMap:
    messages = [
        {"role": "system", "content": SYSTEM.format(lang=req.language)},
        {"role": "user", "content": f"Topic: {req.topic}"},
    ]
    for _ in range(2):  # one retry if the reply is unusable
        try:
            text, _engine = await _llm.chat(messages, task="json", json_mode=True, allow_cloud=req.allow_cloud)
        except AIUnavailable as e:
            raise HTTPException(503, str(e)) from e
        if result := parse(text):
            result.title = result.title or req.topic
            return result
    raise HTTPException(502, "The model did not return a usable mind map")
