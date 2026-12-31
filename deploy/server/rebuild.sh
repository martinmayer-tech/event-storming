#!/bin/sh
# Rebuilds the app on a new server from the settings file and a backup (ADR-0227).
#   deploy/server/rebuild.sh [backup name, such as 20261231T090000Z]
# With no name it takes the newest backup whose two files are both in the backup folder.
# It refuses a server whose canvas database holds canvases, so it never replaces a live server.
# The target is 60 minutes for the whole rebuild, and 20 of them for this script. It prints the seconds it took.
# Exit codes: 0 rebuilt, 1 a step failed and names itself, 2 refused with nothing changed.
set -eu
cd "$(dirname "$0")/../.."
compose=deploy/server/compose.sh
settings=${SETTINGS_FILE:-deploy/server/.env}
target=${REBUILD_TARGET_SECONDS:-1200}
tries=${REBUILD_CHECK_TRIES:-24}
pause=${REBUILD_CHECK_PAUSE:-5}
started=$(date +%s)

refuse() { echo "Rebuild refused: $1" >&2; exit 2; }
fail() { echo "Rebuild failed: $1" >&2; exit 1; }
step() { echo "== $1" >&2; }
[ $# -le 1 ] || refuse "usage: deploy/server/rebuild.sh [backup name]"
[ -f "$settings" ] || refuse "no settings at $settings. Copy the settings file from your password manager first."
value() { sed -n "s/^$1=//p" "$settings" | tail -n 1; }
backups=$(value BACKUP_DIR)
turn=$(value TURN_TLS_DIR)
offsite=$(value OFFSITE_DIR)
[ -n "$backups" ] && [ -n "$turn" ] && [ -n "$offsite" ] || refuse "the settings name no BACKUP_DIR, TURN_TLS_DIR, or OFFSITE_DIR."

if [ $# -eq 1 ]; then
  printf '%s' "$1" | grep -Eqx '[0-9]{8}T[0-9]{6}Z' || refuse "usage: deploy/server/rebuild.sh [backup name, such as 20261231T090000Z]"
  backup=$1
else
  backup=
  for file in $(ls "$backups" 2>/dev/null | sed -n 's/^\([0-9]\{8\}T[0-9]\{6\}Z\)-identity\.dump$/\1/p' | sort); do
    if [ -f "$backups/$file-canvas.dump" ]; then backup=$file; fi
  done
  [ -n "$backup" ] || refuse "$backups holds no backup with both files. Fetch the newest from Azure, as the guide says."
fi
[ -f "$backups/$backup-canvas.dump" ] && [ -f "$backups/$backup-identity.dump" ] || refuse "$backups lacks a file of backup $backup."

# The folders that setup.sh makes on a new server. coturn runs as another user and needs to enter its folder.
mkdir -p "$backups" "$turn" "$offsite"
chmod 755 "$(dirname "$turn")" "$turn"

step "Start the databases"
"$compose" up -d --wait postgres identity-db || fail "the databases did not start"
canvases_now() {
  "$compose" exec -T postgres psql -U eventstorming -d eventstorming -Atqc 'select count(*) from canvas_documents' 2>/dev/null | tr -d '[:space:]'
}
# A new database has no table yet, so the count fails, and that counts as empty.
live=$(canvases_now || true)
[ -z "$live" ] || [ "$live" = 0 ] || refuse "the canvas database holds $live canvases. To put a running server back to a backup, run deploy/server/restore.sh."

step "Build the images"
"$compose" build || fail "the images did not build"

# The copies in Azure hold no drill record, so a backup from there gets its drill here first (ADR-0214).
record=/backups/$backup-drill.txt
if ! "$compose" run --rm --no-deps -T --entrypoint sh backup -c 'grep -qx result=passed "$1"' drill "$record" 2>/dev/null; then
  step "Drill backup $backup"
  "$compose" run --rm --no-deps -T --entrypoint sh backup /drill.sh "/backups/$backup-canvas.dump" "/backups/$backup-identity.dump" "$record" ||
    fail "backup $backup did not pass its restore drill. Pick an older backup."
fi

# Both databases come back before the sign-in service first starts, so it never creates a realm of its own.
step "Restore backup $backup"
deploy/server/restore.sh "$backup" || fail "backup $backup did not restore"

step "Start the app"
"$compose" up -d --wait --wait-timeout 600 || fail "a service did not start healthy"

step "Check the app"
want=$(git rev-parse --short=7 HEAD)
expected=$("$compose" exec -T backup cat "$record") || fail "could not read the drill record of $backup"
want_canvases=$(printf '%s\n' "$expected" | sed -n 's/^canvases=//p')
want_users=$(printf '%s\n' "$expected" | sed -n 's/^users=//p')
version_commit() {
  "$compose" exec -T sync-server node -e '
    fetch("http://127.0.0.1:1234/api/v1/version").then((r) => r.json()).then((v) => console.log(v.commit ?? "none"))
      .catch(() => console.log("none"))' 2>/dev/null | tail -n 1
}
users_now() {
  "$compose" exec -T identity-db psql -U keycloak -d keycloak -Atqc \
    "select count(*) from user_entity u join realm r on r.id = u.realm_id where r.name = 'eventstorming'" | tr -d '[:space:]'
}
try=1
while :; do
  have=$(version_commit || true)
  if [ "$have" = "$want" ] && "$compose" exec -T offsite sh /offsite.sh check; then break; fi
  [ "$try" -lt "$tries" ] || fail "the app gave no good answer: the version answer names ${have:-nothing}, and the build is $want"
  try=$((try + 1))
  sleep "$pause"
done
canvases=$(canvases_now) || fail "could not count the canvases"
users=$(users_now) || fail "could not count the people"
[ "$canvases" = "$want_canvases" ] || fail "the server holds $canvases canvases, and backup $backup holds $want_canvases"
[ "$users" = "$want_users" ] || fail "the server holds $users people, and backup $backup holds $want_users"

took=$(($(date +%s) - started))
echo "Rebuilt from backup $backup in $took seconds, with $canvases canvases and $users people."
[ "$took" -le "$target" ] || echo "Warning: the rebuild took over the target of $target seconds." >&2
