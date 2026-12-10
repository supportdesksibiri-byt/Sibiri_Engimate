# ADR 0001 - Separate frontend and backend projects, stack choices

Status: accepted (2026-12). Source: TDD sections 1-3, 6.

- **Two independent projects in one repo:** `frontend/` (React web app) and `backend/` (API + worker + AI service). Each has its own `package.json`, lockfile, lint/format/test tooling and Dockerfile; either can be built, deployed or moved to its own repo without the other. Infra, docs and content live at the repo root.
- **Contract duplication (deliberate):** `backend/src/shared` is the source of truth for roles, Zod schemas and constants; `frontend/src/shared` is a copy of the parts the browser needs. Keep them in sync when the API contract changes (later: generate the frontend types from the backend OpenAPI document at `/api/docs.json`).
- **One backend codebase, two processes:** the API (`dist/server.js`) and the BullMQ worker (`dist/worker.js`) share `src/db` and `src/shared`; one Docker build produces both images (`--target api|worker`). Internal imports use package subpaths `#shared` and `#db`.
- **bcrypt (native)** instead of bcryptjs: pure-JS hashing blocks the event loop under login spikes.
- **No `express-mongo-sanitize`:** incompatible with Express 5's read-only `req.query`; replaced by `middleware/sanitize.ts` + Zod validation on every route.
- **Local AI first** (Ollama) with cloud fallback only on failure/timeout; voice audio never leaves our infrastructure.
