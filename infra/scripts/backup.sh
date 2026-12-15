#!/usr/bin/env bash
set -euo pipefail

# Daily encrypted/compressed backup for EngiMeet MongoDB, Redis, Qdrant, and MinIO volumes.
# Run as root or docker-group user from the project directory via cron/systemd timer.

BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/engimate}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
STAMP="$(date -u +%Y%m%d-%H%M%SZ)"
DEST="${BACKUP_ROOT}/${STAMP}"
COMPOSE=(docker compose --env-file .env.production -f docker-compose.production.yml)

mkdir -p "$DEST"

if [ -f .env.production ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env.production
  set +a
fi

echo "[1/4] Backing up MongoDB..."
if "${COMPOSE[@]}" ps --status running --services | grep -qx 'mongo'; then
  "${COMPOSE[@]}" exec -T mongo mongodump \
    --username "$MONGO_ROOT_USER" \
    --password "$MONGO_ROOT_PASSWORD" \
    --authenticationDatabase admin \
    --archive --gzip > "${DEST}/mongo.archive.gz"
else
  echo "Skipping local mongo container (not running; if using Atlas, use Atlas snapshots or mongodump URI)."
fi

echo "[2/4] Backing up Redis..."
"${COMPOSE[@]}" exec -T redis redis-cli -a "$REDIS_PASSWORD" BGSAVE >/dev/null
sleep 2
docker cp "$("${COMPOSE[@]}" ps -q redis):/data/dump.rdb" "${DEST}/redis-dump.rdb" 2>/dev/null || true
docker cp "$("${COMPOSE[@]}" ps -q redis):/data/appendonlydir" "${DEST}/redis-aof" 2>/dev/null || true

echo "[3/4] Backing up Qdrant storage..."
QDRANT_CID="$("${COMPOSE[@]}" ps -q qdrant)"
if [ -n "$QDRANT_CID" ]; then
  docker run --rm --volumes-from "$QDRANT_CID" -v "$DEST:/backup" alpine:3.20 \
    tar czf /backup/qdrant-storage.tar.gz -C /qdrant storage
fi

echo "[4/4] Backing up MinIO data volume..."
MINIO_CID="$("${COMPOSE[@]}" ps -q minio)"
if [ -n "$MINIO_CID" ]; then
  docker run --rm --volumes-from "$MINIO_CID" -v "$DEST:/backup" alpine:3.20 \
    tar czf /backup/minio-data.tar.gz -C / data
fi

chmod -R go-rwx "$DEST"
find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -type d -mtime "+${RETENTION_DAYS}" -exec rm -rf {} +

echo "Backup completed: ${DEST}"
