#!/bin/sh
# Runs Docker Compose with the files and the settings of the server (ADR-0165), such as:
#   deploy/server/compose.sh up -d --build --wait
#   deploy/server/compose.sh logs -f sync-server
set -eu
cd "$(dirname "$0")/../.."
settings=${SETTINGS_FILE:-deploy/server/.env}
if [ ! -f "$settings" ]; then
  echo "No settings found. Run deploy/server/setup.sh first." >&2
  exit 1
fi
exec docker compose -p "${PROJECT:-event-storming-server}" --env-file "$settings" \
  -f docker-compose.yml -f deploy/coturn/compose.production.yml -f deploy/server/compose.server.yml \
  ${EXTRA_FILE:+-f "$EXTRA_FILE"} "$@"
