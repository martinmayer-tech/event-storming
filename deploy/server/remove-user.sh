#!/bin/sh
# Removes one person from the sign-in service (ADR-0165). Their canvases stay.
#   deploy/server/remove-user.sh <user name>
set -eu
if [ $# -ne 1 ]; then
  echo "Usage: deploy/server/remove-user.sh <user name>" >&2
  exit 2
fi
"$(dirname "$0")/compose.sh" exec -T identity bash -c '
  set -eu
  config=$(mktemp)
  trap "rm -f $config" EXIT
  kcadm() { /opt/keycloak/bin/kcadm.sh "$@" --config "$config"; }
  export KC_CLI_PASSWORD="$KC_BOOTSTRAP_ADMIN_PASSWORD"
  kcadm config credentials --server http://localhost:8080 --realm master --user admin >/dev/null 2>&1
  id=$(kcadm get users -r eventstorming -q "username=$1" -q exact=true --fields id --format csv --noquotes)
  [ -n "$id" ] || { echo "No person has the user name $1." >&2; exit 1; }
  kcadm delete "users/$id" -r eventstorming
' remove-user "$1" </dev/null
echo "Removed $1"
