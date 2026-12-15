import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, ValidationError

from app.llm.errors import AIUnavailable
from app.llm.router import LLMRouter
from app.security import require_service_token

router = APIRouter(prefix="/v1", tags=["english"], dependencies=[Depends(require_service_token)])

_llm = LLMRouter()

SYSTEM = (
    "You are a kind English teacher for engineering students in India. The student was given a speaking "
    "task and typed an answer. Reply with JSON only, in exactly this shape: "
    '{"score": 7, "corrected": "...", "mistakes": [{"wrong": "...", "right": "...", "why": "..."}], '
    '"tips": ["..."]}. '
    "score is a whole number from 0 to 10 for grammar, clarity and how well the task was answered. "
    "corrected is the student's whole answer rewritten in correct, natural English, keeping their meaning "
    "and adding no new facts. mistakes lists up to 6 real errors: wrong is copied exactly from the answer, "
    "why is one simple sentence. Use an empty list if there are none. tips has 1 to 3 short suggestions."
)


class EnglishRequest(BaseModel):
    task: str = Field(min_length=2, max_length=300)
    answer: str = Field(min_length=2, max_length=2000)
    allow_cloud: bool = True


class Mistake(BaseModel):
    wrong: str
    right: str
    why: str = ""


class Feedback(BaseModel):
    score: int
    corrected: str
    mistakes: list[Mistake] = []
    tips: list[str] = []


def parse(text: str, answer: str) -> Feedback | None:
    """Keeps only feedback that makes sense; small models sometimes invent mistakes."""
    try:
        raw = json.loads(text)
        raw["score"] = round(float(raw["score"]))
        raw["mistakes"] = [
            m for m in raw.get("mistakes") or [] if isinstance(m, dict) and m.get("wrong") and m.get("right")
        ]
        feedback = Feedback.model_validate(raw)
    except (json.JSONDecodeError, ValidationError, KeyError, TypeError, ValueError, AttributeError):
        return None
    if not feedback.corrected.strip():
        return None
    written = answer.lower()
    feedback.score = min(max(feedback.score, 0), 10)
    # A "mistake" must quote the student's own words and actually change them.
    feedback.mistakes = [
        m for m in feedback.mistakes if m.wrong.strip().lower() in written and m.wrong.strip() != m.right.strip()
    ][:6]
    feedback.tips = [t.strip() for t in feedback.tips if t.strip()][:3]
    return feedback


@router.post("/english", response_model=Feedback)
async def english(req: EnglishRequest) -> Feedback:
    messages = [
        {"role": "system", "content": SYSTEM},
        {"role": "user", "content": f"Task: {req.task}\nStudent's answer:\n{req.answer}"},
    ]
    for _ in range(2):  # one retry if the reply is unusable
        try:
            text, _engine = await _llm.chat(messages, task="json", json_mode=True, allow_cloud=req.allow_cloud)
        except AIUnavailable as e:
            raise HTTPException(503, str(e)) from e
        if result := parse(text, req.answer):
            return result
    raise HTTPException(502, "The model did not return usable feedback")
