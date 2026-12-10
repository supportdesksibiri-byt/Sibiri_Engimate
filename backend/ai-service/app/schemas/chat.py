from pydantic import BaseModel, Field


class Profile(BaseModel):
    university_id: str | None = None
    branch_id: str | None = None
    subject_id: str | None = None
    semester: int | None = None
    language: str = "en"


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=4000)
    history: list[dict[str, str]] = Field(default_factory=list, max_length=20)
    profile: Profile = Field(default_factory=Profile)
    allow_cloud: bool = True  # false when the student/college turned cloud AI off


class Source(BaseModel):
    content_id: str
    title: str
    score: float


class ChatResponse(BaseModel):
    answer: str
    engine: str
    sources: list[Source] = []
