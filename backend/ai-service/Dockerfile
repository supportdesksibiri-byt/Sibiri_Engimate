FROM python:3.12-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
WORKDIR /srv
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr ffmpeg curl \
    && rm -rf /var/lib/apt/lists/*
COPY pyproject.toml ./
RUN mkdir app && touch app/__init__.py && pip install ".[voice,ocr]" && rm -rf app
COPY app ./app
RUN useradd -r -u 10001 ai && chown -R ai /srv
USER ai
EXPOSE 8000
HEALTHCHECK --interval=15s --timeout=3s --start-period=25s --retries=5 CMD curl -fs http://localhost:8000/health || exit 1
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]
