# Sibiri EngiMeet — Production Deployment Guide (Ubuntu LTS VPS)

This runbook documents the end-to-end production deployment of **Sibiri EngiMeet** across:

- `https://engimate.sibiri.com` — React 19 + Vite SPA (Nginx container + Host Nginx TLS)
- `https://api.engimate.sibiri.com` — Node.js 22 + Express 5 REST API (plus BullMQ background worker)
- `https://ai.engimate.sibiri.com` — Python 3.12 FastAPI AI service (Qdrant RAG + Ollama / cloud LLM fallback)
- `https://s3.engimate.sibiri.com` — MinIO S3-compatible object storage endpoint for browser presigned uploads/downloads (or swap `S3_ENDPOINT` for AWS S3 / Cloudflare R2)

See [ARCHITECTURE.md](../infra/ARCHITECTURE.md) for the network topology and [DEPLOYMENT_AUDIT.md](./DEPLOYMENT_AUDIT.md) for the pre-deployment audit findings.

---

## 1. VPS Preparation (Ubuntu 24.04 / 22.04 LTS)

### Recommended Hardware Sizing

- **Cloud AI fallback mode (default)**: 4 vCPU, 8 GB RAM, 60 GB NVMe SSD (covers API, Worker, Frontend, FastAPI + Whisper/OCR, MongoDB, Redis, MinIO, Qdrant, Meilisearch, and ClamAV).
- **Local Ollama mode (`--profile local-ai`)**: 8+ vCPU, 16–32 GB RAM (or NVIDIA GPU with 8+ GB VRAM), 100+ GB SSD so `qwen2.5:7b`, `qwen2.5:1.5b`, `nomic-embed-text`, and `moondream` run within `LOCAL_TIMEOUT_S=8`.

### Server Hardening & Base Packages

Run on the VPS as `root` initially:

```bash
apt-get update && apt-get upgrade -y
apt-get install -y ca-certificates curl gnupg git ufw fail2ban nginx certbot python3-certbot-nginx logrotate openssl

# Create non-root deploy user
adduser --disabled-password --gecos "" deploy
usermod -aG sudo deploy

# Configure UFW firewall (only SSH, HTTP, HTTPS are public)
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
ufw status verbose
```

---

## 2. Domain DNS Configuration

Add `A` (and optional `AAAA`) records pointing to your VPS public IP in your DNS provider without modifying unrelated email (`MX`, `TXT`, `SPF`, `DKIM`, `DMARC`) or existing records:

| Type | Host / Name | Target | Notes |
| --- | --- | --- | --- |
| `A` | `engimate` | `<VPS_PUBLIC_IP>` | Frontend SPA (`engimate.sibiri.com`) |
| `A` | `api.engimate` | `<VPS_PUBLIC_IP>` | Express API (`api.engimate.sibiri.com`) |
| `A` | `ai.engimate` | `<VPS_PUBLIC_IP>` | FastAPI AI service (`ai.engimate.sibiri.com`) |
| `A` | `s3.engimate` | `<VPS_PUBLIC_IP>` | Required if self-hosting MinIO (`s3.engimate.sibiri.com`) |

Verify DNS propagation from your workstation or VPS before requesting SSL certificates:

```bash
dig +short engimate.sibiri.com A
dig +short api.engimate.sibiri.com A
dig +short ai.engimate.sibiri.com A
dig +short s3.engimate.sibiri.com A
```

---

## 3. SSH Setup

Copy your SSH public key to the `deploy` user and disable password authentication and root SSH login:

```bash
mkdir -p /home/deploy/.ssh
chmod 700 /home/deploy/.ssh
# Paste your local public key (~/.ssh/id_ed25519.pub) and CI deploy public key into authorized_keys:
nano /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys
chown -R deploy:deploy /home/deploy/.ssh
```

Harden `/etc/ssh/sshd_config`:

```bash
sudo tee /etc/ssh/sshd_config.d/99-hardening.conf >/dev/null <<'EOF'
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
KbdInteractiveAuthentication no
X11Forwarding no
EOF

sudo sshd -t && sudo systemctl reload ssh
```

Test SSH access as `deploy` in a **second terminal** before closing your root session.

---

## 4. Docker Installation

Install official Docker Engine, Buildx, and Compose v2 on Ubuntu as `deploy`:

```bash
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list >/dev/null

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker deploy
```

Re-login as `deploy` (or run `newgrp docker`) and verify:

```bash
docker --version
docker compose version
```

---

## 5. Environment Configuration

Clone the repository to `/opt/engimate` and copy the production templates:

```bash
sudo mkdir -p /opt/engimate
sudo chown deploy:deploy /opt/engimate
git clone https://github.com/supportdesksibiri-byt/Sibiri_Engimate.git /opt/engimate
cd /opt/engimate

cp .env.production.example .env.production
cp frontend/.env.production.example frontend/.env.production
cp backend/.env.production.example backend/.env.production
cp backend/ai-service/.env.production.example backend/ai-service/.env.production

chmod 600 .env.production frontend/.env.production backend/.env.production backend/ai-service/.env.production
chmod +x infra/scripts/*.sh infra/mongo/*.sh
```

Generate cryptographic secrets cleanly on the VPS:

```bash
openssl rand -hex 64   # JWT_ACCESS_SECRET
openssl rand -hex 64   # JWT_REFRESH_SECRET
openssl rand -hex 32   # AI_SERVICE_TOKEN & SERVICE_TOKEN (must match!)
openssl rand -hex 24   # MONGO_ROOT_PASSWORD, REDIS_PASSWORD, MINIO_ROOT_PASSWORD, MEILI_MASTER_KEY
```

Important production rules enforced by application code:

1. **Google reCAPTCHA v2 (`backend/.env.production` + `frontend/.env.production`)**: `backend/src/config/env.ts` rejects Google's test key in `NODE_ENV=production` and exits with code `1`. Set matching `RECAPTCHA_SECRET_KEY` and `VITE_RECAPTCHA_SITE_KEY` for `engimate.sibiri.com`.
2. **ClamAV (`CLAMAV_HOST=clamav`)**: `backend/src/worker/processors/files.ts` refuses to mark uploaded files clean in `NODE_ENV=production` if `CLAMAV_HOST` is empty. Keep `CLAMAV_HOST=clamav` and `CLAMAV_PORT=3310`.
3. **Presigned S3 URLs (`S3_ENDPOINT`)**: `backend/src/lib/storage.ts` uses `S3_ENDPOINT` for both server SDK calls and browser presigned upload/download links. Keep `S3_ENDPOINT=https://s3.engimate.sibiri.com` (proxied to MinIO) or use AWS S3 / Cloudflare R2.
4. **Google OAuth (optional)**: If enabling Google Sign-In, register `https://api.engimate.sibiri.com/api/v1/auth/google/callback` in Google Cloud Console and set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI`.
5. **Never commit `.env.production` files** — `.gitignore` ignores `.env` and `.env.*` while tracking only `*.example` templates.

---

## 6. Database Setup (MongoDB)

### Option A: Self-Hosted MongoDB Replica Set (Default)

`docker-compose.production.yml` runs `mongo:7` on the private `data_internal` network using `infra/mongo/docker-entrypoint-rs.sh` (auto-generates `/data/configdb/rs.key` with `chmod 400`, enables auth, and runs `--replSet rs0`). `mongo-init` initiates `rs0` automatically on first boot.

Match `MONGODB_URI` in `backend/.env.production` to `MONGO_ROOT_USER` / `MONGO_ROOT_PASSWORD` in `.env.production`:

```env
MONGODB_URI=mongodb://engimeet_admin:<MONGO_ROOT_PASSWORD>@mongo:27017/engimeet?authSource=admin&replicaSet=rs0
```

### Option B: MongoDB Atlas Alternative

If you prefer managed **MongoDB Atlas**:

1. Put your Atlas SRV string in `backend/.env.production`:
   ```env
   MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/engimeet?retryWrites=true&w=majority
   ```
2. Deploy using the Atlas override file so the bundled `mongo` and `mongo-init` containers are skipped:
   ```bash
   docker compose --env-file .env.production -f docker-compose.production.yml -f infra/compose/atlas.override.yml up -d
   ```

---

## 7. Redis Setup

`redis:7-alpine` runs on the private `data_internal` network with `--appendonly yes --appendfsync everysec --requirepass <REDIS_PASSWORD>` and persistent volume `redis_data`. Match `REDIS_URL` in `backend/.env.production`:

```env
REDIS_URL=redis://:<REDIS_PASSWORD>@redis:6379
```

Both `api` (rate limiting & health readiness) and `worker` (BullMQ queues: `email`, `notify`, `files`, `ai`, `export`, `import`, `scheduled`) connect to this single private Redis instance.

---

## 8. Docker Compose Configuration

Start the full production stack (using cloud AI fallback by default):

```bash
cd /opt/engimate
docker compose --env-file .env.production -f docker-compose.production.yml up -d --build
```

To also run local **Ollama** on a sufficiently sized host (`16+ GB RAM` / GPU):

```bash
docker compose --env-file .env.production -f docker-compose.production.yml --profile local-ai up -d
docker compose --env-file .env.production -f docker-compose.production.yml exec ollama ollama pull qwen2.5:7b
docker compose --env-file .env.production -f docker-compose.production.yml exec ollama ollama pull qwen2.5:1.5b
docker compose --env-file .env.production -f docker-compose.production.yml exec ollama ollama pull nomic-embed-text
```

Check container status (wait ~60–120s on very first boot for `clamav` virus signature download):

```bash
docker compose --env-file .env.production -f docker-compose.production.yml ps
```

---

## 9. Nginx Configuration & 10. SSL (Let's Encrypt)

First, enable the HTTP-only bootstrap config so Certbot can complete ACME challenges before certificates exist:

```bash
sudo mkdir -p /var/www/certbot
sudo cp /opt/engimate/infra/nginx/engimate.http-bootstrap.conf /etc/nginx/sites-available/engimate.conf
sudo rm -f /etc/nginx/sites-enabled/default
sudo ln -sf /etc/nginx/sites-available/engimate.conf /etc/nginx/sites-enabled/engimate.conf
sudo nginx -t && sudo systemctl reload nginx
```

Issue the SAN SSL certificate covering all production subdomains:

```bash
sudo certbot certonly --webroot -w /var/www/certbot \
  --agree-tos --no-eff-email -m admin@sibiri.com \
  -d engimate.sibiri.com \
  -d api.engimate.sibiri.com \
  -d ai.engimate.sibiri.com \
  -d s3.engimate.sibiri.com
```

Activate the full HTTPS Nginx config and reload:

```bash
sudo cp /opt/engimate/infra/nginx/engimate.sibiri.com.conf /etc/nginx/sites-available/engimate.conf
sudo nginx -t && sudo systemctl reload nginx

# Verify automatic renewal timer
sudo systemctl status certbot.timer
sudo certbot renew --dry-run
```

Install log rotation for Nginx access/error logs:

```bash
sudo cp /opt/engimate/infra/logrotate/engimate /etc/logrotate.d/engimate
sudo logrotate -d /etc/logrotate.d/engimate
```

---

## 11. GitHub Actions CI/CD Setup

In your GitHub repository (**Settings -> Environments -> `production`** and **Settings -> Secrets and variables -> Actions**), configure:

### Secrets
- `VPS_HOST`: VPS IP or hostname
- `VPS_USERNAME`: `deploy`
- `VPS_SSH_PRIVATE_KEY`: Private SSH key matching `/home/deploy/.ssh/authorized_keys`
- `VPS_PORT`: `22` (optional; defaults to `22`)
- `VPS_DEPLOY_DIR`: `/opt/engimate` (optional; defaults to `/opt/engimate`)
- `GHCR_TOKEN`: Optional Personal Access Token (`read:packages`, `write:packages`) if `GITHUB_TOKEN` is restricted; otherwise `.github/workflows/deploy-production.yml` automatically uses `github.token`
- `VITE_RECAPTCHA_SITE_KEY`: Production Google reCAPTCHA v2 public site key (baked into Vite frontend Docker image)

### Repository Variables (`vars`)
- `VITE_API_URL`: `https://api.engimate.sibiri.com/api/v1`
- `VITE_SITE_URL`: `https://engimate.sibiri.com`

---

## 12. First Deployment

Once containers are running and healthy on the VPS, seed reference data (branches, MAKAUT university stub, first-year pack) and verify the bootstrap platform admin:

```bash
cd /opt/engimate

# Seed branches + MAKAUT + first-year pack (idempotent)
docker compose --env-file .env.production -f docker-compose.production.yml exec -T \
  api npx tsx scripts/seed.ts || true
```

> Note: Because the production `api` container prunes `devDependencies` (`tsx`), run one-off TypeScript seed/admin scripts either from a temporary Node tools shell with `pnpm` on the build stage or via `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env.production` (which `syncEnvAdminOnStartup()` automatically provisions on API boot!).

To build/sync MongoDB indexes in production (since `connectDb()` disables `autoIndex` when `NODE_ENV=production`):

```bash
docker compose --env-file .env.production -f docker-compose.production.yml exec -T api node -e '
import("./dist/server.js").catch(() => {});
'
```
*(Or run `mongoose.syncIndexes()` via a dedicated release script after backing up MongoDB.)*

---

## 13. Subsequent Deployments

Pushing approved commits to `main` automatically executes `.github/workflows/deploy-production.yml`:

1. Runs reusable `.github/workflows/ci.yml` (`backend`, `frontend`, `ai-service`). Deployment aborts if any job fails.
2. Builds and pushes multi-stage Docker images (`api`, `worker`, `ai-service`, `frontend`) tagged with `${{ github.sha }}` and `:latest` to `ghcr.io`.
3. Connects to the VPS over SSH, pulls updated compose/scripts, runs `infra/scripts/deploy-vps.sh <sha>`, verifies `/ready`, `/health`, `/healthz`, and `worker`, and then checks public HTTPS endpoints.

---

## 14. Database Migrations

Never run destructive migrations blindly in CD. Follow this sequence:

1. Take a fresh backup first (`sudo /opt/engimate/infra/scripts/backup.sh`).
2. Ship backward-compatible additive schema changes first (`deploy` new code alongside old fields).
3. Run backfill / `syncIndexes()` manually in a controlled maintenance window.
4. Remove deprecated fields in a later release after confirming zero errors.

---

## 15. Backup and Restore

Run automated daily backups via cron (`0 2 * * *` as `root`):

```bash
sudo crontab -e
```

Add:

```cron
0 2 * * * cd /opt/engimate && /opt/engimate/infra/scripts/backup.sh >> /var/log/engimate-backup.log 2>&1
```

Backups are stored in `/var/backups/engimate/<timestamp>/` (`mongo.archive.gz`, `redis-dump.rdb`, `qdrant-storage.tar.gz`, `minio-data.tar.gz`) with 14-day retention.

To restore MongoDB from a backup:

```bash
cd /opt/engimate
sudo ./infra/scripts/restore.sh /var/backups/engimate/<timestamp> --confirm
```

---

## 16. Rollback

- **Automatic rollback**: `infra/scripts/deploy-vps.sh` saves the previous good `IMAGE_TAG` in `.deploy-last-good-tag` and automatically reverts to it if `/ready`, `/health`, `/healthz`, or `worker` fails verification.
- **Manual rollback**:

```bash
cd /opt/engimate
./infra/scripts/deploy-vps.sh <previous-git-sha>
```

---

## 17. Production Verification & Troubleshooting

Run these checks on the VPS (and externally for public URLs) after deployment:

```bash
# 1. Local container health
docker compose --env-file .env.production -f docker-compose.production.yml ps

# 2. Internal service probes
curl -fsS http://127.0.0.1:5000/health
curl -fsS http://127.0.0.1:5000/ready
curl -fsS http://127.0.0.1:8000/health
curl -fsS http://127.0.0.1:8080/healthz

# 3. Verify /metrics is blocked publicly and only reachable on loopback
curl -i http://127.0.0.1:5000/metrics | head -n 5
curl -i https://api.engimate.sibiri.com/metrics   # expect HTTP 403

# 4. External HTTPS checks
curl -fsS https://engimate.sibiri.com/ >/dev/null && echo "Frontend OK"
curl -fsS https://api.engimate.sibiri.com/ready
curl -fsS https://ai.engimate.sibiri.com/health

# 5. View logs
docker compose --env-file .env.production -f docker-compose.production.yml logs -f --tail=100 api worker ai-service
```

Common failure checks:
- **API exits immediately (`NODE_ENV=production`)**: Check `RECAPTCHA_SECRET_KEY` (must not be Google's test secret), `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` (>= 32 chars), and `AI_SERVICE_TOKEN` (>= 16 chars).
- **Uploaded files remain unscanned / blocked**: Inspect `clamav` container logs (`docker compose ... logs clamav`); `freshclam` may still be finishing initial virus database download.
- **Presigned file upload fails with CORS/TLS error in browser**: Ensure `S3_ENDPOINT=https://s3.engimate.sibiri.com` matches the HTTPS Nginx server block and MinIO's host header (`proxy_set_header Host $http_host`).
- **AI streaming stops mid-reply**: Ensure Nginx has `proxy_buffering off` and `proxy_read_timeout 360s` (`MODEL_TIMEOUT_MS` in Express is `330s`).
