#!/bin/sh
# Puts both databases back to one backup (ADR-0165). It replaces everything saved since then.
# It also starts a new restore epoch, so a page that still holds the old board reloads (ADR-0214).
#   deploy/server/restore.sh <backup name, such as 20261220T030000Z>
set -eu
if [ $# -ne 1 ] || ! printf '%s' "$1" | grep -Eqx '[0-9]{8}T[0-9]{6}Z'; then
  echo "Usage: deploy/server/restore.sh <backup name, such as 20261220T030000Z>" >&2
  exit 2
fi
compose="$(dirname "$0")/compose.sh"
"$compose" run --rm --no-deps -T --entrypoint sh backup -c '
  pg_restore --list "/backups/$1-canvas.dump" >/dev/null && pg_restore --list "/backups/$1-identity.dump" >/dev/null || exit 1
  grep -qx result=passed "/backups/$1-drill.txt" 2>/dev/null || echo "Warning: the restore drill of $1 did not pass, or never ran. See /backups/$1-drill.txt." >&2
' restore "$1"
"$compose" stop sync-server identity
# One transaction for each database, so a fault leaves the old data in place.
"$compose" run --rm --no-deps -T --entrypoint sh backup -c '
  set -eu
  PGPASSWORD=$CANVAS_DB_PASSWORD pg_restore -h postgres -U eventstorming -d eventstorming --clean --if-exists --single-transaction "/backups/$1-canvas.dump"
  PGPASSWORD=$IDENTITY_DB_PASSWORD pg_restore -h identity-db -U keycloak -d keycloak --clean --if-exists --single-transaction "/backups/$1-identity.dump"
  # The sync server reads the epoch when it starts. A page that brings an older one reloads instead of merging.
  epoch="$(date -u +%Y%m%dT%H%M%SZ)-from-$1"
  PGOPTIONS="-c client_min_messages=warning" PGPASSWORD=$CANVAS_DB_PASSWORD psql -h postgres -U eventstorming -d eventstorming -X -q -v ON_ERROR_STOP=1 \
    -c "create table if not exists restore_epoch (only_row boolean primary key default true check (only_row), epoch text not null)" \
    -c "insert into restore_epoch (only_row, epoch) values (true, '\''$epoch'\'') on conflict (only_row) do update set epoch = excluded.epoch"
' restore "$1"
"$compose" up -d --wait sync-server identity
echo "Restored $1"
