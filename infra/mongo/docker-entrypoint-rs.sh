#!/usr/bin/env bash
set -euo pipefail

KEY_FILE="/data/configdb/rs.key"

if [ ! -f "$KEY_FILE" ]; then
  openssl rand -base64 756 > "$KEY_FILE"
fi

chown mongodb:mongodb "$KEY_FILE"
chmod 400 "$KEY_FILE"

exec docker-entrypoint.sh mongod --replSet rs0 --keyFile "$KEY_FILE" --bind_ip_all
