# EngiMeet

One platform for the full B.Tech journey - every branch, from Day 1 to placement.
SIBIRI Innovation (OPC) Pvt Ltd, Kolkata. Specs: [`docs/EngiMeet_SRS.pdf`](docs/EngiMeet_SRS.pdf), [`docs/EngiMeet_Technical_Design_Document.pdf`](docs/EngiMeet_Technical_Design_Document.pdf).

**Two independent projects** - each has its own dependencies, lockfile, lint/test tooling and Dockerfile:

```
frontend/           React 19 + TypeScript + Vite + Tailwind 4   (student / college-admin / platform-admin portals, i18n en/bn/hi)
  src/app           router, providers, route guards
  src/portals       one folder per role portal
  src/features      one folder per SRS feature module (auth done; others placeholders)
  src/components/ui design-system components      src/lib/api-client typed API client      src/shared API contract copy

backend/            Node 22 + Express 5 + TypeScript + Mongoose
  src/server.ts     REST API  (/api/v1)           src/worker/   BullMQ processors (email, file scan, cron)
  src/modules       one folder per domain (auth, users, academics, files, contact done; others 501 stubs)
  src/db            Mongoose models + tenant/soft-delete plugins      src/shared  Zod schemas, roles, constants
  src/middleware    auth, roles, tenant, rate-limit, validation, errors, metrics
  ai-service/       Python FastAPI: local Ollama first, cloud fallback, RAG (Qdrant), voice, OCR

infra/              Docker Compose for local dev (MongoDB, Redis, MinIO)
content/            Versioned content packs (MAKAUT + branches)
docs/               SRS, TDD, ADRs
.github/workflows   CI (backend / frontend / ai-service)
```

## Quick start

Needs Node >= 22, pnpm >= 10 (`corepack enable`), Docker (local services), Python 3.11+ (AI service).

```bash
pnpm infra:local                       # Mongo (replica set), Redis, MinIO, Meilisearch, Qdrant, Mailpit

cd backend
cp .env.example .env                   # set secrets; never commit .env
pnpm install && pnpm seed              # branches + MAKAUT
pnpm dev                               # API on :5000     (separate terminal: pnpm dev:worker)

cd ../frontend
pnpm install && pnpm dev               # web on :5173, proxies /api to :5000
```

OTP emails show in Mailpit (http://localhost:8025). API docs: `ENABLE_SWAGGER=true` -> `/api/docs`.
The backend's `pnpm dev` command uses Nodemon and logs `MongoDB connected successfully` after a database ping. Once the API is listening, `GET /ready` reports the MongoDB and Redis status.
Optional `backend/.env.local` values override `backend/.env` for the development API, worker, and seed commands.
For legacy teacher accounts, after confirming affiliation and email verification, an authorized operator can run
`pnpm approve-teacher teacher@college.edu` from `backend/`. The command loads the same environment
files as the development API. Pass `--remote` after the email when using a remote database.
AI service: `cd backend/ai-service && pip install -e ".[dev]" && uvicorn app.main:app --reload`.

The optional frontend Docker image proxies `/api/` to `http://backend:5000`. Run it on a user-defined Docker network with the API container under the `backend` name, or set `API_UPSTREAM` to the API origin without a trailing slash or path.

### Password reset and Google sign-in

Students and other users can recover their accounts at `/forgot-password`. The admin login page links to `/admin/forgot-password`. The email worker sends a one-time code and a link to the code entry page at the registered address, then sends a confirmation after the password changes. The link uses the worker’s `PUBLIC_WEB_URL`. Use the local Mailpit service with `SMTP_HOST=localhost` and `SMTP_PORT=1025` from a worker running on the host. For real delivery, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `MAIL_FROM` in the worker environment and use a deliverable address for the admin account. Port 465 uses implicit TLS. A password reset prevents older sessions from refreshing. Access tokens already issued expire according to their original lifetime.

The worker also accepts the legacy `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_ENCRYPTION`, `MAIL_FROM_ADDRESS` and `MAIL_FROM_NAME` settings. Use one set of transport variables. Explicit `SMTP_*` transport settings take precedence, and `MAIL_FROM` overrides the legacy sender address and name. The worker checks the SMTP connection and logs the result at startup. [Nodemailer SMTP settings](https://nodemailer.com/smtp)

`ADMIN_EMAIL` and `ADMIN_PASSWORD` provision the initial platform admin. Later sign-ins use the password stored for that account. The admin can reset it by email, and operators can rotate it explicitly with the `create-admin` script.

Create a **Web application** OAuth client in Google Cloud and add `http://localhost:5173/api/v1/auth/google/callback` as an authorized redirect URI for local development. For deployment, add `/api/v1/auth/google/callback` on the HTTPS host that serves the browser-facing API. This URL defaults to `PUBLIC_WEB_URL` plus the callback path. Set `GOOGLE_REDIRECT_URI` if the API is served separately on the same site, and use that API host in `VITE_API_URL`. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the backend environment, then restart the API to enable the Google button. Keep the client secret in the backend. Add test users in Google Cloud while the consent screen is in Testing mode. [Google OpenID Connect setup](https://developers.google.com/identity/openid-connect/openid-connect)

Google sign-in is available for students. A verified Gmail or Google Workspace address can connect to an existing verified student account with the same email. The Continue with Google button presents the privacy policy before an account is created. First-time students go straight to the dashboard and can add their academic details later in Settings. [Google email verification guidance](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)

Per project: `pnpm build | typecheck | lint | test | format`. From the repo root, `pnpm build` / `pnpm test` run both.

## Status

Phase 0 foundation. Implemented: auth (register/verify/login/refresh/logout/forgot/reset), `/me` + onboarding, academics lookups,
presigned file uploads, contact form, health/ready/metrics, worker queues, AI router. Other SRS feature modules are not built yet (unknown routes return 404) -
build them phase by phase per SRS 7.3.
