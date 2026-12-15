"""Qdrant retrieval filtered by university/branch/subject (TDD 5.3 'Grounding')."""
import httpx
from qdrant_client import AsyncQdrantClient
from qdrant_client.http.exceptions import ApiException
from qdrant_client.models import FieldCondition, Filter, MatchValue

from app.config import get_settings
from app.schemas.chat import Profile, Source

COLLECTION = "contents"


async def search(vector: list[float], profile: Profile, limit: int = 6) -> list[Source]:
    must = [
        FieldCondition(key=k, match=MatchValue(value=v))
        for k, v in (("universityId", profile.university_id), ("branchIds", profile.branch_id), ("subjectId", profile.subject_id))
        if v
    ]
    client = AsyncQdrantClient(url=get_settings().qdrant_url, timeout=5)
    try:
        hits = await client.search(COLLECTION, query_vector=vector, query_filter=Filter(must=must) if must else None, limit=limit)
    except (ApiException, httpx.HTTPError, OSError, TimeoutError):  # collection missing / qdrant down -> ungrounded
        return []
    finally:
        await client.close()
    return [
        Source(content_id=str(h.payload.get("contentId", h.id)), title=str(h.payload.get("title", "")), score=h.score)
        for h in hits
        if h.payload
    ]
