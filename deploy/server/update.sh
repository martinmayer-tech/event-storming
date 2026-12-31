#!/bin/sh
# Updates the app, checks it, and goes back to the version it ran before when a check fails (ADR-0226).
#   deploy/server/update.sh [git ref]     the ref defaults to origin/main, after a fetch
# Update the proximity service first, from its own guide. This script never moves it, also not on a rollback.
# Exit codes: 0 updated, 2 refused with nothing changed, 6 rolled back to the old version, 7 the rollback failed too.
# deploy/server/last-update.txt names the old commit and the backup, so a person can finish an interrupted update.
set -eu
cd "$(dirname "$0")/../.."
compose=deploy/server/compose.sh
settings=${SETTINGS_FILE:-deploy/server/.env}
record=${UPDATE_RECORD:-$(dirname "$settings")/last-update.txt}
wait_seconds=${UPDATE_WAIT:-600}
tries=${UPDATE_CHECK_TRIES:-12}
pause=${UPDATE_CHECK_PAUSE:-5}

refuse() { echo "Update refused: $1" >&2; exit 2; }
step() { echo "== $1" >&2; }
[ $# -le 1 ] || refuse "usage: deploy/server/update.sh [git ref]"
[ -f "$settings" ] || refuse "no settings at $settings. Run deploy/server/setup.sh first."
ref=${1:-origin/main}

# The record of each step. A name without .part is always complete.
note() {
  printf '%s\n' "$@" "at=$(date -u +%Y-%m-%dT%H:%M:%SZ)" >"$record.part"
  mv "$record.part" "$record"
}

[ -z "$(git status --porcelain --untracked-files=no)" ] || refuse "tracked files have changed. Commit or undo them first."
previous=$(git rev-parse HEAD)
if git remote get-url origin >/dev/null 2>&1; then
  git fetch --quiet origin || refuse "git fetch failed."
fi
target=$(git rev-parse --verify --quiet "$ref^{commit}") || refuse "$ref names no commit."
if [ "$target" = "$previous" ]; then
  echo "Already at $(git rev-parse --short=7 "$target"). Nothing to update."
  exit 0
fi
git merge-base --is-ancestor "$previous" "$target" || refuse "$ref is not newer than the running version. To go back, follow the guide's undo."

# The same check as step 3 of the guide. 3 means voice and chat are off, so there is no service to check.
if [ -x deploy/server/check-proximity.sh ] && [ "${PROXIMITY_CHECK-}" != skip ]; then
  status=0
  deploy/server/check-proximity.sh "$target" || status=$?
  [ "$status" -ne 2 ] || refuse "the proximity service misses the contract of $ref. Update the service first, from its own guide."
fi

step "Back up"
status=0
backup=$("$compose" exec -T backup sh /backup.sh now) || status=$?
[ "$status" -ne 3 ] || refuse "backup $backup did not pass its restore drill, so the update would have no safe way back."
[ "$status" -eq 0 ] && printf '%s' "$backup" | grep -Eqx '[0-9]{8}T[0-9]{6}Z' || refuse "the backup failed."

migrations() {
  "$compose" exec -T postgres psql -U eventstorming -d eventstorming -Atqc 'select count(*) from schema_migrations' | tr -d '[:space:]'
}
before=$(migrations) || refuse "could not count the migrations."
note "result=started" "previous=$previous" "target=$target" "backup=$backup" "migrations=$before"

# Every check of a version: the services start healthy, the version answer names the commit, and the public
# addresses answer through the proxy with a valid certificate. The proxy can take a moment, so the last two retry.
version_commit() {
  "$compose" exec -T sync-server node -e '
    fetch("http://127.0.0.1:1234/api/v1/version").then((r) => r.json()).then((v) => console.log(v.commit ?? "none"))
      .catch(() => console.log("none"))' 2>/dev/null | tail -n 1
}
checks() {
  want=$(git rev-parse --short=7 HEAD)
  "$compose" up -d --build --wait --wait-timeout "$wait_seconds" || { echo "check failed: a service did not start healthy" >&2; return 1; }
  try=1
  while :; do
    have=$(version_commit || true)
    if [ "$have" = "$want" ] && "$compose" exec -T offsite sh /offsite.sh check; then return 0; fi
    if [ "$try" -ge "$tries" ]; then
      [ "$have" = "$want" ] || echo "check failed: the version answer names ${have:-nothing}, not $want" >&2
      [ "$have" != "$want" ] || echo "check failed: a public address gave no good answer" >&2
      return 1
    fi
    try=$((try + 1))
    sleep "$pause"
  done
}

step "Start $(git rev-parse --short=7 "$target")"
git reset --quiet --keep "$target"
if checks; then
  note "result=updated" "previous=$previous" "target=$target" "backup=$backup" "migrations=$before"
  echo "Updated from $(git rev-parse --short=7 "$previous") to $(git rev-parse --short=7 "$target"). Backup $backup holds the data from before."
  exit 0
fi

step "Roll back to $(git rev-parse --short=7 "$previous")"
note "result=rolling-back" "previous=$previous" "target=$target" "backup=$backup" "migrations=$before"
git reset --quiet --keep "$previous"
# The old version may lack the contract of a newer service. It still starts, and the warning below names it.
export PROXIMITY_CHECK=skip
failed() {
  note "result=rollback-failed" "previous=$previous" "target=$target" "backup=$backup" "migrations=$before"
  echo "The rollback failed: $1. The checkout is at $(git rev-parse --short=7 HEAD). Follow the guide's undo with backup $backup." >&2
  exit 7
}
"$compose" build || failed "the old version did not build"
after=$(migrations || echo unknown)
if [ "$after" != "$before" ]; then
  # The new version changed the schema, so the old one gets its data back as it was before the update.
  deploy/server/restore.sh "$backup" || failed "backup $backup did not restore"
fi
checks || failed "the old version failed its checks too"
if [ -x deploy/server/check-proximity.sh ]; then
  status=0
  deploy/server/check-proximity.sh >/dev/null 2>&1 || status=$?
  [ "$status" -ne 2 ] || echo "Warning: the proximity service misses the contract of the old version, so voice and chat may fail." >&2
fi
restored=no
[ "$after" = "$before" ] || restored="yes, from $backup"
note "result=rolled-back" "previous=$previous" "target=$target" "backup=$backup" "migrations=$before" "restored=$restored"
echo "Rolled back to $(git rev-parse --short=7 "$previous"), because $(git rev-parse --short=7 "$target") failed its checks. Data restored: $restored." >&2
exit 6
