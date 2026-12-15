# Sibiri EngiMeet — Production Architecture

## 1. Topology & Network Boundaries

All public traffic terminates TLS at host Nginx (Ubuntu LTS VPS + Let's Encrypt) and forwards over `127.0.0.1` loopback bindings into the Docker `app_bridge` network. State stores (`mongo`, `redis`, `qdrant`, `meilisearch`) reside solely on the `data_internal` (`internal: true`) Docker network with zero host port bindings and no outbound internet access.

```mermaid
flowchart LR
  User["Browser / Student / Admin"] -->|HTTPS 443| Nginx["Host Nginx + Let's Encrypt TLS"]

  subgraph VPS["Ubuntu LTS VPS (127.0.0.1 Loopback Bindings)"]
    Nginx -->|"engimate.sibiri.com (127.0.0.1:8080)"| FE["frontend (Nginx SPA)"]
    Nginx -->|"api.engimate.sibiri.com (127.0.0.1:5000)"| API["api (Node.js 22 / Express 5)"]
    Nginx -->|"ai.engimate.sibiri.com (127.0.0.1:8000, restricted)"| AI["ai-service (Python 3.12 / FastAPI)"]
    Nginx -->|"s3.engimate.sibiri.com (127.0.0.1:9000, presigned S3)"| MinIO["minio (Object Storage)"]
  end

  subgraph Bridge["Docker Network: app_bridge (egress allowed)"]
    FE -->|/api/| API
    API -->|HTTPS OAuth / reCAPTCHA| ExtAuth["Google OAuth & reCAPTCHA"]
    Worker["worker (BullMQ)"] -->|SMTP 587/465| SMTP["SMTP Relay"]
    Clam["clamav (freshclam)"] -->|Virus DB updates| ClamMirrors["ClamAV Mirrors"]
    AI -->|Optional cloud fallback| CloudLLM["Cloud LLM API"]
  end

  subgraph Internal["Docker Network: data_internal (internal: true, no external access)"]
    API --> Mongo[("mongo (rs0 + keyFile + auth)")]
    API --> Redis[("redis (AOF + requirepass)")]
    API --> Meili[("meilisearch")]
    API -->|"HTTP :8000 + SERVICE_TOKEN"| AI
    Worker --> Mongo
    Worker --> Redis
    Worker -->|INSTREAM :3310| Clam
    Worker -->|S3 API| MinIO
    AI --> Qdrant[("qdrant (Vector DB)")]
    AI -.->|"profile: local-ai"| Ollama["ollama (Local LLM)"]
  end
```

## 2. Service-to-Service Communication Matrix

| Caller | Target | Protocol / Port | Auth / Protection | Network |
| --- | --- | --- | --- | --- |
| Browser | `engimate.sibiri.com` | HTTPS `:443` -> `:8080` | TLS 1.2/1.3, HSTS, security headers | Host Nginx -> `app_bridge` |
| Browser | `api.engimate.sibiri.com` | HTTPS `:443` -> `:5000` | JWT + `HttpOnly` refresh cookie (`em_rt`), reCAPTCHA, rate limits | Host Nginx -> `app_bridge` |
| Browser | `s3.engimate.sibiri.com` | HTTPS `:443` -> `:9000` | Presigned S3 URLs (`PUT` 300s / `GET` 600s) | Host Nginx -> `app_bridge` |
| `api` | `mongo` | TCP `:27017` (`rs0`) | SCRAM-SHA-256 credentials + replica-set `keyFile` | `data_internal` |
| `api` / `worker` | `redis` | TCP `:6379` | `--requirepass` (`REDIS_URL`) | `data_internal` |
| `api` | `ai-service` | HTTP `:8000` (`AI_SERVICE_URL`) | Constant-time Bearer `AI_SERVICE_TOKEN` | `data_internal` |
| `api` / `worker` | `minio` | HTTP/S `:9000` | `S3_ACCESS_KEY` / `S3_SECRET_KEY` | `data_internal` / `app_bridge` |
| `worker` | `clamav` | TCP `:3310` (`zINSTREAM`) | Private network only | `data_internal` |
| `ai-service` | `qdrant` | HTTP `:6333` | Private network only | `data_internal` |
| `ai-service` | `ollama` (optional) | HTTP `:11434` | Private network only (`local-ai` profile) | `data_internal` |
| Host / Prometheus | `api /metrics` | HTTP `127.0.0.1:5000/metrics` | Blocked on public Nginx server blocks (`deny all`) | Loopback only |

## 3. Domain & API Mode Options

1. **Dedicated Subdomains (Recommended for the 3-domain layout)**:
   - `engimate.sibiri.com` -> Frontend SPA (`VITE_API_URL=https://api.engimate.sibiri.com/api/v1`)
   - `api.engimate.sibiri.com` -> Backend Express API (`CORS_ORIGINS=https://engimate.sibiri.com`)
   - `ai.engimate.sibiri.com` -> FastAPI AI service (public Swagger disabled; `/v1/*` enforces `SERVICE_TOKEN`)
   - `s3.engimate.sibiri.com` -> MinIO S3 endpoint for browser presigned upload/download (`S3_ENDPOINT=https://s3.engimate.sibiri.com`)
2. **Same-Origin Web + API**:
   - Leave `VITE_API_URL` empty and route `/api/` on `engimate.sibiri.com` directly to `127.0.0.1:5000` (eliminates preflight CORS overhead and third-party cookie restrictions).
