# Sibiri EngiMeet — Phase 1 Production Deployment Audit

> Audited against the live workspace (`d:\sibiri_us\Sibiri_Engimate`) prior to applying CI/CD and production infrastructure changes.

## 1. Repository & Project Structure

- **Independent sub-projects** (per `package.json` and `docs/adr/0001-monorepo-and-stack.md`):
  - `frontend/`: React 19 + TypeScript + Vite 8 + Tailwind CSS 4 (`pnpm@10.34.9`, Node `>=22`).
  - `backend/`: Express 5 API + BullMQ worker (`pnpm@10.34.9`, Node `>=22`, `tsup` -> `dist/server.js`, `dist/worker.js`).
  - `backend/ai-service/`: Python 3.12 FastAPI service + Qdrant RAG + Ollama/cloud LLM router (`pyproject.toml`). Note: located at `backend/ai-service/`, not top-level `ai-service/`.
  - `infra/compose/local.yml`: Local development backing services only (`mongo:7`, `redis:7`, `minio`, `meilisearch:v1.10`, `qdrant`, `mailpit`, profiled `ollama` & `clamav`).
  - `content/README.md`, `docs/`: Reference documentation and academic content seed packs (`backend/scripts/first-year-content.json`).
  - Root `EngiMate3.0.zip` (~3.5 MB binary archive) is currently tracked in git at the repository root.

## 2. Baseline Verification Results (Pre-Fix)

| Component | Check | Result | Notes |
| --- | --- | --- | --- |
| `backend` | `eslint .` | Pass | 0 errors |
| `backend` | `tsc --noEmit` | Pass | 0 errors |
| `backend` | `vitest run` | Pass | 29 test files, 133 tests passed |
| `backend` | `tsup` build | Mixed | `tsup --no-clean` succeeded (`dist/server.js`, `dist/worker.js`); `tsup` with `clean: true` hit Windows `EBUSY` unlinking a running local worker log in `dist/` (not a CI issue) |
| `backend` | `prettier --check .` | **Fail** | **7 files unformatted** |
| `backend` | Lockfile sync | Pass | All `package.json` deps present in `pnpm-lock.yaml` |
| `frontend` | `eslint .` | Pass | 0 errors |
| `frontend` | `tsc --noEmit && vite build` | Pass | Built `dist/` cleanly |
| `frontend` | `vitest run` | Pass | 33 test files, 138 tests passed |
| `frontend` | `prettier --check .` | **Fail** | **11 files unformatted** |
| `frontend` | Lockfile sync | Pass | All `package.json` deps present in `pnpm-lock.yaml` |
| `backend/ai-service` | `python -m pytest` (in dir) | Pass | 24 tests passed |
| `backend/ai-service` | `py_compile` | Pass | All `.py` files under `app/` and `tests/` compiled cleanly |
| `backend/ai-service` | Package metadata | **Missing** | `engimeet-ai-service` not installed editable; `ruff` not installed in local `.venv` |

## 3. Root Causes of Failing GitHub CI Jobs (`.github/workflows/ci.yml`)

1. **`backend` job**:
   - Fails on `pnpm format:check` due to 7 unformatted files (`src/modules/admin-users/admin-users.routes.ts`, `src/modules/auth/envAdmin.ts`, `src/modules/reference/reference.json`, `src/modules/site/site.routes.ts`, `src/shared/constants/queues.ts`, `test/admin-users.test.ts`, `test/env-admin.test.ts`).
2. **`frontend` job**:
   - Fails on `pnpm format:check` due to 11 unformatted files (`InteractiveDemo.tsx`, `sections.tsx`, `ShowcaseMedia.tsx`, `SiteAdminPage.tsx`, `UserRow.tsx`, `UsersAdminPage.tsx`, `StudentAuthLayout.tsx`, `AccountForm.tsx`, `Landing.test.tsx`, `Landing.tsx`, `AdminLayout.tsx`).
3. **`ai-service` job**:
   - `actions/setup-python@v5` enables `cache: pip` without `cache-dependency-path: backend/ai-service/pyproject.toml`, causing dependency file matching in the subdirectory to fail/miss.
   - `pip install -e ".[dev]" pip-audit` runs in `backend/ai-service/`, which uses a flat directory layout containing both `app/` and `tests/` without `[build-system]` or `[tool.setuptools.packages.find]` (`include = ["app*"]`) in `pyproject.toml` — triggering setuptools' `Multiple top-level packages discovered in a flat-layout: ['app', 'tests']` error.
   - `[tool.pytest.ini_options]` lacks `pythonpath = ["."]` as defense-in-depth for `pytest` script invocation.
   - `ruff` line length: `pyproject.toml` configures `line-length = 110`; 13 lines across 7 files currently exceed 110 chars (does not fail default `E4,E7,E9,F`, but violates configured formatting width).

## 4. Production Readiness & Infrastructure Findings

1. **Missing production orchestration & reverse proxy**:
   - No `docker-compose.production.yml`, no host Nginx TLS reverse proxy config for `engimate.sibiri.com`, `api.engimate.sibiri.com`, and `ai.engimate.sibiri.com`, no Let's Encrypt setup, and no `.github/workflows/deploy-production.yml` CD pipeline.
2. **Missing production environment templates**:
   - Only dev `.env.example` files exist with local credentials (`minioadmin`, `devredispass`, `http://localhost:*`). Production templates (`.env.production.example` etc.) are absent.
3. **Frontend Dockerfile (`frontend/Dockerfile`) & `frontend/nginx.conf`**:
   - `frontend/Dockerfile` builds `vite build` without declaring `ARG`/`ENV` for `VITE_API_URL`, `VITE_SITE_URL`, and `VITE_RECAPTCHA_SITE_KEY`, preventing production values (like `sitemap.xml` domain and production reCAPTCHA site key) from being baked in during container builds. It also lacks a container `HEALTHCHECK`.
   - `frontend/nginx.conf` lacks `proxy_buffering off` and `proxy_read_timeout 360s` (> `MODEL_TIMEOUT_MS = 330_000` in `backend/src/lib/aiClient.ts`) for NDJSON AI streaming (`/api/v1/ai/chat/stream`), lacks gzip compression, security headers, and `client_max_body_size`.
4. **Backend production startup & worker gates**:
   - `backend/src/config/env.ts` intentionally exits with status `1` in `NODE_ENV=production` if `RECAPTCHA_SECRET_KEY` is missing or still uses Google's test secret.
   - `backend/src/worker/processors/files.ts` intentionally throws in `NODE_ENV=production` if `CLAMAV_HOST` is empty, refusing to mark uploaded files clean without malware scanning. Production Compose must either include `clamav` on the private network or point `CLAMAV_HOST` to an active `clamd` instance.
   - `backend/Dockerfile` defines `api` (`HEALTHCHECK` on `:5000/health`) and `worker` (`node dist/worker.js`) targets using non-root user `app`. The `worker` target needs a process/health check defined in Compose.
5. **Presigned S3/MinIO URL reachability (`backend/src/lib/storage.ts`)**:
   - A single `S3_ENDPOINT` is used both internally by the API/worker SDKs and to sign browser presigned `PUT`/`GET` URLs. In production, `S3_ENDPOINT` must be reachable over HTTPS by user browsers as well as backend containers (e.g., `https://s3.engimate.sibiri.com` via Nginx TLS proxy or external S3/Cloudflare R2).
6. **MongoDB Replica Set & Public Surface Protection**:
   - Mongoose expects a replica set (`?replicaSet=rs0` in dev or MongoDB Atlas `mongodb+srv://`). Self-hosted production MongoDB must run with authentication, `--keyFile`, `--replSet rs0`, and persistent volumes.
   - Express exposes `/metrics` (`ENABLE_METRICS=true`) without authentication; Nginx must restrict `/metrics` from public internet access.
   - FastAPI (`backend/ai-service/app/main.py`) disables Swagger (`docs_url=None`, `redoc_url=None`) and enforces bearer `SERVICE_TOKEN`; keep it private on the internal Docker network (or restrict `ai.engimate.sibiri.com` if exposed).
   - Ollama (`qwen2.5:7b`, `qwen2.5:1.5b`, `nomic-embed-text`, `moondream`) requires substantial RAM/CPU/GPU; on standard VPS specs without GPU, Ollama should be optional/profiled and `CLOUD_ENABLED=true` fallback configured.
