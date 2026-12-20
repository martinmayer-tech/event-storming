#!/bin/sh
# Saves both databases to /backups each day and removes old files (ADR-0165).
#   backup.sh        runs for ever, once a day
#   backup.sh now    saves once and prints the name of the backup
set -eu
umask 077

save() {
  stamp=$(date -u +%Y%m%dT%H%M%SZ)
  PGPASSWORD=$CANVAS_DB_PASSWORD pg_dump -h postgres -U eventstorming -d eventstorming -Fc -f "/backups/.$stamp-canvas.part"
  PGPASSWORD=$IDENTITY_DB_PASSWORD pg_dump -h identity-db -U keycloak -d keycloak -Fc -f "/backups/.$stamp-identity.part"
  # A file gets its final name only when both dumps are complete.
  mv "/backups/.$stamp-canvas.part" "/backups/$stamp-canvas.dump"
  mv "/backups/.$stamp-identity.part" "/backups/$stamp-identity.dump"
  find /backups -name '*.dump' -mtime "+$KEEP_DAYS" -delete
  find /backups -name '.*.part' -mmin +60 -delete
  echo "$stamp"
}

if [ "${1:-}" = now ]; then
  save
  exit
fi
while :; do
  # A failed save must not end the loop, so the next attempt comes an hour later.
  if sh "$0" now; then sleep 86400; else echo "backup failed, next attempt in an hour" >&2; sleep 3600; fi
done
