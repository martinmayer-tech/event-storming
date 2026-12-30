#!/bin/sh
# Restores one backup into a scratch server and checks it (ADR-0214). `backup.sh` runs it after each save.
#   drill.sh <canvas dump> <identity dump> <record>
# The record gets `result=passed` and the counts it read, or `result=failed` and the reason.
# The scratch server lives in this container only, so the databases of the app never take part.
set -eu
umask 077
if [ $# -ne 3 ]; then
  echo "Usage: drill.sh <canvas dump> <identity dump> <record>" >&2
  exit 2
fi
canvas=$1
identity=$2
record=$3
checker=${DRILL_CHECKER:-/drill/check-canvases.mjs}
scratch=$(mktemp -d "${TMPDIR:-/tmp}/drill.XXXXXX")
# PostgreSQL refuses to run as root, so the image's postgres user runs the scratch server.
run_as=
if [ "$(id -u)" = 0 ]; then
  chown postgres "$scratch"
  run_as="su-exec postgres"
fi

cleanup() {
  $run_as pg_ctl -D "$scratch/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$scratch"
}
trap cleanup EXIT

# A record without .part in its name is always complete.
finish() {
  part="${record%/*}/.${record##*/}.part"
  printf '%s\n' "$@" "checked_at=$(date -u +%Y-%m-%dT%H:%M:%SZ)" >"$part"
  mv "$part" "$record"
}

fail() {
  finish "result=failed" "reason=$1"
  echo "restore drill failed: $1" >&2
  exit 1
}

sql() {
  database=$1
  shift
  psql -h "$scratch" -U drill -d "$database" -X -A -t -q -v ON_ERROR_STOP=1 -c "$*"
}

$run_as initdb -D "$scratch/data" -U drill --auth=trust --encoding=UTF8 --no-sync >"$scratch/initdb.log" 2>&1 ||
  fail "the scratch server could not be created"
# No TCP port: only this container reaches the scratch server, through a socket in its folder.
$run_as pg_ctl -D "$scratch/data" -l "$scratch/server.log" -w \
  -o "-c listen_addresses='' -k $scratch -c fsync=off -c shared_buffers=16MB" start >/dev/null ||
  fail "the scratch server did not start"
sql postgres "create database canvas" && sql postgres "create database identity" ||
  fail "the scratch databases could not be created"

# One transaction each, and the first error stops it, as a real restore does.
pg_restore -h "$scratch" -U drill -d canvas --no-owner --no-acl --exit-on-error --single-transaction "$canvas" 2>"$scratch/canvas.log" ||
  fail "the canvas dump does not restore"
pg_restore -h "$scratch" -U drill -d identity --no-owner --no-acl --exit-on-error --single-transaction "$identity" 2>"$scratch/identity.log" ||
  fail "the identity dump does not restore"

migrations=$(sql canvas "select count(*) from schema_migrations") || fail "the canvas dump has no migrations table"
[ "$migrations" -gt 0 ] || fail "the canvas dump has no migrations"
canvases=$(sql canvas "select count(*) from canvas_documents") || fail "the canvas dump has no canvas_documents table"
# Each state goes to the checker as hex on one line, so no state can break the line format.
sql canvas "select canvas_id || ' ' || encode(state, 'hex') from canvas_documents order by canvas_id" >"$scratch/states" ||
  fail "the canvas states could not be read"
loaded=$(node "$checker" <"$scratch/states" 2>"$scratch/checker.log") ||
  fail "$(head -n 1 "$scratch/checker.log")"
[ "$(printf '%s\n' "$loaded" | sed -n 's/^canvases=//p')" = "$canvases" ] ||
  fail "the checker loaded a different number of canvases than the dump holds"

realms=$(sql identity "select count(*) from realm where name = 'eventstorming'") || fail "the identity dump has no realm table"
[ "$realms" = 1 ] || fail "the identity dump holds no eventstorming realm"
users=$(sql identity "select count(*) from user_entity u join realm r on r.id = u.realm_id where r.name = 'eventstorming'") ||
  fail "the identity dump has no user table"

finish "result=passed" "migrations=$migrations" "$loaded" "users=$users"
echo "restore drill passed: $canvases canvases, $users people"
