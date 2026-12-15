#!/usr/bin/env bash
set -euo pipefail

# Deploy a specific IMAGE_TAG to the production VPS with automated verification and rollback.
# Usage: ./infra/scripts/deploy-vps.sh <image-tag> [compose-override-file]

NEW_TAG="${1:?Usage: deploy-vps.sh <image-tag>}"
OVERRIDE_ARG=()
if [ -n "${2:-}" ]; then
  OVERRIDE_ARG=(-f "$2")
fi

COMPOSE=(docker compose --env-file .env.production -f docker-compose.production.yml "${OVERRIDE_ARG[@]}")
TAG_STATE_FILE=".deploy-last-good-tag"
PREVIOUS_TAG=""
if [ -f "$TAG_STATE_FILE" ]; then
  PREVIOUS_TAG="$(cat "$TAG_STATE_FILE")"
fi

verify_stack() {
  local attempts=24
  for i in $(seq 1 "$attempts"); do
    if curl -fsS http://127.0.0.1:5000/ready >/dev/null \
      && curl -fsS http://127.0.0.1:8000/health >/dev/null \
      && curl -fsS http://127.0.0.1:8080/healthz >/dev/null \
      && [ "$("${COMPOSE[@]}" ps --status running --services | grep -c '^worker$')" -ge 1 ]; then
      echo "All production endpoints verified (attempt $i/$attempts)."
      return 0
    fi
    sleep 5
  done
  return 1
}

rollback() {
  if [ -n "$PREVIOUS_TAG" ] && [ "$PREVIOUS_TAG" != "$NEW_TAG" ]; then
    echo "Health check failed for $NEW_TAG; rolling back to $PREVIOUS_TAG..." >&2
    IMAGE_TAG="$PREVIOUS_TAG" "${COMPOSE[@]}" pull api worker ai-service frontend || true
    IMAGE_TAG="$PREVIOUS_TAG" "${COMPOSE[@]}" up -d --remove-orphans
    verify_stack || echo "CRITICAL: Rollback verification also failed; inspect container logs." >&2
  else
    echo "No previous known-good tag available for automatic rollback." >&2
  fi
}

echo "Deploying IMAGE_TAG=$NEW_TAG..."
IMAGE_TAG="$NEW_TAG" "${COMPOSE[@]}" pull api worker ai-service frontend
IMAGE_TAG="$NEW_TAG" "${COMPOSE[@]}" up -d --remove-orphans

if ! verify_stack; then
  "${COMPOSE[@]}" ps
  "${COMPOSE[@]}" logs --tail 60 api worker ai-service frontend || true
  rollback
  exit 1
fi

echo "$NEW_TAG" > "$TAG_STATE_FILE"
docker image prune -f --filter "until=168h" >/dev/null || true
echo "Deployment succeeded for IMAGE_TAG=$NEW_TAG."
