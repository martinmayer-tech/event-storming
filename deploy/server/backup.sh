#!/bin/sh
# Saves both databases to /backups every hour and removes old files (ADR-0165, ADR-0228).
# A restore drill proves each backup before it gets its name (ADR-0214).
#   backup.sh                          runs for ever, a backup each INTERVAL_MINUTES
#   backup.sh now                      saves once and prints the name of the backup
#   backup.sh next <status> <seconds>  prints the seconds to wait after a backup that ended so, and took so long
# `now` ends with 3 when the backup is saved but its drill failed.
# Every backup stays for KEEP_HOURS. Older ones keep the first backup of each UTC day, until KEEP_DAYS.
set -eu
umask 077
backups=${BACKUPS:-/backups}
drill=${DRILL:-/drill.sh}
INTERVAL_MINUTES=${INTERVAL_MINUTES-60}
KEEP_HOURS=${KEEP_HOURS-48}
KEEP_DAYS=${KEEP_DAYS-14}
for name in INTERVAL_MINUTES KEEP_HOURS KEEP_DAYS; do
  eval "value=\$$name"
  case $value in '' | *[!0-9]*) echo "$name must be a whole number, not '$value'" >&2; exit 2 ;; esac
done
interval=$((INTERVAL_MINUTES * 60))

# Removes what the retention no longer keeps. A backup goes with its three files.
prune() {
  find "$backups" \( -name '*.dump' -o -name '*-drill.txt' \) -mtime "+$KEEP_DAYS" -delete
  day=
  for file in $(find "$backups" -name '*-canvas.dump' | sort); do
    stamp=$(basename "$file" -canvas.dump)
    if [ "${stamp%%T*}" != "$day" ]; then
      day=${stamp%%T*}
    elif [ -n "$(find "$file" -mmin "+$((KEEP_HOURS * 60))")" ]; then
      rm -f "$backups/$stamp-canvas.dump" "$backups/$stamp-identity.dump" "$backups/$stamp-drill.txt"
    fi
  done
  find "$backups" -name '.*.part' -mmin +60 -delete
}

save() {
  stamp=$(date -u +%Y%m%dT%H%M%SZ)
  PGPASSWORD=$CANVAS_DB_PASSWORD pg_dump -h postgres -U eventstorming -d eventstorming -Fc -f "$backups/.$stamp-canvas.part"
  PGPASSWORD=$IDENTITY_DB_PASSWORD pg_dump -h identity-db -U keycloak -d keycloak -Fc -f "$backups/.$stamp-identity.part"
  # The record of the drill comes first, so every complete backup has one. The drill may take one interval.
  drilled=0
  timeout "$interval" sh "$drill" "$backups/.$stamp-canvas.part" "$backups/.$stamp-identity.part" "$backups/$stamp-drill.txt" >&2 || drilled=3
  # A file gets its final name only when both dumps are complete.
  mv "$backups/.$stamp-canvas.part" "$backups/$stamp-canvas.dump"
  mv "$backups/.$stamp-identity.part" "$backups/$stamp-identity.dump"
  prune
  echo "$stamp"
  return "$drilled"
}

# The next backup starts one interval after the last one started. A failed save tries again after 10 minutes.
# Another backup would not fix a failed drill, so it waits for the interval too, and the monitor alerts.
next() {
  case $1 in
    0 | 3) wait=$((interval - $2)) ;;
    *) wait=600 ;;
  esac
  [ "$wait" -ge 60 ] || wait=60
  echo "$wait"
}

case "${1:-}" in
  now)
    save
    exit
    ;;
  next)
    next "$2" "$3"
    exit
    ;;
esac
# On a new server the sync server creates its tables after this container starts. The drill fails on a database without them.
waited=0
until PGPASSWORD=$CANVAS_DB_PASSWORD psql -h postgres -U eventstorming -d eventstorming -Atqc 'select 1 from schema_migrations limit 1' >/dev/null 2>&1 || [ "$waited" -ge 600 ]; do
  sleep 10
  waited=$((waited + 10))
done
while :; do
  began=$(date +%s)
  status=0
  sh "$0" now || status=$?
  case $status in
    0) ;;
    3) echo "the restore drill failed, so the heartbeat stops until a backup passes" >&2 ;;
    *) echo "backup failed, next attempt in 10 minutes" >&2 ;;
  esac
  sleep "$(next "$status" "$(($(date +%s) - began))")"
done
