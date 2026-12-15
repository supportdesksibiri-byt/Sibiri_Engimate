import logging

from fastapi import FastAPI

from app.routers import chat, english, health, mindmap, roadmap, viva, writing

logging.basicConfig(level=logging.INFO, format='{"level":"%(levelname)s","service":"ai","msg":"%(message)s"}')

app = FastAPI(title="EngiMeet AI service", version="0.1.0", docs_url=None, redoc_url=None)  # internal only

for r in (health, chat, mindmap, english, writing, viva, roadmap):
    app.include_router(r.router)
