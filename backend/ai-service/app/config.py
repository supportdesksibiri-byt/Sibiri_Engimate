from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Validated at start-up; the service refuses to boot if a required value is missing (TDD appendix)."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    service_token: str  # must match AI_SERVICE_TOKEN in the API
    ollama_url: str = "http://localhost:11434"
    qdrant_url: str = "http://localhost:6333"

    local_model_chat: str = "qwen2.5:7b"
    local_model_json: str = "qwen2.5:1.5b"
    local_model_embed: str = "nomic-embed-text"
    local_model_vision: str = "moondream"

    local_timeout_s: float = 8.0  # first-token budget before falling back to cloud
    max_local_queue: int = 20

    cloud_enabled: bool = False
    cloud_base_url: str = ""
    cloud_api_key: str = ""
    cloud_model: str = ""

    whisper_model: str = "base"
    vosk_model_path: str = "/models/vosk-en-in"
    piper_voice: str = "en_US-lessac-medium"

    @property
    def local_models(self) -> dict[str, str]:
        return {"chat": self.local_model_chat, "json": self.local_model_json, "embed": self.local_model_embed}


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
