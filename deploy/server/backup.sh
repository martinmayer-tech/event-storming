#!/bin/sh
# Saves both databases to /backups each day and removes old files (ADR-0165).
# A restore drill proves each backup before it gets its name (ADR-0214).
#   backup.sh        runs for ever, once a day
#   backup.sh now    saves once and prints the name of the backup
# `now` ends with 3 when the backup is saved but its drill failed.
set -eu
umask 077
backups=${BACKUPS:-/backups}
drill=${DRILL:-/drill.sh}

save() {
  stamp=$(date -u +%Y%m%dT%H%M%SZ)
  PGPASSWORD=$CANVAS_DB_PASSWORD pg_dump -h postgres -U eventstorming -d eventstorming -Fc -f "$backups/.$stamp-canvas.part"
  PGPASSWORD=$IDENTITY_DB_PASSWORD pg_dump -h identity-db -U keycloak -d keycloak -Fc -f "$backups/.$stamp-identity.part"
  # The record of the drill comes first, so every complete backup has one.
  drilled=0
  timeout 3600 sh "$drill" "$backups/.$stamp-canvas.part" "$backups/.$stamp-identity.part" "$backups/$stamp-drill.txt" >&2 || drilled=3
  # A file gets its final name only when both dumps are complete.
  mv "$backups/.$stamp-canvas.part" "$backups/$stamp-canvas.dump"
  mv "$backups/.$stamp-identity.part" "$backups/$stamp-identity.dump"
  find "$backups" \( -name '*.dump' -o -name '*-drill.txt' \) -mtime "+$KEEP_DAYS" -delete
  find "$backups" -name '.*.part' -mmin +60 -delete
  echo "$stamp"
  return "$drilled"
}

if [ "${1:-}" = now ]; then
  save
  exit
fi
# On a new server the sync server creates its tables after this container starts. The drill fails on a database without them.
waited=0
until PGPASSWORD=$CANVAS_DB_PASSWORD psql -h postgres -U eventstorming -d eventstorming -Atqc 'select 1 from schema_migrations limit 1' >/dev/null 2>&1 || [ "$waited" -ge 600 ]; do
  sleep 10
  waited=$((waited + 10))
done
while :; do
  status=0
  sh "$0" now || status=$?
  case $status in
    0) sleep 86400 ;;
    # Another backup would not fix the drill, and the limit is one backup a day. The monitor alerts instead.
    3) echo "the restore drill failed, so the heartbeat stops until a backup passes" >&2; sleep 86400 ;;
    # A failed save must not end the loop, so the next attempt comes an hour later.
    *) echo "backup failed, next attempt in an hour" >&2; sleep 3600 ;;
  esac
done
