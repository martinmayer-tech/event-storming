#!/bin/sh
# Puts both databases back to one backup (ADR-0165). It replaces everything saved since then.
#   deploy/server/restore.sh <backup name, such as 20261220T030000Z>
set -eu
if [ $# -ne 1 ] || ! printf '%s' "$1" | grep -Eqx '[0-9]{8}T[0-9]{6}Z'; then
  echo "Usage: deploy/server/restore.sh <backup name, such as 20261220T030000Z>" >&2
  exit 2
fi
compose="$(dirname "$0")/compose.sh"
"$compose" run --rm --no-deps -T --entrypoint sh backup -c \
  'pg_restore --list "/backups/$1-canvas.dump" >/dev/null && pg_restore --list "/backups/$1-identity.dump" >/dev/null' restore "$1"
"$compose" stop sync-server identity
# One transaction for each database, so a fault leaves the old data in place.
"$compose" run --rm --no-deps -T --entrypoint sh backup -c '
  set -eu
  PGPASSWORD=$CANVAS_DB_PASSWORD pg_restore -h postgres -U eventstorming -d eventstorming --clean --if-exists --single-transaction "/backups/$1-canvas.dump"
  PGPASSWORD=$IDENTITY_DB_PASSWORD pg_restore -h identity-db -U keycloak -d keycloak --clean --if-exists --single-transaction "/backups/$1-identity.dump"
' restore "$1"
"$compose" up -d --wait sync-server identity
echo "Restored $1"
