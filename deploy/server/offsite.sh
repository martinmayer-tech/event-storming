#!/bin/sh
# Copies each backup to Azure Storage, encrypted, and tells a monitor that all is well (ADR-0167).
#   offsite.sh        runs for ever, a round every five minutes
#   offsite.sh once   does one round, and fails if something is wrong
#   offsite.sh check  asks only the public addresses, as update.sh and rebuild.sh do after a start (ADR-0226)
# `rclone` reads the Azure account and the certificate from the RCLONE_CONFIG_AZURE_* variables.
set -eu
umask 077
export RCLONE_CONFIG=/dev/null
backups=${BACKUPS:-/backups}
state=${STATE:-/state}
container=${OFFSITE_CONTAINER:-}

fail() { echo "$1" >&2; return 1; }

# Encrypts one file, copies it, and compares the checksum that Azure reports.
copy() {
  name=$1
  staged=$state/staging/$name.age
  # A name without .partial always means a complete file, so a later round can use it again.
  if [ ! -f "$staged" ]; then
    age --encrypt --recipient "$OFFSITE_RECIPIENT" --output "$staged.partial" "$backups/$name" || { fail "could not encrypt $name"; return 1; }
    mv "$staged.partial" "$staged"
  fi
  rclone copyto --timeout 60s --retries 2 "$staged" "azure:$container/$name.age" || { fail "could not copy $name.age"; return 1; }
  here=$(md5sum "$staged" | cut -d ' ' -f 1)
  there=$(rclone md5sum "azure:$container/$name.age" | cut -d ' ' -f 1) || there=
  [ -n "$there" ] && [ "$here" = "$there" ] || { fail "the checksum of $name.age in Azure does not match"; return 1; }
  : >"$state/sent/$name"
  rm "$staged"
  echo "copied $name.age"
}

copy_all() {
  # Nothing leaves the server without a public key to encrypt it.
  printf '%s' "${OFFSITE_RECIPIENT:-}" | grep -Eqx 'age1[a-z0-9]{20,}' || { fail "OFFSITE_RECIPIENT is not an age public key, so nothing leaves this server"; return 1; }
  printf '%s' "$container" | grep -Eqx '[a-z0-9]([a-z0-9-]*[a-z0-9])?' || { fail "OFFSITE_CONTAINER is not the name of a container"; return 1; }
  mkdir -p "$state/staging" "$state/sent"
  for file in "$backups"/*.dump; do
    name=${file##*/}
    if [ -f "$file" ] && [ ! -f "$state/sent/$name" ]; then copy "$name" || return 1; fi
  done
  # Forget the files that the server has deleted since.
  for old in "$state"/sent/*.dump "$state"/staging/*.dump.age*; do
    name=${old##*/}
    if [ -f "$old" ] && [ ! -f "$backups/${name%.age*}" ]; then rm "$old"; fi
  done
}

# The newest complete backup must be at most the backup interval plus 60 minutes old (ADR-0228), and pass its
# restore drill (ADR-0214).
# With Azure on, both of its copies must be in the container now, not only when they were sent.
recent_backup() {
  newest=
  limit=$((${INTERVAL_MINUTES:-60} + 60))
  for file in $(find "$backups" -name '*-identity.dump' -mmin "-$limit" | sort); do
    stamp=$(basename "$file" -identity.dump)
    if [ -f "$backups/$stamp-canvas.dump" ]; then newest=$stamp; fi
  done
  [ -n "$newest" ] || { fail "no complete backup in the last $limit minutes"; return 1; }
  grep -qx 'result=passed' "$backups/$newest-drill.txt" 2>/dev/null || { fail "the restore drill of $newest did not pass"; return 1; }
  if [ -z "${OFFSITE_ACCOUNT:-}" ]; then return 0; fi
  for name in "$newest-canvas.dump" "$newest-identity.dump"; do
    [ -f "$state/sent/$name" ] || { fail "$name.age is not in Azure yet"; return 1; }
    # A listing of the container tells a missing copy apart from a failed request.
    listed=$(rclone lsf --timeout 60s --files-only --max-depth 1 --include "/$name.age" "azure:$container") || { fail "could not list the Azure container"; return 1; }
    if [ -z "$listed" ]; then
      # The next round sends it again.
      rm "$state/sent/$name"
      fail "$name.age is missing from Azure"
      return 1
    fi
  done
}

# Asks for each public address through the proxy, so an expired certificate counts as a fault.
app_answers() {
  for address in $CHECKS; do
    curl --silent --fail --max-time 15 --connect-to ::proxy: --output /dev/null "$address" || { fail "no good answer from $address"; return 1; }
  done
}

# With voice and chat on, the proximity service must ask for a sign-in, through the proxy and its certificate (0000209).
proximity_answers() {
  [ -n "${PROXIMITY_CHECK:-}" ] || return 0
  code=$(curl --silent --max-time 15 --connect-to ::proxy: --output /dev/null --write-out '%{http_code}' "$PROXIMITY_CHECK") || code=000
  [ "$code" = 401 ] || { fail "the proximity service answered $code at $PROXIMITY_CHECK, not 401"; return 1; }
}

round() {
  if [ -n "${OFFSITE_ACCOUNT:-}" ]; then copy_all || return 1; fi
  if [ -n "${HEARTBEAT_URL:-}" ]; then
    recent_backup || return 1
    app_answers || return 1
    proximity_answers || return 1
    # The address is a secret of the monitor, so curl reads it from standard input.
    printf 'url = "%s"\n' "$HEARTBEAT_URL" | curl --config - --silent --fail --max-time 30 --retry 3 --output /dev/null || { fail "the monitor did not answer"; return 1; }
  fi
}

if [ "${1:-}" = once ]; then
  round
  exit
fi
if [ "${1:-}" = check ]; then
  app_answers && proximity_answers
  exit
fi
[ -n "${OFFSITE_ACCOUNT:-}" ] || echo "OFFSITE_ACCOUNT is empty, so backups stay on this server"
[ -n "${HEARTBEAT_URL:-}" ] || echo "HEARTBEAT_URL is empty, so nobody learns when this server stops"
while :; do
  round || true
  sleep 300
done
