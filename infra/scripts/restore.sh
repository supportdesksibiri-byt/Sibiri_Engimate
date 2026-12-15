#!/usr/bin/env bash
set -euo pipefail

# Restore MongoDB from a backup directory created by infra/scripts/backup.sh.
# Usage: ./infra/scripts/restore.sh /var/backups/engimate/<timestamp> --confirm

BACKUP_DIR="${1:?Usage: restore.sh <backup-dir> --confirm}"
CONFIRM="${2:-}"

if [ "$CONFIRM" != "--confirm" ]; then
  echo "Refusing destructive restore without --confirm flag." >&2
  exit 1
fi

if [ ! -f "${BACKUP_DIR}/mongo.archive.gz" ]; then
  echo "Missing ${BACKUP_DIR}/mongo.archive.gz" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
. ./.env.production
set +a

COMPOSE=(docker compose --env-file .env.production -f docker-compose.production.yml)

echo "Restoring MongoDB from ${BACKUP_DIR}/mongo.archive.gz..."
"${COMPOSE[@]}" exec -T mongo mongorestore \
  --username "$MONGO_ROOT_USER" \
  --password "$MONGO_ROOT_PASSWORD" \
  --authenticationDatabase admin \
  --drop --archive --gzip < "${BACKUP_DIR}/mongo.archive.gz"

echo "MongoDB restore completed."
