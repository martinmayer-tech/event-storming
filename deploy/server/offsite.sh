#!/bin/sh
# Copies each backup to Azure Storage, encrypted, and tells a monitor that all is well (ADR-0167).
#   offsite.sh        runs for ever, a round every five minutes
#   offsite.sh once   does one round, and fails if something is wrong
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

# A backup is complete with both of its files, and with Azure on, with both copies too.
recent_backup() {
  for file in $(find "$backups" -name '*-identity.dump' -mmin -1560); do
    stamp=$(basename "$file" -identity.dump)
    [ -f "$backups/$stamp-canvas.dump" ] || continue
    if [ -z "${OFFSITE_ACCOUNT:-}" ]; then return 0; fi
    if [ -f "$state/sent/$stamp-canvas.dump" ] && [ -f "$state/sent/$stamp-identity.dump" ]; then return 0; fi
  done
  fail "no complete backup in the last 26 hours"
}

# Asks for each public address through the proxy, so an expired certificate counts as a fault.
app_answers() {
  for address in $CHECKS; do
    curl --silent --fail --max-time 15 --connect-to ::proxy: --output /dev/null "$address" || { fail "no good answer from $address"; return 1; }
  done
}

round() {
  if [ -n "${OFFSITE_ACCOUNT:-}" ]; then copy_all || return 1; fi
  if [ -n "${HEARTBEAT_URL:-}" ]; then
    recent_backup || return 1
    app_answers || return 1
    # The address is a secret of the monitor, so curl reads it from standard input.
    printf 'url = "%s"\n' "$HEARTBEAT_URL" | curl --config - --silent --fail --max-time 30 --retry 3 --output /dev/null || { fail "the monitor did not answer"; return 1; }
  fi
}

if [ "${1:-}" = once ]; then
  round
  exit
fi
[ -n "${OFFSITE_ACCOUNT:-}" ] || echo "OFFSITE_ACCOUNT is empty, so backups stay on this server"
[ -n "${HEARTBEAT_URL:-}" ] || echo "HEARTBEAT_URL is empty, so nobody learns when this server stops"
while :; do
  round || true
  sleep 300
done
